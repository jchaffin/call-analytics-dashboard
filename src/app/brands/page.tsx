"use client"

import useSWR from 'swr'
import Link from 'next/link'
import { useState } from 'react'

type Brand = { id: string; name: string; logo: string; description?: string | null }

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function BrandsIndex() {
  const { data, mutate } = useSWR<Brand[]>("/api/brands", fetcher)
  const [name, setName] = useState("")
  const [logo, setLogo] = useState("/logos/nike.svg")
  const [desc, setDesc] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [logoType, setLogoType] = useState<'url' | 'file'>('url')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)

  const brands = data || []

  async function addBrand() {
    if (!name.trim()) return
    setSubmitting(true)

    try {
      let finalLogoUrl = logo

      // If user selected a file, upload it first
      if (logoType === 'file' && selectedFile) {
        const formData = new FormData()
        formData.append('file', selectedFile)

        const uploadRes = await fetch('/api/upload-logo', {
          method: 'POST',
          body: formData
        })

        if (uploadRes.ok) {
          const uploadData = await uploadRes.json()
          finalLogoUrl = uploadData.url
        } else {
          throw new Error('Failed to upload logo file')
        }
      }

      const res = await fetch('/api/brands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, logo: finalLogoUrl, description: desc })
      })

      if (res.ok) {
        setName("")
        setLogo("/logos/nike.svg")
        setDesc("")
        setSelectedFile(null)
        setLogoType('url')
        setShowAddForm(false)
        await mutate()
      }
    } catch (error) {
      console.error('Error adding brand:', error)
      alert('Failed to add brand. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--foreground)]">Brands</h1>
        <p className="text-[var(--muted-foreground)]">Select a brand or add a new one.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {brands.map((b) => (
          <Link key={b.id} href={`/brands/${encodeURIComponent(b.name)}/dashboard`} className="border rounded-lg p-4 hover:shadow transition">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🏷️</span>
              <div>
                <div className="font-medium text-[var(--foreground)]">{b.name}</div>
                {b.description ? (
                  <div className="text-sm text-[var(--muted-foreground)]">{b.description}</div>
                ) : null}
              </div>
            </div>
          </Link>
        ))}

        {/* Add Brand Toggle Button */}
        <div className="border rounded-lg p-4">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="w-full flex items-center justify-center gap-2 text-[var(--foreground)] hover:text-[var(--primary)] transition-colors"
          >
            <span className="text-2xl">{showAddForm ? '−' : '+'}</span>
            <span className="font-medium">{showAddForm ? 'Cancel' : 'Add Brand'}</span>
          </button>

          {/* Add Brand Form */}
          {showAddForm && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="font-medium mb-3 text-[var(--foreground)]">New Brand</div>
              <div className="space-y-3">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Brand name"
                  className="w-full border rounded px-3 py-2 bg-[var(--background)] text-[var(--foreground)]"
                />

                {/* Logo Type Selection */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-[var(--foreground)]">Logo Source:</label>
                  <div className="flex gap-4">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="logoType"
                        value="url"
                        checked={logoType === 'url'}
                        onChange={(e) => setLogoType(e.target.value as 'url')}
                        className="mr-2"
                      />
                      <span className="text-sm">URL</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="logoType"
                        value="file"
                        checked={logoType === 'file'}
                        onChange={(e) => setLogoType(e.target.value as 'file')}
                        className="mr-2"
                      />
                      <span className="text-sm">Upload File</span>
                    </label>
                  </div>
                </div>

                {/* Logo Input */}
                {logoType === 'url' ? (
                  <input
                    value={logo}
                    onChange={(e) => setLogo(e.target.value)}
                    placeholder="Logo URL (e.g. https://example.com/logo.png)"
                    className="w-full border rounded px-3 py-2 bg-[var(--background)] text-[var(--foreground)]"
                  />
                ) : (
                  <div className="space-y-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="w-full border rounded px-3 py-2 bg-[var(--background)] text-[var(--foreground)] file:mr-4 file:py-1 file:px-2 file:rounded file:border-0 file:bg-gray-100 file:text-gray-700"
                    />
                    {selectedFile && (
                      <p className="text-xs text-[var(--muted-foreground)]">
                        Selected: {selectedFile.name}
                      </p>
                    )}
                  </div>
                )}

                <input
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Description (optional)"
                  className="w-full border rounded px-3 py-2 bg-[var(--background)] text-[var(--foreground)]"
                />

                <button
                  onClick={addBrand}
                  disabled={submitting}
                  className="w-full bg-[var(--primary)] hover:bg-[var(--primary-600)] text-[var(--primary-foreground)] px-3 py-2 rounded"
                >
                  {submitting ? 'Adding...' : 'Add brand'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}


