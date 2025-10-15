import { describe, it, expect } from 'vitest'
import { createToken, hashToken, timingSafeCompare } from '../services/tokenService.js'

describe('tokenService', () => {
  describe('createToken', () => {
    it('should create a 64-character hex string', () => {
      const token = createToken()
      expect(token).toHaveLength(64)
      expect(/^[a-f0-9]{64}$/.test(token)).toBe(true)
    })

    it('should create unique tokens', () => {
      const token1 = createToken()
      const token2 = createToken()
      expect(token1).not.toBe(token2)
    })
  })

  describe('hashToken', () => {
    it('should create a 64-character hash', () => {
      const hash = hashToken('test-token')
      expect(hash).toHaveLength(64)
      expect(/^[a-f0-9]{64}$/.test(hash)).toBe(true)
    })

    it('should create consistent hashes', () => {
      const hash1 = hashToken('test-token')
      const hash2 = hashToken('test-token')
      expect(hash1).toBe(hash2)
    })

    it('should create different hashes for different inputs', () => {
      const hash1 = hashToken('token1')
      const hash2 = hashToken('token2')
      expect(hash1).not.toBe(hash2)
    })
  })

  describe('timingSafeCompare', () => {
    it('should return true for identical strings', () => {
      const str = 'test-string'
      expect(timingSafeCompare(str, str)).toBe(true)
    })

    it('should return false for different strings', () => {
      expect(timingSafeCompare('test1', 'test2')).toBe(false)
    })

    it('should return false for different lengths', () => {
      expect(timingSafeCompare('short', 'longer-string')).toBe(false)
    })

    it('should handle non-string inputs', () => {
      expect(timingSafeCompare(null, 'string')).toBe(false)
      expect(timingSafeCompare('string', null)).toBe(false)
      expect(timingSafeCompare(undefined, undefined)).toBe(false)
      expect(timingSafeCompare(123, 'string')).toBe(false)
    })

    it('should be timing-safe (same execution time for same length)', () => {
      // This is a basic test - true timing attack prevention requires more sophisticated testing
      const str1 = 'a'.repeat(64)
      const str2 = 'b'.repeat(64)
      const str3 = 'a'.repeat(63) + 'b'

      // All comparisons should take similar time
      expect(timingSafeCompare(str1, str2)).toBe(false)
      expect(timingSafeCompare(str1, str3)).toBe(false)
    })

    it('should work with hashed tokens', () => {
      const token = createToken()
      const hash1 = hashToken(token)
      const hash2 = hashToken(token)
      expect(timingSafeCompare(hash1, hash2)).toBe(true)

      const differentToken = createToken()
      const differentHash = hashToken(differentToken)
      expect(timingSafeCompare(hash1, differentHash)).toBe(false)
    })
  })
})
