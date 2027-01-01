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

Lists accept `page`, `pageSize`, `search`, `sortBy` and `sortOrder`. A Super Admin can add `companyId` to the user list.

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
