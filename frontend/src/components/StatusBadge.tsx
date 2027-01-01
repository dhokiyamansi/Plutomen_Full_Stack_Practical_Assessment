import { STATUS_LABELS, type ExecutionStatus } from '@checklist/shared'
import { Badge } from '@/components/ui/badge'

export function StatusBadge({ status }: { status: ExecutionStatus }) {
  return (
    <Badge
      className={
        status === 'DRAFT' ? 'bg-draft text-draft-foreground' : 'bg-accent text-primary'
      }
    >
      {STATUS_LABELS[status]}
    </Badge>
  )
}
