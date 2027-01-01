import { loginSchema, type LoginInput } from '@checklist/shared'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Navigate } from 'react-router'
import { TextField } from '@/components/FormField'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { readApiError } from '@/services/api'
import { useAuth } from './authContext'

// Matches backend/prisma/seed/data.ts. Left out of production builds.
const DEMO_PASSWORD = 'Demo@1234'
const demoAccounts = import.meta.env.DEV
  ? [
      { name: 'Asha Rao', role: 'Super Admin', email: 'asha@example.com' },
      { name: 'Rohan Mehta', role: 'Admin, Vayu Equipment Services', email: 'rohan@vayu.example.com' },
      { name: 'Kavya Nair', role: 'User, Vayu Equipment Services', email: 'kavya@vayu.example.com' },
    ].map((account) => ({ ...account, password: DEMO_PASSWORD }))
  : []

export function LoginPage() {
  const { user, login } = useAuth()
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })
  const { errors, isSubmitting } = form.formState

  if (user) return <Navigate to="/" replace />

  const onSubmit = form.handleSubmit(async (input) => {
    try {
      await login(input)
    } catch (error) {
      form.setError('root', { message: readApiError(error).message })
    }
  })

  return (
    <div className="grid min-h-dvh md:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col justify-between gap-4 bg-sidebar p-6 md:p-14">
        <Logo />
        <p className="text-lg md:text-2xl md:font-semibold">
          Inspections for every site, in the format each company needs.
        </p>
      </div>
      <main className="grid w-full max-w-lg content-center gap-6 p-6 md:p-14">
        <div className="grid gap-1.5">
          <h1 className="text-3xl font-bold tracking-tight">Sign in</h1>
          <p className="text-muted-foreground">Use the account your admin gave you.</p>
        </div>
        <form noValidate className="grid gap-4" onSubmit={(event) => void onSubmit(event)}>
          <TextField
            label="Email"
            type="email"
            autoComplete="username"
            error={errors.email?.message}
            {...form.register('email')}
          />
          <TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...form.register('password')}
          />
          {errors.root && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {errors.root.message}
            </p>
          )}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        {demoAccounts.length > 0 && (
          <section className="grid gap-2">
            <h2 className="font-semibold">Demo accounts</h2>
            {demoAccounts.map(({ name, role, email, password }) => (
              <Button
                key={email}
                variant="outline"
                className="h-auto min-h-10 flex-wrap justify-between py-2"
                disabled={isSubmitting}
                onClick={() => {
                  form.reset({ email, password })
                  void onSubmit()
                }}
              >
                {name}
                <span className="font-normal text-muted-foreground">{role}</span>
              </Button>
            ))}
          </section>
        )}
      </main>
    </div>
  )
}
