"use client";

import { useState } from "react";
import { mutate } from "swr";
import type { PostCallAnalytics } from "@/types/analytics";

export default function TranscriptModal({ call, onClose, onUpdated, brand = "Nike" }: { call: PostCallAnalytics; onClose: () => void; onUpdated?: (updated: PostCallAnalytics) => void; brand?: string }) {
  const [provider, setProvider] = useState<string>("openai");
  const [model, setModel] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const runReanalyze = async () => {
    try {
      setLoading(true);
      setError(null);
      const resp = await fetch('/api/reanalyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          call_id: call.call_id,
          model: provider,
          provider_model: model || null,
          brand: brand
        }),
      });
      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(text || 'Reanalyze failed');
      }
      const analysis: PostCallAnalytics = await resp.json();
      onUpdated?.(analysis);
      setSuccess('Reanalyzed successfully');
      await mutate('/api/analytics');
    } catch (e: any) {
      setError(typeof e?.message === 'string' ? e.message : 'Reanalyze failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setSavedMsg(null);
      setError(null);
      const resp = await fetch('/api/reanalyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ call_id: call.call_id, model: provider, provider_model: model || null }),
      });
      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(text || 'Save failed');
      }
      const analysis: PostCallAnalytics = await resp.json();
      onUpdated?.(analysis);
      await mutate('/api/analytics');
      setSavedMsg('Saved');
      setTimeout(() => setSavedMsg(null), 3000);
    } catch (e: any) {
      setError(typeof e?.message === 'string' ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-6xl h-[90vh] bg-white rounded-lg shadow-lg border overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <div>
            <div className="text-sm text-neutral-500">Call</div>
            <div className="font-semibold">{call.call_id}</div>
            <div className="text-xs text-neutral-500">Transcript ID: {call.transcript_id ?? '—'}</div>
          </div>
          <button
            className="px-3 py-1 rounded border hover:bg-neutral-50 text-sm"
            onClick={onClose}
            aria-label="Close transcript"
          >
            Close
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
          <div className="lg:col-span-2">
            <div className="text-sm font-medium mb-2">Transcript</div>
            <div className="border rounded p-3 bg-neutral-50 h-[72vh] overflow-y-auto overflow-x-hidden whitespace-pre-wrap break-words">
              {call.sanitized_turns && call.sanitized_turns.length > 0 ? (
                <ul className="space-y-2">
                  {call.sanitized_turns.map((t: PostCallAnalytics["sanitized_turns"][number]) => (
                    <li key={t.idx} className="text-sm leading-6 break-words">
                      <span className="font-mono text-neutral-500 mr-2">#{t.idx}</span>
                      <span className="font-semibold mr-2">{t.speaker}:</span>
                      <span className="text-neutral-800">{t.text}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm text-neutral-500">No transcript turns available.</div>
              )}
            </div>
          </div>

          <div className="lg:col-span-1 h-[72vh] overflow-y-auto space-y-4 pr-1">
            <div className="text-sm font-medium mb-2">Summary</div>
            <div className="border rounded p-3 bg-white break-words">
              <div className="text-sm"><span className="font-medium">Intent:</span> {call.classification.intent}</div>
              <div className="text-sm"><span className="font-medium">Outcome:</span> {call.classification.automation_type}, {call.classification.resolution_status}</div>
              {call.summary_better ? (
                <div className="text-sm mt-2 text-neutral-800">{call.summary_better}</div>
              ) : (
                <div className="text-sm mt-2 text-neutral-700">{call.summary_short}</div>
              )}
              {call.reason && (
                <div className="text-xs mt-2 text-neutral-500"><span className="font-medium">Reason:</span> {call.reason}</div>
              )}
              {call.customer_sentiment && (
                <div className="text-xs mt-3 text-neutral-600">
                  <span className="font-medium">Sentiment:</span> start {call.customer_sentiment.start.toLowerCase()}, end {call.customer_sentiment.end.toLowerCase()} ({call.customer_sentiment.trend}, Δ{call.customer_sentiment.delta})
                </div>
              )}
              <div className="text-xs mt-3 text-neutral-600">
                <span className="font-medium">Last Model:</span> {call.provider_info.provider} • {call.provider_info.model}
              </div>
            </div>

            {call.next_actions && call.next_actions.length > 0 && (
              <div>
                <div className="text-sm font-medium mb-2">Next Actions</div>
                <ul className="list-disc ml-5 text-sm space-y-1">
                  {call.next_actions.map((a: string, i: number) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="border rounded p-3 bg-white">
              <div className="text-sm font-medium mb-2">Reanalyze With Model</div>
              <div className="flex items-center gap-2 mb-2">
                <label className="text-sm w-20">Provider</label>
                <select className="border rounded px-2 py-1 text-sm flex-1" value={provider} onChange={(e) => setProvider(e.target.value)}>
                  <option value="openai">openai</option>
                  <option value="anthropic">anthropic</option>
                  <option value="mistral">mistral</option>
                  <option value="gemini">gemini</option>
                  <option value="qwen">qwen</option>
                  <option value="baseline">baseline</option>
                </select>
              </div>
              <div className="flex items-center gap-2 mb-3">
                <label className="text-sm w-20">Model</label>
                <input className="border rounded px-2 py-1 text-sm flex-1" placeholder="e.g., gpt-4o-mini" value={model} onChange={(e) => setModel(e.target.value)} />
              </div>
              {error && <div className="text-xs text-red-600 mb-2">{error}</div>}
              {success && <div className="text-xs text-emerald-600 mb-2">{success}</div>}
            <div className="flex items-center gap-2">
              <button disabled={loading} onClick={runReanalyze} className={`px-3 py-1 rounded text-sm text-white ${loading ? 'bg-gray-400' : 'bg-neutral-700 hover:bg-neutral-800'}`}>
                {loading ? 'Running…' : 'Reanalyze'}
              </button>
              <button disabled={saving} onClick={handleSave} className={`px-3 py-1 rounded text-sm text-white ${saving ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}>
                {saving ? 'Saving…' : 'Save'}
              </button>
              {savedMsg && <span className="text-xs text-green-700">{savedMsg}</span>}
            </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
