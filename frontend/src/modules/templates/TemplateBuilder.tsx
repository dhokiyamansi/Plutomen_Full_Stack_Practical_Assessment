import { createTemplateSchema, type TemplateView } from '@checklist/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'react-toastify'
import { SelectField, TextAreaField, TextField } from '@/components/FormField'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { NativeSelectOption } from '@/components/ui/native-select'
import { UnsavedChangesGuard } from '@/components/UnsavedChangesGuard'
import { useCompanyScope } from '@/layout/companyScope'
import { useCurrentUser } from '@/modules/auth/authContext'
import { useAllCompanies } from '@/modules/companies/useAllCompanies'
import { readApiError } from '@/services/api'
import { createTemplate, updateTemplate } from '@/services/templates'
import {
  toDraftErrors,
  toDraftQuestion,
  toInput,
  withoutErrorsAt,
  type DraftErrors,
  type TemplateDraft,
} from './draft'
import { QuestionList } from './QuestionList'
import { TemplatePreview } from './TemplatePreview'

/** Creates a template, or edits the given one. */
export function TemplateBuilder({ template }: { template?: TemplateView }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isSuperAdmin = useCurrentUser().role === 'SUPER_ADMIN'
  const choosesCompany = isSuperAdmin && !template
  const { companyId } = useCompanyScope()
  const companies = useAllCompanies(choosesCompany)

  const [draft, setDraft] = useState<TemplateDraft>(() => ({
    // Empty fails validation, so a Super Admin has to choose one.
    companyId: choosesCompany ? (companyId ?? '') : undefined,
    name: template?.name ?? '',
    description: template?.description ?? '',
    items: template?.items.map(toDraftQuestion) ?? [],
  }))
  const [errors, setErrors] = useState<DraftErrors>({})
  const [openKey, setOpenKey] = useState<string>()

  const dirty = useRef(false)
  const isDirty = useCallback(() => dirty.current, [])

  /** `place` is what changed, whose error no longer applies. */
  const change = (part: Partial<TemplateDraft>, place: string) => {
    dirty.current = true
    setDraft((current) => ({ ...current, ...part }))
    setErrors((current) => withoutErrorsAt(current, place))
  }

  const errorNote = useRef<HTMLParagraphElement>(null)
  const [failedSaves, setFailedSaves] = useState(0)
  useEffect(() => {
    if (failedSaves > 0) errorNote.current?.focus()
  }, [failedSaves])

  const showErrors = (found: { field: string; message: string }[]) => {
    const next = toDraftErrors(found, draft.items)
    setErrors(next)
    setFailedSaves((n) => n + 1)
    const firstWithError = draft.items.find(({ key }) =>
      Object.keys(next).some((place) => place.startsWith(`${key}.`)),
    )
    if (firstWithError) setOpenKey(firstWithError.key)
  }

  const save = useMutation({
    mutationFn: (input: Parameters<typeof createTemplate>[0]) =>
      template ? updateTemplate(template.id, input) : createTemplate(input),
    onSuccess: ({ message }) => {
      dirty.current = false
      toast.success(message)
      void queryClient.invalidateQueries({ queryKey: ['templates'] })
      void queryClient.invalidateQueries({ queryKey: ['companies'] })
      void navigate('/templates')
    },
    onError: (error) => {
      const { message, errors: found } = readApiError(error)
      if (found.length > 0) showErrors(found)
      else toast.error(message)
    },
  })

  const onSave = () => {
    const result = createTemplateSchema.safeParse({ ...draft, items: draft.items.map(toInput) })
    if (result.success) {
      setErrors({})
      save.mutate(result.data)
    } else {
      showErrors(
        result.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
      )
    }
  }

  return (
    <>
      <PageHeader
        title={template ? 'Edit template' : 'New template'}
        description={template && isSuperAdmin ? template.company.name : undefined}
      >
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/templates">Cancel</Link>
          </Button>
          <Button disabled={save.isPending} onClick={onSave}>
            {save.isPending ? 'Saving…' : 'Save template'}
          </Button>
        </div>
      </PageHeader>
      {Object.keys(errors).length > 0 && (
        <p
          ref={errorNote}
          tabIndex={-1}
          role="alert"
          className="rounded-lg bg-destructive/10 px-4 py-3 text-destructive outline-none"
        >
          Fix the marked fields, then save again.
        </p>
      )}
      <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="grid gap-4">
          {choosesCompany && companies.data && (
            <SelectField
              label="Company"
              value={draft.companyId}
              error={errors.companyId}
              onChange={(event) => change({ companyId: event.target.value }, 'companyId')}
            >
              <NativeSelectOption value="">Choose a company</NativeSelectOption>
              {companies.data.map(({ id, name }) => (
                <NativeSelectOption key={id} value={id}>
                  {name}
                </NativeSelectOption>
              ))}
            </SelectField>
          )}
          <TextField
            label="Checklist name"
            value={draft.name}
            error={errors.name}
            onChange={(event) => change({ name: event.target.value }, 'name')}
          />
          <TextAreaField
            label="Description"
            value={draft.description}
            error={errors.description}
            onChange={(event) => change({ description: event.target.value }, 'description')}
          />
          <QuestionList
            items={draft.items}
            errors={errors}
            openKey={openKey}
            onOpen={setOpenKey}
            onChange={(items, editedKey) => change({ items }, editedKey ?? 'items')}
          />
        </div>
        <TemplatePreview {...draft} />
      </div>
      <UnsavedChangesGuard isDirty={isDirty} />
    </>
  )
}
