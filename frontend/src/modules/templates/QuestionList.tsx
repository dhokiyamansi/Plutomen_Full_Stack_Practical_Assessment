import { QUESTION_TYPE_LABELS, type QuestionType } from '@checklist/shared'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { Button } from '@/components/ui/button'
import { newQuestion, type DraftErrors, type DraftQuestion } from './draft'
import { QuestionEditor } from './QuestionEditor'

interface Props {
  items: DraftQuestion[]
  errors: DraftErrors
  /** The key of the question being edited. */
  openKey: string | undefined
  onOpen: (key: string | undefined) => void
  /** `editedKey` is set when one question changed, rather than the list. */
  onChange: (items: DraftQuestion[], editedKey?: string) => void
}

export function QuestionList({ items, errors, openKey, onOpen, onChange }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const keys = items.map((item) => item.key)
  const move = (from: number, to: number) => onChange(arrayMove(items, from, to))

  return (
    <section className="grid gap-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">Questions</h2>
        <span className="text-sm text-muted-foreground">{items.length} in this checklist</span>
      </div>
      {errors.items && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {errors.items}
        </p>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        // Open questions are much taller than the rest, which makes dragging jumpy.
        onDragStart={() => onOpen(undefined)}
        onDragEnd={({ active, over }) => {
          if (over && active.id !== over.id) {
            move(keys.indexOf(String(active.id)), keys.indexOf(String(over.id)))
          }
        }}
      >
        <SortableContext items={keys} strategy={verticalListSortingStrategy}>
          <ol className="grid gap-3">
            {items.map((question, index) => (
              <QuestionEditor
                key={question.key}
                question={question}
                index={index}
                count={items.length}
                isOpen={openKey === question.key}
                errors={errors}
                onToggle={() => onOpen(openKey === question.key ? undefined : question.key)}
                onChange={(next) =>
                  onChange(
                    items.map((item) => (item.key === next.key ? next : item)),
                    next.key,
                  )
                }
                onMove={(to) => move(index, to)}
                onRemove={() => onChange(items.filter((item) => item.key !== question.key))}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <div className="grid gap-3 rounded-lg bg-muted p-4">
        <h3 className="font-semibold">Add a question</h3>
        <div className="flex flex-wrap gap-2">
          {Object.entries(QUESTION_TYPE_LABELS).map(([type, label]) => (
            <Button
              key={type}
              variant="outline"
              onClick={() => {
                const question = newQuestion(type as QuestionType)
                onChange([...items, question])
                onOpen(question.key)
              }}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
    </section>
  )
}
