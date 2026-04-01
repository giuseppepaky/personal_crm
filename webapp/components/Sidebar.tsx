'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/pipeline', label: 'Pipeline' },
  { href: '/automations', label: 'Automazioni' },
  { href: '/settings', label: 'Impostazioni' },
]

export function Sidebar({ userName }: { userName?: string }) {
  const pathname = usePathname()

  return (
    <div className="w-64 bg-gray-900 text-white flex flex-col h-screen">
      <div className="p-4 border-b border-gray-800">
        <h1 className="text-xl font-bold">CRM Gmail</h1>
        {userName && <p className="text-xs text-gray-400 mt-1 truncate">{userName}</p>}
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href)
          return (
            <Link key={item.href} href={item.href}>
              <Button
                variant={active ? 'secondary' : 'ghost'}
                className={cn('w-full justify-start', active && 'bg-gray-800 hover:bg-gray-700')}
              >
                {item.label}
              </Button>
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-gray-800">
        <form action="/api/auth/signout" method="post">
          <Button variant="outline" className="w-full text-gray-300 border-gray-600 hover:bg-gray-800">
            Logout
          </Button>
        </form>
      </div>
    </div>
  )
}
