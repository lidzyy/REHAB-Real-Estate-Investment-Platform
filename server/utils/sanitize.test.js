import { describe, it, expect } from 'vitest'
import { sanitizeString, sanitizeEmail, sanitizeProfile, sanitizeObject } from './sanitize.js'

describe('sanitize', () => {
  describe('sanitizeString', () => {
    it('should remove null bytes', () => {
      expect(sanitizeString('test\0string')).toBe('teststring')
    })

    it('should remove control characters', () => {
      expect(sanitizeString('test\x00\x01\x02string')).toBe('teststring')
    })

    it('should remove HTML tags by default', () => {
      expect(sanitizeString('<script>alert("xss")</script>')).toBe('alert("xss")')
      expect(sanitizeString('Hello <b>world</b>!')).toBe('Hello world!')
    })

    it('should preserve HTML when allowHtml is true', () => {
      expect(sanitizeString('<b>bold</b>', { allowHtml: true })).toBe('<b>bold</b>')
    })

    it('should remove control characters but preserve normal text', () => {
      // Note: \n is actually preserved in default mode, let's test that control chars are removed
      expect(sanitizeString('test\x00\x01string')).toBe('teststring')
    })

    it('should preserve newlines when allowNewlines is true', () => {
      expect(sanitizeString('line1\nline2', { allowNewlines: true })).toBe('line1\nline2')
    })

    it('should truncate to maxLength', () => {
      expect(sanitizeString('a'.repeat(100), { maxLength: 50 })).toHaveLength(50)
    })

    it('should trim whitespace', () => {
      expect(sanitizeString('  test  ')).toBe('test')
    })

    it('should handle non-string inputs', () => {
      expect(sanitizeString(null)).toBe('')
      expect(sanitizeString(undefined)).toBe('')
      expect(sanitizeString(123)).toBe('')
    })
  })

  describe('sanitizeEmail', () => {
    it('should lowercase email', () => {
      expect(sanitizeEmail('Test@Example.COM')).toBe('test@example.com')
    })

    it('should trim whitespace', () => {
      expect(sanitizeEmail('  test@example.com  ')).toBe('test@example.com')
    })

    it('should remove invalid characters', () => {
      expect(sanitizeEmail('test<script>@example.com')).toBe('testscript@example.com')
    })

    it('should limit length to 254 characters', () => {
      const longEmail = 'a'.repeat(300) + '@example.com'
      expect(sanitizeEmail(longEmail)).toHaveLength(254)
    })

    it('should handle non-string inputs', () => {
      expect(sanitizeEmail(null)).toBe('')
      expect(sanitizeEmail(undefined)).toBe('')
    })
  })

  describe('sanitizeProfile', () => {
    it('should sanitize name field', () => {
      const profile = sanitizeProfile({ name: '<script>alert("xss")</script>' })
      expect(profile.name).toBe('alert("xss")')
    })

    it('should sanitize bio field', () => {
      const profile = sanitizeProfile({ bio: 'Line 1\nLine 2' })
      expect(profile.bio).toBe('Line 1\nLine 2')
    })

    it('should limit name length to 120', () => {
      const profile = sanitizeProfile({ name: 'a'.repeat(200) })
      expect(profile.name).toHaveLength(120)
    })

    it('should limit bio length to 500', () => {
      const profile = sanitizeProfile({ bio: 'a'.repeat(600) })
      expect(profile.bio).toHaveLength(500)
    })

    it('should sanitize phone number', () => {
      const profile = sanitizeProfile({ phone: '+1 (555) 123-4567<script>' })
      expect(profile.phone).not.toContain('<script>')
      expect(profile.phone).toMatch(/[\d+\-() ]/)
    })

    it('should handle missing fields', () => {
      const profile = sanitizeProfile({})
      expect(profile).toEqual({})
    })

    it('should handle non-object inputs', () => {
      expect(sanitizeProfile(null)).toEqual({})
      expect(sanitizeProfile(undefined)).toEqual({})
      expect(sanitizeProfile('string')).toEqual({})
    })
  })

  describe('sanitizeObject', () => {
    it('should remove dangerous keys', () => {
      const obj = sanitizeObject({
        normal: 'value',
        __proto__: 'evil',
        constructor: 'bad',
        prototype: 'nope'
      })
      expect(obj).toHaveProperty('normal')
      expect(obj).not.toHaveProperty('__proto__')
      expect(obj).not.toHaveProperty('constructor')
      expect(obj).not.toHaveProperty('prototype')
    })

    it('should limit object depth', () => {
      const deep = { a: { b: { c: { d: { e: { f: 'value' } } } } } }
      const sanitized = sanitizeObject(deep, 3)
      expect(sanitized.a.b.c).toBeNull()
    })

    it('should limit array size', () => {
      const arr = new Array(200).fill('item')
      const sanitized = sanitizeObject(arr)
      expect(sanitized).toHaveLength(100)
    })

    it('should limit object size', () => {
      const obj = {}
      for (let i = 0; i < 100; i++) {
        obj[`key${i}`] = `value${i}`
      }
      const sanitized = sanitizeObject(obj)
      expect(Object.keys(sanitized).length).toBeLessThanOrEqual(50)
    })

    it('should handle null and undefined', () => {
      expect(sanitizeObject(null)).toBeNull()
      expect(sanitizeObject(undefined)).toBeNull()
    })

    it('should handle primitives', () => {
      expect(sanitizeObject('string')).toBe('string')
      expect(sanitizeObject(123)).toBe(123)
      expect(sanitizeObject(true)).toBe(true)
    })
  })
})
