import { useEffect } from 'react'
import { useBlocker } from 'react-router'
import { ConfirmDialog } from './ConfirmDialog'

/**
 * Asks before leaving the page with unsaved changes. `isDirty` is called when
 * leaving, so a ref set just before navigating away is respected.
 */
export function UnsavedChangesGuard({ isDirty }: { isDirty: () => boolean }) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      currentLocation.pathname !== nextLocation.pathname && isDirty(),
  )

  // Closing or reloading the tab can only show the browser's own message.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (isDirty()) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])

  if (blocker.state !== 'blocked') return null
  return (
    <ConfirmDialog
      title="Leave without saving?"
      description="Your latest changes will be lost."
      confirmLabel="Leave"
      destructive
      onConfirm={() => blocker.proceed()}
      onClose={() => blocker.reset()}
    />
  )
}
