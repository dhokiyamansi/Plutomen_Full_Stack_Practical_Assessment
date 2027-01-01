import {
  EXECUTION_STATUSES,
  STATUS_LABELS,
  type ExecutionStatus,
  type ExecutionSummary,
} from '@checklist/shared'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { columnsFor } from '@/components/data-table/columns'
import { DataTable } from '@/components/data-table/DataTable'
import { useListState } from '@/components/data-table/useListState'
import { SelectField, TextField } from '@/components/FormField'
import { PageHeader } from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { NativeSelectOption } from '@/components/ui/native-select'
import { useCompanyScope } from '@/layout/companyScope'
import { formatDateTime, startOfDay } from '@/lib/dates'
import { useCurrentUser } from '@/modules/auth/authContext'
import { getFilterOptions, listExecutions } from '@/services/executions'

export function ReportsPage() {
  const { companyId } = useCompanyScope()
  const isUser = useCurrentUser().role === 'USER'
  return (
    <>
      <PageHeader
        title="Reports"
        description={isUser ? 'Your own checklists.' : 'Everything that was started or submitted.'}
      />
      {/* The key resets the page, search and filters when the company changes. */}
      <ReportsTable key={companyId ?? 'all'} companyId={companyId} />
    </>
  )
}

const NO_FILTERS = { from: '', to: '', templateId: '', status: '', executedById: '' }
type Filters = typeof NO_FILTERS

const column = columnsFor<ExecutionSummary>()

function ReportsTable({ companyId }: { companyId: string | undefined }) {
  const user = useCurrentUser()
  const list = useListState({ sortBy: 'executionDate', sortOrder: 'desc' })
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const { setPage } = list
  const change = (part: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...part }))
    setPage(1)
  }

  const params = {
    ...list.params,
    companyId,
    // Whole days in the user's own time zone.
    from: filters.from ? startOfDay(filters.from) : undefined,
    to: filters.to ? startOfDay(filters.to, 1) : undefined,
    templateId: filters.templateId || undefined,
    status: (filters.status as ExecutionStatus) || undefined,
    executedById: filters.executedById || undefined,
  }
  const query = useQuery({
    queryKey: ['executions', 'list', params],
    queryFn: () => listExecutions(params),
    placeholderData: keepPreviousData,
  })
  const options = useQuery({
    queryKey: ['executions', 'filters', companyId],
    queryFn: () => getFilterOptions(companyId),
  })

  const showCompany = !user.company && !companyId
  const columns = useMemo(
    () =>
      column.columns([
        column.accessor('templateName', {
          header: 'Checklist',
          cell: (c) => <b>{c.getValue()}</b>,
        }),
        ...(showCompany
          ? [
              column.accessor((execution) => execution.company.name, {
                id: 'company',
                header: 'Company',
                enableSorting: false,
              }),
            ]
          : []),
        column.accessor('executionDate', {
          header: 'Date',
          cell: (c) => formatDateTime(c.getValue()),
        }),
        column.accessor((execution) => execution.executedBy.name, {
          id: 'executedBy',
          header: 'Executed by',
        }),
        column.accessor('status', {
          header: 'Status',
          cell: (c) => <StatusBadge status={c.getValue()} />,
        }),
        column.display({
          id: 'actions',
          header: '',
          cell: ({ row: { original: execution } }) => (
            <Button variant="link" size="sm" className="justify-self-start" asChild>
              <Link
                to={`/reports/${execution.id}`}
                aria-label={`View ${execution.templateName} by ${execution.executedBy.name}`}
              >
                View
              </Link>
            </Button>
          ),
        }),
      ]),
    [showCompany],
  )

  const isFiltered = Object.values(filters).some(Boolean)
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] items-end gap-3 rounded-lg bg-muted p-4">
        <TextField
          label="From"
          type="date"
          max={filters.to || undefined}
          value={filters.from}
          onChange={(event) => change({ from: event.target.value })}
        />
        <TextField
          label="To"
          type="date"
          min={filters.from || undefined}
          value={filters.to}
          onChange={(event) => change({ to: event.target.value })}
        />
        <SelectField
          label="Checklist"
          value={filters.templateId}
          onChange={(event) => change({ templateId: event.target.value })}
        >
          <NativeSelectOption value="">All checklists</NativeSelectOption>
          {options.data?.templates.map(({ id, name, companyName }) => (
            <NativeSelectOption key={id} value={id}>
              {showCompany ? `${name} (${companyName})` : name}
            </NativeSelectOption>
          ))}
        </SelectField>
        <SelectField
          label="Status"
          value={filters.status}
          onChange={(event) => change({ status: event.target.value })}
        >
          <NativeSelectOption value="">Any status</NativeSelectOption>
          {EXECUTION_STATUSES.map((status) => (
            <NativeSelectOption key={status} value={status}>
              {STATUS_LABELS[status]}
            </NativeSelectOption>
          ))}
        </SelectField>
        {/* A User only ever sees their own. */}
        {user.role !== 'USER' && (
          <SelectField
            label="Executed by"
            value={filters.executedById}
            onChange={(event) => change({ executedById: event.target.value })}
          >
            <NativeSelectOption value="">Anyone</NativeSelectOption>
            {options.data?.executors.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </SelectField>
        )}
        <Button variant="outline" disabled={!isFiltered} onClick={() => change(NO_FILTERS)}>
          Clear filters
        </Button>
      </div>
      <DataTable
        columns={columns}
        query={query}
        list={list}
        searchLabel={user.role === 'USER' ? 'Search by checklist' : 'Search by checklist or person'}
        emptyMessage={
          isFiltered ? 'No records match these filters.' : 'No checklists have been started yet.'
        }
      />
    </>
  )
}
