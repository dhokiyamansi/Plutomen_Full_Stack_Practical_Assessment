import { answersSchema, MAX_UPLOAD_MB, startExecutionSchema } from '@checklist/shared'
import { Router } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { HttpError, parseId, sendSuccess } from '../../lib/http.js'
import { companyScopeFromQuery } from '../../lib/scope.js'
import { currentUser, requireLogin } from '../../middleware/auth.js'
import { assertOwnDraft, EXECUTION_NOT_FOUND } from './access.js'
import { addAttachment } from './attachments.service.js'
import {
  executionListQuery,
  getExecution,
  listExecutions,
  listFilterOptions,
  saveDraft,
  startExecution,
  submitExecution,
} from './executions.service.js'
import { createReportPdf } from './report-pdf.js'

export const executionRoutes = Router()
executionRoutes.use(requireLogin)

executionRoutes.get('/', async (req, res) => {
  const user = currentUser(req)
  const companyId = companyScopeFromQuery(user, req.query)
  const query = executionListQuery.parse(req.query)
  const { executions, meta } = await listExecutions(user, companyId, query)
  sendSuccess(res, executions, { meta })
})

executionRoutes.post('/', async (req, res) => {
  const { templateId } = startExecutionSchema.parse(req.body)
  const execution = await startExecution(currentUser(req), templateId)
  sendSuccess(res, execution, { status: 201, message: 'Checklist started.' })
})

// Before /:id, which would otherwise match it.
executionRoutes.get('/filters', async (req, res) => {
  const user = currentUser(req)
  sendSuccess(res, await listFilterOptions(user, companyScopeFromQuery(user, req.query)))
})

executionRoutes.get('/:id', async (req, res) => {
  const id = parseId(req.params.id, EXECUTION_NOT_FOUND)
  sendSuccess(res, await getExecution(currentUser(req), id))
})

executionRoutes.put('/:id/draft', async (req, res) => {
  const id = parseId(req.params.id, EXECUTION_NOT_FOUND)
  const { answers } = answersSchema.parse(req.body)
  sendSuccess(res, await saveDraft(currentUser(req), id, answers), { message: 'Draft saved.' })
})

executionRoutes.post('/:id/submit', async (req, res) => {
  const id = parseId(req.params.id, EXECUTION_NOT_FOUND)
  const { answers } = answersSchema.parse(req.body)
  const execution = await submitExecution(currentUser(req), id, answers)
  sendSuccess(res, execution, { message: 'Checklist submitted.' })
})

const readFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024, files: 1, fields: 5 },
  // Browsers send names as UTF-8; multer's own default garbles accents.
  defParamCharset: 'utf8',
}).single('file')

executionRoutes.post(
  '/:id/attachments',
  // Checked before reading the file, so nobody can make the server read one for nothing.
  async (req, _res, next) => {
    await assertOwnDraft(currentUser(req), parseId(req.params.id, EXECUTION_NOT_FOUND))
    next()
  },
  readFile,
  async (req, res) => {
    const id = parseId(req.params.id, EXECUTION_NOT_FOUND)
    const { questionId } = z.object({ questionId: z.uuid() }).parse(req.body)
    if (!req.file) throw new HttpError(400, 'Choose a file.')
    const attachment = await addAttachment(currentUser(req), id, questionId, req.file)
    sendSuccess(res, attachment, { status: 201, message: 'File uploaded.' })
  },
)

const timeZone = z.string().refine((zone) => {
  try {
    return !!new Intl.DateTimeFormat('en-GB', { timeZone: zone })
  } catch {
    return false
  }
}, 'Unknown time zone.')

executionRoutes.get('/:id/pdf', async (req, res) => {
  const user = currentUser(req)
  const id = parseId(req.params.id, EXECUTION_NOT_FOUND)
  const query = z.object({ timeZone: timeZone.default('UTC') }).parse(req.query)
  const execution = await getExecution(user, id)
  const pdf = await createReportPdf(execution, query.timeZone)
  res.attachment(`${execution.templateName}.pdf`).type('application/pdf').send(pdf)
})
