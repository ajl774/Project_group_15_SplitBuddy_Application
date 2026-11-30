# SplitBuddy – Client

React + TypeScript + Vite + Tailwind v4 front end for SplitBuddy.

## Run

```bash
cd client
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build
```

Requests to `/api/*` are proxied to the Express server on port 5000 (see `vite.config.ts`).

## Routes

| Path                   | Page                                     |
| ---------------------- | ---------------------------------------- |
| `/`                    | Public homepage + nav menu               |
| `/login`               | Log in                                   |
| `/signup`              | Sign up                                  |
| `/dashboard`           | Dashboard overview (balances, groups, expenses) |
| `/dashboard/expenses`  | Add, edit, categorize, search and filter expenses |
| `/dashboard/groups`    | Groups list, create a group              |
| `/dashboard/groups/:groupId` | Members, settle up and shared expenses for one group |
| `/dashboard/split`     | Split a bill equally, by amount or by percentage |
| `/dashboard/payments`  | Outstanding balances, reminders, payment history |
| `/dashboard/activity`  | Notifications and activity feed          |
| `/dashboard/reports`   | Spending summaries, group expenses, payment history, CSV export |

`/dashboard/*` requires a logged-in user; otherwise it redirects to `/login`.

## Folder structure

```
src/
  main.tsx              entry point
  App.tsx               router + auth provider
  index.css             global/dashboard styles
  types.ts              shared TypeScript types
  components/           reusable UI (modals, expense form, rows, charts, SiteNav, ...)
  layouts/              DashboardLayout (sidebar/topbar/mobile nav), AuthLayout
  pages/                Home, Login, Signup, NotFound
  pages/dashboard/      Overview, Expenses, Groups, GroupDetail, SplitBill, Payments,
                        Activity, Reports
  context/              AuthContext (current user), DataContext (dashboard data and actions)
  services/             auth.ts – signup/login API calls, store.ts – dashboard storage
  data/                 mockData.ts – sample groups, expenses and payments
  utils/                formatting, categories, split and balance calculations
  styles/               public.css (homepage + auth pages), dashboard.css
```

## Placeholders

- **Auth**: `services/auth.ts` signs up and logs in through the server (`/api/auth/*`), but the
  logged-in user is only kept in `localStorage` because the server has no sessions or tokens yet.
- **Dashboard data**: `services/store.ts` keeps each user's data in `localStorage`, starting from the
  sample data in `data/mockData.ts`. It is not shared between users or browsers. Replace its two
  functions with API calls when the server has group, expense and payment routes.
- **Reminders**: they are only logged in the app; nothing is sent to the other person.
- **Payments**: these record money paid outside SplitBuddy; no money is moved.
- **Settings**: the sidebar button has no page yet.

Money is stored in whole cents, and leftover cents from a split are handed out one at a time so
shares always add up to the total.
