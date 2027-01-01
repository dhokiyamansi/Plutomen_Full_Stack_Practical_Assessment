# Checklist Management

Companies create their own inspection checklists, fill them in and get reports.

## Setup

Needs Node 24 and Docker.

```bash
npm install
cp backend/.env.example backend/.env
npm run db:setup   # starts PostgreSQL, creates the tables, adds demo data
npm run dev        # starts the API and the frontend
```

Open http://localhost:5173. The API runs on http://localhost:4000, and Vite forwards `/api` to it.

PostgreSQL 16 runs in Docker on `localhost:5433` (user, password and database are all `checklist`).

## Layout

| Folder | Contents |
|---|---|
| `frontend/` | React app |
| `backend/` | Express API, database schema, migrations and demo data |
| `shared/` | Question types, their rules and the answer validator, used by both sides |

These are npm workspaces, so run `npm install` once in the root folder. To add a package to one of them: `npm install <package> -w backend`.

## Code checks

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` from the root folder.

The backend tests need PostgreSQL running. They create and use their own `checklist_test` database, so your data is never touched.

After `npx shadcn add`, run `npm install` in the root folder, because shadcn's installer can remove the other workspaces' packages.

## Roles

| | Super Admin | Admin | User |
|---|---|---|---|
| Register and list companies | Yes | No | No |
| Manage users | Any company | Own company | No |
| Create, edit and delete templates | Any company | Own company | No |
| View templates | Any company | Own company | Own company |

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

Lists accept `page`, `pageSize`, `search`, `sortBy` and `sortOrder`. A Super Admin can add `companyId` to the user and template lists, and must send it when creating a user or template.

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

## Database commands

| Command | What it does |
|---|---|
| `npm run db:up` / `npm run db:down` | Start / stop PostgreSQL; data is kept |
| `npm run db:setup` | Start, migrate and seed; safe to run again |
| `npm run db:seed` | Add demo data, only if the database is empty |
| `npm run db:migrate -w backend` | Create and apply a migration after a schema change |
| `npm run db:reset -w backend` | **Deletes all data**, then migrates and seeds again |
| `npm run db:studio -w backend` | Browse the data |

The schema is in `backend/prisma/schema.prisma` and the demo data in `backend/prisma/seed/data.ts`.

## Demo accounts

Every password is `Demo@1234`.

| Company | Admin | Users |
|---|---|---|
| None (Super Admin) | asha@example.com | |
| Vayu Equipment Services | rohan@vayu.example.com | kavya@vayu.example.com, imran@vayu.example.com |
| Nirmal Foods | priya@nirmal.example.com | arjun@nirmal.example.com, neha@nirmal.example.com |
| Setu Infra Projects | vikram@setu.example.com | meera@setu.example.com, dev@setu.example.com |
