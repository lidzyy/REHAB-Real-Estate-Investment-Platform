import prisma from './prisma.js'
import { priceFor } from './planService.js'

/**
 * User Service - Prisma-based user management
 * Replaces userStore.js with database persistence
 */

// Helper to normalize subscription from JSON field
function normaliseSubscription(sub, fallbackPlanId = 'starter', fallbackBilling = 'monthly', createdAt) {
  if (!sub || typeof sub !== 'object') {
    const { amount, currency } = priceFor(fallbackPlanId, fallbackBilling)
    return {
      planId: fallbackPlanId,
      billing: fallbackBilling,
      amount: fallbackPlanId === 'agencias' ? null : amount,
      currency,
      startedAt: createdAt ?? Date.now(),
      status: 'active'
    }
  }

  const planId = sub.planId ?? fallbackPlanId
  const billing = sub.billing ?? fallbackBilling
  const { amount: baseAmount, currency } = priceFor(planId, billing)
  const amount = typeof sub.amount === 'number' ? sub.amount : baseAmount
  const startedAt = sub.startedAt ?? createdAt ?? Date.now()

  let cancelAt = sub.cancelAt ?? null
  if (cancelAt !== null && cancelAt !== undefined) {
    if (typeof cancelAt === 'string') {
      const parsed = Date.parse(cancelAt)
      cancelAt = Number.isFinite(parsed) ? parsed : null
    } else if (typeof cancelAt !== 'number') {
      cancelAt = null
    }
  }

  const normalised = {
    planId,
    billing,
    amount: planId === 'agencias' ? null : amount,
    currency,
    startedAt
  }

  if (typeof cancelAt === 'number') {
    normalised.cancelAt = cancelAt
    normalised.status = cancelAt > Date.now() ? 'cancel_pending' : 'cancelled'
  } else if (sub.status) {
    normalised.status = sub.status
  } else {
    normalised.status = 'active'
  }

  return normalised
}

// Purge cancelled users (soft delete - sets status)
export async function purgeCancelledUsers() {
  const now = Date.now()

  // Find users with expired subscriptions
  const expiredUsers = await prisma.user.findMany({
    where: {
      subscription: {
        path: ['cancelAt'],
        lt: now
      }
    }
  })

  if (expiredUsers.length > 0) {
    // Delete expired users
    const emails = expiredUsers.map(u => u.email)
    await prisma.user.deleteMany({
      where: { email: { in: emails } }
    })
    console.log(`[subscription] ${expiredUsers.length} conta(s) removida(s) após cancelamento efectivo.`)
  }

  // Update cancel_pending status for users with future cancelAt
  await prisma.$executeRaw`
    UPDATE users
    SET subscription = jsonb_set(subscription, '{status}', '"cancel_pending"')
    WHERE (subscription->>'cancelAt')::bigint > ${now}
    AND subscription->>'status' != 'cancel_pending'
  `
}

// Get user by email
export async function getUserByEmail(email) {
  const normalizedEmail = email.trim().toLowerCase()
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail }
  })

  if (!user) return null

  // Normalize JSON fields
  return {
    ...user,
    subscription: normaliseSubscription(
      user.subscription,
      user.subscription?.planId,
      user.subscription?.billing,
      user.createdAt.getTime()
    )
  }
}

// Get all users (for admin/migration purposes)
export async function getAllUsers() {
  const users = await prisma.user.findMany()

  return users.map(user => ({
    ...user,
    subscription: normaliseSubscription(
      user.subscription,
      user.subscription?.planId,
      user.subscription?.billing,
      user.createdAt.getTime()
    )
  }))
}

// Create new user
export async function createUser(userData) {
  const normalizedEmail = userData.email.trim().toLowerCase()

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      passwordHash: userData.passwordHash,
      profile: userData.profile || null,
      subscription: userData.subscription || {
        planId: 'starter',
        billing: 'monthly',
        ...priceFor('starter', 'monthly'),
        startedAt: Date.now(),
        status: 'active'
      },
      verification: userData.verification || {
        tokenHash: null,
        requestedAt: null,
        expiresAt: null,
        verifiedAt: null
      },
      passwordReset: userData.passwordReset || null
    }
  })

  return user
}

// Update user
export async function updateUser(email, updates) {
  const normalizedEmail = email.trim().toLowerCase()

  const user = await prisma.user.update({
    where: { email: normalizedEmail },
    data: updates
  })

  return user
}

// Delete user
export async function deleteUser(email) {
  const normalizedEmail = email.trim().toLowerCase()

  await prisma.user.delete({
    where: { email: normalizedEmail }
  })
}

// Update user profile
export async function updateUserProfile(email, profileData) {
  const user = await getUserByEmail(email)
  if (!user) throw new Error('User not found')

  const updatedProfile = {
    ...(user.profile || {}),
    ...profileData
  }

  return updateUser(email, { profile: updatedProfile })
}

// Update user subscription
export async function updateUserSubscription(email, subscriptionData) {
  const user = await getUserByEmail(email)
  if (!user) throw new Error('User not found')

  const updatedSubscription = {
    ...(user.subscription || {}),
    ...subscriptionData
  }

  return updateUser(email, { subscription: updatedSubscription })
}

// Update user verification
export async function updateUserVerification(email, verificationData) {
  const user = await getUserByEmail(email)
  if (!user) throw new Error('User not found')

  const updatedVerification = {
    ...(user.verification || {}),
    ...verificationData
  }

  return updateUser(email, { verification: updatedVerification })
}

// Update password reset
export async function updateUserPasswordReset(email, passwordResetData) {
  return updateUser(email, { passwordReset: passwordResetData })
}

// Serialize user for API response (remove sensitive data)
export function serializeUser(user) {
  return {
    email: user.email,
    profile: user.profile,
    subscription: normaliseSubscription(
      user.subscription,
      user.subscription?.planId,
      user.subscription?.billing,
      user.createdAt?.getTime?.() || Date.now()
    )
  }
}

// Check if email is verified
export function isEmailVerified(user) {
  // Email verification removed - all users are considered verified
  return true
}

// Compatibility layer for old userStore API
export async function readUsers() {
  await purgeCancelledUsers()
  const users = await getAllUsers()

  // Return in old format for compatibility
  const usersMap = {}
  users.forEach(user => {
    usersMap[user.email] = user
  })

  return { users: usersMap }
}

export async function writeUsers(db) {
  // Batch update/create users
  const promises = Object.values(db.users).map(async (userData) => {
    try {
      const existing = await getUserByEmail(userData.email)
      if (existing) {
        return updateUser(userData.email, {
          passwordHash: userData.passwordHash,
          profile: userData.profile,
          subscription: userData.subscription,
          verification: userData.verification,
          passwordReset: userData.passwordReset
        })
      } else {
        return createUser(userData)
      }
    } catch (error) {
      console.error(`Error saving user ${userData.email}:`, error)
      return null
    }
  })

  await Promise.all(promises)
}
