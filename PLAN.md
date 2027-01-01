# Checklist Management: Project Plan

**Status: locked.** Built from `Plutomen_Full_Stack_Practical_Assessment.pdf`. Design reference: `design/index.html` (clickable prototype).

## 1. What we are building

A web app where many companies create their own inspection checklists, fill them in and get reports. New checklists need no code changes.

- **Template:** the blank checklist an Admin designs.
- **Execution:** one filled-in copy of a template. A template can have many executions.

```
Super Admin → registers a company and its first Admin
Admin       → adds users, creates templates (questions + types + rules)
User        → picks a checklist → fills it in → saves a draft or submits
Submit      → backend validates → record becomes read-only
Reports     → view → filter → download PDF
```

## 2. Technology

| Part | Choice |
|---|---|
| Frontend | React, Vite, TypeScript, React Router |
| Styling | Tailwind CSS |
| UI components | shadcn/ui, plus our own components built on it |
| Tables | TanStack React Table |
| Server data | TanStack Query, Axios |
| Forms | React Hook Form, Zod |
| Icons | lucide-react |
| Messages | react-toastify |
| Reordering questions | dnd-kit, plus Move up / Move down buttons |
| Backend | Node 24, Express, TypeScript, Prisma, Zod |
| Database | PostgreSQL 16 in Docker, host port **5433** |
| Login | Email and password, bcrypt, one JWT valid for 8 hours |
| PDF | pdfmake, generated on the server on demand |
| Uploads | multer, private folder on the backend's disk |
| Tests | Vitest, Supertest |

Only PostgreSQL runs in Docker. Backend and frontend run through npm, which keeps reloads fast and debugging simple.

**Why PostgreSQL:** companies, users, templates and executions are strongly related, so foreign keys and transactions help. JSONB holds the parts that vary by question type: rules, answers and the frozen questions.

## 3. Code layout

```
shared/              question types, rule schemas, answer validator (used by both sides)
backend/             docker-compose.yml (PostgreSQL)
                     prisma/ (schema, migrations, seed)
                     src/modules/<name>/ (routes, controller, service)
                     src/middleware/ (login, roles, errors)
frontend/            src/modules/<name>/ (screens)
                     src/components/ (ui/ for shadcn, plus our own)
                     src/services/ (API calls)
```

`backend` and `frontend` are separate npm projects, each started in its own terminal. Both link to `shared`.

## 4. Roles

| Action | Super Admin | Admin | User |
|---|---|---|---|
| Register and list companies | Yes | No | No |
| Manage users | Any company | Own company | No |
| Manage templates | Any company | Own company | No |
| Execute checklists | Any company | Own company | Own company |
| See executions, reports, PDFs, files | All companies | Own company | Own executions only |

- Admin and User belong to exactly one company. Super Admin belongs to none.
- Registering a company creates its first Admin in the same transaction.
- Nobody can create another Super Admin in the app; the demo data creates the only one.
- An inactive user cannot log in, and their existing token stops working.
- Nobody can deactivate their own account.

## 5. Company isolation

One backend function decides the company scope for every request:

- **Admin / User:** always the company on their account. A `companyId` sent by the browser is ignored.
- **Super Admin:** may pass `companyId` to work in one company. Without it, lists cover all companies. Creating a template or user requires choosing a company.

Every query uses this scope, including lookups by id, files and PDFs. A record outside the scope returns 404.

## 6. Database

| Table | Main fields |
|---|---|
| Company | name (unique) |
| User | companyId (empty only for Super Admin), name, email (unique), passwordHash, role, isActive |
| Template | companyId, name, description, createdById, deletedAt |
| TemplateItem | templateId, label, type, required, order, config (JSONB) |
| Execution | companyId, templateId, executedById, status (DRAFT / SUBMITTED), templateName, questions (JSONB, frozen copy), startedAt, submittedAt, executionDate |
| Answer | executionId, questionId, value (JSONB); one per execution and question |
| Attachment | executionId, questionId, originalName, storedName, mimeType, size; one per execution and question |

- Company → Users, Templates, Executions
- Template → TemplateItems, Executions
- Execution → Answers, Attachments

`executionDate` is the started date for a draft and becomes the submitted date on submit. Reports filter and sort on it. Index: `(companyId, executionDate)`.

## 7. Question types

| Type | Configuration | Answer |
|---|---|---|
| Text | min / max length | text |
| Number | min / max value | number |
| Yes / No | none | true / false ("No" counts as answered) |
| Single Select | at least two options | one option |
| Multi Select | at least two options | one or more options |
| Date | optional earliest / latest date | YYYY-MM-DD |
| Image | JPG, PNG; max size | one file |
| File | PDF, DOCX, XLSX, CSV, TXT; max size | one file |

Every question also has a label, an order and a mandatory / optional setting. The shared validator has one entry per type, so adding a type means adding its validator entry and its input component.

## 8. Business rules

- **Edit template:** affects new executions only, because each execution keeps its own copy of the questions.
- **Delete template:** marks it as deleted. It leaves the list and cannot be started. Existing drafts can be finished, and old reports and PDFs keep working.
- **Template list:** newest first by default.
- **Save draft:** missing answers and unmet limits are allowed; each value must still be the right kind of data.
- **Submit:** the backend checks mandatory questions and all limits, then saves answers and status in one transaction.
- **Draft ownership:** only the person who started a draft can edit or submit it.
- **Submitted records:** read-only for everyone, including Super Admin.
- **Uploads:** type (from the file's content) and size are checked on upload. A new file replaces the old one. Files open only through a logged-in, scope-checked route.

## 9. API

| Method | Path | Purpose |
|---|---|---|
| POST | /api/auth/login | Log in |
| GET | /api/auth/me | Current user |
| GET, POST | /api/companies | List, register (Super Admin) |
| GET, POST | /api/users | List, add |
| PATCH | /api/users/:id | Edit, activate or deactivate |
| GET, POST | /api/templates | List, create |
| GET, PUT, DELETE | /api/templates/:id | View, update, delete |
| GET, POST | /api/executions | List with filters, start |
| GET | /api/executions/:id | View |
| PUT | /api/executions/:id/draft | Save draft |
| POST | /api/executions/:id/submit | Submit |
| POST | /api/executions/:id/attachments | Upload |
| GET, DELETE | /api/attachments/:id | Open, remove (drafts only) |
| GET | /api/executions/:id/pdf | Download PDF |

- Lists accept `page`, `pageSize`, `sortBy`, `sortOrder` and `search`. Sorting is allowed only on a fixed list of columns per table.
- Execution filters: `from`, `to`, `templateId`, `status`, `executedById`; plus `companyId` for Super Admin.
- Success: `{ success, message, data, meta }`, with paging details in `meta`. Error: `{ success, message, errors }`, where each error names its field or question.

## 10. Screens

| Screen | Who | Contents |
|---|---|---|
| Login | Everyone | Email, password, demo accounts |
| Companies | Super Admin | List, register company with first Admin |
| Users | Super Admin, Admin | List, add, edit, activate / deactivate |
| Templates | Super Admin, Admin | List, search, edit, delete |
| Template builder | Super Admin, Admin | Questions on the left, "What the user will see" on the right |
| Checklists | Everyone | Own drafts, available checklists |
| Execution form | Everyone | Questions, progress, save draft, submit |
| Reports | Everyone | Filters, sortable table, pages |
| Execution detail | Everyone | Answers, attachments, PDF download |

No dashboard. After login, Super Admin lands on Companies, Admin on Templates and User on Checklists.

## 11. Design

- **Name:** Checklist Management
- **Look:** white pages, pale blue sidebar, blue for buttons and links

| Use | Colour |
|---|---|
| Page | `#ffffff` |
| Sidebar | `#eaf3fe` |
| Buttons, links, active menu | `#2563eb` |
| Selected options, Submitted tag | `#dbeafe` |
| Panels | `#f5f8fc` |
| Text / secondary text | `#172033` / `#56627a` |
| Draft tag | `#fff0d6` with `#7d4700` text |
| Errors, delete | `#b3261e` |

These become Tailwind theme colours, so changing the look later means editing one file. Screens must work on a phone. The app is light only; dark mode is not included.

**Our own components, built on shadcn/ui**

| Component | Used for |
|---|---|
| DataTable | Every list: sorting, search, filters, pages, loading and empty states |
| QuestionField | The right input for each question type; used in the builder preview and execution form |
| QuestionEditor | Label, type, mandatory setting and rules of one question |
| CompanySelector | Super Admin's company switch, with "All companies" |
| ConfirmDialog | Delete, submit, leave without saving |

DataTable sorts, filters and pages on the server, because sorting only the visible page of a report would give wrong results. The idea comes from the Imtra admin table, written fresh and smaller.

**Errors**

- Wrong answer or form value: message beside the field.
- Saved, submitted, deleted, or a failed request: toast.
- Session expired: toast, then back to login.

## 12. Reports and PDF

Both show company, checklist, execution date, executed by, status, questions with responses, and attachments. The PDF embeds images and lists other files by name. A missing image must not stop the PDF.

## 13. Demo data

One Super Admin and three companies (equipment maintenance, quality, workplace safety). Each has one Admin, two Users, sample templates, drafts and submitted executions. Login details go in the README.

## 14. Tests

- Every question type: valid, invalid, mandatory and optional
- Draft versus submit
- Frozen questions after a template edit or delete
- Company A cannot reach Company B's templates, executions, files or PDFs
- User cannot see others' executions
- Super Admin can reach all companies

## 15. Build stages (one local Git commit each)

1. Project setup, Docker, database schema, demo data
2. Login, roles, companies, users
3. Shared validator, template APIs
4. Executions, uploads, reports, PDF
5. Frontend screens
6. Isolation tests, API docs, README

Nothing is pushed to a remote.

## 16. Assumptions (also go in the README)

The assessment does not specify these, so we decided:

1. Login is needed, because isolation and "Executed by" depend on knowing the user.
2. Three roles: Super Admin, Admin, User. One company per user.
3. Super Admin can see and work in all companies; isolation applies between companies.
4. Deleting a template hides it and keeps its history.
5. Submitted executions cannot be edited.
6. Drafts appear in reports with their started date.
7. One file per Image or File question.
8. Running locally is enough; no hosting.

## 17. Not included

Hosting, public signup, email invites, password reset, refresh tokens, cloud file storage, dashboard, dark mode, Docker for frontend and backend.
