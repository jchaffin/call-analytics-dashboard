import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

const FASTAPI_URL = process.env.FASTAPI_URL || 'http://localhost:8000'
const ANALYZE_TIMEOUT_MS = Number(process.env.ANALYZE_TIMEOUT_MS || '60000')

async function callFastApiAnalyze(payload: any) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), ANALYZE_TIMEOUT_MS)
  const resp = await fetch(`${FASTAPI_URL}/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'QA-Dashboard/1.0',
    },
    body: JSON.stringify(payload),
    signal: controller.signal,
  })
  clearTimeout(timeoutId)
  if (!resp.ok) {
    const text = await resp.text()
    throw new Error(`FastAPI analyze failed: ${resp.status} ${resp.statusText} - ${text}`)
  }
  return resp.json()
}

function normalizeSpeaker(val: any): 'AGENT' | 'CUSTOMER' | 'SYSTEM' {
  const v = (typeof val === 'string' ? val : '').trim().toLowerCase()
  if (!v) return 'SYSTEM'
  if (
    v === 'agent' ||
    v === 'ai' ||
    v === 'assistant' ||
    v === 'bot' ||
    v === 'ai agent' ||
    v.includes('agent') ||
    v.includes('assistant') ||
    v.includes('bot')
  )
    return 'AGENT'
  if (
    v === 'customer' ||
    v === 'user' ||
    v === 'caller' ||
    v === 'client' ||
    v === 'shopper' ||
    v === 'buyer' ||
    v.includes('customer') ||
    v.includes('caller') ||
    v.includes('user')
  )
    return 'CUSTOMER'
  if (v === 'system' || v.includes('system')) return 'SYSTEM'
  return 'SYSTEM'
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as { brand?: string; force?: boolean; limit?: number }
    const brand = body.brand || 'Nike'
    const force = Boolean(body.force)
    const limit = typeof body.limit === 'number' ? Math.max(1, Math.min(1000, body.limit)) : undefined

    const transcripts = await prisma.transcript.findMany({
      where: brand === 'All' ? {} : { brand },
      orderBy: { id: 'asc' },
      take: limit,
    })

    const results: Array<{ call_id: string; status: 'ok' | 'skipped' | 'error'; message?: string }> = []

    // Process transcripts in parallel batches of 3 to speed up analysis
    const batchSize = 3;
    const batches = [];
    for (let i = 0; i < transcripts.length; i += batchSize) {
      batches.push(transcripts.slice(i, i + batchSize));
    }

    for (const batch of batches) {
      const batchPromises = batch.map(async (t) => {
        // Skip if analytics already exist unless force
        if (!force) {
          const existing = await prisma.analytics.count({ where: { transcriptId: t.id } })
          if (existing > 0) {
            return { call_id: t.callId, status: 'skipped' as const, message: 'already analyzed' }
          }
        }

        let metadata: any = {}
        try {
          const parsed = JSON.parse(t.content)
          metadata = parsed?.metadata || {}
        } catch {}

        const turnsNorm = ((t.turns as any[]) || []).map((turn: any, idx: number) => ({
          idx: turn?.idx ?? idx,
          speaker: normalizeSpeaker(turn?.speaker),
          text: turn?.text ?? String(turn ?? ''),
          timestamp_ms: turn?.timestamp_ms ?? null,
        }))

        const analyzePayload = {
          call_id: t.callId,
          transcript_text: t.content || JSON.stringify({ turns: turnsNorm }),
          turns: turnsNorm,
          metadata,
          brand: t.brand || metadata?.brand || 'Unknown',
        }

        try {
          const analysis = await callFastApiAnalyze(analyzePayload)

        await prisma.analytics.upsert({
          where: {
            transcriptId_provider_model: {
              transcriptId: t.id,
              provider: analysis.provider_info.provider,
              model: analysis.provider_info.model,
            },
          },
          update: {
            callId: analysis.call_id,
            transcriptId: t.id,
            brand: t.brand || 'Unknown',
            automationType: analysis.classification.automation_type,
            resolutionStatus: analysis.classification.resolution_status,
            intent: analysis.classification.intent,
            escalateReason: analysis.classification.escalate_reason,
            categories: analysis.categories,
            understanding: analysis.qa_scores.understanding,
            resolution: analysis.qa_scores.resolution,
            policyAdherence: analysis.qa_scores.policy_adherence,
            escalationQuality: analysis.qa_scores.escalation_quality,
            empathy: analysis.qa_scores.empathy,
            guidanceProvided: analysis.qa_scores.guidance_provided,
            metrics: analysis.metrics,
            summaryShort: analysis.summary_short,
            summaryBetter: analysis.summary_better ?? null,
            reason: analysis.reason ?? null,
            summaryDetailed: analysis.summary_detailed,
            nextActions: analysis.next_actions,
            citations: analysis.citations,
            redFlags: analysis.red_flags,
            sanitizedTurns: analysis.sanitized_turns,
            provider: analysis.provider_info.provider,
            model: analysis.provider_info.model,
            runtimeMs: analysis.provider_info.runtime_ms,
            inputTokens: analysis.provider_info.input_tokens,
            outputTokens: analysis.provider_info.output_tokens,
            costUsd: analysis.provider_info.cost_usd,
          },
          create: {
            callId: analysis.call_id,
            transcriptId: t.id,
            brand: t.brand || 'Unknown',
            automationType: analysis.classification.automation_type,
            resolutionStatus: analysis.classification.resolution_status,
            intent: analysis.classification.intent,
            escalateReason: analysis.classification.escalate_reason,
            categories: analysis.categories,
            understanding: analysis.qa_scores.understanding,
            resolution: analysis.qa_scores.resolution,
            policyAdherence: analysis.qa_scores.policy_adherence,
            escalationQuality: analysis.qa_scores.escalation_quality,
            empathy: analysis.qa_scores.empathy,
            guidanceProvided: analysis.qa_scores.guidance_provided,
            metrics: analysis.metrics,
            summaryShort: analysis.summary_short,
            summaryBetter: analysis.summary_better ?? null,
            reason: analysis.reason ?? null,
            summaryDetailed: analysis.summary_detailed,
            nextActions: analysis.next_actions,
            citations: analysis.citations,
            redFlags: analysis.red_flags,
            sanitizedTurns: analysis.sanitized_turns,
            provider: analysis.provider_info.provider,
            model: analysis.provider_info.model,
            runtimeMs: analysis.provider_info.runtime_ms,
            inputTokens: analysis.provider_info.input_tokens,
            outputTokens: analysis.provider_info.output_tokens,
            costUsd: analysis.provider_info.cost_usd,
          },
        })

        return { call_id: t.callId, status: 'ok' as const }
      } catch (e: unknown) {
        const msg = typeof e === 'object' && e && 'message' in e ? (e as any).message : String(e)
        return { call_id: t.callId, status: 'error' as const, message: msg }
      }
    })

    // Wait for batch to complete and collect results
    const batchResults = await Promise.all(batchPromises)
    results.push(...batchResults)
  }

    const ok = results.filter(r => r.status === 'ok').length
    const skipped = results.filter(r => r.status === 'skipped').length
    const errors = results.filter(r => r.status === 'error')

    return NextResponse.json({ brand, ok, skipped, errors, results })
  } catch (error: unknown) {
    const msg = typeof error === 'object' && error && 'message' in error ? (error as any).message : String(error)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}


