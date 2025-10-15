const MIN_LENGTH = 12
const MAX_LENGTH = 128

export const PASSWORD_POLICY_MESSAGE =
  'A password deve ter pelo menos 12 caracteres, incluindo letras maiúsculas, minúsculas, números e caracteres especiais.'

/**
 * Validates password strength according to security best practices
 * Requirements:
 * - 12-128 characters
 * - At least one lowercase letter
 * - At least one uppercase letter
 * - At least one digit
 * - At least one special character
 * - No common patterns
 */
export function isStrongPassword(value) {
  if (typeof value !== 'string') return false

  // Length checks
  if (value.length < MIN_LENGTH || value.length > MAX_LENGTH) return false

  // Character type requirements
  if (!/[a-z]/.test(value)) return false // lowercase
  if (!/[A-Z]/.test(value)) return false // uppercase
  if (!/\d/.test(value)) return false // digit
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(value)) return false // special char

  // Common pattern checks
  const commonPatterns = [
    /^(.)\1+$/, // All same character
    /^(12345|password|qwerty|admin|letmein)/i, // Common passwords
    /^(.{1,3})\1{3,}/ // Repeated short patterns
  ]

  for (const pattern of commonPatterns) {
    if (pattern.test(value)) return false
  }

  return true
}

/**
 * Check if password contains user's email or name
 * @param {string} password - Password to check
 * @param {string} email - User's email
 * @param {string} name - User's name (optional)
 * @returns {boolean} True if password contains personal info
 */
export function containsPersonalInfo(password, email, name = '') {
  if (!password || !email) return false

  const lowerPass = password.toLowerCase()
  const emailParts = email.toLowerCase().split('@')
  const username = emailParts[0]
  const domain = emailParts[1]?.split('.')[0] || ''

  // Check if password contains significant parts of email
  if (username.length >= 4 && lowerPass.includes(username)) return true
  if (domain.length >= 4 && lowerPass.includes(domain)) return true

  // Check if password contains name
  if (name && name.length >= 4) {
    const lowerName = name.toLowerCase()
    if (lowerPass.includes(lowerName)) return true
  }

  return false
}
