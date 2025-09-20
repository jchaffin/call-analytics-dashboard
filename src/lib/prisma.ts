import { PrismaClient } from "@prisma/client"

// Always create a fresh client - no global caching
export const prisma = new PrismaClient({
  log: ['error', 'warn'],
})