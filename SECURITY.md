# Security Documentation

This document outlines the security measures implemented in the rehab platform.

## Security Enhancements Overview

### Authentication & Session Security

#### Password Security
- **Strong Password Policy**: Minimum 12 characters with uppercase, lowercase, numbers, and special characters
- **Personal Information Check**: Passwords cannot contain email address or user name parts
- **Common Pattern Detection**: Rejects common password patterns (password, 12345, qwerty, etc.)
- **Bcrypt Hashing**: Passwords hashed with bcrypt using 12 rounds (increased from 10)

#### Session Management
- **Session Regeneration**: Session IDs regenerated after login and registration to prevent session fixation attacks
- **Secure Cookies**:
  - `httpOnly`: true (prevents XSS access)
  - `secure`: true in production (HTTPS only)
  - `sameSite`: 'strict' in production, 'lax' in dev
  - 7-day expiration with rolling sessions
- **Redis Support**: Optional Redis backing for distributed session storage

### Input Validation & Sanitization

#### Sanitization Utilities (`server/utils/sanitize.js`)
- **String Sanitization**: Removes null bytes, control characters, and HTML tags
- **Email Sanitization**: Normalizes and validates email addresses
- **Profile Sanitization**: Sanitizes user profile data (name, bio, phone, company)
- **Object Sanitization**: Prevents prototype pollution by removing dangerous keys (`__proto__`, `constructor`, `prototype`)
- **Length Limits**: Enforces maximum lengths to prevent DoS attacks

### Token Security

#### Timing Attack Prevention
- **Timing-Safe Comparison**: Uses `crypto.timingSafeEqual()` for token comparison
- Prevents timing attacks on password reset and email verification tokens
- All token comparisons use constant-time algorithms

#### Token Generation
- **Cryptographically Random**: Uses `crypto.randomBytes(32)` for token generation
- **SHA-256 Hashing**: Tokens hashed before storage
- **Expiration**:
  - Email verification: 24 hours
  - Password reset: 30 minutes

### Rate Limiting

Multiple rate limiters protect against brute force attacks:

1. **Global API Rate Limit**: 1000 requests per 15 minutes (configurable via `API_RATE_LIMIT_MAX`)
2. **Login Rate Limit**: 5 attempts per 15 minutes per IP
3. **Password Reset Rate Limit**: 3 requests per 15 minutes per IP
4. **Email Verification Rate Limit**: 3 requests per 15 minutes per IP

### Security Headers (Helmet.js)

Production security headers:
- **Content Security Policy (CSP)**: Restricts resource loading sources
- **HTTP Strict Transport Security (HSTS)**: Forces HTTPS for 1 year
- **X-Content-Type-Options**: Prevents MIME sniffing
- **X-Frame-Options**: Prevents clickjacking (deny)
- **X-XSS-Protection**: Enables browser XSS protection
- **Referrer-Policy**: Controls referrer information leakage

### CSRF Protection

- **CSRF Tokens**: Required for all mutating operations (POST, PUT, DELETE, PATCH)
- **Token Rotation**: Automatic token refresh on invalid token error
- **Signed Cookies**: CSRF tokens stored in signed, httpOnly cookies
- **Client Retry**: Automatic retry on CSRF token expiration

### Audit Logging

Comprehensive security event logging (`server/utils/auditLog.js`):

**Events Logged:**
- Authentication: login success/failure, logout, session expiration
- Account: creation, deletion, email verification
- Password: changes, reset requests, reset completion
- Security: CSRF violations, rate limit exceeded, invalid/expired tokens
- Profile: updates to user information
- Subscription: plan changes

**Log Features:**
- Timestamped entries with IP address and user agent
- Automatic log rotation at 10MB
- Keeps last 5 rotated logs
- Critical events also logged to console

### File Locking

Prevents race conditions in file-based storage (`server/utils/fileLock.js`):
- Exclusive lock files prevent concurrent writes
- Automatic stale lock cleanup (10-second timeout)
- Retry mechanism with exponential backoff
- Used for all user data writes

### Data Protection

1. **Email Normalization**: All emails lowercased and trimmed
2. **Input Length Limits**: Maximum lengths enforced on all user inputs
3. **JSON Depth Limiting**: Prevents deeply nested object attacks
4. **Array Size Limiting**: Caps array sizes to prevent memory exhaustion

## Security Best Practices for Development

### Environment Variables

Required security environment variables:
```bash
SESSION_SECRET=<strong-random-string>  # Required
COOKIE_SECRET=<strong-random-string>   # Optional, defaults to SESSION_SECRET
REDIS_URL=<redis-connection-string>    # Recommended for production
```

### Testing

Run security tests:
```bash
npm test -- server/utils/passwordPolicy.test.js
npm test -- server/utils/sanitize.test.js
npm test -- server/utils/tokenService.test.js
```

### Deployment Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Configure strong `SESSION_SECRET` (32+ random characters)
- [ ] Set up Redis for session storage
- [ ] Configure HTTPS/TLS
- [ ] Review rate limit values for your traffic
- [ ] Enable audit log monitoring
- [ ] Set up CSP headers appropriately for your domain
- [ ] Test all authentication flows in production environment

## Known Limitations

1. **File-Based Storage**: Current implementation uses JSON files. Migration to proper database (PostgreSQL/MySQL) planned for production.
2. **No Account Lockout**: While rate limiting prevents brute force, there's no permanent account lockout mechanism.
3. **No 2FA**: Two-factor authentication not yet implemented.
4. **No Password History**: Users can reuse old passwords.
5. **Email Sending**: Email verification and password reset currently log tokens in dev mode. Production email integration needed.

## Vulnerability Reporting

If you discover a security vulnerability, please email security@rehab.io (do not open a public issue).

## Security Updates

- **2025-01-13**: Comprehensive security hardening implemented
  - Enhanced password policy (12+ chars with complexity requirements)
  - Timing-safe token comparison
  - Session regeneration on login/registration
  - Input sanitization for XSS prevention
  - Audit logging for security events
  - File locking for race condition prevention
  - Enhanced Helmet security headers
  - Rate limiting on sensitive endpoints
  - Bcrypt rounds increased to 12

## Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
