import { QUESTION_TYPE_LABELS, type QuestionType } from '@checklist/shared'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronDown, ChevronUp, GripVertical, X } from 'lucide-react'
import { FormField, SelectField, TextField } from '@/components/FormField'
import { OptionInput } from '@/components/OptionInput'
import { Button } from '@/components/ui/button'
import { NativeSelectOption } from '@/components/ui/native-select'
import { cn } from '@/lib/utils'
import { ConfigEditor } from './ConfigEditor'
import { changeType, errorAt, type DraftErrors, type DraftQuestion } from './draft'

interface Props {
  question: DraftQuestion
  index: number
  count: number
  isOpen: boolean
  errors: DraftErrors
  onToggle: () => void
  onChange: (question: DraftQuestion) => void
  onMove: (to: number) => void
  onRemove: () => void
}

/** One question in the builder: a header to open, move or remove it, and its settings. */
export function QuestionEditor({
  question,
  index,
  count,
  isOpen,
  errors,
  onToggle,
  onChange,
  onMove,
  onRemove,
}: Props) {
  const { key, label, type, required } = question
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: key })
  const title = label || 'Untitled question'
  // Problems with the question as a whole, such as a minimum above its maximum.
  const generalError = errors[`${key}.config`] ?? errors[`${key}.id`] ?? errors[`${key}.type`]

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      className={cn(
        'rounded-lg border bg-background',
        isOpen && 'border-primary',
        errorAt(errors, key) && 'border-destructive',
        isDragging && 'relative z-10 shadow-lg',
      )}
    >
      <div className="flex items-center gap-1 p-2">
        <Button
          ref={setActivatorNodeRef}
          variant="ghost"
          size="icon"
          className="cursor-grab touch-none text-muted-foreground"
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder: ${title}`}
        >
          <GripVertical aria-hidden="true" />
        </Button>
        <button
          type="button"
          className="min-h-11 min-w-0 flex-1 rounded-md px-1.5 py-1 text-left"
          aria-expanded={isOpen}
          onClick={onToggle}
        >
          <b className="block wrap-anywhere">{title}</b>
          <span className="text-sm text-muted-foreground">
            {QUESTION_TYPE_LABELS[type]}, {required ? 'mandatory' : 'optional'}
          </span>
        </button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Move up: ${title}`}
          disabled={index === 0}
          onClick={() => onMove(index - 1)}
        >
          <ChevronUp aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Move down: ${title}`}
          disabled={index === count - 1}
          onClick={() => onMove(index + 1)}
        >
          <ChevronDown aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon" aria-label={`Remove: ${title}`} onClick={onRemove}>
          <X aria-hidden="true" />
        </Button>
      </div>

      {isOpen && (
        <div className="grid gap-4 px-4 pt-1 pb-4">
          <TextField
            label="Question"
            value={label}
            // A new question is ready to type in.
            autoFocus={!label}
            error={errors[`${key}.label`]}
            onChange={(event) => onChange({ ...question, label: event.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Answer type"
              value={type}
              onChange={(event) =>
                onChange(changeType(question, event.target.value as QuestionType))
              }
            >
              {Object.entries(QUESTION_TYPE_LABELS).map(([value, text]) => (
                <NativeSelectOption key={value} value={value}>
                  {text}
                </NativeSelectOption>
              ))}
            </SelectField>
            <FormField group label="Required">
              {() => (
                <OptionInput
                  type="checkbox"
                  checked={required}
                  onChange={(event) => onChange({ ...question, required: event.target.checked })}
                >
                  Mandatory
                </OptionInput>
              )}
            </FormField>
          </div>
          <ConfigEditor question={question} errors={errors} onChange={onChange} />
        </div>
      )}
      {generalError && (
        <p role="alert" className="px-4 pb-4 text-sm font-medium text-destructive">
          {generalError}
        </p>
      )}
    </li>
  )
}
