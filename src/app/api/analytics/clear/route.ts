import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

async function clearByBrand(brandRaw: unknown) {
  const brand = typeof brandRaw === 'string' && brandRaw.trim() ? decodeURIComponent(brandRaw) : 'Nike'

  if (!brand || brand.toLowerCase() === 'all') {
    throw new Error('Refusing to clear for brand=All. Specify a brand.')
  }

  // Remove any stray analytics rows that claim this brand
  const analytics = await prisma.analytics.deleteMany({ where: { brand } })
  // Remove transcripts for this brand (cascades analytics via relation)
  const transcripts = await prisma.transcript.deleteMany({ where: { brand } })

  return { brand, deleted: { analytics: analytics.count, transcripts: transcripts.count } }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as { brand?: string }
    const result = await clearByBrand(body.brand)
    return NextResponse.json(result)
  } catch (error: unknown) {
    const msg = typeof error === 'object' && error && 'message' in error ? (error as any).message : String(error)
    return NextResponse.json({ error: msg }, { status: 400 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const brand = searchParams.get('brand') || undefined
    const result = await clearByBrand(brand)
    return NextResponse.json(result)
  } catch (error: unknown) {
    const msg = typeof error === 'object' && error && 'message' in error ? (error as any).message : String(error)
    return NextResponse.json({ error: msg }, { status: 400 })
  }
}

