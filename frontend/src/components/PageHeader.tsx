import type { ReactNode } from 'react'

interface Props {
  title: string
  description?: string
  children?: ReactNode
}

/** Page title, with its main buttons as children. */
export function PageHeader({ title, description, children }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="grid gap-1.5">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {description && <p className="text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  )
}
