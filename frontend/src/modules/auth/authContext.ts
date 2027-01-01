import type { LoginInput, UserView } from '@checklist/shared'
import { createContext, useContext } from 'react'

export interface Auth {
  /** Null when signed out. */
  user: UserView | null
  /** Checking a saved session, before we know who the user is. */
  isLoading: boolean
  /** The saved session could not be checked, for example because the API is down. */
  isError: boolean
  retry: () => void
  login: (input: LoginInput) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth needs an AuthProvider')
  return auth
}

/** The signed-in user, for screens inside the layout. */
export function useCurrentUser(): UserView {
  const { user } = useAuth()
  if (!user) throw new Error('useCurrentUser was used while signed out')
  return user
}
