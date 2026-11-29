# nestjs-casl-abac

A small Team Tasks REST API built with NestJS, to try out attribute-based access control (ABAC) with
[CASL](https://casl.js.org). Users belong to projects, projects have tasks, and the goal is that what a user
may do with a task depends on their project role and on the task itself, not only on a global role.

## Status

The access rules are now enforced on every request. A global guard denies every route without a policy, the service
checks each real task against the rules, lists are filtered with the same rules, and members may only change
the fields their rules allow. Tasks a user cannot see answer 404, like tasks that do not exist.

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
```

On Windows, `curl.exe` skips the PowerShell `curl` alias. On macOS and Linux, type `curl` instead. More
requests are in "Try it" below.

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
| `GET` | `/tasks` | policy `read Task`; only tasks you may read; optional `?status=TODO`, `IN_PROGRESS` or `DONE` |
| `GET` | `/tasks/:id` | policy `read Task`; 404 if the task does not exist or you may not read it |
| `POST` | `/tasks` | policy `create Task`; body `{ "title", "projectId", "assigneeId"? }`, starts as `TODO` |
| `PATCH` | `/tasks/:id` | policy `update Task`; any of `title`, `status`, `assigneeId`; only sent fields change |
| `DELETE` | `/tasks/:id` | policy `delete Task`; returns the deleted task |
| `GET` | `/reports/stats` | no policy on purpose: always 403 |

## Validation

A global `ValidationPipe` with `whitelist` and `forbidNonWhitelisted` answers 400 for unknown fields.

- `POST /tasks`: `title` is a non-empty string, `projectId` an integer, `assigneeId` an optional integer.
- `PATCH /tasks/:id`: `title` (non-empty string), `status` (`TODO`, `IN_PROGRESS` or `DONE`) and
  `assigneeId` (integer, or `null` to unassign). `null` for `title` or `status` is refused.
- `projectId` is not accepted on `PATCH`: moving a task to another project is not a feature.

## How a request is checked

1. `FakeUserGuard` loads the user from `x-user-id` (401 if missing or unknown).
2. `PoliciesGuard` builds the ability with `CaslAbilityFactory`, stores it on the request (read it in a
   handler with `@CurrentAbility()`) and runs the route's `@CheckPolicies(...)` handlers.
3. A route with no `@CheckPolicies(...)` is refused with 403 "No policy on this route". `@Public()` routes
   skip both guards.
4. The guard runs before any task is loaded, so it can only ask "can this user update *some* task?". The
   service then loads the real task and checks it with `subject('Task', { ...task })`:
   - cannot `read` it: 404 `Task not found`, the same body as a missing task;
   - can read it but cannot `update` or `delete` it: 403;
   - `PATCH` also checks every sent field, so a member who sends `assigneeId` gets 403 and nothing changes;
   - `POST` builds the new task field by field on the server and checks `create` on it before saving.
5. `GET /tasks` keeps only the tasks the user may `read`, so a list never shows more than single reads would.
6. The service throws CASL's `ForbiddenError`. It is not an `HttpException`, so `ForbiddenErrorFilter` turns
   it into a 403 response (without it, Nest would answer 500).

The guards, the filter and the `ValidationPipe` are all registered in `AppModule` (`APP_GUARD`,
`APP_FILTER`, `APP_PIPE`), with `FakeUserGuard` before `PoliciesGuard`.

```ts
@Patch(':id')
@CheckPolicies((a) => a.can('update', 'Task'))
update(
  @CurrentAbility() ability: AppAbility,
  @Param('id', ParseIntPipe) id: number,
  @Body() dto: UpdateTaskDto,
) {
  return this.tasksService.update(ability, id, dto);
}
```

### 404 or 403?

- **404**: the user may not read the task. Hidden and missing tasks look the same, so ids from other
  projects do not leak.
- **403**: the user may read the task but not do this to it (an archived task, someone else's task, a field
  they may not change), or the route itself is refused by the guard before any task is read.

## Access rules

`src/casl/casl-ability.factory.ts` builds one CASL ability per user from their global role and project
memberships:

| Rule | Who | What |
|---|---|---|
| - | global `ADMIN` | `manage all`: every action on every task, archived ones included |
| R1 | project members and owners | read tasks in their projects |
| R2 | project members and owners | update only `title` and `status` of tasks assigned to them, in their projects |
| R3 | project owners | create, update and delete tasks in projects they own |
| R4 | everyone but the admin | no update or delete on archived tasks ("Archived tasks are locked") |

R4 comes last on purpose: CASL uses the last rule that matches, so a `cannot` placed above a matching `can`
would do nothing. The write rules are only added when the user has at least one project, and the factory
throws if it gets a user without an id.

What that means for the seed users:

- **admin** can do everything.
- **owner** reads all "Website" tasks and creates, updates and deletes them, except the archived task 3.
- **member** reads all "Website" tasks and may change `title` and `status` of task 1, which is assigned to
  them. No creating, deleting or reassigning.
- **outsider** sees only task 4 in "Mobile App", which they own.

`src/casl/casl-ability.factory.spec.ts` checks this as a grid of 28 user / action / task (/ field) rows,
plus two more tests: the stored task is what gets checked (not a copy the client could change), and building
an ability without a user id throws.

```
npm test
```

## Try it

Restart the API to get the seed data back between runs.

```
# no header: 401
curl.exe -i localhost:3000/tasks

# the outsider sees only task 4; a "Website" task is 404 for them
curl.exe -i -H "x-user-id: 4" localhost:3000/tasks
curl.exe -i -H "x-user-id: 4" localhost:3000/tasks/1

# the member marks their own task as done (200), but not the owner's task (403)
curl.exe -i -X PATCH -H "x-user-id: 3" -H "Content-Type: application/json" -d "@requests/status-done.json" localhost:3000/tasks/1
curl.exe -i -X PATCH -H "x-user-id: 3" -H "Content-Type: application/json" -d "@requests/status-done.json" localhost:3000/tasks/2

# field rule: the member may not reassign (403), the owner may (200)
curl.exe -i -X PATCH -H "x-user-id: 3" -H "Content-Type: application/json" -d "@requests/assignee-2.json" localhost:3000/tasks/1
curl.exe -i -X PATCH -H "x-user-id: 2" -H "Content-Type: application/json" -d "@requests/assignee-2.json" localhost:3000/tasks/1

# nobody can move a task to another project: 400 from validation
curl.exe -i -X PATCH -H "x-user-id: 1" -H "Content-Type: application/json" -d "@requests/project-2.json" localhost:3000/tasks/1

# the owner creates a task (201), the member may not (403)
curl.exe -i -X POST -H "x-user-id: 2" -H "Content-Type: application/json" -d "@requests/new-task.json" localhost:3000/tasks
curl.exe -i -X POST -H "x-user-id: 3" -H "Content-Type: application/json" -d "@requests/new-task.json" localhost:3000/tasks

# archived tasks are locked for the owner (403), not for the admin (200)
curl.exe -i -X DELETE -H "x-user-id: 2" localhost:3000/tasks/3
curl.exe -i -X DELETE -H "x-user-id: 1" localhost:3000/tasks/3

# a route with no policy: 403 for everyone
curl.exe -i -H "x-user-id: 1" localhost:3000/reports/stats
```

## CASL playground

```
node scratch/playground.ts
```

A few lines of CASL outside Nest. It prints:

```
true
true
false
false
```

1. `can('update', 'Task')` is a type check: it says yes when some rule for that type could match.
2. A record wrapped with `subject('Task', ...)` and `assigneeId: 3` matches the condition.
3. The same check with `assigneeId: 2` does not.
4. A plain object without `subject()` has no type CASL can match, so nothing applies.

## Project layout

```
src/
  auth/     FakeUserGuard, @Public(), @CurrentUser()
  casl/     ability types and factory, PoliciesGuard, ForbiddenErrorFilter, @CheckPolicies(),
            @CurrentAbility()
  data/     types and seed data
  users/    UsersService: users and project memberships
  tasks/    controller, service and DTOs
  reports/  a route with no policy, to show deny by default
requests/   JSON bodies for curl
scratch/    CASL playground
```

## Scripts

| Command | What it does |
|---|---|
| `npm run start:dev` | starts the API and restarts it on every save |
| `npm run build` | compiles the app into `dist/` |
| `npm test` | runs the unit tests once (Vitest) |
| `npm run test:e2e` | runs the end-to-end tests once |
