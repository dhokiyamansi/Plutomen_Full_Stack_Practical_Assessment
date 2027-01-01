import { useTable, type ColumnDef, type RowData } from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import type { ListResponse } from '@/services/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { features } from './columns'
import type { ListState } from './useListState'

interface Props<Row extends RowData> {
  // Each column has its own value type, which an array cannot express.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<typeof features, Row, any>[]
  /** From useQuery, with keepPreviousData so the page does not flicker. */
  query: {
    data?: ListResponse<Row>
    isError: boolean
    isPlaceholderData: boolean
    refetch: () => unknown
  }
  list: ListState
  /** Leave out for a list without a search box. */
  searchLabel?: string
  emptyMessage: string
}

const NO_ROWS: never[] = []

/** Sorting, searching and paging all happen in the API, so they cover every record. */
export function DataTable<Row extends RowData>({
  columns,
  query,
  list,
  searchLabel,
  emptyMessage,
}: Props<Row>) {
  const table = useTable({
    features,
    columns,
    data: query.data?.data ?? NO_ROWS,
    manualSorting: true,
    enableSortingRemoval: false,
    sortDescFirst: false,
    state: { sorting: [{ id: list.sort.sortBy, desc: list.sort.sortOrder === 'desc' }] },
    onSortingChange: (updater) => {
      const current = [{ id: list.sort.sortBy, desc: list.sort.sortOrder === 'desc' }]
      const [next] = typeof updater === 'function' ? updater(current) : updater
      if (next) list.setSort({ sortBy: next.id, sortOrder: next.desc ? 'desc' : 'asc' })
    },
  })
  const rows = table.getRowModel().rows

  return (
    <div className="grid gap-4">
      {searchLabel && (
        <Input
          type="search"
          aria-label={searchLabel}
          placeholder={searchLabel}
          className="max-w-sm"
          value={list.searchText}
          onChange={(event) => list.setSearchText(event.target.value)}
        />
      )}

      {query.isError ? (
        <div role="alert" className="grid justify-items-center gap-3 rounded-lg bg-muted p-9">
          <p>This list could not be loaded.</p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : !query.data ? (
        <p role="status" className="p-9 text-center text-muted-foreground">
          Loading…
        </p>
      ) : rows.length === 0 ? (
        <p role="status" className="rounded-lg bg-muted p-9 text-center">
          {list.params.search ? `Nothing matches “${list.params.search}”.` : emptyMessage}
        </p>
      ) : (
        <Table aria-busy={query.isPlaceholderData} className="aria-busy:opacity-60">
          {/* On a phone each row becomes a card, and cells show their own label. */}
          <TableHeader className="max-sm:sr-only">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted()
                  const Icon =
                    sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ChevronsUpDown
                  return (
                    <TableHead
                      key={header.id}
                      aria-sort={
                        sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : undefined
                      }
                      className="text-muted-foreground"
                    >
                      {header.column.getCanSort() ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded-sm hover:text-foreground"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <table.FlexRender header={header} />
                          <Icon className="size-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} className="max-sm:grid max-sm:py-2">
                {row.getAllCells().map((cell) => {
                  const { header } = cell.column.columnDef
                  return (
                    <TableCell
                      key={cell.id}
                      data-label={typeof header === 'string' ? header : ''}
                      className="wrap-anywhere whitespace-normal max-sm:grid max-sm:grid-cols-[7rem_1fr] max-sm:items-center max-sm:py-1 max-sm:before:text-muted-foreground max-sm:before:content-[attr(data-label)]"
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {query.data && !query.isError && <Pagination meta={query.data.meta} onPage={list.setPage} />}
    </div>
  )
}

function Pagination({
  meta: { page, pageSize, total },
  onPage,
}: {
  meta: ListResponse<unknown>['meta']
  onPage: (page: number) => void
}) {
  const pages = Math.ceil(total / pageSize)
  if (pages <= 1) return null
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">
        {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total}
      </span>
      <div className="flex gap-2">
        <Button variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <Button variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  )
}
