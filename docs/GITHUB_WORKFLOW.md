# GitHub workflow for the group

## One person creates the repository
1. On github.com create an empty repository (no README) named `Hostel-Management-System`. Add the other three members as collaborators (Settings > Collaborators), plus your instructor.
2. In this folder:
```bash
git init
git add .
git commit -m "Initial HRMMS project structure"
git branch -M main
git remote add origin https://github.com/<owner>/Hostel-Management-System.git
git push -u origin main
```
Check `git status` first: `.env` files must **not** be listed (they are in `.gitignore`).

## Everyone else
```bash
git clone https://github.com/<owner>/Hostel-Management-System.git
cd Hostel-Management-System
git config user.name  "Your Name"
git config user.email "the-email-on-your-github-account"
```

## Feature branches (one per member)
| Member | Branch | Area |
| --- | --- | --- |
| Seemab Fatima | `feature/auth` | login, JWT, residents list, users and permissions SQL |
| Mahnoor Ikhlaq | `feature/rooms` | rooms, allotments, hostel SQL |
| Maria Ashraf | `feature/mess-menu` | mess menu, ratings, shared UI, mess SQL |
| Sarosh Afzal | `feature/complaints-dues` | complaints, dues, dashboard, Postman, services SQL |

Daily routine:
```bash
git checkout main && git pull
git checkout -b feature/rooms          # first time
# ...edit, test with Postman...
git add <the files you changed>
git commit -m "Add room capacity validation"
git push -u origin feature/rooms
```
Open a Pull Request on GitHub, ask another member to review, then **Merge**. Every member should have several meaningful commits under their own GitHub account.

## Rules
- Never commit `.env`, passwords, the Supabase secret key or `node_modules`.
- If a secret is ever pushed: rotate it in Supabase immediately (Settings > API Keys), then remove it from the repo.
- Pull `main` before you start work to avoid merge conflicts.
