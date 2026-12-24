# Founder Ledger

A shared capital ledger for co-founders and business partners: track contributions, withdrawals and shared expenses (with receipt photos), see live capital positions per founder, and get an always-up-to-date "exit snapshot" of who's owed what.

## Stack

- **Backend:** Node.js, Express, SQLite (`better-sqlite3`), JWT auth, Multer for receipt uploads
- **Frontend:** React (Vite), Tailwind CSS, React Router, Recharts, lucide-react icons

## Running it locally

Two terminals (or `npm run dev` from the root, after `npm install` there, which runs both at once):

```bash
# Terminal 1 — backend, http://localhost:8787
cd server
npm install
npm run dev

# Terminal 2 — frontend, http://localhost:5173
cd client
npm install
npm run dev
```

Open **http://localhost:5173**. Sign up, create a workspace (your business), and share the 7-character invite code from the **Founders** tab with your co-founder so they can join.

## What's in it

- **Auth** — real accounts (email + password), each person's own login
- **Workspaces** — one ledger per business; switch between several if you're in more than one
- **Transactions** — Contribution / Withdrawal / Expense, each with a date, note, optional category, and an optional **receipt photo** (upload or, on a phone, take a photo directly)
- **Dashboard** — cash position over time, expenses by category, per-founder capital bars, recent activity
- **Founders** — invite code, ownership %, net capital position per person
- **Exit snapshot** — suggested payout per founder if you split today, reconciled against the actual cash in the account
- **Dark / light theme**, fully responsive (bottom nav on mobile, sidebar on desktop)

## Notes

- Receipts are stored on the server's disk under `server/uploads/` and served statically — fine for local use or a single small server; move to S3/Cloudinary before a real multi-server deployment.
- The exit-snapshot math is one reasonable method (net capital minus each founder's ownership share of total expenses), not legal or tax advice — confirm the real split with an accountant and your partnership agreement.
