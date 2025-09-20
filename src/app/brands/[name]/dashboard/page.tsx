import Dashboard from '@/components/Dashboard'

export default async function BrandDashboardPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  return <Dashboard initialBrand={decodeURIComponent(name)} />
}


