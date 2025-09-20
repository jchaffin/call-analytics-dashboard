import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const brands = await prisma.brand.findMany({
      where: {
        isActive: true
      },
      select: {
        id: true,
        name: true,
        logo: true,
        description: true,
      },
      orderBy: {
        name: 'asc'
      }
    });

    await prisma.$disconnect();
    return NextResponse.json(brands);
  } catch (error) {
    console.error('Failed to fetch brands:', error);
    await prisma.$disconnect();
    return NextResponse.json(
      { error: 'Failed to fetch brands' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, logo, description } = body;

    if (!name || !logo) {
      return NextResponse.json(
        { error: 'Name and logo are required' },
        { status: 400 }
      );
    }

    const brand = await prisma.brand.create({
      data: {
        name,
        logo,
        description,
      },
    });

    await prisma.$disconnect();
    return NextResponse.json(brand, { status: 201 });
  } catch (error) {
    console.error('Failed to create brand:', error);
    await prisma.$disconnect();
    return NextResponse.json(
      { error: 'Failed to create brand' },
      { status: 500 }
    );
  }
}
