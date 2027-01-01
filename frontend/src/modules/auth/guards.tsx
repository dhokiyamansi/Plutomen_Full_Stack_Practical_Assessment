import type { Role } from '@checklist/shared'
import { Navigate, Outlet } from 'react-router'
import { Button } from '@/components/ui/button'
import { homePath } from '@/layout/navigation'
import { useAuth, useCurrentUser } from './authContext'

/** These guards only decide what to show. The API checks every request itself. */
export function RequireLogin() {
  const { user, isLoading, isError, retry } = useAuth()
  if (isLoading) {
    return (
      <p role="status" className="p-10 text-center text-muted-foreground">
        Loading…
      </p>
    )
  }
  if (isError) {
    return (
      <div role="alert" className="grid justify-items-center gap-3 p-10">
        <p>The server could not be reached.</p>
        <Button onClick={retry}>Try again</Button>
      </div>
    )
  }
  return user ? <Outlet /> : <Navigate to="/login" replace />
}

export function RequireRole({ roles }: { roles: readonly Role[] }) {
  const { role } = useCurrentUser()
  return roles.includes(role) ? <Outlet /> : <Navigate to="/" replace />
}

export function HomeRedirect() {
  return <Navigate to={homePath[useCurrentUser().role]} replace />
}
