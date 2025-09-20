import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const brand = searchParams.get('brand');
    
    const analytics = await prisma.analytics.findMany({
      where: brand ? { brand } : {},
      include: {
        transcript: true,
      },
    });

    // Transform to match the expected schema format
    const transformedData = analytics.map((analytic: any) => {
      const citationsRaw: any = (analytic as any).citations;
      const citations = Array.isArray(citationsRaw)
        ? citationsRaw.map((c: any) => {
            if (c && typeof c === 'object') {
              return {
                type: c.type ?? c.source ?? 'reference',
                turn_indices: Array.isArray(c.turn_indices) ? c.turn_indices : [],
                rationale: c.rationale ?? c.reason ?? ''
              }
            }
            return { type: 'reference', turn_indices: [], rationale: String(c) };
          })
        : [];

      // Normalize red flags to expected keys
      const redFlagsRaw: any = (analytic as any).redFlags;
      const red_flags = Array.isArray(redFlagsRaw)
        ? redFlagsRaw.map((rf: any) => {
            if (rf && typeof rf === 'object') {
              return {
                category: rf.category ?? rf.type ?? rf.label ?? 'general',
                message: rf.message ?? rf.description ?? rf.detail ?? rf.reason ?? '',
                severity: rf.severity ?? 'medium',
              }
            }
            return { category: 'general', message: String(rf), severity: 'medium' };
          })
        : [];

      return {
        call_id: analytic.callId,
        transcript_id: analytic.transcriptId,
        brand: analytic.brand || analytic.transcript?.brand || 'Unknown',
        classification: {
          automation_type: analytic.automationType,
          resolution_status: analytic.resolutionStatus,
          intent: analytic.intent,
          escalate_reason: analytic.escalateReason,
        },
        categories: (analytic.categories as any) ?? [],
        qa_scores: {
          understanding: analytic.understanding,
          resolution: analytic.resolution,
          policy_adherence: analytic.policyAdherence,
          escalation_quality: analytic.escalationQuality,
          empathy: analytic.empathy,
          guidance_provided: analytic.guidanceProvided,
        },
        metrics: (analytic.metrics as any) ?? {},
        summary_short: analytic.summaryShort,
        summary_better: (analytic as any).summaryBetter ?? null,
        reason: (analytic as any).reason ?? null,
        summary_detailed: analytic.summaryDetailed,
        next_actions: (analytic.nextActions as any) ?? [],
        citations,
        red_flags,
        sanitized_turns: (analytic.sanitizedTurns as any) ?? [],
        provider_info: {
          provider: analytic.provider,
          model: analytic.model,
          runtime_ms: analytic.runtimeMs ?? null,
          input_tokens: analytic.inputTokens ?? null,
          output_tokens: analytic.outputTokens ?? null,
          cost_usd: analytic.costUsd ?? null,
        },
      };
    });

    return NextResponse.json(transformedData);
  } catch (error: unknown) {
    console.error('Failed to fetch analytics:', error);
    return NextResponse.json([], { status: 200 });
  } finally {
    await prisma.$disconnect();
  }
}
