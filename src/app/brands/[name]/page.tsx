import Dashboard from '@/components/Dashboard'

export default async function BrandPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  const decoded = decodeURIComponent(name)
  return (
    <div className="mx-auto max-w-7xl p-6">
      <h1 className="text-2xl font-semibold mb-6 text-[var(--foreground)]">{decoded} Dashboard</h1>
      <Dashboard initialBrand={decoded} />
    </div>
  )
}


