import Link from 'next/link'

export default async function BrandLayout({ children, params }: { children: React.ReactNode; params: Promise<{ name: string }> }) {
  const { name } = await params
  const decoded = decodeURIComponent(name)
  return (
    <div className="mx-auto max-w-7xl p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--foreground)]">{decoded}</h1>
        </div>
        <nav className="flex gap-4 text-sm">
          <Link href={`/brands/${encodeURIComponent(decoded)}/dashboard`} className="text-[var(--foreground)] hover:text-[var(--primary)]">Dashboard</Link>
          <Link href={`/brands/${encodeURIComponent(decoded)}/settings`} className="text-[var(--muted-foreground)] hover:text-[var(--primary)]">Settings</Link>
        </nav>
      </div>
      {children}
    </div>
  )
}


