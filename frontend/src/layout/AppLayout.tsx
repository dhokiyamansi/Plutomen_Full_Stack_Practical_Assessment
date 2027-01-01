import { ROLE_LABELS } from '@checklist/shared'
import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { useAuth, useCurrentUser } from '@/modules/auth/authContext'
import { CompanyScopeContext } from './companyScope'
import { CompanySelector } from './CompanySelector'
import { sections } from './navigation'

export function AppLayout() {
  const user = useCurrentUser()
  const { logout } = useAuth()
  const [companyId, setCompanyId] = useState<string>()
  const links = Object.values(sections).filter(({ roles }) => roles.some((r) => r === user.role))

  return (
    <CompanyScopeContext value={{ companyId, setCompanyId }}>
      <div className="min-h-dvh md:grid md:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="flex flex-col gap-3 border-b bg-sidebar p-4 md:sticky md:top-0 md:h-dvh md:gap-6 md:border-r md:border-b-0 md:py-6">
          <Logo />
          <nav aria-label="Main" className="flex gap-1 overflow-x-auto md:grid">
            {links.map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-md px-3 font-medium hover:bg-sidebar-accent aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm md:mt-auto">
            <div>
              <b className="block">{user.name}</b>
              <span className="text-muted-foreground">{ROLE_LABELS[user.role]}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={logout}>
              <LogOut aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </aside>
        <div>
          <header className="flex min-h-16 items-center border-b px-4 py-2 md:px-7">
            {user.company ? <b>{user.company.name}</b> : <CompanySelector />}
          </header>
          <main className="grid max-w-6xl content-start gap-6 p-4 md:p-7">
            <Outlet />
          </main>
        </div>
      </div>
    </CompanyScopeContext>
  )
}
