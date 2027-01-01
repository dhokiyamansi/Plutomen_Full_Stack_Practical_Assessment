import { createUserSchema, type CreateUserInput } from '@checklist/shared'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import { FormDialog } from '@/components/FormDialog'
import { SelectField, TextField } from '@/components/FormField'
import { NativeSelectOption } from '@/components/ui/native-select'
import { useCompanyScope } from '@/layout/companyScope'
import { useCurrentUser } from '@/modules/auth/authContext'
import { useAllCompanies } from '@/modules/companies/useAllCompanies'
import { showFormErrors } from '@/services/api'
import { createUser } from '@/services/users'
import { RoleSelect } from './RoleSelect'

export function AddUserDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient()
  const isSuperAdmin = useCurrentUser().role === 'SUPER_ADMIN'
  const { companyId } = useCompanyScope()
  const companies = useAllCompanies(isSuperAdmin)
  const form = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      // Empty fails validation, so a Super Admin has to choose one.
      companyId: isSuperAdmin ? (companyId ?? '') : undefined,
      name: '',
      email: '',
      password: '',
      role: 'USER',
    },
  })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async (input) => {
    try {
      const { message } = await createUser(input)
      toast.success(message)
      void queryClient.invalidateQueries({ queryKey: ['users'] })
      void queryClient.invalidateQueries({ queryKey: ['companies'] })
      onClose()
    } catch (error) {
      showFormErrors(error, form.setError, ['companyId', 'name', 'email', 'password', 'role'])
    }
  })

  return (
    <FormDialog
      title="Add user"
      description="Give them the email and password so they can sign in."
      submitLabel="Add user"
      pending={isSubmitting}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      {/* Waits for the list, so the chosen company is there to be selected. */}
      {isSuperAdmin && companies.data && (
        <SelectField
          label="Company"
          error={errors.companyId?.message}
          {...form.register('companyId')}
        >
          <NativeSelectOption value="">Choose a company</NativeSelectOption>
          {companies.data.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </SelectField>
      )}
      <TextField
        label="Full name"
        autoComplete="off"
        error={errors.name?.message}
        {...form.register('name')}
      />
      <TextField
        label="Email"
        type="email"
        autoComplete="off"
        error={errors.email?.message}
        {...form.register('email')}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={errors.password?.message}
        {...form.register('password')}
      />
      <RoleSelect error={errors.role?.message} {...form.register('role')} />
    </FormDialog>
  )
}
