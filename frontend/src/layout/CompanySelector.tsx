import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { useAllCompanies } from '@/modules/companies/useAllCompanies'
import { useCompanyScope } from './companyScope'

export function CompanySelector() {
  const { companyId, setCompanyId } = useCompanyScope()
  const companies = useAllCompanies()
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="company-scope">Company</Label>
      <NativeSelect
        id="company-scope"
        value={companyId ?? ''}
        onChange={(event) => setCompanyId(event.target.value || undefined)}
      >
        <NativeSelectOption value="">All companies</NativeSelectOption>
        {companies.data?.map(({ id, name }) => (
          <NativeSelectOption key={id} value={id}>
            {name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  )
}
