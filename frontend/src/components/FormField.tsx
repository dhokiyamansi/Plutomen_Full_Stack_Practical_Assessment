import { useId, type ComponentProps, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'

interface FieldProps {
  label: string
  error?: string
  hint?: string
}
interface ControlProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

/** A label, a control, and the message beside it. */
function FormField({
  label,
  error,
  hint,
  children,
}: FieldProps & { children: (control: ControlProps) => ReactNode }) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        'aria-invalid': !!error,
        'aria-describedby': note ? `${id}-note` : undefined,
      })}
      {note && (
        <p
          id={`${id}-note`}
          role={error ? 'alert' : undefined}
          className={error ? 'text-sm font-medium text-destructive' : 'text-sm text-muted-foreground'}
        >
          {note}
        </p>
      )}
    </div>
  )
}

export function TextField({ label, error, hint, ...props }: FieldProps & ComponentProps<'input'>) {
  return (
    <FormField label={label} error={error} hint={hint}>
      {(control) => <Input {...props} {...control} />}
    </FormField>
  )
}

export function SelectField({
  label,
  error,
  hint,
  ...props
}: FieldProps & ComponentProps<typeof NativeSelect>) {
  return (
    <FormField label={label} error={error} hint={hint}>
      {(control) => <NativeSelect className="w-full" {...props} {...control} />}
    </FormField>
  )
}
