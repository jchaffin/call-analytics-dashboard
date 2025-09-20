"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewBrandPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    logo: '/logos/other.svg',
    description: ''
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('Brand name is required');
      return;
    }

    setCreating(true);
    setError(null);

    try {
      const response = await fetch('/api/brands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          logo: formData.logo,
          description: formData.description.trim() || `Brand: ${formData.name.trim()}`
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create brand');
      }

      // Redirect to the new brand's dashboard
      router.push(`/brands/${encodeURIComponent(formData.name.trim())}/dashboard`);
    } catch (err) {
      console.error('Brand creation error:', err);
      setError(err instanceof Error ? err.message : 'Failed to create brand');
    } finally {
      setCreating(false);
    }
  };

  const logoOptions = [
    { value: '/logos/nike.svg', label: 'Nike' },
    { value: '/logos/adidas.svg', label: 'Adidas' },
    { value: '/logos/apple.svg', label: 'Apple' },
    { value: '/logos/amazon.svg', label: 'Amazon' },
    { value: '/logos/starbucks.svg', label: 'Starbucks' },
    { value: '/logos/other.svg', label: 'Generic' },
  ];

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="mb-6">
        <div className="flex items-center gap-4 mb-2">
          <Link 
            href="/"
            className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            ← Back to Dashboard
          </Link>
        </div>
        <h1 className="text-2xl font-semibold text-[var(--foreground)]">Create New Brand</h1>
        <p className="text-[var(--muted-foreground)] mt-1">
          Add a new brand to start analyzing call transcripts
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-6">
          {/* Brand Name */}
          <div className="space-y-2">
            <label htmlFor="name" className="block text-sm font-medium text-[var(--foreground)]">
              Brand Name *
            </label>
            <input
              id="name"
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full p-3 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent"
              placeholder="e.g., Nike, Apple, Amazon"
            />
          </div>

          {/* Logo Selection */}
          <div className="space-y-2">
            <label htmlFor="logo" className="block text-sm font-medium text-[var(--foreground)]">
              Logo
            </label>
            <div className="grid grid-cols-3 gap-3">
              {logoOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, logo: option.value }))}
                  className={`flex flex-col items-center p-3 border rounded-lg transition-colors ${
                    formData.logo === option.value
                      ? 'border-[var(--primary)] bg-[var(--primary-50)]'
                      : 'border-[var(--border)] hover:border-[var(--primary)]/50'
                  }`}
                >
                  <img 
                    src={option.value} 
                    alt={option.label}
                    className="w-8 h-8 object-contain mb-2"
                  />
                  <span className="text-xs text-[var(--muted-foreground)]">{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label htmlFor="description" className="block text-sm font-medium text-[var(--foreground)]">
              Description
            </label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full p-3 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent"
              placeholder="Optional description of the brand"
              rows={3}
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Submit Buttons */}
          <div className="flex gap-3 pt-4">
            <Link
              href="/"
              className="px-4 py-2 border border-[var(--border)] rounded-lg font-medium transition-colors hover:bg-[var(--accent)]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={creating || !formData.name.trim()}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                creating || !formData.name.trim()
                  ? 'bg-gray-400 text-white cursor-not-allowed'
                  : 'bg-[var(--primary)] text-white hover:bg-[var(--primary-600)]'
              }`}
            >
              {creating ? 'Creating...' : 'Create Brand'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
