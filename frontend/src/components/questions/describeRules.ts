import type { Question } from '@checklist/shared'
import { formatPlainDate } from '@/lib/dates'

/** The limits of a question in words, shown under its input. */
export function describeRules({ type, config }: Question): string | undefined {
  switch (type) {
    case 'TEXT': {
      const { minLength: min, maxLength: max } = config
      if (min && max) return `${min} to ${max} characters`
      if (min) return `At least ${min} characters`
      return max ? `Up to ${max} characters` : undefined
    }
    case 'NUMBER': {
      const { min, max } = config
      if (min !== undefined && max !== undefined) return `Between ${min} and ${max}`
      if (min !== undefined) return `${min} or more`
      return max !== undefined ? `${max} or less` : undefined
    }
    case 'DATE': {
      const { min, max } = config
      if (min && max) return `From ${formatPlainDate(min)} to ${formatPlainDate(max)}`
      if (min) return `On or after ${formatPlainDate(min)}`
      return max ? `On or before ${formatPlainDate(max)}` : undefined
    }
    case 'SINGLE_SELECT':
      return 'Choose one'
    case 'MULTI_SELECT':
      return 'Choose any that apply'
    case 'IMAGE':
    case 'FILE': {
      const size = Number.isFinite(config.maxSizeMb) ? `, up to ${config.maxSizeMb} MB` : ''
      return `${config.allowedTypes.join(', ')}${size}`
    }
    case 'BOOLEAN':
      return undefined
  }
}
