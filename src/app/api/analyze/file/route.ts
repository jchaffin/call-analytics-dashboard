import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // allow up to 60s on Vercel

// FastAPI backend URL
const FASTAPI_URL = process.env.FASTAPI_URL || 'http://localhost:8000';

async function callFastApiAnalyzeFile(formData: FormData) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000);

  const response = await fetch(`${FASTAPI_URL}/analyze/file`, {
    method: 'POST',
    body: formData,
    signal: controller.signal,
  });

  clearTimeout(timeoutId);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`FastAPI file analyze failed: ${response.status} ${response.statusText} - ${errorText}`);
  }

  return response.json();
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    // Proxy to FastAPI backend
    const analysis = await callFastApiAnalyzeFile(formData);

    // Persist transcript and analytics to Prisma so the dashboard can render them
    try {
      const file = formData.get('file') as File | null;
      const brand = (formData.get('brand') as string | null) || 'Unknown';

      if (file) {
        const fileText = await file.text();

        const transcript = await prisma.transcript.upsert({
          where: { callId: analysis.call_id },
          update: {
            content: fileText,
            turns: analysis.sanitized_turns,
            filename: (file as any).name || 'upload.txt',
            brand,
          },
          create: {
            callId: analysis.call_id,
            content: fileText,
            turns: analysis.sanitized_turns,
            filename: (file as any).name || 'upload.txt',
            brand,
          },
        });

        await prisma.analytics.upsert({
          where: {
            transcriptId_provider_model: {
              transcriptId: transcript.id,
              provider: analysis.provider_info.provider,
              model: analysis.provider_info.model,
            },
          },
          update: {
            callId: analysis.call_id,
            transcriptId: transcript.id,
            brand: brand || 'Unknown',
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
            brand: brand || 'Unknown',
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
        });
      }
    } catch (persistErr) {
      console.error('Persist error (file analyze route):', persistErr);
    }

    return NextResponse.json(analysis);
  } catch (error: unknown) {
    console.error('File analyze error:', error);
    return NextResponse.json({ error: 'Failed to analyze transcript file' }, { status: 500 });
  }
}
