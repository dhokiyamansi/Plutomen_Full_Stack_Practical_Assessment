import { QUESTION_TYPE_LABELS } from '@checklist/shared'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { getHealth } from '@/services/health'

/** Placeholder that proves the setup works. The login screen replaces it. */
export function HomePage() {
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth })
  const status = health.isFetching
    ? 'Checking the API…'
    : health.isSuccess
      ? 'API and database are running.'
      : 'The API is not reachable. Start it with npm run dev.'

  return (
    <main className="mx-auto grid max-w-xl gap-4 p-6">
      <h1 className="text-3xl font-bold tracking-tight">Checklist Management</h1>
      <p role="status">{status}</p>
      <p className="text-muted-foreground">
        Question types: {Object.values(QUESTION_TYPE_LABELS).join(', ')}
      </p>
      <Button className="justify-self-start" onClick={() => void health.refetch()}>
        Check again
      </Button>
    </main>
  )
}
