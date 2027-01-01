import { Router } from 'express'
import { env } from '../../config/env.js'
import { HttpError, parseId, sendSuccess } from '../../lib/http.js'
import { currentUser, requireLogin } from '../../middleware/auth.js'
import { ATTACHMENT_NOT_FOUND, findAttachment, removeAttachment } from './attachments.service.js'

export const attachmentRoutes = Router()
attachmentRoutes.use(requireLogin)

attachmentRoutes.get('/:id', async (req, res, next) => {
  const id = parseId(req.params.id, ATTACHMENT_NOT_FOUND)
  const { storedName, originalName, mimeType } = await findAttachment(currentUser(req), id)
  // Always a download, so an uploaded file is never opened as a page on our own address.
  res.attachment(originalName).type(mimeType).set('Cache-Control', 'private, no-cache')
  res.sendFile(storedName, { root: env.uploadsDir, cacheControl: false }, (error) => {
    if (!error || res.headersSent) return
    console.error(`Could not send upload ${storedName}`, error)
    // These described the file, and the reply is now an error message.
    res.removeHeader('Content-Disposition')
    res.removeHeader('Content-Type')
    next(new HttpError(404, ATTACHMENT_NOT_FOUND))
  })
})

attachmentRoutes.delete('/:id', async (req, res) => {
  await removeAttachment(currentUser(req), parseId(req.params.id, ATTACHMENT_NOT_FOUND))
  sendSuccess(res, null, { message: 'File removed.' })
})
