"use client";

import useSWR from "swr";
import Link from 'next/link'
import { useState, useRef, useEffect } from 'react'

interface Brand {
  id: string;
  name: string;
  logo: string;
}

interface BrandSelectorProps {
  selectedBrand: string; // brand name
  onBrandChange: (brandName: string) => void;
}

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function BrandSelector({
  selectedBrand,
  onBrandChange
}: BrandSelectorProps) {
  const { data: brands, error, isLoading } = useSWR<Brand[]>("/api/brands", fetcher);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (error) {
    return (
      <section className="border-b border-gray-200 pb-4">
        <div className="text-red-600 text-sm">
          Failed to load brands
        </div>
      </section>
    );
  }

  if (isLoading || !brands) {
    return (
      <section className="border-b border-gray-200 pb-4">
        <div className="flex flex-wrap gap-2">
          <div className="animate-pulse flex items-center space-x-2 px-4 py-2 rounded-lg bg-gray-200 border border-gray-300">
            <div className="w-6 h-6 bg-gray-300 rounded"></div>
            <div className="w-16 h-4 bg-gray-300 rounded"></div>
          </div>
          <div className="animate-pulse flex items-center space-x-2 px-4 py-2 rounded-lg bg-gray-200 border border-gray-300">
            <div className="w-6 h-6 bg-gray-300 rounded"></div>
            <div className="w-16 h-4 bg-gray-300 rounded"></div>
          </div>
        </div>
      </section>
    );
  }

  const selectedBrandData = selectedBrand === 'All' 
    ? { name: 'All', logo: '🌐' }
    : brands?.find(b => b.name === selectedBrand) || { name: selectedBrand, logo: '/logos/other.svg' };

  // Use dropdown if mobile or too many brands (5+ brands)
  const shouldUseDropdown = (brands?.length || 0) >= 4;

  if (shouldUseDropdown) {
    return (
      <section className="pb-4">
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center justify-between w-64 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:border-[var(--primary)] transition-colors"
          >
            <div className="flex items-center space-x-2">
              {selectedBrand === 'All' ? (
                <span className="w-6 h-6 flex items-center justify-center">🌐</span>
              ) : (
                <img
                  src={selectedBrandData.logo}
                  alt={`${selectedBrandData.name} logo`}
                  className="w-6 h-6 object-contain"
                />
              )}
              <span className="font-medium">{selectedBrandData.name}</span>
            </div>
            <svg 
              className={`h-4 w-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} 
              viewBox="0 0 20 20" 
              fill="currentColor"
            >
              <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
            </svg>
          </button>

          {dropdownOpen && (
            <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
              <button
                onClick={() => {
                  onBrandChange('All');
                  setDropdownOpen(false);
                }}
                className={`w-full flex items-center space-x-2 px-4 py-2 text-left hover:bg-gray-50 transition-colors ${
                  selectedBrand === 'All' ? 'bg-blue-50 text-blue-700' : ''
                }`}
              >
                <span className="w-6 h-6 flex items-center justify-center">🌐</span>
                <span className="font-medium">All</span>
              </button>
              
              {brands?.map((brand) => (
                <button
                  key={brand.id}
                  onClick={() => {
                    onBrandChange(brand.name);
                    setDropdownOpen(false);
                  }}
                  className={`w-full flex items-center space-x-2 px-4 py-2 text-left hover:bg-gray-50 transition-colors ${
                    selectedBrand === brand.name ? 'bg-blue-50 text-blue-700' : ''
                  }`}
                >
                  <img
                    src={brand.logo}
                    alt={`${brand.name} logo`}
                    className="w-6 h-6 object-contain"
                  />
                  <span className="font-medium">{brand.name}</span>
                </button>
              ))}
              
              <div className="border-t border-gray-200">
                <button
                  className={`w-full flex items-center space-x-2 px-4 py-2 text-left transition-colors ${
                    creating 
                      ? 'text-gray-400 cursor-not-allowed' 
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                  disabled={creating}
                  onClick={async () => {
                    const name = prompt('Enter brand name:');
                    if (!name || !name.trim()) return;
                    
                    setCreating(true);
                    try {
                      const response = await fetch('/api/brands', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          name: name.trim(),
                          logo: '/logos/other.svg',
                          description: `Brand: ${name.trim()}`
                        })
                      });
                      
                      if (!response.ok) {
                        const error = await response.json();
                        throw new Error(error.error || 'Failed to create brand');
                      }
                      
                      await mutate('/api/brands');
                      onBrandChange(name.trim());
                      setDropdownOpen(false);
                      
                    } catch (err) {
                      console.error('Brand creation error:', err);
                      alert(`Failed to create brand: ${err instanceof Error ? err.message : 'Unknown error'}`);
                    } finally {
                      setCreating(false);
                    }
                  }}
                >
                  <span className="w-6 h-6 flex items-center justify-center text-xl">
                    {creating ? '⏳' : '+'}
                  </span>
                  <span className="font-medium">{creating ? 'Creating...' : 'Add Brand'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
        
        <div className="mt-2 text-sm text-gray-600">
          Analyzing calls for: <span className="font-semibold">{selectedBrand}</span>
        </div>
      </section>
    );
  }

  // Button layout for few brands
  return (
    <section className="pb-4">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onBrandChange('All')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
            selectedBrand === 'All'
              ? 'bg-blue-100 text-blue-700 border border-blue-200'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'
          }`}
        >
          <span className="w-6 h-6 flex items-center justify-center">🌐</span>
          <span className="font-medium">All</span>
        </button>
        {brands?.map((brand) => (
          <button
            key={brand.id}
            onClick={() => onBrandChange(brand.name)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
              selectedBrand === brand.name
                ? 'bg-blue-100 text-blue-700 border border-blue-200'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'
            }`}
          >
            <img
              src={brand.logo}
              alt={`${brand.name} logo`}
              className="w-6 h-6 object-contain"
            />
            <span className="font-medium">{brand.name}</span>
          </button>
        ))}
        <Link
          href="/brands/new"
          className="flex items-center space-x-2 px-4 py-2 rounded-lg border-2 border-dashed border-gray-300 text-gray-500 hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors"
        >
          <span className="w-6 h-6 flex items-center justify-center text-xl">+</span>
          <span className="font-medium">Brand</span>
        </Link>
      </div>
      
      <div className="mt-2 text-sm text-gray-600">
        Analyzing calls for: <span className="font-semibold">{selectedBrand}</span>
      </div>
    </section>
  );
}
