import { validateAnswer } from '@checklist/shared'
import { useState } from 'react'
import { QuestionField } from '@/components/questions/QuestionField'
import { describeFile } from '@/lib/files'
import { toPreviewQuestion, type TemplateDraft } from './draft'

/** The checklist as the user will see it. Answers typed here are only for trying it out. */
export function TemplatePreview({ name, description, items }: TemplateDraft) {
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [fileErrors, setFileErrors] = useState<Record<string, string | undefined>>({})

  return (
    <section
      aria-label="Preview"
      className="grid content-start gap-5 rounded-lg bg-muted p-4 xl:sticky xl:top-4 xl:max-h-[calc(100dvh-2rem)] xl:overflow-y-auto"
    >
      <div>
        <h2 className="text-lg font-semibold">What the user will see</h2>
        <p className="text-sm text-muted-foreground">
          This updates as you type. You can try the fields here; nothing is saved.
        </p>
      </div>
      <div>
        <h3 className="font-semibold wrap-anywhere">
          {name || (
            <span className="text-muted-foreground">Your checklist name will appear here</span>
          )}
        </h3>
        <p className="text-sm wrap-anywhere text-muted-foreground">{description}</p>
      </div>
      {items.length === 0 && (
        <p className="text-muted-foreground">Questions appear here as you add them.</p>
      )}
      {items.map((item, index) => {
        const question = toPreviewQuestion(item, index)
        // A new type starts without the old type's answer.
        const key = `${item.key}-${item.type}`
        const set = (value: unknown, error?: string) => {
          setAnswers((all) => ({ ...all, [key]: value }))
          setFileErrors((all) => ({ ...all, [key]: error }))
        }
        return (
          <QuestionField
            key={key}
            question={question}
            value={answers[key]}
            error={fileErrors[key]}
            onChange={(value) => set(value)}
            onFile={(file) => {
              const error = validateAnswer(question, describeFile(file), 'draft')
              set(error ? undefined : { name: file.name, size: file.size }, error ?? undefined)
            }}
          />
        )
      })}
    </section>
  )
}
