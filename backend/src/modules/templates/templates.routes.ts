import { createTemplateSchema, updateTemplateSchema } from '@checklist/shared'
import { Router } from 'express'
import { parseId, sendSuccess } from '../../lib/http.js'
import { companyScopeFromQuery } from '../../lib/scope.js'
import { currentUser, requireLogin, requireRole } from '../../middleware/auth.js'
import {
  createTemplate,
  deleteTemplate,
  getTemplate,
  listTemplates,
  TEMPLATE_NOT_FOUND,
  templateListQuery,
  updateTemplate,
} from './templates.service.js'

export const templateRoutes = Router()
templateRoutes.use(requireLogin)

// Everyone can read templates, because Users choose one to fill in.
const canManage = requireRole('SUPER_ADMIN', 'ADMIN')

templateRoutes.get('/', async (req, res) => {
  const companyId = companyScopeFromQuery(currentUser(req), req.query)
  const { templates, meta } = await listTemplates(companyId, templateListQuery.parse(req.query))
  sendSuccess(res, templates, { meta })
})

templateRoutes.get('/:id', async (req, res) => {
  const id = parseId(req.params.id, TEMPLATE_NOT_FOUND)
  sendSuccess(res, await getTemplate(currentUser(req), id))
})

templateRoutes.post('/', canManage, async (req, res) => {
  const template = await createTemplate(currentUser(req), createTemplateSchema.parse(req.body))
  sendSuccess(res, template, { status: 201, message: 'Template created.' })
})

templateRoutes.put('/:id', canManage, async (req, res) => {
  const id = parseId(req.params.id, TEMPLATE_NOT_FOUND)
  const template = await updateTemplate(currentUser(req), id, updateTemplateSchema.parse(req.body))
  sendSuccess(res, template, { message: 'Template saved.' })
})

templateRoutes.delete('/:id', canManage, async (req, res) => {
  await deleteTemplate(currentUser(req), parseId(req.params.id, TEMPLATE_NOT_FOUND))
  sendSuccess(res, null, { message: 'Template deleted.' })
})
