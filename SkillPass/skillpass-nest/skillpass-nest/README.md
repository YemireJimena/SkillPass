# SkillPass Backend

Skills-placement exam API. **NestJS + TypeORM + MySQL + JWT.**

Applicants take practice or official exams drawn from Open Trivia DB; evaluators and admins review results.

## Requirements to run it
| Tool | Why | Notes |
|---|---|---|
| Node.js 18 or newer (LTS recommended) | runs the app | check with `node -v` |
| XAMPP (MySQL/MariaDB) | the database | only **MySQL** needs to be started |
| Internet connection | `npm install`, and the exam questions come from opentdb.com | |
| Postman (optional) | testing | import `SkillPass.postman_collection.json` |

## Setup (5 steps)
1. **Start MySQL** in the XAMPP Control Panel.
2. Open a terminal in this folder (the one containing `package.json`) and run:
   ```
   npm install
   ```
3. Create your settings file. Windows: `copy .env.example .env` - macOS/Linux: `cp .env.example .env`.
   The defaults match XAMPP (user `root`, empty password, port 3306). Change `DB_PASSWORD` / `DB_PORT` only if yours differ.
4. Start the server:
   ```
   npm run start:dev
   ```
5. Done. On first start the app automatically:
   - creates the `skillpass_db` database and all tables (TypeORM entities),
   - creates the admin account (`admin@skillpass.local` / `Admin12345` from `.env`),
   - adds 4 starter academic programs.

API base URL: `http://localhost:3000/api/v1` - quick check: `GET /api/v1/health`.

## Troubleshooting
| Message | Fix |
|---|---|
| `Cannot connect to MySQL (ECONNREFUSED)` | MySQL is not started in XAMPP, or `DB_PORT` is wrong |
| `Access denied for user 'root'` | `DB_PASSWORD` in `.env` does not match your MySQL root password |
| `JWT_SECRET must be set ... 32 characters` | you skipped step 3 (no `.env` file) |
| `Port 3000 is already in use` | change `PORT` in `.env` |
| `fetch failed` / 502 when starting an exam | no internet, or opentdb.com is rate-limiting - retry after a few seconds |

## Roles
- **Applicant** - self-registers; takes exams; sees only their own data.
- **Evaluator** - views all sessions/results; finalizes sessions; edits result remarks.
- **Admin** - everything, including managing users and programs, and deleting records.

## Endpoints (29) - base `/api/v1`
`Auth` column: Public = no token, Any = any logged-in user. Send `Authorization: Bearer <accessToken>`.

| # | Method | Path | Auth | Description |
|---|---|---|---|---|
| 1 | GET | /health | Public | Server + database check |
| 2 | POST | /auth/register | Public | Sign up (always an Applicant) |
| 3 | POST | /auth/login | Public | Login, returns JWT |
| 4 | GET | /auth/me | Any | Current user |
| 5 | POST | /users | Admin | Create a user with any role |
| 6 | GET | /users | Admin | List users (`?role=&page=&limit=`) |
| 7 | GET | /users/:id | Admin or self | Get one user |
| 8 | PATCH | /users/:id | Admin or self | Update user (only Admin can change role) |
| 9 | DELETE | /users/:id | Admin | Delete user |
| 10 | POST | /academic-programs | Admin | Create program |
| 11 | GET | /academic-programs | Any | List programs (non-admins see active only) |
| 12 | GET | /academic-programs/:id | Any | Get one program |
| 13 | PATCH | /academic-programs/:id | Admin | Update program |
| 14 | DELETE | /academic-programs/:id | Admin | Delete program (409 if exams use it) |
| 15 | POST | /exam-sessions | Applicant | Start a practice/official exam; returns the questions |
| 16 | GET | /exam-sessions | Any | List sessions (own, or all for reviewers) |
| 17 | GET | /exam-sessions/:id | Owner/reviewer | One session with its questions |
| 18 | DELETE | /exam-sessions/:id | Admin | Delete session (cascades) |
| 19 | POST | /question-logs | Applicant | Answer a question |
| 20 | GET | /question-logs | Any | List answers (`?examSessionId=`) |
| 21 | GET | /question-logs/:id | Owner/reviewer | One answer |
| 22 | PATCH | /question-logs/:id | Applicant | Change an answer (practice mode only) |
| 23 | DELETE | /question-logs/:id | Admin | Delete an answer record |
| 24 | POST | /exam-results | Any | Finalize a session and compute the score |
| 25 | GET | /exam-results | Any | List results (own, or all for reviewers) |
| 26 | GET | /exam-results/:id | Owner/reviewer | One result |
| 27 | PATCH | /exam-results/:id | Evaluator, Admin | Add/update evaluator remarks |
| 28 | DELETE | /exam-results/:id | Admin | Delete a result |

Typical flow: register -> login -> `POST /exam-sessions` -> `POST /question-logs` for each question -> `POST /exam-results`.
Practice mode gives instant feedback per answer; official mode does not and locks each answer once given.
Qualification: `qualified` / `notQualified` (official) or `practiceOnly`.
Rule: one open *official* session per user per program (409 otherwise).

## Database (TypeORM entities)
`users` 1-N `exam_sessions` N-1 `academic_programs`; `exam_sessions` 1-N `question_logs`; `exam_sessions` 1-1 `exam_results`; `users` 1-N `exam_results` (also as evaluator).
UUID primary keys, foreign keys with RESTRICT/CASCADE/SET NULL, unique constraints on email, program code/name, and (session, question index).

## Exporting the SQL database (deliverable)
phpMyAdmin -> click `skillpass_db` -> **Export** -> *Quick* -> *SQL* -> **Export**. Do this after running the Postman collection so it contains sample data.

## Sharing this project (Google Drive / GitHub)
**Do not upload `node_modules`** (hundreds of MB) or `.env` (your secrets/password). The receiver recreates both.
1. Delete the `node_modules` and `dist` folders (or zip without them).
2. Make sure `.env.example` is included and your personal `.env` is not.
3. Zip the project folder, upload the zip to Drive, and set sharing to "Anyone with the link - Viewer".
4. Send the link plus: *"Install Node.js 18+ and XAMPP, start MySQL, then follow Setup in README.md."*
Better: push to GitHub (the included `.gitignore` already excludes `node_modules`, `dist` and `.env`).
