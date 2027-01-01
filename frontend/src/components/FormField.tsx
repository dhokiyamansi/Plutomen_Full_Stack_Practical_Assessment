import { useId, type ComponentProps, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'

interface FieldProps {
  label: ReactNode
  error?: string
  hint?: string
}
interface ControlProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

interface FormFieldProps extends FieldProps {
  /** For several controls that answer one question, such as radio buttons. */
  group?: boolean
  children: (control: ControlProps) => ReactNode
}

/** A label, a control, and the message beside it. */
export function FormField({ label, error, hint, group, children }: FormFieldProps) {
  const id = useId()
  const note = error ?? hint
  const describedBy = note ? `${id}-note` : undefined
  return (
    <div
      className="grid content-start gap-1.5"
      {...(group && {
        role: 'group',
        'aria-labelledby': `${id}-label`,
        'aria-describedby': describedBy,
      })}
    >
      {group ? (
        <span id={`${id}-label`} className="text-sm leading-snug font-medium">
          {label}
        </span>
      ) : (
        <Label htmlFor={id} className="block leading-snug">
          {label}
        </Label>
      )}
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': describedBy })}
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

export function TextAreaField({
  label,
  error,
  hint,
  ...props
}: FieldProps & ComponentProps<'textarea'>) {
  return (
    <FormField label={label} error={error} hint={hint}>
      {(control) => <Textarea {...props} {...control} />}
    </FormField>
  )
}
