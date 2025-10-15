import crypto from 'crypto'

export function createToken() {
  return crypto.randomBytes(32).toString('hex')
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

/**
 * Timing-safe comparison to prevent timing attacks
 * @param {string} a - First hash to compare
 * @param {string} b - Second hash to compare
 * @returns {boolean} True if hashes match
 */
export function timingSafeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') {
    return false
  }
  if (a.length !== b.length) {
    return false
  }
  try {
    const bufA = Buffer.from(a, 'utf8')
    const bufB = Buffer.from(b, 'utf8')
    return crypto.timingSafeEqual(bufA, bufB)
  } catch {
    return false
  }
}
