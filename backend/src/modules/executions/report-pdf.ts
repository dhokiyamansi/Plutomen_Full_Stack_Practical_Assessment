import { createRequire } from 'node:module'
import {
  formatAnswer,
  STATUS_LABELS,
  type AttachmentView,
  type ExecutionView,
  type Question,
} from '@checklist/shared'
import pdfmake from 'pdfmake'
import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces.js'
import sharp from 'sharp'
import { prisma } from '../../lib/prisma.js'
import { uploadPath } from '../../lib/storage.js'

const { resolve } = createRequire(import.meta.url)
const roboto = (style: string) => resolve(`pdfmake/fonts/Roboto/Roboto-${style}.ttf`)
const fontFiles = { normal: roboto('Regular'), bold: roboto('Medium') }
pdfmake.setFonts({ Roboto: fontFiles })
// Reports contain users' text, so the PDF library may read its fonts and nothing else.
pdfmake.setUrlAccessPolicy(() => false)
pdfmake.setLocalAccessPolicy((file) => Object.values(fontFiles).includes(file))

const BLUE = '#2563eb'
const GREY = '#56627a'
const LINE = '#d9e2ef'

/** Attachment id to a picture that is ready to embed. */
type Pictures = Map<string, string>

/**
 * Makes each picture small, upright and a plain JPEG. One that is missing or
 * damaged is left out, so it can never stop the whole report.
 */
async function loadPictures(attachments: AttachmentView[]): Promise<Pictures> {
  const images = attachments.filter(({ mimeType }) => mimeType.startsWith('image/'))
  const stored = await prisma.attachment.findMany({
    where: { id: { in: images.map(({ id }) => id) } },
    select: { id: true, storedName: true },
  })
  const pictures: Pictures = new Map()
  // One at a time, to keep memory use low.
  for (const { id, storedName } of stored) {
    try {
      const jpeg = await sharp(uploadPath(storedName))
        .rotate()
        .resize({ width: 1000, height: 1000, fit: 'inside', withoutEnlargement: true })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality: 80 })
        .toBuffer()
      pictures.set(id, `data:image/jpeg;base64,${jpeg.toString('base64')}`)
    } catch (error) {
      console.error(`Left picture ${storedName} out of a PDF`, error)
    }
  }
  return pictures
}

function response(
  question: Question,
  { answers, attachments }: ExecutionView,
  pictures: Pictures,
): Content {
  const attachment = attachments.find(({ questionId }) => questionId === question.id)
  if (!attachment) return { text: formatAnswer(question, answers[question.id]) }
  const picture = pictures.get(attachment.id)
  if (picture) {
    return {
      stack: [
        { image: picture, fit: [230, 230] },
        { text: attachment.originalName, color: GREY, fontSize: 9, margin: [0, 4, 0, 0] },
      ],
    }
  }
  return question.type === 'IMAGE'
    ? { text: `${attachment.originalName} (this image could not be shown)` }
    : { text: attachment.originalName }
}

/** Kept apart from drawing the PDF, so tests can read what goes into it. */
export function describeReport(
  execution: ExecutionView,
  pictures: Pictures,
  timeZone: string,
): TDocumentDefinitions {
  const dateTime = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  })
  const details = [
    ['Company', execution.company.name],
    ['Executed by', execution.executedBy.name],
    [
      execution.status === 'DRAFT' ? 'Started' : 'Submitted',
      dateTime.format(new Date(execution.executionDate)),
    ],
    ['Status', STATUS_LABELS[execution.status]],
  ]

  return {
    info: { title: execution.templateName },
    pageMargins: [45, 45, 45, 55],
    defaultStyle: { font: 'Roboto', fontSize: 10.5, lineHeight: 1.2, color: '#172033' },
    content: [
      { text: execution.templateName, fontSize: 20, bold: true },
      {
        canvas: [{ type: 'line', x1: 0, y1: 8, x2: 505, y2: 8, lineWidth: 2, lineColor: BLUE }],
        margin: [0, 0, 0, 14],
      },
      {
        columns: details.map(([label, text]) => ({
          stack: [
            { text: label, color: GREY, fontSize: 9 },
            { text, bold: true },
          ],
        })),
        columnGap: 12,
        margin: [0, 0, 0, 18],
      },
      {
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: ['*', '*'],
          body: [
            ['Question', 'Response'].map((text) => ({ text, color: GREY, bold: true })),
            ...execution.questions.map((question, index) => [
              { text: `${index + 1}. ${question.label}`, bold: true },
              response(question, execution, pictures),
            ]),
          ],
        },
        layout: {
          vLineWidth: () => 0,
          hLineWidth: (row) => (row === 0 ? 0 : 0.75),
          hLineColor: () => LINE,
          paddingLeft: () => 0,
          paddingRight: () => 12,
          paddingTop: () => 7,
          paddingBottom: () => 7,
        },
      },
    ],
    footer: (page, pages) => ({
      text: `Page ${page} of ${pages}`,
      alignment: 'right',
      color: GREY,
      fontSize: 9,
      margin: [45, 20, 45, 0],
    }),
  }
}

export async function createReportPdf(execution: ExecutionView, timeZone: string): Promise<Buffer> {
  const pictures = await loadPictures(execution.attachments)
  return pdfmake.createPdf(describeReport(execution, pictures, timeZone)).getBuffer()
}
