import type { AttachmentView } from '@checklist/shared'
import { useQuery } from '@tanstack/react-query'
import { getAttachmentFile } from '@/services/executions'

/** As a data URL, which needs no cleaning up, unlike an object URL. */
async function loadImage(id: string): Promise<string> {
  const blob = await getAttachmentFile(id)
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** Loaded through the API rather than by address, because the request needs the login token. */
export function AttachmentImage({
  attachment: { id, originalName },
  className,
}: {
  attachment: AttachmentView
  className?: string
}) {
  const image = useQuery({
    queryKey: ['attachment', id],
    queryFn: () => loadImage(id),
    // A replaced file gets a new id, so this one never changes.
    staleTime: Infinity,
  })
  if (image.isError) {
    return <span className="text-sm text-muted-foreground">This image could not be loaded.</span>
  }
  if (!image.data) return <span className="text-sm text-muted-foreground">Loading image…</span>
  return <img src={image.data} alt={originalName} className={className} />
}
