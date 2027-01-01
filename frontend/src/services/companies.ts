import { MAX_PAGE_SIZE, type CompanyView, type RegisterCompanyInput } from '@checklist/shared'
import { api, type ApiResponse, type ListParams, type ListResponse } from './api'

export async function listCompanies(params: ListParams) {
  const { data } = await api.get<ListResponse<CompanyView>>('/companies', { params })
  return data
}

/** Every company, for choosing one from a list. */
export async function listAllCompanies() {
  const companies: CompanyView[] = []
  for (let page = 1; ; page++) {
    const { data, meta } = await listCompanies({ page, pageSize: MAX_PAGE_SIZE })
    companies.push(...data)
    if (page * MAX_PAGE_SIZE >= meta.total) return companies
  }
}

export async function registerCompany(input: RegisterCompanyInput) {
  const { data } = await api.post<ApiResponse<CompanyView>>('/companies', input)
  return data
}
