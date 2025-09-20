import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // allow up to 60s on Vercel

// FastAPI backend URL
const FASTAPI_URL = process.env.FASTAPI_URL || 'http://localhost:8000';

const ANALYZE_TIMEOUT_MS = Number(process.env.ANALYZE_TIMEOUT_MS || '60000');


async function callFastApiAnalyze(payload: any) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), ANALYZE_TIMEOUT_MS);
  const resp = await fetch(`${FASTAPI_URL}/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'QA-Dashboard/1.0',
    },
    body: JSON.stringify(payload),
    signal: controller.signal,
  });
  clearTimeout(timeoutId);
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`FastAPI analyze failed: ${resp.status} ${resp.statusText} - ${text}`);
  }
  return resp.json();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Pure proxy to FastAPI backend - no processing
    const analysis = await callFastApiAnalyze(body);
    return NextResponse.json(analysis);
  } catch (error: unknown) {
    console.error('Analyze error:', error);
    return NextResponse.json({ error: 'Failed to analyze transcript' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const callId = body.callId;

    if (!callId) {
      return NextResponse.json({ error: 'callId required in request body' }, { status: 400 });
    }

    // Delete analytics records by callId
    await prisma.analytics.deleteMany({
      where: { callId },
    });

    // Find and delete transcript
    const transcript = await prisma.transcript.findFirst({
      where: { callId },
    });

    if (transcript) {
      await prisma.transcript.delete({
        where: { id: transcript.id },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error('Delete error:', error);
    return NextResponse.json({ error: 'Failed to delete call' }, { status: 500 });
  } finally {
    // Do not disconnect Prisma in serverless route; reuse client
  }
}
