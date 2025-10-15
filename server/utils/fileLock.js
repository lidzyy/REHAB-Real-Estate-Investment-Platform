import { promises as fs } from 'fs'
import path from 'path'

/**
 * Simple file locking implementation using lock files
 * Prevents race conditions when multiple processes write to same file
 */

const locks = new Map()
const LOCK_TIMEOUT = 10000 // 10 seconds
const RETRY_DELAY = 50 // 50ms

/**
 * Acquire a lock for a given resource
 * @param {string} resourcePath - Path to the resource to lock
 * @param {number} timeout - Maximum time to wait for lock in ms
 * @returns {Promise<Function>} Release function
 */
export async function acquireLock(resourcePath, timeout = LOCK_TIMEOUT) {
  const lockPath = `${resourcePath}.lock`
  const startTime = Date.now()

  // eslint-disable-next-line no-constant-condition
  while (true) {
    // Check if we already have a lock in memory (same process)
    if (locks.has(lockPath)) {
      const existingLock = locks.get(lockPath)
      if (Date.now() - existingLock.acquiredAt < LOCK_TIMEOUT) {
        // Wait a bit and retry
        if (Date.now() - startTime > timeout) {
          throw new Error(`Failed to acquire lock for ${resourcePath}: timeout`)
        }
        await sleep(RETRY_DELAY)
        continue
      } else {
        // Stale lock, remove it
        locks.delete(lockPath)
      }
    }

    try {
      // Ensure directory exists
      const lockDir = path.dirname(lockPath)
      await fs.mkdir(lockDir, { recursive: true })

      // Try to create lock file exclusively
      const lockData = {
        pid: process.pid,
        acquiredAt: Date.now()
      }
      await fs.writeFile(lockPath, JSON.stringify(lockData), { flag: 'wx' })

      // Lock acquired
      const lockInfo = { acquiredAt: Date.now() }
      locks.set(lockPath, lockInfo)

      // Return release function
      const release = async () => {
        locks.delete(lockPath)
        try {
          await fs.unlink(lockPath)
        } catch (err) {
          // File might already be deleted, ignore
          if (err.code !== 'ENOENT') {
            console.error('Failed to remove lock file:', err)
          }
        }
      }

      return release
    } catch (err) {
      if (err.code === 'EEXIST') {
        // Lock file exists, check if it's stale
        try {
          const lockContent = await fs.readFile(lockPath, 'utf8')
          const lockData = JSON.parse(lockContent)
          const lockAge = Date.now() - lockData.acquiredAt

          if (lockAge > LOCK_TIMEOUT) {
            // Stale lock, try to remove it
            try {
              await fs.unlink(lockPath)
            } catch {
              // Another process might have removed it
            }
          }
        } catch {
          // Lock file corrupted or can't be read, try to remove
          try {
            await fs.unlink(lockPath)
          } catch {
            // Ignore
          }
        }

        // Check timeout
        if (Date.now() - startTime > timeout) {
          throw new Error(`Failed to acquire lock for ${resourcePath}: timeout`)
        }

        // Wait and retry
        await sleep(RETRY_DELAY)
        continue
      } else {
        // Other error
        throw err
      }
    }
  }
}

/**
 * Execute a function with file lock
 * @param {string} resourcePath - Path to the resource to lock
 * @param {Function} fn - Async function to execute
 * @returns {Promise<any>} Result of fn
 */
export async function withFileLock(resourcePath, fn) {
  const release = await acquireLock(resourcePath)
  try {
    return await fn()
  } finally {
    await release()
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
