import { FILE_TYPES, type FileType } from '@checklist/shared'

/** For a file input's `accept`, for example .jpg,.jpeg,.png */
export const acceptFor = (types: readonly FileType[]) =>
  types.flatMap((type) => FILE_TYPES[type].extensions).join(',')

export const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`
