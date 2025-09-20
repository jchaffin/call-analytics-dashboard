import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { TranscriptData } from '@/components/UploadTranscript'

export const dynamic = 'force-dynamic'
export const maxDuration = 120 // Allow up to 2 minutes for model comparison

// FastAPI backend URL
const FASTAPI_URL = process.env.FASTAPI_URL || 'http://localhost:8000'

// Call FastAPI backend for analysis with specific model
async function analyzeWithModel(data: TranscriptData & { provider: string; model: string }) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 60000) // 60 second timeout

  try {
    // Extract provider and model, then remove them from the data
    const { provider, model, ...transcriptData } = data

    const response = await fetch(`${FASTAPI_URL}/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'QA-Dashboard/Model-Comparison/1.0',
        // Pass provider and model in headers for the backend to use
        'X-Provider-Override': provider,
        'X-Model-Override': model,
      },
      body: JSON.stringify(transcriptData),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Backend error: ${response.status} ${response.statusText} - ${errorText}`)
    }

    const result = await response.json()
    return result
  } catch (error) {
    clearTimeout(timeoutId)
    throw error
  }
}

export async function POST(request: NextRequest) {
  try {
    const data: TranscriptData & { provider: string; model: string } = await request.json()

    // Validate required fields
    if (!data.call_id || !data.turns || !Array.isArray(data.turns)) {
      return NextResponse.json(
        { error: "Invalid transcript format. Missing call_id, turns, provider, or model." },
        { status: 400 }
      )
    }

    if (!data.provider || !data.model) {
      return NextResponse.json(
        { error: "Missing provider or model specification." },
        { status: 400 }
      )
    }

    // Analyze the transcript with the specified model - NO FALLBACK ALLOWED
    const analysis = await analyzeWithModel(data)

    // Return just the analysis results without storing in database
    return NextResponse.json(analysis)
  } catch (error: unknown) {
    console.error("Model comparison error:", error)
    const detail = (error && typeof error === 'object' && 'message' in error) ? (error as any).message : String(error)
    return NextResponse.json({
      error: "Failed to run model comparison",
      detail
    }, { status: 500 })
  }
}
