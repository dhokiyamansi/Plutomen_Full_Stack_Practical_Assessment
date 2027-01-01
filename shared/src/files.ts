/** File types a question may allow, with what each one looks like on disk. */
export const FILE_TYPES = {
  JPG: { mimeType: 'image/jpeg', extensions: ['.jpg', '.jpeg'] },
  PNG: { mimeType: 'image/png', extensions: ['.png'] },
  PDF: { mimeType: 'application/pdf', extensions: ['.pdf'] },
  DOCX: {
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    extensions: ['.docx'],
  },
  XLSX: {
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    extensions: ['.xlsx'],
  },
  CSV: { mimeType: 'text/csv', extensions: ['.csv'] },
  TXT: { mimeType: 'text/plain', extensions: ['.txt'] },
} as const

export type FileType = keyof typeof FILE_TYPES

export const IMAGE_FILE_TYPES = ['JPG', 'PNG'] as const
export const DOCUMENT_FILE_TYPES = ['PDF', 'DOCX', 'XLSX', 'CSV', 'TXT'] as const

/** Upper limit a template may set for one upload. */
export const MAX_UPLOAD_MB = 25
