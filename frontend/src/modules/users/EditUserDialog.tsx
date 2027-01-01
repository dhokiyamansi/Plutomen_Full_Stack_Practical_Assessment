import { updateUserSchema, type UpdateUserInput, type UserView } from '@checklist/shared'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import { FormDialog } from '@/components/FormDialog'
import { TextField } from '@/components/FormField'
import { useCurrentUser } from '@/modules/auth/authContext'
import { showFormErrors } from '@/services/api'
import { updateUser } from '@/services/users'
import { RoleSelect } from './RoleSelect'

export function EditUserDialog({ user, onClose }: { user: UserView; onClose: () => void }) {
  const queryClient = useQueryClient()
  const isMe = useCurrentUser().id === user.id
  const form = useForm<UpdateUserInput>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      name: user.name,
      email: user.email,
      // Nobody can change their own role, so it is left out of the form.
      role: isMe || user.role === 'SUPER_ADMIN' ? undefined : user.role,
    },
  })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async (input) => {
    try {
      const { message } = await updateUser(user.id, input)
      toast.success(message)
      void queryClient.invalidateQueries({ queryKey: ['users'] })
      void queryClient.invalidateQueries({ queryKey: ['companies'] })
      if (isMe) void queryClient.invalidateQueries({ queryKey: ['me'] })
      onClose()
    } catch (error) {
      showFormErrors(error, form.setError, ['name', 'email', 'role'])
    }
  })

  return (
    <FormDialog
      title={`Edit ${user.name}`}
      description={isMe ? 'You cannot change your own role.' : 'Changes apply straight away.'}
      submitLabel="Save changes"
      pending={isSubmitting}
      onSubmit={onSubmit}
      onClose={onClose}
    >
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
      {!isMe && <RoleSelect error={errors.role?.message} {...form.register('role')} />}
    </FormDialog>
  )
}
