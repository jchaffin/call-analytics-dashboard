#!/usr/bin/env tsx

import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'

const prisma = new PrismaClient()

async function seedBrands() {
  const initialBrands = [
    {
      name: 'Nike',
      logo: '/logos/nike.svg',
      description: 'Sportswear & Athletic Footwear',
      isActive: true,
    },
  ]

  for (const brand of initialBrands) {
    await prisma.brand.upsert({
      where: { name: brand.name },
      update: brand,
      create: brand,
    })
  }
}

async function seedDemoUser() {
  // Create admin user
  const adminUser = {
    email: 'admin@demo.com',
    name: 'Admin',
    emailVerified: new Date(),
  }

  await prisma.user.upsert({
    where: { email: adminUser.email },
    update: adminUser,
    create: adminUser,
  })
  
  console.log(`Admin user created: ${adminUser.email} / password: admin`)
}

async function seedTranscriptsNike() {
  const dataDir = path.join(process.cwd(), '../data')
  const jsonlPath = path.join(dataDir, 'nike_calls.jsonl')

  if (!fs.existsSync(jsonlPath)) {
    console.log('nike_calls.jsonl not found; skipping transcript seed')
    return
  }

  console.log('Seeding transcripts from nike_calls.jsonl')
  const content = fs.readFileSync(jsonlPath, 'utf-8')
  const lines = content.split('\n').filter((l) => l.trim())

  let created = 0
  for (const line of lines) {
    try {
      const record = JSON.parse(line)
      if (!record.call_id || !record.turns) continue

      await prisma.transcript.upsert({
        where: { callId: record.call_id },
        update: {
          content: JSON.stringify(record),
          turns: record.turns,
          filename: 'nike_calls.jsonl',
          brand: 'Nike',
        },
        create: {
          callId: record.call_id,
          content: JSON.stringify(record),
          turns: record.turns,
          filename: 'nike_calls.jsonl',
          brand: 'Nike',
        },
      })
      created += 1
    } catch (e) {
      // skip bad lines
    }
  }
  console.log(`✅ Seeded/updated ${created} Nike transcripts`)
}

async function main() {
  console.log('🌱 Seeding database...')
  await seedBrands()
  await seedDemoUser()
  await seedTranscriptsNike()

  const [brandCount, userCount] = await Promise.all([
    prisma.brand.count(),
    prisma.user.count(),
  ])

  console.log('📊 Seeding Summary:')
  console.log(`   Brands: ${brandCount}`)
  console.log(`   Users: ${userCount}`)
  console.log('✅ Seed complete')
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })


