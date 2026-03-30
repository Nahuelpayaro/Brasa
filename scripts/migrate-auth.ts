/**
 * Migration script: Supabase Auth → Better Auth
 * 
 * This script migrates users from auth.users to the Better Auth tables.
 * 
 * Usage:
 *   npx tsx scripts/migrate-auth.ts
 */

import { Pool } from 'pg'
import { auth } from '../lib/auth/instance'

const DATABASE_URL = process.env.DATABASE_URL || ''

if (!DATABASE_URL) {
  console.error('DATABASE_URL environment variable is required')
  process.exit(1)
}

const db = new Pool({
  connectionString: DATABASE_URL,
})

async function migrateUsers() {
  console.log('🚀 Starting user migration from Supabase Auth to Better Auth\n')

  try {
    // Get users from auth.users
    const result = await db.query(`
      SELECT 
        u.id,
        u.email,
        u.encrypted_password as password,
        u.raw_user_meta_data as user_metadata,
        u.raw_app_meta_data as app_metadata,
        u.email_confirmed_at,
        u.created_at,
        u.updated_at,
        COALESCE(
          json_agg(
            i.* ORDER BY i.id
          ) FILTER (WHERE i.id IS NOT NULL),
          '[]'::json
        ) as identities
      FROM auth.users u
      LEFT JOIN auth.identities i ON u.id = i.user_id
      GROUP BY u.id
    `)

    const users = result.rows
    console.log(`Found ${users.length} users in auth.users\n`)

    let successCount = 0
    let skipCount = 0
    let errorCount = 0

    for (const user of users) {
      try {
        // Skip deleted users or users without email
        if (!user.email) {
          console.log(`⏭️  Skipping user ${user.id}: no email`)
          skipCount++
          continue
        }

        // Extract name from metadata
        const name =
          user.user_metadata?.name ||
          user.user_metadata?.full_name ||
          user.user_metadata?.username ||
          user.identities?.[0]?.identity_data?.name ||
          user.email.split('@')[0]

        // Extract image from metadata
        const image =
          user.user_metadata?.avatar_url ||
          user.user_metadata?.picture ||
          user.identities?.[0]?.identity_data?.avatar_url

        // Insert user into Better Auth users table
        await db.query(
          `
          INSERT INTO "user" (
            id, email, name, email_verified, image, 
            created_at, updated_at, 
            "userMetadata", "appMetadata"
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          ON CONFLICT (id) DO NOTHING
        `,
          [
            user.id,
            user.email,
            name || user.email.split('@')[0],
            !!user.email_confirmed_at,
            image || null,
            user.created_at || new Date().toISOString(),
            user.updated_at || new Date().toISOString(),
            user.user_metadata ? JSON.stringify(user.user_metadata) : null,
            user.app_metadata ? JSON.stringify(user.app_metadata) : null,
          ]
        )

        // Find email identity (password-based account)
        const emailIdentity = user.identities?.find(
          (i: any) => i.provider === 'email'
        )

        if (emailIdentity && user.password) {
          // Insert account with password
          await db.query(
            `
            INSERT INTO "account" (
              id, "userId", "providerId", "accountId", 
              password, created_at, updated_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (id) DO NOTHING
          `,
            [
              crypto.randomUUID(),
              user.id,
              'credential',
              user.id,
              user.password, // Already bcrypt hashed by Supabase
              user.created_at || new Date().toISOString(),
              user.updated_at || new Date().toISOString(),
            ]
          )
        }

        console.log(`✅ Migrated user: ${user.email}`)
        successCount++
      } catch (error: any) {
        console.error(`❌ Error migrating user ${user.id}:`, error.message)
        errorCount++
      }
    }

    console.log('\n📊 Migration Summary:')
    console.log(`   ✅ Success: ${successCount}`)
    console.log(`   ⏭️  Skipped: ${skipCount}`)
    console.log(`   ❌ Errors: ${errorCount}`)

    if (errorCount === 0) {
      console.log('\n🎉 Migration completed successfully!')
    } else {
      console.log('\n⚠️  Migration completed with errors')
      process.exit(1)
    }
  } catch (error: any) {
    console.error('Migration failed:', error)
    process.exit(1)
  } finally {
    await db.end()
  }
}

migrateUsers()
