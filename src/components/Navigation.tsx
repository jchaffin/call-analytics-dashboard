'use client'

import { useSession, signIn, signOut } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

export default function Navigation() {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!menuRef.current) return
      if (!menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const isActive = (path: string) => {
    if (path === '/home' && pathname === '/') return true
    return pathname.startsWith(path)
  }

  if (status === 'loading') {
    return (
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/" className="text-xl font-bold text-gray-900">
                Flip Analytics
              </Link>
            </div>
            <div className="flex items-center">
              <div className="animate-pulse bg-gray-200 h-8 w-20 rounded"></div>
            </div>
          </div>
        </div>
      </nav>
    )
  }

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="text-xl font-bold text-gray-900">
              Flip Analytics
            </Link>
          </div>
          <div className="flex items-center space-x-4">
            {session ? (
              <>
                {/* Main Navigation Items */}
                <nav className="hidden md:flex items-center space-x-6">
                  <Link
                    href="/home"
                    className={`${isActive('/home') || isActive('/') ? 'text-[var(--primary)]' : 'text-gray-700'} hover:text-[var(--primary)] px-3 py-2 rounded-md text-sm font-medium transition-colors`}
                  >
                    Dashboard
                  </Link>
                  <a
                    href="/report"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-700 hover:text-[var(--primary)] px-3 py-2 rounded-md text-sm font-medium transition-colors"
                  >
                    Report
                  </a>
                  <Link
                    href="/models"
                    className={`${isActive('/models') ? 'text-[var(--primary)]' : 'text-gray-700'} hover:text-[var(--primary)] px-3 py-2 rounded-md text-sm font-medium transition-colors`}
                  >
                    Models
                  </Link>
                  <Link
                    href="/prompts"
                    className={`${isActive('/prompts') ? 'text-[var(--primary)]' : 'text-gray-700'} hover:text-[var(--primary)] px-3 py-2 rounded-md text-sm font-medium transition-colors`}
                  >
                    Prompts
                  </Link>
                  <Link
                    href="/settings"
                    className={`${isActive('/settings') ? 'text-[var(--primary)]' : 'text-gray-700'} hover:text-[var(--primary)] px-3 py-2 rounded-md text-sm font-medium transition-colors`}
                  >
                    Settings
                  </Link>
                </nav>

                {/* User Menu */}
                <div className="flex items-center" ref={menuRef}>
                  <div className="relative">
                    <button
                      onClick={() => setMenuOpen((o) => !o)}
                      className="flex items-center gap-2 px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-white hover:bg-[var(--primary-50)] text-gray-700 hover:text-[var(--primary)] transition-colors"
                      aria-haspopup="menu"
                      aria-expanded={menuOpen}
                    >
                      <span>{session.user?.name || session.user?.email || 'User'}</span>
                      <svg className={`h-4 w-4 transition-transform ${menuOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                      </svg>
                    </button>
                    {menuOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 mt-2 w-44 rounded-md border border-[var(--border)] bg-white shadow-lg overflow-hidden z-50"
                      >
                        <Link
                          href="/settings"
                          className="block px-3 py-2 text-sm text-gray-700 hover:bg-[var(--primary-50)] hover:text-[var(--primary)]"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                        >
                          Settings
                        </Link>
                        <button
                          onClick={() => {
                            setMenuOpen(false)
                            signOut()
                          }}
                          className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-red-50 hover:text-red-600"
                          role="menuitem"
                        >
                          Sign out
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                <button
                  onClick={() => signIn()}
                  className="bg-[var(--primary)] hover:bg-[var(--primary-600)] text-[var(--primary-foreground)] px-4 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  Sign In
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
