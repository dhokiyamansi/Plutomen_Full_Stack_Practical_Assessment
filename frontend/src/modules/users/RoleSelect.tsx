import { ASSIGNABLE_ROLES, ROLE_LABELS } from '@checklist/shared'
import type { ComponentProps } from 'react'
import { SelectField } from '@/components/FormField'
import { NativeSelectOption } from '@/components/ui/native-select'

export function RoleSelect(props: Omit<ComponentProps<typeof SelectField>, 'label' | 'children'>) {
  return (
    <SelectField label="Role" {...props}>
      {ASSIGNABLE_ROLES.map((role) => (
        <NativeSelectOption key={role} value={role}>
          {ROLE_LABELS[role]}
        </NativeSelectOption>
      ))}
    </SelectField>
  )
}
