import { createContext, useContext } from 'react'

interface CompanyScope {
  /** The company a Super Admin is working in. Undefined means all companies. */
  companyId: string | undefined
  setCompanyId: (companyId: string | undefined) => void
}

export const CompanyScopeContext = createContext<CompanyScope | null>(null)

export function useCompanyScope(): CompanyScope {
  const scope = useContext(CompanyScopeContext)
  if (!scope) throw new Error('useCompanyScope needs the AppLayout')
  return scope
}
