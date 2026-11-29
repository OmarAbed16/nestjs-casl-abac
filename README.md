# nestjs-casl-abac

A small Team Tasks REST API built with NestJS, to try out attribute-based access control (ABAC) with
[CASL](https://casl.js.org). Users belong to projects, projects have tasks, and the goal is that what a user
may do with a task depends on their project role and on the task itself, not only on a global role.

## Status

The tasks API works on in-memory seed data with four users. There are no access rules yet: any known user can
read, create, change and delete every task.

## Requirements

Node.js 24 (24.15 or newer) or 26.

## Install and run

```
npm ci
npm run start:dev
```

Wait for "Nest application successfully started". The API listens on http://localhost:3000 (set `PORT` to
use another port). In a second terminal:

```
curl.exe -i localhost:3000/
curl.exe -i -H "x-user-id: 4" localhost:3000/tasks
curl.exe -i -H "x-user-id: 4" "localhost:3000/tasks?status=TODO"
curl.exe -i -H "x-user-id: 4" localhost:3000/tasks/1
```

On Windows, `curl.exe` skips the PowerShell `curl` alias. On macOS and Linux, type `curl` instead.

## The x-user-id header

There is no login. Every request except `GET /` must send an `x-user-id` header with a user id from 1 to 4.
`FakeUserGuard` (a global guard) loads that user with their project memberships and puts them on
`request.user`. A missing or unknown id gets `401 Unauthorized`.

The header stands in for real authentication, so the access rules stay the focus. Never trust a header like
this in a real app: a real login would fill `request.user` in the same place.

## Seed data

| `x-user-id` | Name | Global role | Projects |
|---|---|---|---|
| 1 | admin | `ADMIN` | none |
| 2 | owner | `MEMBER` | OWNER of "Website" (project 1) |
| 3 | member | `MEMBER` | MEMBER of "Website" |
| 4 | outsider | `MEMBER` | OWNER of "Mobile App" (project 2) only |

| Task | Title | Project | Assignee | Status | Archived |
|---|---|---|---|---|---|
| 1 | Design home page | Website | member (3) | `TODO` | no |
| 2 | Write API docs | Website | owner (2) | `IN_PROGRESS` | no |
| 3 | Old landing page | Website | member (3) | `DONE` | yes |
| 4 | Push notifications | Mobile App | outsider (4) | `TODO` | no |

The data lives in memory. Every restart brings the seed data back.

## Endpoints

| Method | Path | Notes |
|---|---|---|
| `GET` | `/` | public, returns `Hello World!` |
| `GET` | `/tasks` | all tasks; optional `?status=TODO`, `IN_PROGRESS` or `DONE` |
| `GET` | `/tasks/:id` | one task, 404 if it does not exist |
| `POST` | `/tasks` | body `{ "title", "projectId", "assigneeId"? }`; new tasks start as `TODO` |
| `PATCH` | `/tasks/:id` | copies the fields you send onto the task (no validation yet) |
| `DELETE` | `/tasks/:id` | deletes the task and returns it |

## Project layout

```
src/
  auth/    FakeUserGuard, @Public(), @CurrentUser()
  data/    types and seed data
  users/   UsersService: users and project memberships
  tasks/   controller, service and DTOs
```

## Scripts

| Command | What it does |
|---|---|
| `npm run start:dev` | starts the API and restarts it on every save |
| `npm run build` | compiles the app into `dist/` |
| `npm test` | runs the unit tests once (Vitest) |
| `npm run test:e2e` | runs the end-to-end tests once |
