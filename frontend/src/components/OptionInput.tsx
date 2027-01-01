import type { ComponentProps, ReactNode } from 'react'

/** A radio button or checkbox with a large, clickable box around it. */
export function OptionInput({
  children,
  ...props
}: ComponentProps<'input'> & { type: 'radio' | 'checkbox'; children: ReactNode }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg border bg-background px-3.5 py-1.5 text-sm wrap-anywhere has-checked:border-primary has-checked:bg-accent has-checked:font-semibold has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
      <input className="size-4.5 shrink-0 accent-primary outline-none" {...props} />
      {children}
    </label>
  )
}
