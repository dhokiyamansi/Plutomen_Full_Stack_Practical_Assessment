# Checklist Management

Companies create their own inspection checklists, fill them in and get reports. The full plan is in [PLAN.md](PLAN.md).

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
| `design/` | Clickable prototype |

These are npm workspaces, so run `npm install` once in the root folder. To add a package to one of them: `npm install <package> -w backend`.

## Code checks

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` from the root folder.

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
