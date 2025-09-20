"use client";

import { useState, useEffect } from "react";
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import useSWR, { mutate } from "swr";
import KpiCard from "@/components/KpiCard";
import OutcomePie from "@/components/OutcomePie";
import CallsTable from "@/components/CallsTable";
import UploadTranscript, { TranscriptData } from "@/components/UploadTranscript";
import TranscriptModal from "@/components/TranscriptModal";
import BrandSelector from "@/components/BrandSelector";
import type { PostCallAnalytics } from "@/types/analytics";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function Dashboard({ initialBrand = "Nike" }: { initialBrand?: string }) {
  const router = useRouter()
  const [selectedBrand, setSelectedBrand] = useState(initialBrand);

  // Handle hash-based brand routing
  useEffect(() => {
    const updateBrandFromHash = () => {
      if (typeof window !== 'undefined') {
        const hash = window.location.hash;
        const brandMatch = hash.match(/#brand=([^&]+)/);
        if (brandMatch) {
          const brand = decodeURIComponent(brandMatch[1]);
          setSelectedBrand(brand);
        }
      }
    };

    // Set initial brand from hash
    updateBrandFromHash();

    // Listen for hash changes
    window.addEventListener('hashchange', updateBrandFromHash);
    return () => window.removeEventListener('hashchange', updateBrandFromHash);
  }, []);

  const handleBrandChange = (brandName: string) => {
    setSelectedBrand(brandName);
    // Update URL hash without page reload
    if (typeof window !== 'undefined') {
      if (brandName === 'All') {
        window.location.hash = '';
      } else {
        window.location.hash = `#brand=${encodeURIComponent(brandName)}`;
      }
    }
  };
  const analyticsKey = selectedBrand && selectedBrand !== 'All' 
    ? `/api/analytics?brand=${encodeURIComponent(selectedBrand)}` 
    : '/api/analytics';
  const { data, error, isLoading } = useSWR<PostCallAnalytics[]>(analyticsKey, fetcher);
  const [uploadedResult, setUploadedResult] = useState<PostCallAnalytics | null>(null);
  const [selectedCall, setSelectedCall] = useState<PostCallAnalytics | null>(null);

  const handleTranscriptUpload = async (transcriptData: TranscriptData) => {
    try {
      // If the upload path already returned a full analysis, use it directly
      if ((transcriptData as any).analysis) {
        const analysis = (transcriptData as any).analysis as PostCallAnalytics;
        setUploadedResult(analysis);
        await mutate(`/api/analytics${selectedBrand && selectedBrand !== 'All' ? `?brand=${encodeURIComponent(selectedBrand)}` : ''}`);
        return;
      }

      // Add brand information to the transcript data
      const dataWithBrand = {
        ...transcriptData,
        metadata: {
          ...transcriptData.metadata,
          brand: selectedBrand
        }
      };

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dataWithBrand),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || errorData.error || 'Failed to analyze transcript');
      }

      const analysis: PostCallAnalytics = await response.json();
      setUploadedResult(analysis);

      // Refresh the main analytics data to include the new analysis
      await mutate(`/api/analytics${selectedBrand && selectedBrand !== 'All' ? `?brand=${encodeURIComponent(selectedBrand)}` : ''}`);
    } catch (err) {
      console.error('Upload analysis error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      alert(`Failed to analyze transcript: ${errorMessage}`);
    }
  };

  const handleDeleteCall = async (callId: string) => {
    if (!confirm(`Are you sure you want to delete call "${callId}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch('/api/analyze', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ callId }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || errorData.error || `HTTP ${response.status}: Failed to delete call`);
      }

      const result = await response.json();

      // Clear selected call if it was deleted
      if (selectedCall?.call_id === callId) {
        setSelectedCall(null);
      }

      // Clear uploaded result if it was deleted
      if (uploadedResult?.call_id === callId) {
        setUploadedResult(null);
      }

      // Refresh the analytics data
      await mutate(`/api/analytics${selectedBrand && selectedBrand !== 'All' ? `?brand=${encodeURIComponent(selectedBrand)}` : ''}`);

      alert(`Successfully deleted call "${callId}"`);
    } catch (err) {
      console.error('Delete error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      alert(`Failed to delete the call: ${errorMessage}`);
    }
  };

  // Prepare analytics data if available
  const hasAnalytics = data && data.length > 0;
  const filtered = hasAnalytics
    ? (selectedBrand === 'All' ? data : data.filter(d => (d.brand || 'Unknown') === selectedBrand))
    : [];
  const sorted = filtered.length > 0 ? [...filtered].sort((a, b) => (a.brand || '').localeCompare(b.brand || '')) : [];
  const total = sorted.length;
  const automated = sorted.filter((d) => d.classification.automation_type === "Automated").length;
  const escalated = total - automated;

  const byResolution: Record<string, number> = {};
  for (const d of sorted) {
    byResolution[d.classification.resolution_status] = (byResolution[d.classification.resolution_status] || 0) + 1;
  }
  const resData = Object.entries(byResolution).map(([name, value]) => ({ name, value }));

  // Agent KPIs (across selected set)
  const average = (nums: number[]) => (nums.length ? nums.reduce((s, n) => s + n, 0) / nums.length : 0);
  const qaUnderstanding = average(sorted.map(d => d.qa_scores.understanding));
  const qaResolution = average(sorted.map(d => d.qa_scores.resolution));
  const qaPolicy = average(sorted.map(d => d.qa_scores.policy_adherence));
  const qaEscalation = average(sorted.map(d => d.qa_scores.escalation_quality));
  const qaEmpathy = average(sorted.map(d => d.qa_scores.empathy));
  const qaGuidance = average(sorted.map(d => d.qa_scores.guidance_provided));

  // Proxy agent talk ratio from metrics (assuming 1 - customer ratio)
  const agentTalkRatio = average(sorted.map(d => 1 - (d.metrics.customer_talk_ratio ?? 0.5)));
  const avgInterruptions = average(sorted.map(d => d.metrics.interruptions ?? 0));
  const avgTimeToFirstResAttempt = average(sorted.map(d => (d.metrics.time_to_first_resolution_attempt_turn_idx ?? 0)));

  return (
    <div className="space-y-4 pt-4 px-6">
      {/* Brand Selector and Settings in same row */}
      <div className="flex justify-between items-center border-b border-gray-200 pb-4">
        <BrandSelector
          selectedBrand={selectedBrand}
          onBrandChange={handleBrandChange}
        />
      </div>

      {/* Upload section - only show when a specific brand is selected */}
      {selectedBrand && selectedBrand !== 'All' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <UploadTranscript onUpload={handleTranscriptUpload} brand={selectedBrand} />

          {uploadedResult && (
            <div className="border rounded-lg p-4">
            <h3 className="font-medium mb-2">Latest Upload Analysis</h3>
            <div className="space-y-2 text-sm">
              <div><strong>Call ID:</strong> {uploadedResult.call_id}</div>
              <div><strong>Intent:</strong> {uploadedResult.classification.intent}</div>
              <div><strong>Outcome:</strong> {uploadedResult.classification.automation_type}, {uploadedResult.classification.resolution_status}</div>
              <div><strong>Summary (short):</strong> {uploadedResult.summary_short}</div>
              {uploadedResult.summary_detailed && (
                <div className="text-neutral-700"><strong>Summary (detailed):</strong> {uploadedResult.summary_detailed}</div>
              )}
              {uploadedResult.next_actions && uploadedResult.next_actions.length > 0 && (
                <div>
                  <div className="font-medium">Next Actions</div>
                  <ul className="list-disc ml-5">
                    {uploadedResult.next_actions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}
              {uploadedResult.citations && uploadedResult.citations.length > 0 && (
                <div>
                  <div className="font-medium">Citations</div>
                  <ul className="list-disc ml-5">
                    {uploadedResult.citations.map((c, i) => (
                      <li key={i}>
                        <span className="font-mono">{c.type}</span> at turns [{c.turn_indices.join(', ')}] — {c.rationale}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {uploadedResult.red_flags && uploadedResult.red_flags.length > 0 && (
                <div>
                  <div className="font-medium">Red Flags</div>
                  <ul className="list-disc ml-5">
                    {uploadedResult.red_flags.map((rf, i) => (
                      <li key={i}>
                        <span className="uppercase text-red-600">[{rf.severity}]</span> {rf.category}: {rf.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div><strong>Model:</strong> {uploadedResult.provider_info.provider}</div>
            </div>
            </div>
          )}
        </section>
      )}

      {/* Analytics section - only show if data exists */}
      {sorted.length > 0 ? (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KpiCard title="Total Calls" value={total} />
            <KpiCard title="Automated" value={automated} />
            <KpiCard title="Escalated" value={escalated} />
          </section>

          {/* Agent KPIs */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <KpiCard title="Agent Talk Ratio" value={`${(agentTalkRatio * 100).toFixed(0)}%`} />
            <KpiCard title="Avg Interruptions" value={avgInterruptions.toFixed(1)} />
            <KpiCard title="TTF Resolution (turn idx)" value={avgTimeToFirstResAttempt.toFixed(1)} />
            <KpiCard title="QA: Understanding" value={qaUnderstanding.toFixed(2)} />
            <KpiCard title="QA: Resolution" value={qaResolution.toFixed(2)} />
            <KpiCard title="QA: Policy" value={qaPolicy.toFixed(2)} />
            <KpiCard title="QA: Escalation" value={qaEscalation.toFixed(2)} />
            <KpiCard title="QA: Empathy" value={qaEmpathy.toFixed(2)} />
            <KpiCard title="QA: Guidance" value={qaGuidance.toFixed(2)} />
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border rounded-lg p-4">
              <h3 className="font-medium mb-2">Resolution Breakdown</h3>
              <OutcomePie data={resData} />
            </div>

            <div className="border rounded-lg p-4">
              <h3 className="font-medium mb-2">Automated vs Escalated</h3>
              <div className="text-sm text-neutral-600">Automated: {automated} | Escalated: {escalated}</div>
              <div className="mt-3 w-full bg-neutral-100 rounded h-3 overflow-hidden">
                <div className="bg-emerald-500 h-3" style={{ width: `${(automated / total) * 100}%` }} />
              </div>
            </div>
          </section>

          <section>
            <CallsTable
              rows={sorted}
              onSelect={(row) => setSelectedCall(row)}
              onDelete={handleDeleteCall}
            />
          </section>
        </>
      ) : (
        /* Show empty state when no analytics exist */
        <section className="border rounded-lg p-8 text-center">
          <div className="text-neutral-500">
            <div className="text-lg font-medium mb-2">No Analytics Yet</div>
            <div className="text-sm">Upload your first transcript above to get started with post-call analytics!</div>
          </div>
        </section>
      )}

      {selectedCall && (
        <TranscriptModal call={selectedCall} onClose={() => setSelectedCall(null)} onUpdated={(a) => setSelectedCall(a)} brand={selectedBrand} />
      )}
    </div>
  );
}

 
