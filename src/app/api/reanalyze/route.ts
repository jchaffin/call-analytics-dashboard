import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // allow up to 60s on Vercel
import { prisma } from '@/lib/prisma';

// FastAPI backend URL
const FASTAPI_URL = process.env.FASTAPI_URL || 'http://localhost:8000';

type ReanalyzeBody = {
  call_id: string;
  model?: string | null;
  provider_model?: string | null;
};

const ANALYZE_TIMEOUT_MS = Number(process.env.ANALYZE_TIMEOUT_MS || '60000');

function normalizeAnalysis(raw: any): any {
  const a: any = raw || {};
  // Provider info
  a.provider_info = a.provider_info || {};
  a.provider_info.provider = a.provider_info.provider || a.provider || 'unknown';
  a.provider_info.model = a.provider_info.model || a.model || 'unknown';

  // Classification defaults
  a.classification = a.classification || {};
  a.classification.automation_type = a.classification.automation_type || 'Escalated';
  a.classification.resolution_status = a.classification.resolution_status || 'Unsuccessful';
  a.classification.intent = a.classification.intent || 'Unknown';
  if (!('escalate_reason' in a.classification)) a.classification.escalate_reason = null;

  // QA scores
  a.qa_scores = a.qa_scores || {};
  a.qa_scores.understanding = a.qa_scores.understanding ?? 0.5;
  a.qa_scores.resolution = a.qa_scores.resolution ?? 0.5;
  a.qa_scores.policy_adherence = a.qa_scores.policy_adherence ?? 0.5;
  a.qa_scores.escalation_quality = a.qa_scores.escalation_quality ?? 0.5;
  a.qa_scores.empathy = a.qa_scores.empathy ?? 0.5;
  a.qa_scores.guidance_provided = a.qa_scores.guidance_provided ?? 0.5;

  // Metrics
  a.metrics = a.metrics || {};
  if (!('time_to_first_resolution_attempt_turn_idx' in a.metrics)) a.metrics.time_to_first_resolution_attempt_turn_idx = null;

  // Citations
  const citationsRaw: any = a.citations;
  a.citations = Array.isArray(citationsRaw)
    ? citationsRaw.map((c: any) => {
        if (c && typeof c === 'object') {
          const idxs = Array.isArray(c.turn_indices) ? c.turn_indices : [];
          return { type: c.type ?? c.source ?? 'reference', turn_indices: idxs, rationale: c.rationale ?? c.reason ?? '' };
        }
        return { type: 'reference', turn_indices: [], rationale: String(c) };
      })
    : [];

  // Red flags
  const redRaw: any = a.red_flags || a.redFlags;
  a.red_flags = Array.isArray(redRaw)
    ? redRaw.map((rf: any) => {
        if (rf && typeof rf === 'object') {
          return {
            category: rf.category ?? rf.type ?? rf.label ?? 'general',
            message: rf.message ?? rf.description ?? rf.detail ?? rf.reason ?? '',
            severity: rf.severity ?? 'medium',
          };
        }
        return { category: 'general', message: String(rf), severity: 'medium' };
      })
    : [];

  // Sanitized turns
  let st: any = a.sanitized_turns || a.sanitizedTurns || [];
  if (!Array.isArray(st)) st = [];
  const normSpeaker = (s: any) => {
    const v = typeof s === 'string' ? s.trim().toUpperCase() : '';
    if (v === 'AGENT' || v === 'CUSTOMER' || v === 'SYSTEM') return v;
    if (v.includes('ASSISTANT') || v.includes('BOT')) return 'AGENT';
    if (v.includes('USER') || v.includes('CALLER')) return 'CUSTOMER';
    if (v.includes('SYSTEM')) return 'SYSTEM';
    return 'SYSTEM';
  };
  a.sanitized_turns = st.map((t: any, i: number) => ({
    idx: (t && typeof t === 'object' && 'idx' in t) ? t.idx : i,
    speaker: normSpeaker(t?.speaker),
    text: (t && typeof t === 'object' && 'text' in t) ? String(t.text) : String(t ?? ''),
    timestamp_ms: (t && typeof t === 'object') ? (t.timestamp_ms ?? null) : null,
  }));

  // Arrays
  a.categories = Array.isArray(a.categories) ? a.categories : [];
  a.next_actions = Array.isArray(a.next_actions) ? a.next_actions : [];

  // Summaries
  a.summary_short = a.summary_short || 'Analysis completed';
  a.summary_detailed = a.summary_detailed || 'Analysis completed via provider';

  return a;
}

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
    const body = (await request.json()) as ReanalyzeBody;
    if (!body.call_id) {
      return NextResponse.json({ error: 'call_id required' }, { status: 400 });
    }

    // Try exact match, then common call id variants (call1 vs call-1)
    const candidates = new Set<string>([body.call_id]);
    if (body.call_id.includes('call-')) candidates.add(body.call_id.replace('call-', 'call'));
    if (body.call_id.includes('call')) candidates.add(body.call_id.replace('call', 'call-'));

    let transcript = await prisma.transcript.findFirst({
      where: { OR: Array.from(candidates).map((c) => ({ callId: c })) },
    });

    // If transcript is missing, attempt to reconstruct from analytics.sanitizedTurns
    if (!transcript) {
      const analytic = await prisma.analytics.findFirst({
        where: { OR: Array.from(candidates).map((c) => ({ callId: c })) },
      });
      const sanitizedTurns = (analytic?.sanitizedTurns as any[]) || [];
      if (analytic && sanitizedTurns.length > 0) {
        const callId = analytic.callId;
        transcript = await prisma.transcript.create({
          data: {
            callId,
            content: JSON.stringify({ call_id: callId, turns: sanitizedTurns }),
            turns: sanitizedTurns,
            filename: `reconstructed-${callId}.json`,
          },
        });
      }
    }

    if (!transcript) {
      return NextResponse.json({ error: 'Transcript not found. It may not be stored in the DB yet.' }, { status: 404 });
    }

    // Build analysis payload
    let metadata: any = {};
    try {
      const parsed = JSON.parse(transcript.content);
      metadata = parsed?.metadata || {};
    } catch {}

    // Normalize speakers to match backend schema
    const normalizeSpeaker = (val: any): 'AGENT' | 'CUSTOMER' | 'SYSTEM' => {
      const v = (typeof val === 'string' ? val : '').trim().toLowerCase();
      if (!v) return 'SYSTEM';
      if (v === 'agent' || v === 'ai' || v === 'assistant' || v === 'bot' || v === 'ai agent' || v.includes('agent') || v.includes('assistant') || v.includes('bot')) return 'AGENT';
      if (v === 'customer' || v === 'user' || v === 'caller' || v === 'client' || v === 'shopper' || v === 'buyer' || v.includes('customer') || v.includes('caller') || v.includes('user')) return 'CUSTOMER';
      if (v === 'system' || v.includes('system')) return 'SYSTEM';
      return 'SYSTEM';
    };

    const turnsNorm = ((transcript.turns as any[]) || []).map((t: any, idx: number) => ({
      idx: t?.idx ?? idx,
      speaker: normalizeSpeaker(t?.speaker),
      text: t?.text ?? String(t ?? ''),
      timestamp_ms: t?.timestamp_ms ?? null,
    }));

    const analyzePayload = {
      call_id: transcript.callId,
      transcript_text: transcript.content || '',
      turns: turnsNorm,
      metadata,
      brand: transcript.brand || metadata?.brand || 'Unknown',
      model: body.model ?? undefined,
      provider_model: body.provider_model ?? undefined,
    };

    // Call FastAPI for analysis - NO FALLBACK ALLOWED
    const analysis = await callFastApiAnalyze(analyzePayload);

    // Upsert analytics variant per (transcriptId, provider, model)
    await prisma.analytics.upsert({
      where: {
        transcriptId_provider_model: {
          transcriptId: transcript.id,
          provider: analysis.provider_info.provider,
          model: analysis.provider_info.model,
        },
      },
      update: {
          transcriptId: transcript.id,
          brand: transcript.brand || 'Unknown',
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
        transcriptId: transcript.id,
        brand: transcript.brand || 'Unknown',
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
      }
    });

    return NextResponse.json({ ...analysis, transcript_id: transcript.id });
  } catch (error: unknown) {
    console.error('Reanalyze error:', error);
    return NextResponse.json({ error: 'Failed to reanalyze transcript' }, { status: 500 });
  } finally {
    // Do not disconnect Prisma in serverless route; reuse client
  }
}
