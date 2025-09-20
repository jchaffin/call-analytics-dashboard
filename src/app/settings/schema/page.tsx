"use client"

import { useEffect, useState } from 'react'

export default function SchemaSettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [overrideText, setOverrideText] = useState<string>("{")

  useEffect(() => {
    let mounted = true
    setLoading(true)
    fetch('/api/schema')
      .then(r => r.json())
      .then((data) => {
        if (!mounted) return
        if (data?.override) {
          setOverrideText(JSON.stringify(data.override, null, 2))
        } else {
          // Initialize with current schema override template
          setOverrideText("{}")
        }
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false))
    return () => { mounted = false }
  }, [])

  const onSave = async () => {
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      let obj: any
      try {
        obj = JSON.parse(overrideText || '{}')
      } catch (e) {
        setError('Invalid JSON. Please fix and try again.')
        return
      }
      const resp = await fetch('/api/schema', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ override: obj })
      })
      if (!resp.ok) {
        const text = await resp.text()
        throw new Error(text || 'Failed to save')
      }
      setSuccess('Saved. New analyses will use this schema override.')
    } catch (e: any) {
      setError(typeof e?.message === 'string' ? e.message : 'Save failed')
    } finally {
      setSaving(false)
      setTimeout(() => setSuccess(null), 3000)
    }
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-4">
      <h1 className="text-xl font-semibold text-[var(--foreground)]">Schema & Prompt</h1>
      <p className="text-sm text-[var(--muted-foreground)]">Edit the JSON Schema override used to generate the analysis prompt. Leave empty `{}` to use the default schema.</p>

      {loading ? (
        <div className="text-sm text-[var(--muted-foreground)]">Loading…</div>
      ) : (
        <>
          <textarea
            value={overrideText}
            onChange={(e) => setOverrideText(e.target.value)}
            className="w-full h-[420px] font-mono text-sm border rounded p-3 bg-[var(--background)] text-[var(--foreground)]"
            spellCheck={false}
          />
          <div className="flex items-center gap-3">
            <button
              onClick={onSave}
              disabled={saving}
              className={`px-4 py-2 rounded text-white ${saving ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
            {error && <span className="text-sm text-red-600">{error}</span>}
            {success && <span className="text-sm text-emerald-600">{success}</span>}
          </div>
        </>
      )}
    </div>
  )
}



