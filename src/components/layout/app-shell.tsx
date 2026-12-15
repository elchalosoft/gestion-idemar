'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  Wrench,
  HandCoins,
  Users,
  LogOut,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

interface AppShellProps {
  children: React.ReactNode
  userProfile: {
    full_name: string
    email: string
    is_superadmin: boolean
  }
}

const navItems = [
  { href: '/dashboard', label: 'Panel', icon: LayoutDashboard },
  { href: '/inventario', label: 'Inventario', icon: Package },
  { href: '/movimientos', label: 'Movimientos', icon: ArrowLeftRight },
  { href: '/mantenciones', label: 'Mantenciones', icon: Wrench },
  { href: '/prestamos', label: 'Préstamos', icon: HandCoins },
  { href: '/usuarios', label: 'Usuarios', icon: Users, superadminOnly: true },
]

export function AppShell({ children, userProfile }: AppShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const visibleItems = navItems.filter(
    (item) => !item.superadminOnly || userProfile.is_superadmin
  )

  return (
    <div className="min-h-screen bg-[#F5F6F8] flex flex-col md:flex-row">
      {/* MENÚ LATERAL (Computadores) */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-[#202630] text-white">
        <div className="flex items-center gap-3 px-6 h-16 border-b border-slate-700/70">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#E87524]/15">
            <ShieldCheck className="w-6 h-6 text-[#E87524]" />
          </div>
          <div>
            <span className="font-bold text-base tracking-tight">
              Gestión <span className="text-[#E87524]">IDEMAR</span>
            </span>
            <p className="text-[11px] text-slate-400 leading-none">Chonchi · Chile</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#E87524] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t border-slate-700/70">
          <div className="mb-3 px-2">
            <p className="text-sm font-medium text-white truncate">{userProfile.full_name}</p>
            <p className="text-xs text-slate-400 truncate">
              {userProfile.is_superadmin ? 'Superadministrador' : userProfile.email}
            </p>
          </div>
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800"
          >
            <LogOut className="w-4 h-4 mr-2 text-[#E87524]" />
            Cerrar sesión
          </Button>
        </div>
      </aside>

      {/* ENCABEZADO MÓVIL (Celulares / Tablets) */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-[#202630] text-white shadow-sm">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-[#E87524]" />
          <span className="font-bold text-base">
            Gestión <span className="text-[#E87524]">IDEMAR</span>
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="text-slate-300 hover:text-white px-2"
        >
          <LogOut className="w-4 h-4 text-[#E87524]" />
        </Button>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 md:pl-64 pb-20 md:pb-8">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>

      {/* NAVEGACIÓN INFERIOR TÁCTIL (Celulares) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#202630] border-t border-slate-700/70 flex justify-around py-1.5">
        {visibleItems.slice(0, 5).map((item) => {
          const Icon = item.icon
          const isActive = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center px-2 py-1 rounded-md text-[11px] font-medium ${
                isActive ? 'text-[#E87524]' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
