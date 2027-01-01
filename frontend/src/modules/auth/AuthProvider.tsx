import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { toast } from 'react-toastify'
import { clearToken, getToken, onTokenChangedElsewhere, saveToken } from '@/lib/session'
import { setSessionExpiredHandler } from '@/services/api'
import * as authApi from '@/services/auth'
import { AuthContext, type Auth } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [hasToken, setHasToken] = useState(() => getToken() !== null)
  const me = useQuery({ queryKey: ['me'], queryFn: authApi.getMe, enabled: hasToken })

  const logout = useCallback(() => {
    clearToken()
    setHasToken(false)
    // The next person to sign in must not see this user's data.
    queryClient.clear()
  }, [queryClient])

  useEffect(() => {
    setSessionExpiredHandler(() => {
      logout()
      toast.info('Your session has ended. Sign in again.', { toastId: 'session-ended' })
    })
    return onTokenChangedElsewhere(() => window.location.reload())
  }, [logout])

  const login: Auth['login'] = async (input) => {
    const { token, user } = await authApi.login(input)
    saveToken(token)
    queryClient.setQueryData(['me'], user)
    setHasToken(true)
  }

  return (
    <AuthContext
      value={{
        user: hasToken ? (me.data ?? null) : null,
        isLoading: hasToken && me.isPending,
        isError: hasToken && me.isError && !me.data,
        retry: () => void me.refetch(),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext>
  )
}
