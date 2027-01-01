# Checklist Management

Companies create their own inspection checklists, fill them in and get reports.

## Setup

Needs Node 24 and Docker. The API and the frontend each run in their own terminal.

Terminal 1, the API:

```bash
cd backend
npm install
cp .env.example .env
npm run db:setup   # starts PostgreSQL, creates the tables, adds demo data
npm run dev
```

Terminal 2, the frontend:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The API runs on http://localhost:4000, and Vite forwards `/api` to it.

After the first time, only `npm run dev` is needed in each folder, and `npm run db:up` in `backend` if PostgreSQL is not running.

PostgreSQL 16 runs in Docker on `localhost:5433` (user, password and database are all `checklist`).

## Layout

| Folder | Contents |
|---|---|
| `frontend/` | React app |
| `backend/` | Express API, database schema, migrations, demo data and the PostgreSQL container |
| `shared/` | Question types, their rules and the answer validator, used by both sides |

`backend` and `frontend` are separate npm projects, so run npm commands inside the one you are working on. Both link to `shared`, and installing either one also installs what `shared` needs. A change in `shared` reaches both without reinstalling.

## Code checks

| Folder | Commands |
|---|---|
| `backend` (also covers `shared`) | `npm run lint`, `npm run typecheck`, `npm test` |
| `frontend` | `npm run lint`, `npm run typecheck`, `npm run build` |

The tests need PostgreSQL running. They create and use their own `checklist_test` database, so your data is never touched.

## Roles

| | Super Admin | Admin | User |
|---|---|---|---|
| Register and list companies | Yes | No | No |
| Manage users | Any company | Own company | No |
| Create, edit and delete templates | Any company | Own company | No |
| View templates | Any company | Own company | Own company |
| Fill in checklists | Any company | Own company | Own company |
| See reports, PDFs and uploaded files | Any company | Own company | Only their own |

The API decides the company for every request (`backend/src/lib/scope.ts`). An Admin or User always gets their own company, whatever they send. Records in another company return 404.

## API

Send the token from login as `Authorization: Bearer <token>`. It lasts 8 hours.

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/login` | Everyone | Sign in |
| GET | `/api/auth/me` | Signed in | Current user |
| GET, POST | `/api/companies` | Super Admin | List, register with first Admin |
| GET, POST | `/api/users` | Super Admin, Admin | List, add |
| PATCH | `/api/users/:id` | Super Admin, Admin | Edit, activate or deactivate |
| GET | `/api/templates` | Signed in | List, newest first |
| GET | `/api/templates/:id` | Signed in | View with its questions |
| POST | `/api/templates` | Super Admin, Admin | Create |
| PUT | `/api/templates/:id` | Super Admin, Admin | Replace the name, description and questions |
| DELETE | `/api/templates/:id` | Super Admin, Admin | Hide it; past executions keep working |
| GET | `/api/executions` | Signed in | List for reports, newest first |
| GET | `/api/executions/filters` | Signed in | Checklists and people to filter by |
| POST | `/api/executions` | Signed in | Start a draft from `templateId` |
| GET | `/api/executions/:id` | Signed in | View with questions, answers and files |
| PUT | `/api/executions/:id/draft` | Who started it | Save unfinished answers |
| POST | `/api/executions/:id/submit` | Who started it | Check everything and submit |
| POST | `/api/executions/:id/attachments` | Who started it | Upload a file for a question |
| GET | `/api/executions/:id/pdf` | Signed in | Download the report |
| GET | `/api/attachments/:id` | Signed in | Download a file |
| DELETE | `/api/attachments/:id` | Who started it | Remove a file from a draft |

Lists accept `page`, `pageSize`, `search`, `sortBy` and `sortOrder`. A Super Admin can add `companyId` to the user, template and execution lists, and must send it when creating a user or template.

### Template questions

```json
{
  "name": "Air compressor inspection",
  "description": "Weekly check",
  "items": [
    { "label": "Machine ID", "type": "TEXT", "required": true, "config": { "maxLength": 20 } },
    { "label": "Condition", "type": "SINGLE_SELECT", "required": true, "config": { "options": ["Good", "Bad"] } }
  ]
}
```

Questions are asked in the order they are listed. When updating, send a question's `id` to keep it; questions left out are removed.

| Type | `config` |
|---|---|
| `TEXT` | `minLength`, `maxLength` (both optional) |
| `NUMBER` | `min`, `max` (both optional) |
| `BOOLEAN` | `{}` |
| `SINGLE_SELECT`, `MULTI_SELECT` | `options`: at least two |
| `DATE` | `min`, `max` as `YYYY-MM-DD` (both optional) |
| `IMAGE` | `allowedTypes`: `JPG`, `PNG`; `maxSizeMb` |
| `FILE` | `allowedTypes`: `PDF`, `DOCX`, `XLSX`, `CSV`, `TXT`; `maxSizeMb` |

### Executions

Starting a checklist copies its name and questions, so later changes to the template do not affect it. A submitted checklist cannot be changed by anyone.

Draft and submit both take every answer, by question id:

```json
{ "answers": { "<question id>": "CMP-014", "<another id>": ["Belt", "Filter"] } }
```

A draft may have missing answers and unmet limits. Submitting checks everything, and returns one error per question with its id as `field`.

Image and File questions are answered by uploading instead: send `questionId` and `file` as form data. Each takes one file, and a new one replaces it. The API checks the type from the file's content, and allows 25 MB at most. Files are kept in `backend/uploads` (change it with `UPLOADS_DIR`) and can only be downloaded through the API.

The execution list also accepts `templateId`, `status` (`DRAFT` or `SUBMITTED`), `executedById`, and `from` and `to` as ISO date-times, where `to` is not included. The execution date is when it was submitted, or started if it is still a draft.

The PDF accepts `timeZone`, such as `Asia/Kolkata`, for its dates. Its font covers Latin, Greek and Cyrillic, but not Indian scripts.

## Database commands

Run these in `backend`.

| Command | What it does |
|---|---|
| `npm run db:up` / `npm run db:down` | Start / stop PostgreSQL; data is kept |
| `npm run db:setup` | Start, migrate and seed; safe to run again |
| `npm run db:seed` | Add demo data, only if the database is empty |
| `npm run db:migrate` | Create and apply a migration after a schema change |
| `npm run db:reset` | **Deletes all data**, then migrates and seeds again |
| `npm run db:studio` | Browse the data |

The schema is in `backend/prisma/schema.prisma` and the demo data in `backend/prisma/seed/data.ts`.

## Demo accounts

Every password is `Demo@1234`.

| Company | Admin | Users |
|---|---|---|
| None (Super Admin) | asha@example.com | |
| Vayu Equipment Services | rohan@vayu.example.com | kavya@vayu.example.com, imran@vayu.example.com |
| Nirmal Foods | priya@nirmal.example.com | arjun@nirmal.example.com, neha@nirmal.example.com |
| Setu Infra Projects | vikram@setu.example.com | meera@setu.example.com, dev@setu.example.com |
