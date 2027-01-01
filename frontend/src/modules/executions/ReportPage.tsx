import {
  formatAnswer,
  isUploadQuestion,
  type AttachmentView,
  type ExecutionView,
} from '@checklist/shared'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowLeft, Download } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { toast } from 'react-toastify'
import { PageHeader } from '@/components/PageHeader'
import { QueryState } from '@/components/QueryState'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/dates'
import { downloadBlob, formatSize } from '@/lib/files'
import { useCurrentUser } from '@/modules/auth/authContext'
import { readApiError } from '@/services/api'
import { getAttachmentFile, getExecution, getReportPdf } from '@/services/executions'
import { AttachmentImage } from './AttachmentImage'

export function ReportPage() {
  const { id = '' } = useParams()
  const query = useQuery({
    queryKey: ['executions', 'view', id],
    queryFn: () => getExecution(id),
  })
  if (!query.data) {
    return <QueryState error={query.error} backTo="/reports" backLabel="Back to reports" />
  }
  return <Report execution={query.data} />
}

const onDownloadError = (error: unknown) => {
  toast.error(readApiError(error).message)
}

function Report({ execution }: { execution: ExecutionView }) {
  const user = useCurrentUser()
  const isDraft = execution.status === 'DRAFT'
  const pdf = useMutation({
    mutationFn: () => getReportPdf(execution.id),
    onSuccess: (blob) => downloadBlob(blob, `${execution.templateName}.pdf`),
    onError: onDownloadError,
  })

  return (
    <>
      <Link
        to="/reports"
        className="inline-flex items-center gap-1.5 justify-self-start text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to reports
      </Link>
      <PageHeader
        title={execution.templateName}
        description={
          isDraft ? 'This draft is not finished yet.' : 'Submitted records are read-only.'
        }
      >
        <div className="flex flex-wrap gap-2">
          {isDraft && execution.executedBy.id === user.id && (
            <Button variant="outline" asChild>
              <Link to={`/checklists/${execution.id}`}>Continue</Link>
            </Button>
          )}
          <Button disabled={pdf.isPending} onClick={() => pdf.mutate()}>
            <Download aria-hidden="true" />
            {pdf.isPending ? 'Preparing…' : 'Download PDF'}
          </Button>
        </div>
      </PageHeader>

      <dl className="grid gap-4 rounded-lg bg-muted p-4 sm:grid-cols-2 lg:grid-cols-4">
        {(
          [
            ['Company', execution.company.name],
            ['Executed by', execution.executedBy.name],
            [isDraft ? 'Started' : 'Submitted', formatDateTime(execution.executionDate)],
            ['Status', <StatusBadge status={execution.status} />],
          ] as const
        ).map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-semibold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h2 className="text-lg font-semibold">Questions and responses</h2>
        <dl>
          {execution.questions.map((question) => {
            const file = execution.attachments.find((a) => a.questionId === question.id)
            return (
              <div key={question.id} className="grid gap-1 border-b py-3.5 sm:grid-cols-2 sm:gap-6">
                <dt className="wrap-anywhere text-muted-foreground">{question.label}</dt>
                <dd className="font-medium wrap-anywhere whitespace-pre-wrap">
                  {isUploadQuestion(question) && file ? (
                    <Attachment attachment={file} />
                  ) : (
                    formatAnswer(question, execution.answers[question.id])
                  )}
                </dd>
              </div>
            )
          })}
        </dl>
      </section>
    </>
  )
}

function Attachment({ attachment }: { attachment: AttachmentView }) {
  const download = useMutation({
    mutationFn: () => getAttachmentFile(attachment.id),
    onSuccess: (blob) => downloadBlob(blob, attachment.originalName),
    onError: onDownloadError,
  })
  return (
    <div className="grid justify-items-start gap-2">
      {attachment.mimeType.startsWith('image/') && (
        <AttachmentImage attachment={attachment} className="max-h-60 max-w-full rounded-md" />
      )}
      <span>
        {attachment.originalName}{' '}
        <span className="font-normal text-muted-foreground">{formatSize(attachment.size)}</span>
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={download.isPending}
        aria-label={`Download ${attachment.originalName}`}
        onClick={() => download.mutate()}
      >
        <Download aria-hidden="true" />
        Download
      </Button>
    </div>
  )
}
