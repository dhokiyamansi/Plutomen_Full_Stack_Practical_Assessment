import {
  isUnanswered,
  isUploadQuestion,
  validateAnswer,
  validateAnswers,
  type Answers,
  type AttachmentView,
  type ExecutionView,
  type Question,
} from '@checklist/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'react-toastify'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader } from '@/components/PageHeader'
import { QuestionField, type FileAnswer } from '@/components/questions/QuestionField'
import { Button } from '@/components/ui/button'
import { UnsavedChangesGuard } from '@/components/UnsavedChangesGuard'
import { formatDateTime } from '@/lib/dates'
import { describeFile } from '@/lib/files'
import { readApiError } from '@/services/api'
import {
  deleteAttachment,
  saveDraft,
  submitExecution,
  uploadAttachment,
} from '@/services/executions'
import { AttachmentImage } from './AttachmentImage'

type ByQuestion<T> = Record<string, T | undefined>

const toFileAnswer = (attachment: AttachmentView): FileAnswer => ({
  name: attachment.originalName,
  size: attachment.size,
  thumbnail: attachment.mimeType.startsWith('image/') && (
    <AttachmentImage attachment={attachment} className="h-20 w-28 rounded-md object-cover" />
  ),
})

/** Fills in a draft. Files are saved as soon as they are chosen; other answers on Save. */
export function ExecutionForm({ execution }: { execution: ExecutionView }) {
  const { id, questions } = execution
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [answers, setAnswers] = useState<Answers>(execution.answers)
  const [files, setFiles] = useState<ByQuestion<AttachmentView>>(() =>
    Object.fromEntries(execution.attachments.map((file) => [file.questionId, file])),
  )
  const [busy, setBusy] = useState<ByQuestion<boolean>>({})
  const [errors, setErrors] = useState<ByQuestion<string>>({})
  const [confirming, setConfirming] = useState(false)

  // The state is for showing it, and the ref for checking it at the moment of leaving.
  const [unsaved, setUnsaved] = useState(false)
  const dirty = useRef(false)
  const setDirty = (value: boolean) => {
    dirty.current = value
    setUnsaved(value)
  }
  const isDirty = useCallback(() => dirty.current, [])

  const setError = (questionId: string, error: string | undefined) =>
    setErrors((all) => ({ ...all, [questionId]: error }))

  const errorNote = useRef<HTMLParagraphElement>(null)
  const [failures, setFailures] = useState(0)
  useEffect(() => {
    if (failures === 0) return
    errorNote.current?.focus()
    errorNote.current?.scrollIntoView({ block: 'center' })
  }, [failures])

  const showErrors = (found: Record<string, string>) => {
    setErrors(found)
    setFailures((n) => n + 1)
  }
  const onFailure = (error: unknown) => {
    const { message, errors: found } = readApiError(error)
    if (found.length > 0) showErrors(Object.fromEntries(found.map((e) => [e.field, e.message])))
    else toast.error(message)
  }

  const save = useMutation({
    // Cleared before sending, so an answer changed while saving still counts as unsaved.
    onMutate: () => setDirty(false),
    mutationFn: () => saveDraft(id, answers),
    onSuccess: ({ message }) => {
      toast.success(message)
      void queryClient.invalidateQueries({ queryKey: ['executions', 'list'] })
    },
    onError: (error) => {
      setDirty(true)
      onFailure(error)
    },
  })

  const submit = useMutation({
    mutationFn: () => submitExecution(id, answers),
    onSuccess: ({ message }) => {
      setDirty(false)
      toast.success(message)
      void queryClient.invalidateQueries({ queryKey: ['executions'] })
      void queryClient.invalidateQueries({ queryKey: ['companies'] })
      void navigate(`/reports/${id}`, { replace: true })
    },
    onError: onFailure,
    onSettled: () => setConfirming(false),
  })

  const onSubmit = () => {
    const found = validateAnswers(questions, { ...answers, ...files }, 'submit')
    if (Object.keys(found).length > 0) showErrors(found)
    else {
      setErrors({})
      setConfirming(true)
    }
  }

  const setAnswer = (question: Question, value: unknown) => {
    setDirty(true)
    setAnswers((all) => ({ ...all, [question.id]: value }))
    // Once a question is marked, its message follows the answer until it is right.
    if (errors[question.id]) {
      setError(question.id, validateAnswer(question, value, 'submit') ?? undefined)
    }
  }

  /** Runs one change to a question's file, with its progress and errors shown there. */
  const changeFile = async (
    questionId: string,
    change: () => Promise<AttachmentView | undefined>,
  ) => {
    setBusy((all) => ({ ...all, [questionId]: true }))
    setError(questionId, undefined)
    try {
      const file = await change()
      setFiles((all) => ({ ...all, [questionId]: file }))
      void queryClient.invalidateQueries({ queryKey: ['executions', 'list'] })
    } catch (error) {
      setError(questionId, readApiError(error).message)
    } finally {
      setBusy((all) => ({ ...all, [questionId]: false }))
    }
  }

  const upload = (question: Question, file: File) => {
    const error = validateAnswer(question, describeFile(file), 'submit')
    if (error) setError(question.id, error)
    else void changeFile(question.id, () => uploadAttachment(id, question.id, file))
  }
  const removeFile = (question: Question) => {
    const file = files[question.id]
    if (!file) return
    void changeFile(question.id, async () => {
      await deleteAttachment(file.id)
      return undefined
    })
  }

  const answered = questions.filter(
    (question) => !isUnanswered(answers[question.id]) || files[question.id],
  ).length
  const working = save.isPending || submit.isPending || Object.values(busy).some(Boolean)
  const hasErrors = questions.some((question) => errors[question.id])

  return (
    <>
      <PageHeader
        title={execution.templateName}
        description={`${execution.company.name}. Started ${formatDateTime(execution.startedAt)}.`}
      />
      <div className="grid max-w-2xl gap-6">
        <div className="grid gap-1.5 text-sm">
          <div className="flex justify-between gap-2">
            <b>
              {answered} of {questions.length} answered
            </b>
            <span className="text-muted-foreground">{unsaved ? 'Unsaved changes' : 'Saved'}</span>
          </div>
          <progress
            aria-label="Questions answered"
            value={answered}
            max={questions.length}
            className="h-2 w-full appearance-none overflow-hidden rounded-full bg-border [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-border [&::-webkit-progress-value]:bg-primary"
          />
        </div>
        {hasErrors && (
          <p
            ref={errorNote}
            tabIndex={-1}
            role="alert"
            className="rounded-lg bg-destructive/10 px-4 py-3 text-destructive outline-none"
          >
            Check the marked questions, then try again.
          </p>
        )}
        {questions.map((question) => {
          const file = files[question.id]
          const isUpload = isUploadQuestion(question)
          return (
            <QuestionField
              key={question.id}
              question={question}
              value={isUpload ? file && toFileAnswer(file) : answers[question.id]}
              error={errors[question.id]}
              busy={busy[question.id]}
              onChange={(value) =>
                isUpload ? removeFile(question) : setAnswer(question, value)
              }
              onFile={(chosen) => upload(question, chosen)}
            />
          )
        })}
        <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t bg-background py-3">
          <Button variant="outline" disabled={working} onClick={() => save.mutate()}>
            {save.isPending ? 'Saving…' : 'Save draft'}
          </Button>
          <Button disabled={working} onClick={onSubmit}>
            Submit
          </Button>
        </div>
      </div>
      {confirming && (
        <ConfirmDialog
          title="Submit this checklist?"
          description="You cannot change your answers after submitting."
          confirmLabel="Submit"
          pending={submit.isPending}
          onConfirm={() => submit.mutate()}
          onClose={() => setConfirming(false)}
        />
      )}
      <UnsavedChangesGuard isDirty={isDirty} />
    </>
  )
}
