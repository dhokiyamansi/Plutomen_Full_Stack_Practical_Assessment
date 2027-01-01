import { DOCUMENT_FILE_TYPES, IMAGE_FILE_TYPES, MAX_UPLOAD_MB } from '@checklist/shared'
import { FormField, TextAreaField, TextField } from '@/components/FormField'
import { OptionInput } from '@/components/OptionInput'
import { readNumber } from '@/lib/inputs'
import { errorAt, type DraftErrors, type DraftQuestion } from './draft'

interface Props {
  question: DraftQuestion
  errors: DraftErrors
  onChange: (question: DraftQuestion) => void
}

/** The rules of one question: a different set of inputs for each type. */
export function ConfigEditor({ question, errors, onChange }: Props) {
  const errorFor = (name: string) => errorAt(errors, `${question.key}.config.${name}`)

  switch (question.type) {
    case 'TEXT': {
      const { config } = question
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Minimum characters"
            type="number"
            min={0}
            value={config.minLength ?? ''}
            error={errorFor('minLength')}
            onChange={(event) =>
              onChange({
                ...question,
                config: { ...config, minLength: readNumber(event.target.value) },
              })
            }
          />
          <TextField
            label="Maximum characters"
            type="number"
            min={1}
            value={config.maxLength ?? ''}
            error={errorFor('maxLength')}
            onChange={(event) =>
              onChange({
                ...question,
                config: { ...config, maxLength: readNumber(event.target.value) },
              })
            }
          />
        </div>
      )
    }
    case 'NUMBER': {
      const { config } = question
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Minimum value"
            type="number"
            step="any"
            value={config.min ?? ''}
            error={errorFor('min')}
            onChange={(event) =>
              onChange({ ...question, config: { ...config, min: readNumber(event.target.value) } })
            }
          />
          <TextField
            label="Maximum value"
            type="number"
            step="any"
            value={config.max ?? ''}
            error={errorFor('max')}
            onChange={(event) =>
              onChange({ ...question, config: { ...config, max: readNumber(event.target.value) } })
            }
          />
        </div>
      )
    }
    case 'DATE': {
      const { config } = question
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Earliest date"
            type="date"
            value={config.min ?? ''}
            error={errorFor('min')}
            onChange={(event) =>
              onChange({ ...question, config: { ...config, min: event.target.value || undefined } })
            }
          />
          <TextField
            label="Latest date"
            type="date"
            value={config.max ?? ''}
            error={errorFor('max')}
            onChange={(event) =>
              onChange({ ...question, config: { ...config, max: event.target.value || undefined } })
            }
          />
        </div>
      )
    }
    case 'SINGLE_SELECT':
    case 'MULTI_SELECT':
      return (
        <TextAreaField
          label="Options, one per line"
          value={question.config.options.join('\n')}
          error={errorFor('options')}
          onChange={(event) =>
            onChange({ ...question, config: { options: event.target.value.split('\n') } })
          }
        />
      )
    case 'IMAGE':
      return (
        <UploadRules
          types={IMAGE_FILE_TYPES}
          config={question.config}
          errorFor={errorFor}
          onChange={(config) => onChange({ ...question, config })}
        />
      )
    case 'FILE':
      return (
        <UploadRules
          types={DOCUMENT_FILE_TYPES}
          config={question.config}
          errorFor={errorFor}
          onChange={(config) => onChange({ ...question, config })}
        />
      )
    case 'BOOLEAN':
      return null
  }
}

interface UploadRulesProps<T extends string> {
  types: readonly T[]
  config: { allowedTypes: T[]; maxSizeMb: number }
  errorFor: (name: string) => string | undefined
  onChange: (config: { allowedTypes: T[]; maxSizeMb: number }) => void
}

function UploadRules<T extends string>({ types, config, errorFor, onChange }: UploadRulesProps<T>) {
  return (
    <>
      <FormField group label="Allowed file types" error={errorFor('allowedTypes')}>
        {() => (
          <div className="flex flex-wrap gap-2">
            {types.map((type) => (
              <OptionInput
                key={type}
                type="checkbox"
                checked={config.allowedTypes.includes(type)}
                onChange={(event) =>
                  onChange({
                    ...config,
                    allowedTypes: types.filter((t) =>
                      t === type ? event.target.checked : config.allowedTypes.includes(t),
                    ),
                  })
                }
              >
                {type}
              </OptionInput>
            ))}
          </div>
        )}
      </FormField>
      <TextField
        label="Maximum size (MB)"
        type="number"
        step="any"
        max={MAX_UPLOAD_MB}
        className="max-w-48"
        // NaN stands for an empty box, which the shared rules reject with a message.
        value={Number.isNaN(config.maxSizeMb) ? '' : config.maxSizeMb}
        error={errorFor('maxSizeMb')}
        onChange={(event) =>
          onChange({ ...config, maxSizeMb: readNumber(event.target.value) ?? NaN })
        }
      />
    </>
  )
}
