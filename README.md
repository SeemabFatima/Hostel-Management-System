# Hostel Room & Mess Management System

This is our group project (Group 2) for managing a hostel.

Members: Mahnoor Ikhlaq, Maria Ashraf, Seemab Fatima, Sarosh Afzal

There are two types of users. The warden manages rooms, the mess menu, complaints and monthly dues. A resident can see their room and the menu, rate meals, send complaints and check dues.

## What we used

- React (with Vite) for the frontend
- Node.js and Express for the backend
- Supabase (PostgreSQL) for the database
- JWT and bcrypt for login
- Postman for testing the API
- Nager.Date API for Pakistan's public holidays

## How to run

First set up the database. In the Supabase SQL Editor, run the files in the `database` folder from `01` to `05`, then `seed.sql`.

Then copy `.env.example` to `.env` in both `backend` and `frontend`, and fill in your own Supabase values. The backend also needs a long random `JWT_SECRET`.

From the main folder:

```bash
npm install
npm run install:all
npm run seed-demo
npm run dev
```

Open http://localhost:5173 in the browser.

## Demo login

These work after running `seed-demo`.

- Warden: warden@hrmms.test / Warden@12345
- Resident: resident1@hrmms.test / Resident@12345

## A few notes

- Don't upload your `.env` file. The secret key should stay only in the backend.
- Anyone who registers becomes a resident. To make your own warden, run this inside `backend`: `npm run create-warden -- "Name" email password`
- A room cannot take more residents than its capacity.

Other details are in the `docs` folder, and the Postman collection is in `postman`.
