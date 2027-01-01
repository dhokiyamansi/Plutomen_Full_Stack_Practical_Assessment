import type { Role } from '@checklist/shared'
import { Building2, ChartNoAxesColumn, ClipboardCheck, LayoutTemplate, Users } from 'lucide-react'

const EVERYONE: readonly Role[] = ['SUPER_ADMIN', 'ADMIN', 'USER']
const ADMINS: readonly Role[] = ['SUPER_ADMIN', 'ADMIN']

/** Who may open each section. Used by both the menu and the routes. */
export const sections = {
  companies: { path: '/companies', label: 'Companies', icon: Building2, roles: ['SUPER_ADMIN'] },
  users: { path: '/users', label: 'Users', icon: Users, roles: ADMINS },
  templates: { path: '/templates', label: 'Templates', icon: LayoutTemplate, roles: ADMINS },
  checklists: { path: '/checklists', label: 'Checklists', icon: ClipboardCheck, roles: EVERYONE },
  reports: { path: '/reports', label: 'Reports', icon: ChartNoAxesColumn, roles: EVERYONE },
} satisfies Record<string, { path: string; label: string; icon: unknown; roles: readonly Role[] }>

/** Where each role lands after signing in. */
export const homePath: Record<Role, string> = {
  SUPER_ADMIN: sections.companies.path,
  ADMIN: sections.templates.path,
  USER: sections.checklists.path,
}
