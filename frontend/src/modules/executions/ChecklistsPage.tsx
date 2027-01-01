import type { ExecutionSummary, TemplateSummary } from '@checklist/shared'
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'react-toastify'
import { columnsFor } from '@/components/data-table/columns'
import { DataTable } from '@/components/data-table/DataTable'
import { useListState } from '@/components/data-table/useListState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { useCompanyScope } from '@/layout/companyScope'
import { formatDateTime } from '@/lib/dates'
import { useCurrentUser } from '@/modules/auth/authContext'
import { readApiError } from '@/services/api'
import { listExecutions, startExecution } from '@/services/executions'
import { listTemplates } from '@/services/templates'

export function ChecklistsPage() {
  const { companyId } = useCompanyScope()
  const key = companyId ?? 'all'
  return (
    <>
      <PageHeader title="Checklists" description="Choose one to start an inspection." />
      {/* The keys reset the page and search when the company changes. */}
      <Drafts key={`drafts-${key}`} companyId={companyId} />
      <AvailableChecklists key={`available-${key}`} companyId={companyId} />
    </>
  )
}

const draftColumn = columnsFor<ExecutionSummary>()

/** The user's own unfinished checklists. Hidden when there are none. */
function Drafts({ companyId }: { companyId: string | undefined }) {
  const user = useCurrentUser()
  const list = useListState({ sortBy: 'executionDate', sortOrder: 'desc' })
  const params = { ...list.params, companyId, status: 'DRAFT', executedById: user.id } as const
  const query = useQuery({
    queryKey: ['executions', 'list', params],
    queryFn: () => listExecutions(params),
    placeholderData: keepPreviousData,
  })
  const showCompany = !user.company && !companyId

  const columns = useMemo(
    () =>
      draftColumn.columns([
        draftColumn.accessor('templateName', {
          header: 'Checklist',
          cell: (c) => <b>{c.getValue()}</b>,
        }),
        ...(showCompany
          ? [
              draftColumn.accessor((draft) => draft.company.name, {
                id: 'company',
                header: 'Company',
                enableSorting: false,
              }),
            ]
          : []),
        draftColumn.accessor('executionDate', {
          header: 'Started',
          cell: (c) => formatDateTime(c.getValue()),
        }),
        draftColumn.accessor((draft) => `${draft.answeredCount} of ${draft.questionCount}`, {
          id: 'answered',
          header: 'Answered',
          enableSorting: false,
        }),
        draftColumn.display({
          id: 'actions',
          header: '',
          cell: ({ row: { original: draft } }) => (
            <Button variant="link" size="sm" className="justify-self-start" asChild>
              <Link to={`/checklists/${draft.id}`} aria-label={`Continue ${draft.templateName}`}>
                Continue
              </Link>
            </Button>
          ),
        }),
      ]),
    [showCompany],
  )

  if (query.data?.meta.total === 0) return null
  return (
    <section className="grid gap-3">
      <h2 className="text-lg font-semibold">Your drafts</h2>
      <DataTable columns={columns} query={query} list={list} emptyMessage="No drafts." />
    </section>
  )
}

const templateColumn = columnsFor<TemplateSummary>()

function AvailableChecklists({ companyId }: { companyId: string | undefined }) {
  const user = useCurrentUser()
  const navigate = useNavigate()
  const list = useListState({ sortBy: 'name', sortOrder: 'asc' })
  const params = { ...list.params, companyId }
  const query = useQuery({
    queryKey: ['templates', 'list', params],
    queryFn: () => listTemplates(params),
    placeholderData: keepPreviousData,
  })
  const { mutate: start, isPending } = useMutation({
    mutationFn: startExecution,
    onSuccess: ({ id }) => navigate(`/checklists/${id}`),
    onError: (error) => toast.error(readApiError(error).message),
  })
  const showCompany = !user.company && !companyId

  const columns = useMemo(
    () =>
      templateColumn.columns([
        templateColumn.accessor('name', {
          header: 'Checklist',
          cell: ({ row: { original: template } }) => (
            <div>
              <b>{template.name}</b>
              <p className="text-muted-foreground">{template.description}</p>
            </div>
          ),
        }),
        ...(showCompany
          ? [
              templateColumn.accessor((template) => template.company.name, {
                id: 'company',
                header: 'Company',
                enableSorting: false,
              }),
            ]
          : []),
        templateColumn.accessor('questionCount', { header: 'Questions', enableSorting: false }),
        templateColumn.display({
          id: 'actions',
          header: '',
          cell: ({ row: { original: template } }) => (
            <Button
              variant="outline"
              className="justify-self-start"
              disabled={isPending}
              aria-label={`Start ${template.name}`}
              onClick={() => start(template.id)}
            >
              Start
            </Button>
          ),
        }),
      ]),
    [showCompany, isPending, start],
  )

  return (
    <section className="grid gap-3">
      <h2 className="text-lg font-semibold">Available checklists</h2>
      <DataTable
        columns={columns}
        query={query}
        list={list}
        searchLabel="Search checklists"
        emptyMessage="No checklists yet. Your admin can add them."
      />
    </section>
  )
}
