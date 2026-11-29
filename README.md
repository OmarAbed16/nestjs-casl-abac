# nestjs-casl-abac

A small Team Tasks REST API built with NestJS that shows attribute-based access control (ABAC) with
[CASL](https://casl.js.org). Users belong to projects, projects have tasks, and what a user may do with a
task depends on their project role and on the task itself (its project, its assignee, whether it is
archived), not only on a global role.

## Features

- Tasks CRUD on in-memory seed data: users, projects, memberships and tasks
- A fake `x-user-id` header in place of a real login
- One CASL ability per request, built from the user's global role and project memberships
- A global policies guard that refuses every route without a policy
- Record checks in the service: 404 for tasks you cannot see, 403 for tasks you can see but not change
- Lists filtered with the same rules as single reads
- Field rules: members may change only `title` and `status` of their own tasks
- CASL's `ForbiddenError` mapped to a clean 403
- Unit tests for the rules, end-to-end tests for every user on every route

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

The rules are covered by tests, see "Tests" below.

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

## Tests

```
npm test
npm run test:e2e
```

- **Unit** (`src/casl/casl-ability.factory.spec.ts`): a grid of 28 user / action / task (/ field) rows for
  the ability factory, plus two more tests: the stored task is what gets checked (not a copy the client could
  change), and building an ability without a user id throws.
- **End to end** (`test/tasks.e2e-spec.ts`): boots the whole app and sends every route as each of the four
  users and with no header, checking the status code (200, 201, 400, 401, 403 or 404). It also checks the
  filtered lists for each user, that `x-user-id: abc` and `x-user-id: 99` get 401, that a mixed body
  (`status` plus `assigneeId`) from the member changes nothing, that a hidden task and a missing task return
  the same body, and that an admin who is demoted to `MEMBER` loses access on the very next request.

Each e2e test builds a fresh app, so every test starts from the seed data.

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
test/       end-to-end tests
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

## Security notes

Things worth keeping in mind when this pattern moves into a real app.

1. **Check the record, not only the type.** A guard runs before the record is loaded, so it can only ask
   "can I update *some* task?". Check the real record in the service.
2. **Use `subject()` only on objects the server builds:** records from your data, or a new task built field
   by field. Never pass the raw request body.
3. **Filter lists with the same rules,** and counts, search and exports too. With a database, put the rules
   inside the query.
4. **Deny by default, and map `ForbiddenError` to 403.** A route with no policy is refused. CASL's
   `ForbiddenError` is not an `HttpException`, so without the filter Nest answers 500.
5. **Put `cannot` last, and know what `manage all` grants.** CASL uses the last rule that matches, so a
   `cannot` above a matching `can` does nothing. `manage` matches every action, even ones added later.
6. **Swapping in real auth:** the login guard should fill `request.user` the same way and run before the
   policies guard. Register it as an `APP_GUARD` in `AppModule`, listed before `PoliciesGuard`. Not with
   `app.useGlobalGuards()` and not request-scoped: Nest runs those after every normal `APP_GUARD`.
7. Never build an ability without a user id (the factory throws). A rule like `{ assigneeId: undefined }`
   matches records that have no `assigneeId` at all.
8. Once a record is read, a user who may not see it gets 404, with the same body as a missing record. The
   guard's 403 comes before any record is read, so it is the same for every id.
9. In CASL v7, empty conditions `{}` mean "no conditions" (the rule matches every task).
10. No empty-list **write** rules. A rule with conditions still says yes to a type check, so
    `can('create', 'Task', { projectId: { $in: [] } })` would let the guard pass. That is why the factory
    wraps the write rules in `if (ownerOf.length)` and `if (memberOf.length)`. A read rule with an empty list
    is safe: the list is empty and a single task is 404.
11. Build the ability per request, from data read on every request. Not from a login token, and not from a
    cache: both keep old permissions after a role change. The "demoted admin" e2e test covers this.
12. Register filters and pipes in `AppModule` (`APP_FILTER`, `APP_PIPE`), not in `main.ts`, so the e2e tests
    get them too.
13. Avoid a class-level policy on a controller with write methods. A new method with no decorator would get
    it and fail open for readers.
14. If a request can change a field that a condition uses, check the record before AND after the change, or
    block that field. Here `projectId` is blocked by the DTO and `assigneeId` by the field rule. Check
    everything before you change anything. The "after" object must use only the fields the client really
    sent: every DTO field is a key, even when it was not sent, so a plain `{ ...task, ...dto }` writes
    `undefined` over `assigneeId`, and a member's valid `{"status":"DONE"}` gets a false 403.

    ```ts
    ForbiddenError.from(ability).throwUnlessCan(
      'update',
      subject('Task', { ...task }),
    );
    const changes = Object.fromEntries(
      Object.entries(dto).filter(([, v]) => v !== undefined),
    );
    ForbiddenError.from(ability).throwUnlessCan(
      'update',
      subject('Task', { ...task, ...changes }),
    );
    ```

15. Rules made only of plain JSON values (like these) can be saved as data and loaded back with the same
    answers. Function conditions cannot (see "Saving rules as data" below).
16. Field rules also work for reading, with `permittedFieldsOf` from `@casl/ability/extra`. Give it a
    `fieldsFrom` that lists every field for rules with no field list, or it returns nothing for them.
17. Field rules check **which** fields a user may change, not **which values**. The owner may set
    `assigneeId` to any number, even a user who is not in the project. To allow only project members, check
    the new value in the service, or check the task after the change (item 14).

### Saving rules as data

This project builds rules in code and never stores them. Rules made only of plain JSON values (strings,
numbers, booleans, null, arrays) can be saved with `JSON.stringify(ability.rules)` and loaded back with
`createMongoAbility(JSON.parse(json))`. For the four seed users, the loaded abilities give the same answer on
all 28 checks of the unit-test grid; `fields`, `inverted` and the `.because()` reason survive.

A rule that uses a JavaScript function, a `RegExp` object or a `Date` does not survive JSON. Never load rules
from a place users can write to without checking them.

## Adding a second subject

Real apps have more than one subject. Add it to the union, then give it rules:

```ts
export type AppSubjects =
  | 'Task'
  | (Task & ForcedSubject<'Task'>)
  | 'Project'
  | (Project & ForcedSubject<'Project'>)
  | 'all';

// in the factory, for owners
can('update', 'Project', { id: { $in: ownerOf } });
```

And one unit-test row, for example `['owner update project 1', owner, 'update', { ...P1 }, true]`, with
`const [P1] = SEED_PROJECTS;`. The test loop labels every object as a `Task`, so first add `Project` to the
`Row` type (`Task | Project | 'Task'`), and label a project as a `Project`:

```ts
const target =
  typeof task === 'string'
    ? task
    : 'projectId' in task
      ? subject('Task', { ...task })
      : subject('Project', { ...task });
```

`manage all` covers the new subject by itself: the admin can update any project with no new rule.
