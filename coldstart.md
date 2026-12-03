# Taskly — Daily Planner

## Product

Taskly combines a 24-hour daily timeline with a quick checklist for flexible,
unscheduled tasks. It is designed for an individual user on mobile or desktop;
each browser profile keeps its own workspace without requiring an account.

## Stack and setup

- Next.js App Router, React, TypeScript, and Tailwind CSS.
- PostgreSQL through the `pg` driver and the Supabase Singapore transaction pooler.
- Put the database connection string in `taskly/.env.local` as `DATABASE_URL=...`.
  This local file is ignored by Git; do not commit database credentials or expose
  them through a `NEXT_PUBLIC_` variable.
- If Node.js does not trust the Supabase database certificate, download the
  database root certificate from **Project Settings → Database → SSL
  Configuration** and set its PEM contents as the server-only
  `DATABASE_SSL_CA` environment variable. TLS certificate verification remains
  enabled; do not bypass it.
- From the `taskly` directory, run `npm install`, `npm run dev`, `npm run lint`,
  or `npm run build`.
- The API creates the `tasks` table and its session/date index on first use.
  PostgreSQL's built-in `gen_random_uuid()` is used; no extension is required.

## Today workspace

- The header shows the Taskly logo, today's localized date, daily completion
  percentage, browser notification permission, and the add-schedule action.
- The 24-hour timeline contains every slot from `00:00` through `23:00`.
  Selecting an empty slot opens an `HH:MM` schedule form. The current-time
  indicator updates while the page is open, and the timeline scrolls to the
  current hour on load. The "Ke jam sekarang" action returns to that hour.
- Quick to-dos have no scheduled time. They can be checked off, deleted, or
  converted into a scheduled task. The section collapses on mobile.
- Progress includes both scheduled and unscheduled tasks for the current local
  date.
- Due, enabled, incomplete reminders show an in-app alert, attempt a soft Web
  Audio chime, and create a browser notification when permission is granted.
  The page must remain open; background push delivery is out of scope.

## API: `/api/tasks`

All task operations are scoped by the browser's persisted `session_id` UUID.
Dates use local `YYYY-MM-DD`; scheduled times use 24-hour `HH:MM`.

| Method | Input | Result |
| --- | --- | --- |
| `GET` | `?session_id=<uuid>&date=<YYYY-MM-DD>` | `{ tasks: Task[] }` |
| `POST` | `{ session_id, title, task_date, scheduled_time? }` | `{ task }` |
| `PATCH` | `{ id, session_id, title?, scheduled_time?, is_completed?, reminder_enabled? }` | `{ task }` |
| `PATCH` reminder | `{ id, session_id, claim_reminder: true }` | `{ task }` or `{ task: null }`; atomically claims a reminder once |
| `DELETE` | `{ id, session_id }` | `{ deleted: true }` |

Invalid input returns `400`; missing tasks return `404`; database errors are
logged server-side and return `500` without exposing connection details.

## PostgreSQL schema

```sql
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    task_date DATE NOT NULL DEFAULT CURRENT_DATE,
    scheduled_time TIME NULL,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    reminder_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    notified_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tasks_session_date ON tasks(session_id, task_date);
```

## MVP boundaries

External calendar sync, recurring schedules, collaboration, weekly/monthly
analytics, and notifications while the browser is closed are not included.
