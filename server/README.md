# SplitBuddy – Server

Node + Express 5 + PostgreSQL back end for SplitBuddy.

## Run

Set up the database and `.env` file first (see below).

```bash
cd server
npm install
npm run dev      # http://localhost:5000, restarts on changes (nodemon)
npm start        # same, without auto-restart
```

The server exits if it can't connect to the database. In development, the client's Vite server
proxies `/api/*` here, so keep it on port 5000 or update `client/vite.config.ts` too.

## Environment variables

Create `server/.env` (ignored by git):

```
DB_USER=postgres
DB_HOST=localhost
DB_NAME=split
DB_PASSWORD=your_password
DB_PORT=5432
PORT=5000
```

`PORT` is optional and defaults to 5000.

## Database setup

1. In pgAdmin, create a new database (e.g. `split`) and use its name for `DB_NAME`.
2. Right-click it, choose **Restore**, and select `Database/splitData` (tar format, created with
   PostgreSQL 18).
3. Open the Query Tool on that database and run `Database/migration.sql`. It adds the columns the
   dump is missing, gives each expense its own id, and hashes the sample users' passwords. It is
   safe to run more than once, and databases restored earlier need it too.

### Tables

| Table      | Columns                                                                  |
| ---------- | ------------------------------------------------------------------------ |
| `users`    | `user_id` (PK), `username`, `password`, `full_name`, `email`             |
| `members`  | `user_id` (PK, FK), `group_1` … `group_5`                                |
| `groups`   | `group_id` (PK), `name`, `creator` (FK)                                  |
| `Expenses` | `expense_id` (PK), `user_id` (FK), `amount`, `date`, `description`, `type`, `group_id` (FK) |

`Expenses` is capitalized, so queries must quote it: `"Expenses"`.

Each user can belong to up to 5 groups.

## Routes

| Method | Path               | Body                                  | Success | Errors        |
| ------ | ------------------ | ------------------------------------- | ------- | ------------- |
| POST   | `/api/auth/signup` | `name`, `email`, `username`, `password` | 201     | 400, 409, 500 |
| POST   | `/api/auth/login`  | `username`, `password`                | 200     | 400, 401, 500 |

Both return `{ message, user: { id, name, email } }` on success and `{ error }` on failure.
Passwords must be at least 8 characters and are hashed with bcrypt.

## Folder structure

```
server.js                 Express app, database connection, auth routes, query functions
Database/splitData        PostgreSQL dump (schema + sample data)
Database/migration.sql    schema updates to run after restoring
package.json              scripts and dependencies
```

## Known gaps

- **Routes**: groups and expenses only have query functions in `server.js`; no API routes call them yet.
- **Sessions**: the server does not issue a session or token. The client keeps the logged-in user
  in `localStorage`.
