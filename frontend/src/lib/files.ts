import { FILE_TYPES, fileTypeFromName, type FileType, type UploadedFile } from '@checklist/shared'

/** For a file input's `accept`, for example .jpg,.jpeg,.png */
export const acceptFor = (types: readonly FileType[]) =>
  types.flatMap((type) => FILE_TYPES[type].extensions).join(',')

export const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

/** For checking a file before uploading it. Goes by its name; the API checks the content. */
export function describeFile({ name, size }: File): UploadedFile {
  const type = fileTypeFromName(name)
  return { mimeType: type ? FILE_TYPES[type].mimeType : 'unknown', size }
}

/** Saves data as a file on the user's computer. */
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Some browsers start the download a moment after the click.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
