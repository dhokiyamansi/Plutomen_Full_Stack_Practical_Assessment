const KEY = 'checklist.token'

export const getToken = () => localStorage.getItem(KEY)
export const saveToken = (token: string) => localStorage.setItem(KEY, token)
export const clearToken = () => localStorage.removeItem(KEY)

/** Calls back when another tab signs in or out. */
export function onTokenChangedElsewhere(callback: () => void) {
  const listener = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) callback()
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}
