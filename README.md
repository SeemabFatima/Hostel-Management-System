# Hostel Room & Mess Management System (HRMMS)

Group 2: Mahnoor Ikhlaq, Maria Ashraf, Seemab Fatima, Sarosh Afzal

A full-stack web app where a **Warden** manages blocks, rooms, allotments, the weekly mess menu, complaints and monthly dues, and **Residents** view their room and menu, rate meals, file complaints and check dues.

## Stack
| Layer | Technology |
| --- | --- |
| Frontend | React 18 + Vite + React Router |
| Backend | Node.js + Express (REST API) |
| Database | Supabase (PostgreSQL) |
| Auth | JWT + bcrypt, roles `resident` / `warden` |
| API testing | Postman collection in `postman/` |
| Third-party API | Nager.Date public holidays (Pakistan, `PK`) |
| Collaboration | Git + GitHub (CI in `.github/workflows`) |

```
Browser (React, :5173) --Bearer JWT--> Express API (:5000) --secret key--> Supabase PostgreSQL
                                          \--> Nager.Date (holidays)
```
Tables have Row Level Security on and no public policies, so the browser can only reach data through the Express API.

## Folder layout
```
backend/    Express API  (src/routes: auth, hostel, mess, services)
frontend/   React + Vite app (src/pages, components, context, lib)
database/   01_users.sql ... 05_permissions.sql, seed.sql
postman/    HRMMS.postman_collection.json + local environment
docs/       API.md, ERD.md, TESTING.md, GITHUB_WORKFLOW.md
```

## Setup

### 1. Supabase
1. Open your project at supabase.com. In **SQL Editor** run `database/01_users.sql` to `database/05_permissions.sql` in number order, then `database/seed.sql`.
2. In **Project Settings > API Keys** (the "Connect to your project" panel) copy:
   - **Project URL** (`https://<ref>.supabase.co`)
   - **Publishable key** (`sb_publishable_...`), safe for the browser
   - **Secret key** (`sb_secret_...`), server only. If you only see the legacy keys, use the `service_role` key as the secret.
   
   The panel shows Next.js files (`page.tsx`, `utils/supabase/server.ts`). This project uses Vite and Express instead, so you do not copy those: the equivalents are `frontend/src/lib/supabase.js` and `backend/src/db.js`.

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```
Edit `backend/.env`: set `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and a long random `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Create the Warden and demo data (12 residents, rooms, menus, complaints, dues):
```bash
npm run seed-demo                                   # demo warden + residents
# or only a warden of your own:
npm run create-warden -- "Your Name" you@example.com "StrongPassword123"
npm run dev                                         # http://localhost:5000
```

### 3. Frontend
```bash
cd frontend
npm install
cp .env.example .env        # fill VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev                 # http://localhost:5173
```

Or from the repo root: `npm install`, `npm run install:all`, `npm run dev` starts both.

### Demo accounts (after `npm run seed-demo`)
| Role | Email | Password |
| --- | --- | --- |
| Warden | warden@hrmms.test | Warden@12345 |
| Resident | resident1@hrmms.test ... resident12@hrmms.test | Resident@12345 |

Delete or change these before any real deployment.

## Postman
1. Import `postman/HRMMS.postman_collection.json` (and the environment file, then select **HRMMS Local**).
2. Run folder **1 Health and Auth** first: the two login requests save `residentToken` and `wardenToken` automatically.
3. Run the remaining folders in order, or use **Run collection**. Each request has tests (expected 200/201/400/401/403/409).
4. Export your own run results and screenshots for the report.

## Screens
Login, Register, Dashboard, Mess menu and calendar (holidays highlighted, meal ratings), My room, Complaints, Dues, Rooms and allotment (warden), Residents (warden), Menu editor (warden), 404 and Unauthorized pages. Lists have search, filters and server-side pagination.

## Security notes
- `.env` is git-ignored; only `.env.example` is committed. Never put the secret key in `frontend/`.
- Public registration can only create residents. Wardens come from `npm run create-warden`.
- Room capacity is enforced inside PostgreSQL (`allot_resident` function with a row lock), plus a unique index allowing one active room per resident.
- Rate limiting on login and register; Helmet headers; inputs validated on the server.

## GitHub
See `docs/GITHUB_WORKFLOW.md` for creating the repo, feature branches per member and pull requests.

## Before you submit
Add the ER diagram image (`docs/ERD.md` has the Mermaid source), Use Case and DFD diagrams, screenshots in this README, filled-in `docs/TESTING.md`, and commits from all four members.
