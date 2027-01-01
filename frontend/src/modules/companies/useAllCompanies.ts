import { useQuery } from '@tanstack/react-query'
import { listAllCompanies } from '@/services/companies'

/** For choosing a company. Super Admin only. */
export const useAllCompanies = (enabled = true) =>
  useQuery({ queryKey: ['companies', 'all'], queryFn: listAllCompanies, enabled })
