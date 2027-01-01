import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { QueryState } from '@/components/QueryState'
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

  // The builder copies the template once, so it must not start from an old cached one.
  if (query.isError || !query.data || !query.isFetchedAfterMount) {
    return <QueryState error={query.error} backTo="/templates" backLabel="Back to templates" />
  }
  return <TemplateBuilder key={id} template={query.data} />
}
