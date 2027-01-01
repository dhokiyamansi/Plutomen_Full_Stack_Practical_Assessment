import { registerCompanySchema } from '@checklist/shared'
import { Router } from 'express'
import { sendSuccess } from '../../lib/http.js'
import { requireLogin, requireRole } from '../../middleware/auth.js'
import { companyListQuery, listCompanies, registerCompany } from './companies.service.js'

export const companyRoutes = Router()
companyRoutes.use(requireLogin, requireRole('SUPER_ADMIN'))

companyRoutes.get('/', async (req, res) => {
  const { companies, meta } = await listCompanies(companyListQuery.parse(req.query))
  sendSuccess(res, companies, { meta })
})

companyRoutes.post('/', async (req, res) => {
  const company = await registerCompany(registerCompanySchema.parse(req.body))
  sendSuccess(res, company, { status: 201, message: 'Company registered with its first admin.' })
})
