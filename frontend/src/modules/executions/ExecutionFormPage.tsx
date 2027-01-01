import { useQuery } from '@tanstack/react-query'
import { Navigate, useParams } from 'react-router'
import { QueryState } from '@/components/QueryState'
import { useCurrentUser } from '@/modules/auth/authContext'
import { getExecution } from '@/services/executions'
import { ExecutionForm } from './ExecutionForm'

export function ExecutionFormPage() {
  const { id = '' } = useParams()
  const user = useCurrentUser()
  const query = useQuery({
    queryKey: ['executions', 'view', id],
    queryFn: () => getExecution(id),
    refetchOnWindowFocus: false,
  })
  // The form copies the answers once, so it must not start from old cached ones.
  if (query.isError || !query.data || !query.isFetchedAfterMount) {
    return <QueryState error={query.error} backTo="/checklists" backLabel="Back to checklists" />
  }
  const execution = query.data
  const canEdit = execution.status === 'DRAFT' && execution.executedBy.id === user.id
  return canEdit ? (
    <ExecutionForm key={id} execution={execution} />
  ) : (
    <Navigate to={`/reports/${id}`} replace />
  )
}
