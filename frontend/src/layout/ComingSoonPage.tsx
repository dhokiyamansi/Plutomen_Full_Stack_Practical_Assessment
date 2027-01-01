import { PageHeader } from '@/components/PageHeader'

/** Stands in for a section until its stage is built. */
export function ComingSoonPage({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <p className="rounded-lg bg-muted p-9 text-center">This section is not built yet.</p>
    </>
  )
}
