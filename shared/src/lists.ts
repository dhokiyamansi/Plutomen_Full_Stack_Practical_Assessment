import { z } from 'zod'

export const DEFAULT_PAGE_SIZE = 10
export const MAX_PAGE_SIZE = 100

/** Query string shared by every list. Sorting is limited to the given columns. */
export const listQuerySchema = <const T extends readonly [string, ...string[]]>(
  sortColumns: T,
  defaultSort: { sortBy: T[number]; sortOrder: 'asc' | 'desc' },
) =>
  z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
    search: z.string().trim().max(100).default(''),
    sortBy: z.enum(sortColumns).default(defaultSort.sortBy as never),
    sortOrder: z.enum(['asc', 'desc']).default(defaultSort.sortOrder),
  })

export interface PageMeta {
  page: number
  pageSize: number
  total: number
}
