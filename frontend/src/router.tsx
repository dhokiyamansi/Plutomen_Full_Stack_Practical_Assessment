import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from '@/layout/AppLayout'
import { sections } from '@/layout/navigation'
import { HomeRedirect, RequireLogin, RequireRole } from '@/modules/auth/guards'
import { LoginPage } from '@/modules/auth/LoginPage'
import { CompaniesPage } from '@/modules/companies/CompaniesPage'
import { ChecklistsPage } from '@/modules/executions/ChecklistsPage'
import { ExecutionFormPage } from '@/modules/executions/ExecutionFormPage'
import { ReportPage } from '@/modules/executions/ReportPage'
import { ReportsPage } from '@/modules/executions/ReportsPage'
import { EditTemplatePage, NewTemplatePage } from '@/modules/templates/TemplateBuilderPages'
import { TemplatesPage } from '@/modules/templates/TemplatesPage'
import { UsersPage } from '@/modules/users/UsersPage'

const pages = [
  { ...sections.companies, element: <CompaniesPage /> },
  { ...sections.users, element: <UsersPage /> },
  { ...sections.templates, element: <TemplatesPage /> },
  { ...sections.templates, path: '/templates/new', element: <NewTemplatePage /> },
  { ...sections.templates, path: '/templates/:id', element: <EditTemplatePage /> },
  { ...sections.checklists, element: <ChecklistsPage /> },
  { ...sections.checklists, path: '/checklists/:id', element: <ExecutionFormPage /> },
  { ...sections.reports, element: <ReportsPage /> },
  { ...sections.reports, path: '/reports/:id', element: <ReportPage /> },
]

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireLogin />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <HomeRedirect /> },
          ...pages.map(({ path, roles, element }) => ({
            element: <RequireRole roles={roles} />,
            children: [{ path, element }],
          })),
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
