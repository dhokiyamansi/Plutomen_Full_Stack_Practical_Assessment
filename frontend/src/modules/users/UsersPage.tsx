import { ROLE_LABELS, type UserView } from '@checklist/shared'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { columnsFor } from '@/components/data-table/columns'
import { DataTable } from '@/components/data-table/DataTable'
import { useListState } from '@/components/data-table/useListState'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useCompanyScope } from '@/layout/companyScope'
import { useCurrentUser } from '@/modules/auth/authContext'
import { readApiError } from '@/services/api'
import { listUsers, updateUser } from '@/services/users'
import { AddUserDialog } from './AddUserDialog'
import { EditUserDialog } from './EditUserDialog'

const column = columnsFor<UserView>()

export function UsersPage() {
  const { companyId } = useCompanyScope()
  const [adding, setAdding] = useState(false)
  return (
    <>
      <PageHeader title="Users" description="People who can sign in, and what they can do.">
        <Button onClick={() => setAdding(true)}>Add user</Button>
      </PageHeader>
      {/* The key resets the page and search when the company changes. */}
      <UsersTable key={companyId ?? 'all'} companyId={companyId} />
      {adding && <AddUserDialog onClose={() => setAdding(false)} />}
    </>
  )
}

function UsersTable({ companyId }: { companyId: string | undefined }) {
  const me = useCurrentUser()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<UserView>()
  const [toggling, setToggling] = useState<UserView>()
  const list = useListState({ sortBy: 'name', sortOrder: 'asc' })
  const params = { ...list.params, companyId }
  const query = useQuery({
    queryKey: ['users', params],
    queryFn: () => listUsers(params),
    placeholderData: keepPreviousData,
  })

  const toggle = useMutation({
    mutationFn: (user: UserView) => updateUser(user.id, { isActive: !user.isActive }),
    onSuccess: ({ data }) => {
      toast.success(`${data.name} is now ${data.isActive ? 'active' : 'inactive'}.`)
      void queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (error) => toast.error(readApiError(error).message),
    onSettled: () => setToggling(undefined),
  })

  const showCompany = me.role === 'SUPER_ADMIN' && !companyId
  const columns = useMemo(
    () =>
      column.columns([
        column.accessor('name', { header: 'Name', cell: (c) => <b>{c.getValue()}</b> }),
        column.accessor('email', { header: 'Email' }),
        ...(showCompany
          ? [
              column.accessor((user) => user.company?.name, {
                id: 'company',
                header: 'Company',
                enableSorting: false,
              }),
            ]
          : []),
        column.accessor('role', { header: 'Role', cell: (c) => ROLE_LABELS[c.getValue()] }),
        column.accessor('isActive', {
          header: 'Status',
          cell: (c) =>
            c.getValue() ? (
              <Badge className="bg-accent text-primary">Active</Badge>
            ) : (
              <Badge variant="secondary" className="text-muted-foreground">
                Inactive
              </Badge>
            ),
        }),
        column.display({
          id: 'actions',
          header: '',
          cell: ({ row: { original: user } }) => (
            <div className="flex flex-wrap items-center">
              <Button
                variant="link"
                size="sm"
                aria-label={`Edit ${user.name}`}
                onClick={() => setEditing(user)}
              >
                Edit
              </Button>
              {user.id === me.id ? (
                <span className="px-2.5 text-muted-foreground">You</span>
              ) : (
                <Button
                  variant="link"
                  size="sm"
                  className={user.isActive ? 'text-destructive' : undefined}
                  aria-label={`${user.isActive ? 'Deactivate' : 'Activate'} ${user.name}`}
                  onClick={() => setToggling(user)}
                >
                  {user.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              )}
            </div>
          ),
        }),
      ]),
    [me.id, showCompany],
  )

  return (
    <>
      <DataTable
        columns={columns}
        query={query}
        list={list}
        searchLabel="Search by name or email"
        emptyMessage="No users yet."
      />
      {editing && <EditUserDialog user={editing} onClose={() => setEditing(undefined)} />}
      {toggling && (
        <ConfirmDialog
          title={`${toggling.isActive ? 'Deactivate' : 'Activate'} ${toggling.name}?`}
          description={
            toggling.isActive
              ? 'They will be signed out and cannot sign in again until you activate them. Their records stay.'
              : 'They will be able to sign in again.'
          }
          confirmLabel={toggling.isActive ? 'Deactivate' : 'Activate'}
          destructive={toggling.isActive}
          pending={toggle.isPending}
          onConfirm={() => toggle.mutate(toggling)}
          onClose={() => setToggling(undefined)}
        />
      )}
    </>
  )
}
