import { registerCompanySchema, type RegisterCompanyInput } from '@checklist/shared'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import { FormDialog } from '@/components/FormDialog'
import { TextField } from '@/components/FormField'
import { showFormErrors } from '@/services/api'
import { registerCompany } from '@/services/companies'

export function RegisterCompanyDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient()
  const form = useForm<RegisterCompanyInput>({
    resolver: zodResolver(registerCompanySchema),
    defaultValues: { name: '', admin: { name: '', email: '', password: '' } },
  })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async (input) => {
    try {
      const { message } = await registerCompany(input)
      toast.success(message)
      void queryClient.invalidateQueries({ queryKey: ['companies'] })
      onClose()
    } catch (error) {
      showFormErrors(error, form.setError, ['name', 'admin.name', 'admin.email', 'admin.password'])
    }
  })

  return (
    <FormDialog
      title="Register company"
      description="The first admin can then add users and checklists."
      submitLabel="Register company"
      pending={isSubmitting}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <TextField label="Company name" error={errors.name?.message} {...form.register('name')} />
      <h3 className="font-semibold">First admin</h3>
      <TextField
        label="Full name"
        autoComplete="off"
        error={errors.admin?.name?.message}
        {...form.register('admin.name')}
      />
      <TextField
        label="Email"
        type="email"
        autoComplete="off"
        error={errors.admin?.email?.message}
        {...form.register('admin.email')}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={errors.admin?.password?.message}
        {...form.register('admin.password')}
      />
    </FormDialog>
  )
}
