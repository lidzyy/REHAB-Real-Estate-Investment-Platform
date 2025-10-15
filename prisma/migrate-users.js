import { PrismaClient } from '../generated/prisma/index.js'
import { promises as fs } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const prisma = new PrismaClient()

async function migrateUsers() {
  console.log('🔄 Starting user migration from JSON to Prisma...')

  const usersFile = path.join(__dirname, '..', 'server', 'data', 'users.json')

  try {
    // Check if users.json exists
    try {
      await fs.access(usersFile)
    } catch {
      console.log('⚠️  No users.json file found. Skipping migration.')
      return
    }

    // Read existing users from JSON
    const rawData = await fs.readFile(usersFile, 'utf8')
    const data = JSON.parse(rawData)

    let users = []

    // Handle different JSON formats
    if (Array.isArray(data)) {
      users = data
    } else if (data.users && typeof data.users === 'object') {
      users = Object.values(data.users)
    } else {
      console.log('⚠️  Invalid JSON format. Expected array or {users: {...}}')
      return
    }

    if (users.length === 0) {
      console.log('ℹ️  No users to migrate.')
      return
    }

    console.log(`📊 Found ${users.length} user(s) to migrate`)

    let migrated = 0
    let skipped = 0
    let errors = 0

    for (const userData of users) {
      try {
        if (!userData.email) {
          console.log('⚠️  Skipping user without email')
          skipped++
          continue
        }

        const email = userData.email.trim().toLowerCase()

        // Check if user already exists in Prisma
        const existing = await prisma.user.findUnique({
          where: { email }
        })

        if (existing) {
          console.log(`⏭️  User ${email} already exists, skipping`)
          skipped++
          continue
        }

        // Migrate user
        await prisma.user.create({
          data: {
            email,
            passwordHash: userData.passwordHash,
            profile: userData.profile || null,
            subscription: userData.subscription || {
              planId: 'starter',
              billing: 'monthly',
              amount: 9.99,
              currency: 'EUR',
              startedAt: Date.now(),
              status: 'active'
            },
            verification: userData.verification || {
              tokenHash: null,
              requestedAt: null,
              expiresAt: null,
              verifiedAt: Date.now()
            },
            passwordReset: userData.passwordReset || null,
            createdAt: userData.createdAt ? new Date(userData.createdAt) : new Date()
          }
        })

        console.log(`✅ Migrated user: ${email}`)
        migrated++
      } catch (error) {
        console.error(`❌ Error migrating user ${userData.email}:`, error.message)
        errors++
      }
    }

    console.log('\n📈 Migration Summary:')
    console.log(`   ✅ Migrated: ${migrated}`)
    console.log(`   ⏭️  Skipped: ${skipped}`)
    console.log(`   ❌ Errors: ${errors}`)

    if (migrated > 0) {
      // Backup the original file
      const backupFile = usersFile + '.backup'
      await fs.copyFile(usersFile, backupFile)
      console.log(`\n💾 Original users.json backed up to: ${backupFile}`)
      console.log('\n⚠️  IMPORTANTE: O sistema agora usa Prisma.')
      console.log('   Podes eliminar server/data/users.json se tudo funcionar bem.')
    }

    console.log('\n🎉 Migration completed!')
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

migrateUsers()
