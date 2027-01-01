import { z } from 'zod'

export const ROLES = ['SUPER_ADMIN', 'ADMIN', 'USER'] as const
export type Role = (typeof ROLES)[number]

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  USER: 'User',
}

const personName = z.string().trim().min(1, 'Enter a name.').max(100)
const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email.').max(254))
const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters.')
  // bcrypt ignores everything after 72 bytes.
  .max(72, 'Use no more than 72 characters.')

/** Roles that can be given in the app. The only Super Admin comes from the demo data. */
export const ASSIGNABLE_ROLES = ['ADMIN', 'USER'] as const
const assignableRole = z.enum(ASSIGNABLE_ROLES)

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.'),
})
export type LoginInput = z.infer<typeof loginSchema>

export const registerCompanySchema = z.object({
  name: z.string().trim().min(1, 'Enter the company name.').max(100),
  admin: z.object({ name: personName, email, password: newPassword }),
})
export type RegisterCompanyInput = z.infer<typeof registerCompanySchema>

export const createUserSchema = z.object({
  /** Needed from a Super Admin. Ignored for an Admin, who always adds to their own company. */
  companyId: z.uuid('Choose a company.').optional(),
  name: personName,
  email,
  password: newPassword,
  role: assignableRole,
})
export type CreateUserInput = z.infer<typeof createUserSchema>

export const updateUserSchema = z
  .object({ name: personName, email, role: assignableRole, isActive: z.boolean() })
  .partial()
export type UpdateUserInput = z.infer<typeof updateUserSchema>

export interface CompanyRef {
  id: string
  name: string
}

/** A user as the API returns it. */
export interface UserView {
  id: string
  name: string
  email: string
  role: Role
  isActive: boolean
  /** Null only for the Super Admin. */
  company: CompanyRef | null
}

export interface CompanyView extends CompanyRef {
  createdAt: string
  /** The company's first Admin. */
  adminName: string | null
  userCount: number
  templateCount: number
  submittedCount: number
}
