/**
 * Input sanitization utilities to prevent XSS and injection attacks
 */

/**
 * Sanitize string input by removing potentially dangerous characters
 * @param {string} input - String to sanitize
 * @param {Object} options - Sanitization options
 * @returns {string} Sanitized string
 */
export function sanitizeString(input, options = {}) {
  if (typeof input !== 'string') return ''

  const {
    maxLength = 1000,
    allowNewlines = false,
    allowHtml = false
  } = options

  let sanitized = input.trim()

  // Remove null bytes
  sanitized = sanitized.replace(/\0/g, '')

  // Remove control characters except newlines/tabs if allowed
  if (!allowNewlines) {
    // eslint-disable-next-line no-control-regex
    sanitized = sanitized.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, '')
  } else {
    // eslint-disable-next-line no-control-regex
    sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
  }

  // Remove HTML tags if not allowed
  if (!allowHtml) {
    sanitized = sanitized.replace(/<[^>]*>/g, '')
  }

  // Truncate to max length
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength)
  }

  return sanitized
}

/**
 * Sanitize email address
 * @param {string} email - Email to sanitize
 * @returns {string} Sanitized email
 */
export function sanitizeEmail(email) {
  if (typeof email !== 'string') return ''

  return email
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[^\w.@+-]/g, '')
    .substring(0, 254) // Max email length per RFC 5321
}

/**
 * Sanitize profile data
 * @param {Object} profile - Profile object to sanitize
 * @returns {Object} Sanitized profile
 */
export function sanitizeProfile(profile) {
  if (!profile || typeof profile !== 'object') return {}

  const sanitized = {}

  if (profile.name) {
    sanitized.name = sanitizeString(profile.name, { maxLength: 120 })
  }

  if (profile.phone) {
    sanitized.phone = sanitizeString(profile.phone, { maxLength: 20 })
      .replace(/[^\d+\-() ]/g, '')
  }

  if (profile.company) {
    sanitized.company = sanitizeString(profile.company, { maxLength: 150 })
  }

  if (profile.bio) {
    sanitized.bio = sanitizeString(profile.bio, { maxLength: 500, allowNewlines: true })
  }

  return sanitized
}

/**
 * Validate and sanitize JSON input to prevent prototype pollution
 * @param {any} obj - Object to validate
 * @param {number} maxDepth - Maximum nesting depth
 * @returns {any} Sanitized object
 */
export function sanitizeObject(obj, maxDepth = 5) {
  if (maxDepth <= 0) return null
  if (obj === null || obj === undefined) return null
  if (typeof obj !== 'object') return obj
  if (Array.isArray(obj)) {
    return obj.slice(0, 100).map(item => sanitizeObject(item, maxDepth - 1))
  }

  const sanitized = {}
  const dangerousKeys = ['__proto__', 'constructor', 'prototype']

  for (const key of Object.keys(obj)) {
    if (dangerousKeys.includes(key)) continue
    if (Object.keys(sanitized).length >= 50) break // Limit object size

    const sanitizedKey = sanitizeString(key, { maxLength: 100 })
    if (sanitizedKey) {
      sanitized[sanitizedKey] = sanitizeObject(obj[key], maxDepth - 1)
    }
  }

  return sanitized
}
