import type { CompanyView } from '@checklist/shared'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { columnsFor } from '@/components/data-table/columns'
import { DataTable } from '@/components/data-table/DataTable'
import { useListState } from '@/components/data-table/useListState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { useCompanyScope } from '@/layout/companyScope'
import { sections } from '@/layout/navigation'
import { formatDate } from '@/lib/dates'
import { listCompanies } from '@/services/companies'
import { RegisterCompanyDialog } from './RegisterCompanyDialog'

const column = columnsFor<CompanyView>()

export function CompaniesPage() {
  const navigate = useNavigate()
  const { setCompanyId } = useCompanyScope()
  const [registering, setRegistering] = useState(false)
  const list = useListState({ sortBy: 'name', sortOrder: 'asc' })
  const query = useQuery({
    queryKey: ['companies', list.params],
    queryFn: () => listCompanies(list.params),
    placeholderData: keepPreviousData,
  })

  const columns = useMemo(
    () =>
      column.columns([
        column.accessor('name', { header: 'Company', cell: (c) => <b>{c.getValue()}</b> }),
        column.accessor('adminName', { header: 'Admin', enableSorting: false }),
        column.accessor('userCount', { header: 'Users', enableSorting: false }),
        column.accessor('templateCount', { header: 'Checklists', enableSorting: false }),
        column.accessor('submittedCount', { header: 'Submitted', enableSorting: false }),
        column.accessor('createdAt', {
          header: 'Registered',
          cell: (c) => formatDate(c.getValue()),
        }),
        column.display({
          id: 'actions',
          header: '',
          cell: ({ row }) => (
            <Button
              variant="link"
              size="sm"
              className="justify-self-start"
              aria-label={`Open ${row.original.name}`}
              onClick={() => {
                setCompanyId(row.original.id)
                void navigate(sections.users.path)
              }}
            >
              Open
            </Button>
          ),
        }),
      ]),
    [navigate, setCompanyId],
  )

  return (
    <>
      <PageHeader
        title="Companies"
        description="Each company has its own users, checklists and reports."
      >
        <Button onClick={() => setRegistering(true)}>Register company</Button>
      </PageHeader>
      <DataTable
        columns={columns}
        query={query}
        list={list}
        searchLabel="Search companies"
        emptyMessage="No companies yet. Register the first one."
      />
      {registering && <RegisterCompanyDialog onClose={() => setRegistering(false)} />}
    </>
  )
}
