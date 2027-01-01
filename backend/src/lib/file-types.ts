import { FILE_TYPES, fileTypeFromName, type FileType } from '@checklist/shared'
import { fileTypeFromBuffer } from 'file-type'

/** Text has no control characters other than tab, line breaks and form feed. */
function looksLikeText(content: Buffer): boolean {
  return !content.some((byte) => byte < 32 && ![9, 10, 12, 13].includes(byte))
}

/**
 * Finds a file's type from its content, so renaming a file does not get it accepted.
 * CSV and TXT have no signature: their content must be text, and the name tells them apart.
 */
export async function detectFileType(
  content: Buffer,
  originalName: string,
): Promise<FileType | undefined> {
  const named = fileTypeFromName(originalName)
  if ((named === 'CSV' || named === 'TXT') && looksLikeText(content)) return named
  const detected = await fileTypeFromBuffer(content)
  return (Object.keys(FILE_TYPES) as FileType[]).find(
    (type) => FILE_TYPES[type].mimeType === detected?.mime,
  )
}
