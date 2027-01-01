import type { QuestionType, Role } from '../../src/generated/prisma/enums.js'

export const DEMO_PASSWORD = 'Demo@1234'

export interface SeedUser {
  name: string
  email: string
  role: Role
}

export interface SeedQuestion {
  label: string
  type: QuestionType
  required: boolean
  config: Record<string, string | number | string[]>
}

/** A file in ./files that answers an Image or File question. */
export class SeedFile {
  readonly name: string
  readonly mimeType: string

  constructor(name: string, mimeType: string) {
    this.name = name
    this.mimeType = mimeType
  }
}

export type SeedAnswer = string | number | boolean | string[] | SeedFile

export interface SeedExecution {
  by: string
  at: string
  status: 'DRAFT' | 'SUBMITTED'
  /** In question order. Questions past the end are unanswered. */
  answers: SeedAnswer[]
}

export interface SeedTemplate {
  name: string
  description: string
  createdAt: string
  questions: SeedQuestion[]
  executions: SeedExecution[]
}

export interface SeedCompany {
  name: string
  createdAt: string
  /** The first user is the company's Admin. */
  users: SeedUser[]
  templates: SeedTemplate[]
}

const question =
  (type: QuestionType) =>
  (label: string, required: boolean, config: SeedQuestion['config'] = {}): SeedQuestion => ({
    label,
    type,
    required,
    config,
  })

const text = question('TEXT')
const number = question('NUMBER')
const yesNo = question('BOOLEAN')
const single = question('SINGLE_SELECT')
const multi = question('MULTI_SELECT')
const date = question('DATE')
const image = question('IMAGE')
const file = question('FILE')

const submitted = (by: string, at: string, answers: SeedAnswer[]): SeedExecution => ({
  by,
  at,
  status: 'SUBMITTED',
  answers,
})
const draft = (by: string, at: string, answers: SeedAnswer[]): SeedExecution => ({
  by,
  at,
  status: 'DRAFT',
  answers,
})

const gaugePhoto = new SeedFile('gauge-cmp-014.png', 'image/png')
const serviceRecord = new SeedFile('service-record.pdf', 'application/pdf')

export const superAdmin: SeedUser = {
  name: 'Asha Rao',
  email: 'asha@example.com',
  role: 'SUPER_ADMIN',
}

export const companies: SeedCompany[] = [
  {
    name: 'Vayu Equipment Services',
    createdAt: '2026-11-16T10:00:00+05:30',
    users: [
      { name: 'Rohan Mehta', email: 'rohan@vayu.example.com', role: 'ADMIN' },
      { name: 'Kavya Nair', email: 'kavya@vayu.example.com', role: 'USER' },
      { name: 'Imran Shaikh', email: 'imran@vayu.example.com', role: 'USER' },
    ],
    templates: [
      {
        name: 'Air compressor inspection',
        description: 'Weekly check of the compressor before it goes back into service.',
        createdAt: '2026-12-02T09:20:00+05:30',
        questions: [
          text('Machine ID', true, { minLength: 4, maxLength: 20 }),
          number('Oil temperature (°C)', true, { min: 0, max: 120 }),
          yesNo('Is the safety guard in place?', true),
          single('Overall condition', true, {
            options: ['Good', 'Needs attention', 'Out of service'],
          }),
          multi('Parts checked', false, {
            options: ['Belt', 'Filter', 'Valve', 'Pressure gauge'],
          }),
          date('Next service date', true, { min: '2026-12-01' }),
          image('Photo of the gauge', false, { allowedTypes: ['JPG', 'PNG'], maxSizeMb: 5 }),
          file('Service record', false, { allowedTypes: ['PDF', 'DOCX'], maxSizeMb: 10 }),
        ],
        executions: [
          submitted('kavya@vayu.example.com', '2026-12-08T09:10:00+05:30', [
            'CMP-014',
            78,
            true,
            'Good',
            ['Belt', 'Filter', 'Pressure gauge'],
            '2027-01-18',
            gaugePhoto,
            serviceRecord,
          ]),
          submitted('imran@vayu.example.com', '2026-12-15T09:25:00+05:30', [
            'CMP-009',
            104,
            false,
            'Needs attention',
            ['Valve'],
            '2027-01-05',
          ]),
          submitted('rohan@vayu.example.com', '2026-12-28T15:30:00+05:30', [
            'CMP-014',
            81,
            true,
            'Good',
            ['Belt', 'Filter'],
            '2027-02-08',
            gaugePhoto,
          ]),
          draft('kavya@vayu.example.com', '2026-12-30T09:05:00+05:30', ['CMP-014', 78, true]),
        ],
      },
      {
        name: 'Forklift daily check',
        description: 'Driver completes this before the first lift of the day.',
        createdAt: '2026-12-09T14:05:00+05:30',
        questions: [
          text('Forklift number', true, { maxLength: 12 }),
          number('Hour meter reading', true, { min: 0 }),
          yesNo('Do the brakes hold?', true),
          text('Remarks', false, { maxLength: 300 }),
        ],
        executions: [
          submitted('imran@vayu.example.com', '2026-12-10T07:50:00+05:30', [
            'FL-03',
            1842,
            true,
            'Left fork tip slightly worn.',
          ]),
          submitted('kavya@vayu.example.com', '2026-12-18T07:45:00+05:30', ['FL-07', 960, true]),
        ],
      },
    ],
  },
  {
    name: 'Nirmal Foods',
    createdAt: '2026-11-18T11:30:00+05:30',
    users: [
      { name: 'Priya Desai', email: 'priya@nirmal.example.com', role: 'ADMIN' },
      { name: 'Arjun Patel', email: 'arjun@nirmal.example.com', role: 'USER' },
      { name: 'Neha Joshi', email: 'neha@nirmal.example.com', role: 'USER' },
    ],
    templates: [
      {
        name: 'Packaging line quality check',
        description: 'One check per batch at the end of the line.',
        createdAt: '2026-12-03T10:40:00+05:30',
        questions: [
          text('Batch number', true, { minLength: 6, maxLength: 16 }),
          number('Sample weight (g)', true, { min: 490, max: 510 }),
          single('Seal quality', true, { options: ['Pass', 'Fail'] }),
          yesNo('Is the label correct?', true),
        ],
        executions: [
          submitted('arjun@nirmal.example.com', '2026-12-08T17:40:00+05:30', [
            'NF-26-1204',
            501,
            'Pass',
            true,
          ]),
          submitted('neha@nirmal.example.com', '2026-12-21T17:20:00+05:30', [
            'NF-26-1219',
            494,
            'Fail',
            true,
          ]),
          draft('arjun@nirmal.example.com', '2026-12-30T16:10:00+05:30', ['NF-26-1230', 501]),
        ],
      },
      {
        name: 'Cold storage check',
        description: 'Temperature and hygiene round.',
        createdAt: '2026-12-11T16:25:00+05:30',
        questions: [
          single('Room', true, { options: ['Cold room 1', 'Cold room 2', 'Freezer'] }),
          number('Temperature (°C)', true, { min: -25, max: 8 }),
          yesNo('Is the floor clean and dry?', true),
        ],
        executions: [
          submitted('neha@nirmal.example.com', '2026-12-14T10:15:00+05:30', [
            'Cold room 1',
            3.5,
            true,
          ]),
          submitted('arjun@nirmal.example.com', '2026-12-22T10:05:00+05:30', [
            'Freezer',
            -19,
            false,
          ]),
        ],
      },
    ],
  },
  {
    name: 'Setu Infra Projects',
    createdAt: '2026-11-20T09:15:00+05:30',
    users: [
      { name: 'Vikram Singh', email: 'vikram@setu.example.com', role: 'ADMIN' },
      { name: 'Meera Iyer', email: 'meera@setu.example.com', role: 'USER' },
      { name: 'Dev Solanki', email: 'dev@setu.example.com', role: 'USER' },
    ],
    templates: [
      {
        name: 'Site safety walk',
        description: 'Daily walk around the active work area.',
        createdAt: '2026-12-04T08:50:00+05:30',
        questions: [
          text('Site area', true, { maxLength: 60 }),
          multi('Protective gear seen in use', true, {
            options: ['Helmet', 'Gloves', 'Boots', 'Harness'],
          }),
          yesNo('Were any hazards found?', true),
          text('Hazard details', false, { maxLength: 400 }),
        ],
        executions: [
          submitted('meera@setu.example.com', '2026-12-09T08:35:00+05:30', [
            'Block B, level 2',
            ['Helmet', 'Boots', 'Harness'],
            true,
            'Loose cable across the east stairway.',
          ]),
          submitted('dev@setu.example.com', '2026-12-23T08:40:00+05:30', [
            'North gate',
            ['Helmet', 'Gloves', 'Boots'],
            false,
          ]),
          draft('meera@setu.example.com', '2026-12-31T08:20:00+05:30', ['Block B, level 2']),
        ],
      },
      {
        name: 'Scaffold handover',
        description: 'Completed before anyone climbs.',
        createdAt: '2026-12-12T12:10:00+05:30',
        questions: [
          text('Scaffold tag', true, { maxLength: 20 }),
          number('Maximum load (kg)', true, { min: 100, max: 2000 }),
          date('Inspected on', true),
        ],
        executions: [
          submitted('dev@setu.example.com', '2026-12-17T11:05:00+05:30', [
            'SC-118',
            600,
            '2026-12-17',
          ]),
        ],
      },
    ],
  },
]
