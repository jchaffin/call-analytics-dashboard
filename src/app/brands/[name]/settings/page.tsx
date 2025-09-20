"use client"

import useSWR, { mutate } from 'swr'
import { useParams, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'

const fetcher = (url: string) => fetch(url).then((r) => r.json())

type Brand = {
  id: string
  name: string
  logo: string
  description?: string | null
}

export default function BrandSettingsPage() {
  const { name: raw } = useParams<{ name: string }>()
  const originalName = decodeURIComponent(raw)
  const router = useRouter()

  const { data: brand, mutate: mutateBrand } = useSWR<Brand>(`/api/brands/${encodeURIComponent(originalName)}`, fetcher)

  // Form state
  const [name, setName] = useState("")
  const [logo, setLogo] = useState("")
  const [description, setDescription] = useState("")
  const [logoType, setLogoType] = useState<'url' | 'file'>('url')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)

  // Initialize form with brand data
  useEffect(() => {
    if (brand) {
      setName(brand.name)
      setLogo(brand.logo)
      setDescription(brand.description || "")
    }
  }, [brand])

  // Check for changes
  useEffect(() => {
    if (brand) {
      const hasNameChanged = name !== brand.name
      const hasLogoChanged = logo !== brand.logo
      const hasDescChanged = description !== (brand.description || "")
      setHasChanges(hasNameChanged || hasLogoChanged || hasDescChanged)
    }
  }, [name, logo, description, brand])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!hasChanges || !name.trim()) return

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

      // Check if name changed and redirect is needed
      const nameChanged = name !== originalName

      const res = await fetch(`/api/brands/${encodeURIComponent(originalName)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          logo: finalLogoUrl,
          description: description || null
        })
      })

      if (res.ok) {
        // Update the local data
        await mutateBrand()
        // Update the global brands list
        await mutate('/api/brands')

        // If name changed, redirect to new URL
        if (nameChanged) {
          router.push(`/brands/${encodeURIComponent(name)}/settings`)
        }

        setSelectedFile(null)
        setLogoType('url')
        setHasChanges(false)
        alert('Brand updated successfully!')
      } else {
        const error = await res.json()
        throw new Error(error.error || 'Failed to update brand')
      }
    } catch (error) {
      console.error('Error updating brand:', error)
      alert(error instanceof Error ? error.message : 'Failed to update brand. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancel = () => {
    if (brand) {
      setName(brand.name)
      setLogo(brand.logo)
      setDescription(brand.description || "")
      setSelectedFile(null)
      setLogoType('url')
      setHasChanges(false)
    }
  }

  if (!brand) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-[var(--foreground)]">Settings</h2>
          <p className="text-[var(--muted-foreground)]">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[var(--foreground)]">Settings</h2>
        <p className="text-[var(--muted-foreground)]">Manage {brand.name} configuration.</p>
      </div>

      <form onSubmit={handleSubmit} className="border rounded-lg p-6 space-y-6">
        {/* Brand Name */}
        <div>
          <label className="block text-sm font-medium text-[var(--foreground)] mb-2">
            Brand Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border rounded px-3 py-2 bg-[var(--background)] text-[var(--foreground)]"
            required
          />
        </div>

        {/* Logo Section */}
        <div>
          <label className="block text-sm font-medium text-[var(--foreground)] mb-2">
            Logo
          </label>

          {/* Logo Type Selection */}
          <div className="space-y-2 mb-4">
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
              type="text"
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

          {/* Current Logo Preview */}
          {logo && logoType === 'url' && (
            <div className="mt-2">
              <p className="text-xs text-[var(--muted-foreground)] mb-1">Current logo:</p>
              <img
                src={logo}
                alt="Current logo"
                className="w-12 h-12 object-contain border rounded"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            </div>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-[var(--foreground)] mb-2">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brand description (optional)"
            rows={3}
            className="w-full border rounded px-3 py-2 bg-[var(--background)] text-[var(--foreground)]"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 pt-4 border-t">
          <button
            type="submit"
            disabled={!hasChanges || submitting || !name.trim()}
            className="bg-[var(--primary)] hover:bg-[var(--primary-600)] disabled:bg-gray-300 disabled:cursor-not-allowed text-[var(--primary-foreground)] px-4 py-2 rounded text-sm font-medium transition-colors"
          >
            {submitting ? 'Updating...' : 'Update Brand'}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={!hasChanges || submitting}
            className="border border-gray-300 hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed text-gray-700 px-4 py-2 rounded text-sm font-medium transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}


