# REST API reference

Base URL: `http://localhost:5000/api`. Send `Authorization: Bearer <token>` on every route except health, register and login. List routes return `{ data, page, limit, total }`.

| Method and endpoint | Access | Purpose |
| --- | --- | --- |
| GET /health | Public | Check the API is running |
| POST /auth/register | Public | Register a resident (role is always `resident`) |
| POST /auth/login | Public | Log in, receive JWT |
| GET /auth/me | Logged in | Current user |
| GET /stats | Logged in | Dashboard numbers (differs per role) |
| GET /residents?page&limit&search&unallotted | Warden | Search and page residents |
| GET /blocks | Logged in | List blocks |
| POST /blocks | Warden | Create block |
| GET /rooms?page&limit&search&block_id | Logged in | Rooms with occupancy and occupants |
| GET /rooms/options | Warden | All rooms (for the allot dropdown) |
| POST /rooms | Warden | Create room |
| PUT /rooms/:id | Warden | Edit room (capacity cannot go below occupancy) |
| DELETE /rooms/:id | Warden | Delete room (409 if it has allotment history) |
| POST /allotments | Warden | Allot resident to room (atomic, DB function) |
| PUT /allotments/:id/vacate | Warden | Vacate a resident |
| GET /my-room | Resident | Own active room |
| GET /menu?from&to | Logged in | Menu with average rating and your own rating |
| POST /menu | Warden | Create or update a meal (unique date + meal type) |
| DELETE /menu/:id | Warden | Delete a meal |
| POST /ratings | Resident | Rate a past or current meal 1-5 (one per meal) |
| GET /complaints?page&limit&status&search | Logged in | Resident sees own, warden sees all |
| POST /complaints | Resident | Submit complaint |
| PUT /complaints/:id/status | Warden | Set status and remark |
| GET /dues?page&limit&status&month&search | Logged in | Resident sees own, warden sees all |
| POST /dues/generate | Warden | `{ month: "YYYY-MM", amount }` for every resident |
| PUT /dues/:id/pay | Warden | Mark paid |
| GET /holidays/:year | Logged in | Pakistan public holidays (Nager.Date, cached 6 h) |

Status codes: 200 OK, 201 created, 400 invalid input, 401 not logged in, 403 wrong role, 404 not found, 409 conflict (duplicate, room full), 500 server error.
