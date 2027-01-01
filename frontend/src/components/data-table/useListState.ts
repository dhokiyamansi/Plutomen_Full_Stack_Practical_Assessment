import { useEffect, useState } from 'react'
import { DEFAULT_PAGE_SIZE } from '@checklist/shared'

export interface Sort {
  sortBy: string
  sortOrder: 'asc' | 'desc'
}

/** Page, search and sort of one list. `params` is what to send to the API. */
export function useListState(defaultSort: Sort) {
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState(defaultSort)
  const [searchText, setSearchText] = useState('')
  const [search, setSearch] = useState('')

  // Wait for a pause in typing before asking the API.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchText)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchText])

  return {
    params: { page, pageSize: DEFAULT_PAGE_SIZE, search, ...sort },
    setPage,
    searchText,
    setSearchText,
    sort,
    setSort: (next: Sort) => {
      setSort(next)
      setPage(1)
    },
  }
}

export type ListState = ReturnType<typeof useListState>
