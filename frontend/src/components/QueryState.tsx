import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { readApiError } from '@/services/api'

/** What a page shows before its record has loaded, or when it cannot be loaded. */
export function QueryState({
  error,
  backTo,
  backLabel,
}: {
  error: unknown
  backTo: string
  backLabel: string
}) {
  if (!error) {
    return (
      <p role="status" className="p-9 text-center text-muted-foreground">
        Loading…
      </p>
    )
  }
  return (
    <div role="alert" className="grid justify-items-center gap-3 rounded-lg bg-muted p-9">
      <p>{readApiError(error).message}</p>
      <Button variant="outline" asChild>
        <Link to={backTo}>{backLabel}</Link>
      </Button>
    </div>
  )
}
