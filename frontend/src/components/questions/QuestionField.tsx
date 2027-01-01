import { isUnanswered, type Question } from '@checklist/shared'
import type { ReactNode } from 'react'
import { FormField } from '@/components/FormField'
import { OptionInput } from '@/components/OptionInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { acceptFor, formatSize } from '@/lib/files'
import { readNumber } from '@/lib/inputs'
import { describeRules } from './describeRules'

/** What is shown for an Image or File question that has a file. */
export interface FileAnswer {
  name: string
  size: number
  thumbnail?: ReactNode
}

interface Props {
  question: Question
  /** In the shape the shared validator expects, or a FileAnswer. Undefined when unanswered. */
  value: unknown
  error?: string
  onChange: (value: unknown) => void
  /** Image and File questions hand over the chosen file instead of calling onChange. */
  onFile: (file: File) => void
  /** While a file is being uploaded or removed. */
  busy?: boolean
}

/** Up to this many options are all shown at once; more become a dropdown. */
const MAX_VISIBLE_OPTIONS = 5
/** Text answers that may be longer than this get a larger box. */
const ONE_LINE_LENGTH = 120

const isGroup = (question: Question) =>
  question.type === 'BOOLEAN' ||
  question.type === 'MULTI_SELECT' ||
  (question.type === 'SINGLE_SELECT' && question.config.options.length <= MAX_VISIBLE_OPTIONS)

/** The right input for each question type. Used by the builder's preview and the execution form. */
export function QuestionField({ question, value, error, onChange, onFile, busy }: Props) {
  const group = isGroup(question)
  // A radio button cannot be unticked, so an optional answer needs another way out.
  const canClear =
    group && question.type !== 'MULTI_SELECT' && !question.required && !isUnanswered(value)
  return (
    <FormField
      group={group}
      label={
        <>
          <span className="wrap-anywhere">{question.label}</span>{' '}
          <span className="font-normal text-muted-foreground">
            {question.required ? 'Mandatory' : 'Optional'}
          </span>
        </>
      }
      hint={describeRules(question)}
      error={error}
    >
      {(control) => (
        <>
          <Answer {...{ question, value, onChange, onFile, busy, control }} />
          {canClear && (
            <Button
              variant="link"
              size="sm"
              className="justify-self-start px-0"
              onClick={() => onChange(undefined)}
            >
              Clear answer
            </Button>
          )}
        </>
      )}
    </FormField>
  )
}

interface AnswerProps extends Omit<Props, 'error'> {
  control: { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }
}

function Answer({ question, value, onChange, onFile, busy, control }: AnswerProps) {
  switch (question.type) {
    case 'TEXT': {
      const props = {
        ...control,
        value: typeof value === 'string' ? value : '',
        onChange: (event: { target: { value: string } }) => onChange(event.target.value || undefined),
      }
      const isLong = (question.config.maxLength ?? Infinity) > ONE_LINE_LENGTH
      return isLong ? <Textarea {...props} /> : <Input {...props} />
    }
    case 'NUMBER':
      return (
        <Input
          {...control}
          type="number"
          step="any"
          value={typeof value === 'number' ? value : ''}
          onChange={(event) => onChange(readNumber(event.target.value))}
          // Scrolling the page must not change an answer.
          onWheel={(event) => event.currentTarget.blur()}
        />
      )
    case 'DATE':
      return (
        <Input
          {...control}
          type="date"
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value || undefined)}
        />
      )
    case 'BOOLEAN':
      return (
        <div className="flex flex-wrap gap-2">
          {[true, false].map((answer) => (
            <OptionInput
              key={String(answer)}
              type="radio"
              name={control.id}
              checked={value === answer}
              onChange={() => onChange(answer)}
            >
              {answer ? 'Yes' : 'No'}
            </OptionInput>
          ))}
        </div>
      )
    case 'SINGLE_SELECT':
      return isGroup(question) ? (
        <div className="flex flex-wrap gap-2">
          {question.config.options.map((option, index) => (
            <OptionInput
              key={index}
              type="radio"
              name={control.id}
              checked={value === option}
              onChange={() => onChange(option)}
            >
              {option}
            </OptionInput>
          ))}
        </div>
      ) : (
        <NativeSelect
          {...control}
          className="w-full"
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value || undefined)}
        >
          <NativeSelectOption value="">Choose</NativeSelectOption>
          {question.config.options.map((option, index) => (
            <NativeSelectOption key={index} value={option}>
              {option}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )
    case 'MULTI_SELECT': {
      const chosen: unknown[] = Array.isArray(value) ? value : []
      return (
        <div className="flex flex-wrap gap-2">
          {question.config.options.map((option, index) => (
            <OptionInput
              key={index}
              type="checkbox"
              checked={chosen.includes(option)}
              onChange={(event) => {
                // Rebuilt from the options, so answers always keep the options' order.
                const next = question.config.options.filter((o) =>
                  o === option ? event.target.checked : chosen.includes(o),
                )
                onChange(next.length > 0 ? next : undefined)
              }}
            >
              {option}
            </OptionInput>
          ))}
        </div>
      )
    }
    case 'IMAGE':
    case 'FILE': {
      const file = value as FileAnswer | undefined
      return (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-input bg-background p-3 text-sm">
          {file ? (
            <>
              {file.thumbnail}
              <span className="wrap-anywhere">
                <b>{file.name}</b>{' '}
                <span className="text-muted-foreground">{formatSize(file.size)}</span>
              </span>
              <Button
                variant="destructive"
                size="sm"
                disabled={busy}
                onClick={() => onChange(undefined)}
              >
                Remove
              </Button>
            </>
          ) : busy ? (
            <span role="status">Uploading…</span>
          ) : (
            <input
              {...control}
              type="file"
              className="w-full"
              accept={acceptFor(question.config.allowedTypes)}
              onChange={(event) => {
                const chosen = event.target.files?.[0]
                // Cleared so that choosing the same file again still counts as a change.
                event.target.value = ''
                if (chosen) onFile(chosen)
              }}
            />
          )}
        </div>
      )
    }
  }
}
