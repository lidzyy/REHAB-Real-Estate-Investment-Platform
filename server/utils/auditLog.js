import { promises as fs } from 'fs'
import path from 'path'
import { DATA_DIR } from './paths.js'

const AUDIT_LOG_FILE = path.join(DATA_DIR, 'audit.log')
const MAX_LOG_SIZE = 10 * 1024 * 1024 // 10MB

/**
 * Security event types
 */
export const AuditEvent = {
  // Authentication events
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAILURE: 'LOGIN_FAILURE',
  LOGOUT: 'LOGOUT',
  SESSION_EXPIRED: 'SESSION_EXPIRED',

  // Account events
  ACCOUNT_CREATED: 'ACCOUNT_CREATED',
  ACCOUNT_DELETED: 'ACCOUNT_DELETED',
  EMAIL_VERIFIED: 'EMAIL_VERIFIED',

  // Password events
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
  PASSWORD_RESET_REQUESTED: 'PASSWORD_RESET_REQUESTED',
  PASSWORD_RESET_COMPLETED: 'PASSWORD_RESET_COMPLETED',
  PASSWORD_RESET_FAILED: 'PASSWORD_RESET_FAILED',

  // Security events
  CSRF_TOKEN_INVALID: 'CSRF_TOKEN_INVALID',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  EXPIRED_TOKEN: 'EXPIRED_TOKEN',

  // Profile events
  PROFILE_UPDATED: 'PROFILE_UPDATED',
  SUBSCRIPTION_CHANGED: 'SUBSCRIPTION_CHANGED'
}

/**
 * Log a security audit event
 * @param {string} event - Event type from AuditEvent
 * @param {Object} data - Event data
 */
export async function logAuditEvent(event, data = {}) {
  try {
    const entry = {
      timestamp: new Date().toISOString(),
      event,
      email: data.email || 'anonymous',
      ip: data.ip || 'unknown',
      userAgent: data.userAgent || 'unknown',
      success: data.success !== false,
      details: data.details || {},
      sessionId: data.sessionId || null
    }

    const logLine = JSON.stringify(entry) + '\n'

    // Ensure data directory exists
    await fs.mkdir(DATA_DIR, { recursive: true })

    // Check file size and rotate if needed
    try {
      const stats = await fs.stat(AUDIT_LOG_FILE)
      if (stats.size > MAX_LOG_SIZE) {
        await rotateAuditLog()
      }
    } catch (err) {
      // File doesn't exist yet, ignore
      if (err.code !== 'ENOENT') {
        console.error('Failed to check audit log size:', err)
      }
    }

    // Append to log file
    await fs.appendFile(AUDIT_LOG_FILE, logLine, 'utf8')

    // Also log important events to console in production
    if (shouldLogToConsole(event)) {
      console.log(`[AUDIT] ${event}:`, {
        email: entry.email,
        ip: entry.ip,
        success: entry.success
      })
    }
  } catch (err) {
    // Don't let audit logging failures break the application
    console.error('Failed to write audit log:', err)
  }
}

/**
 * Rotate audit log file
 */
async function rotateAuditLog() {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const archiveName = path.join(DATA_DIR, `audit.${timestamp}.log`)
    await fs.rename(AUDIT_LOG_FILE, archiveName)

    // Keep only last 5 rotated logs
    await cleanOldAuditLogs()
  } catch (err) {
    console.error('Failed to rotate audit log:', err)
  }
}

/**
 * Clean old audit log files
 */
async function cleanOldAuditLogs() {
  try {
    const files = await fs.readdir(DATA_DIR)
    const auditFiles = files
      .filter(f => f.startsWith('audit.') && f.endsWith('.log'))
      .map(f => ({ name: f, path: path.join(DATA_DIR, f) }))
      .sort((a, b) => b.name.localeCompare(a.name))

    // Keep only the 5 most recent
    for (const file of auditFiles.slice(5)) {
      await fs.unlink(file.path).catch(() => {})
    }
  } catch (err) {
    console.error('Failed to clean old audit logs:', err)
  }
}

/**
 * Determine if event should be logged to console
 */
function shouldLogToConsole(event) {
  const consoleEvents = [
    AuditEvent.LOGIN_FAILURE,
    AuditEvent.ACCOUNT_DELETED,
    AuditEvent.PASSWORD_RESET_FAILED,
    AuditEvent.CSRF_TOKEN_INVALID,
    AuditEvent.RATE_LIMIT_EXCEEDED,
    AuditEvent.INVALID_TOKEN
  ]
  return consoleEvents.includes(event)
}

/**
 * Extract request metadata for audit logging
 * @param {Object} req - Express request object
 * @returns {Object} Metadata object
 */
export function extractRequestMetadata(req) {
  return {
    ip: req.ip || req.connection?.remoteAddress || 'unknown',
    userAgent: req.get('user-agent') || 'unknown',
    sessionId: req.session?.id || null
  }
}
