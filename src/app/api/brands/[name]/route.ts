import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await params
    const decoded = decodeURIComponent(name)
    const brand = await prisma.brand.findUnique({ where: { name: decoded } })
    if (!brand) {
      return NextResponse.json({ error: 'Brand not found' }, { status: 404 })
    }
    return NextResponse.json(brand)
  } catch (e) {
    return NextResponse.json({ error: 'Failed to fetch brand' }, { status: 500 })
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await params
    const originalName = decodeURIComponent(name)
    const body = await req.json()

    const { name: newName, logo, description } = body

    // Validate required fields
    if (!newName || !newName.trim()) {
      return NextResponse.json({ error: 'Brand name is required' }, { status: 400 })
    }

    // Check if brand exists
    const existingBrand = await prisma.brand.findUnique({ where: { name: originalName } })
    if (!existingBrand) {
      return NextResponse.json({ error: 'Brand not found' }, { status: 404 })
    }

    // Check if new name conflicts with another brand (only if name changed)
    if (newName !== originalName) {
      const nameConflict = await prisma.brand.findUnique({ where: { name: newName } })
      if (nameConflict) {
        return NextResponse.json({ error: 'A brand with this name already exists' }, { status: 409 })
      }
    }

    // Update the brand
    const updatedBrand = await prisma.brand.update({
      where: { name: originalName },
      data: {
        name: newName,
        logo: logo || existingBrand.logo,
        description: description !== undefined ? description : existingBrand.description,
        updatedAt: new Date()
      }
    })

    return NextResponse.json(updatedBrand)
  } catch (e) {
    console.error('Error updating brand:', e)
    return NextResponse.json({ error: 'Failed to update brand' }, { status: 500 })
  }
}


