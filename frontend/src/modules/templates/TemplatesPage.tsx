import type { TemplateSummary } from '@checklist/shared'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'react-toastify'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { columnsFor } from '@/components/data-table/columns'
import { DataTable } from '@/components/data-table/DataTable'
import { useListState } from '@/components/data-table/useListState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { useCompanyScope } from '@/layout/companyScope'
import { formatDate } from '@/lib/dates'
import { useCurrentUser } from '@/modules/auth/authContext'
import { readApiError } from '@/services/api'
import { deleteTemplate, listTemplates } from '@/services/templates'

const column = columnsFor<TemplateSummary>()

export function TemplatesPage() {
  const { companyId } = useCompanyScope()
  return (
    <>
      <PageHeader
        title="Checklist templates"
        description="Changes apply to new executions only."
      >
        <Button asChild>
          <Link to="/templates/new">New template</Link>
        </Button>
      </PageHeader>
      {/* The key resets the page and search when the company changes. */}
      <TemplatesTable key={companyId ?? 'all'} companyId={companyId} />
    </>
  )
}

function TemplatesTable({ companyId }: { companyId: string | undefined }) {
  const showCompany = useCurrentUser().role === 'SUPER_ADMIN' && !companyId
  const queryClient = useQueryClient()
  const [deleting, setDeleting] = useState<TemplateSummary>()
  const list = useListState({ sortBy: 'createdAt', sortOrder: 'desc' })
  const params = { ...list.params, companyId }
  const query = useQuery({
    queryKey: ['templates', 'list', params],
    queryFn: () => listTemplates(params),
    placeholderData: keepPreviousData,
  })

  const remove = useMutation({
    mutationFn: (template: TemplateSummary) => deleteTemplate(template.id),
    onSuccess: ({ message }) => {
      toast.success(message)
      // Deleting the last row of the last page would otherwise leave an empty page.
      if (query.data?.data.length === 1) list.setPage(Math.max(1, list.params.page - 1))
    },
    onError: (error) => toast.error(readApiError(error).message),
    onSettled: () => {
      setDeleting(undefined)
      void queryClient.invalidateQueries({ queryKey: ['templates'] })
      void queryClient.invalidateQueries({ queryKey: ['companies'] })
    },
  })

  const columns = useMemo(
    () =>
      column.columns([
        column.accessor('name', {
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
              column.accessor((template) => template.company.name, {
                id: 'company',
                header: 'Company',
                enableSorting: false,
              }),
            ]
          : []),
        column.accessor('questionCount', { header: 'Questions', enableSorting: false }),
        column.accessor('createdAt', { header: 'Created', cell: (c) => formatDate(c.getValue()) }),
        column.display({
          id: 'actions',
          header: '',
          cell: ({ row: { original: template } }) => (
            <div className="flex flex-wrap">
              <Button variant="link" size="sm" asChild>
                <Link to={`/templates/${template.id}`} aria-label={`Edit ${template.name}`}>
                  Edit
                </Link>
              </Button>
              <Button
                variant="link"
                size="sm"
                className="text-destructive"
                aria-label={`Delete ${template.name}`}
                onClick={() => setDeleting(template)}
              >
                Delete
              </Button>
            </div>
          ),
        }),
      ]),
    [showCompany],
  )

  return (
    <>
      <DataTable
        columns={columns}
        query={query}
        list={list}
        searchLabel="Search templates"
        emptyMessage="No templates yet. Create the first checklist."
      />
      {deleting && (
        <ConfirmDialog
          title={`Delete “${deleting.name}”?`}
          description="No one can start it again. Past reports stay available, and open drafts can still be finished."
          confirmLabel="Delete template"
          destructive
          pending={remove.isPending}
          onConfirm={() => remove.mutate(deleting)}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  )
}
