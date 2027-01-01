import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { readApiError } from '@/services/api'
import { getTemplate } from '@/services/templates'
import { TemplateBuilder } from './TemplateBuilder'

export function NewTemplatePage() {
  return <TemplateBuilder />
}

export function EditTemplatePage() {
  const { id = '' } = useParams()
  const query = useQuery({
    queryKey: ['templates', 'view', id],
    queryFn: () => getTemplate(id),
    refetchOnWindowFocus: false,
  })

  if (query.isError) {
    return (
      <div role="alert" className="grid justify-items-center gap-3 rounded-lg bg-muted p-9">
        <p>{readApiError(query.error).message}</p>
        <Button variant="outline" asChild>
          <Link to="/templates">Back to templates</Link>
        </Button>
      </div>
    )
  }
  // The builder copies the template once, so it must not start from an old cached one.
  if (!query.data || !query.isFetchedAfterMount) {
    return (
      <p role="status" className="p-9 text-center text-muted-foreground">
        Loading…
      </p>
    )
  }
  return <TemplateBuilder key={id} template={query.data} />
}
