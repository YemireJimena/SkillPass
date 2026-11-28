# SkillPass Backend

**Skill Pass: Dual-Mode Competency Assessment and Academic Placement Examination System.**
Backend REST API built with **NestJS + TypeORM + MySQL + JWT**.

Applicants take an un-timed **Practice** exam or a timed **Official** exam. Questions come from Open Trivia DB in random order, correct answers stay on the server, and scoring is automatic. Evaluators review results; official results get a verification code that anyone can check.

## Tech stack
NestJS 10 - TypeORM 0.3 - MySQL/MariaDB (XAMPP) - JWT (`@nestjs/jwt`) - bcryptjs - class-validator - Postman

## Requirements to run it
| Tool | Why |
|---|---|
| Node.js 18 or newer (`node -v`) | runs the app |
| XAMPP - start **MySQL** only | the database |
| Internet | `npm install`, and exam questions come from opentdb.com |
| Postman (optional) | import `SkillPass.postman_collection.json` |

## Run it locally
1. Start **MySQL** in the XAMPP Control Panel.
2. In this folder (where `package.json` is): `npm install`
3. Create your settings file - Windows: `copy .env.example .env` - macOS/Linux: `cp .env.example .env`
   (Defaults match XAMPP: user `root`, empty password, port 3306.)
4. `npm run start:dev`
5. First start automatically creates the `skillpass_db` database and all tables, the admin account (`admin@skillpass.local` / `Admin12345`, set in `.env`) and 3 starter programs (BSIT, BSCS, GENED).

API base URL: `http://localhost:3000/api/v1` - check it with `GET /api/v1/health`.

### Troubleshooting
| Message | Fix |
|---|---|
| `Cannot connect to MySQL (ECONNREFUSED)` | MySQL is not started in XAMPP, or `DB_PORT` is wrong |
| `Access denied for user 'root'` | `DB_PASSWORD` in `.env` is wrong |
| `JWT_SECRET must be set ... 32 characters` | you skipped step 3 (no `.env`) |
| `Port 3000 is already in use` | change `PORT` in `.env` |
| 502/503 when starting an exam | no internet, or opentdb.com is rate-limiting - retry in a few seconds |
| Table errors after upgrading from an older version | drop the `skillpass_db` database in phpMyAdmin and start again |

## Roles
- **Applicant** - registers publicly; takes exams; sees only their own data.
- **Evaluator** - views all sessions/results, searches results by status or applicant, edits remarks.
- **Admin** - everything, including managing users and programs.

## Endpoints (31) - base `/api/v1`
Authentication: `Authorization: Bearer <accessToken>`. "Public" = no token needed.

| # | Method | Path | Access | Description |
|---|---|---|---|---|
| 1 | GET | /health | Public | Server + database check |
| 2 | POST | /auth/login | Public | Log in, returns JWT (rate limited) |
| 3 | GET | /auth/me | Authenticated | Current user |
| 4 | POST | /users | Public | Register an Applicant (Admin token needed to create Evaluator/Admin) |
| 5 | GET | /users | Admin | List users (`?userRole=`) |
| 6 | GET | /users/{id} | Admin or self | Get a profile |
| 7 | PATCH | /users/{id} | Admin or self | Update profile fields (only Admin changes role) |
| 8 | DELETE | /users/{id} | Admin | Deactivate the account |
| 9 | GET | /academic-programs | Public | List programs with cutoff scores |
| 10 | GET | /academic-programs/{id} | Public | One program |
| 11 | POST | /academic-programs | Admin | Create a program |
| 12 | PUT | /academic-programs/{id} | Admin | Replace a program completely |
| 13 | PATCH | /academic-programs/{id} | Admin | Update some fields |
| 14 | DELETE | /academic-programs/{id} | Admin | Delete (409 if exams use it) |
| 15 | POST | /exam-sessions | Applicant | Start a Practice/Official session, returns the questions |
| 16 | GET | /exam-sessions | Authenticated | List sessions (own; all for Evaluator/Admin) |
| 17 | GET | /exam-sessions/{id} | Owner/reviewer | Session, questions and remaining timer |
| 18 | PATCH | /exam-sessions/{id} | Owner/reviewer | Mark the session Completed |
| 19 | DELETE | /exam-sessions/{id} | Admin | Delete a session (cascades) |
| 20 | POST | /question-logs | Applicant | Record an answer |
| 21 | GET | /question-logs | Authenticated | List answers (`?sessionId=`) |
| 22 | GET | /question-logs/{id} | Owner/reviewer | One answer |
| 23 | PATCH | /question-logs/{id} | Applicant | Change an answer (Practice only) |
| 24 | DELETE | /question-logs/{id} | Admin | Delete an answer record |
| 25 | POST | /exam-results | Authenticated | Calculate and store the result |
| 26 | GET | /exam-results | Evaluator, Admin | Search results (`?status=Qualified&userId=`) |
| 27 | GET | /exam-results/mine | Authenticated | Your own results |
| 28 | GET | /exam-results/{id} | Owner/reviewer | One result with category breakdown |
| 29 | PATCH | /exam-results/{id} | Evaluator, Admin | Add/update evaluator remarks |
| 30 | DELETE | /exam-results/{id} | Admin | Delete a result |
| 31 | GET | /verify/{hash} | Public | Verify an official credential |

Typical flow: register (`POST /users`) -> login -> `POST /exam-sessions` -> `POST /question-logs` per question -> `POST /exam-results` -> (official) `GET /verify/{verificationHash}`.

Errors always use the Lab 5 format: `{ "success": false, "statusCode": 409, "message": "...", "errors": ["..."], "timestamp": "..." }`.

## Database (TypeORM entities; MySQL)
`users` 1-N `exam_sessions` N-1 `academic_programs` - `exam_sessions` 1-N `question_logs` - `exam_sessions` 1-1 `exam_results` - `users` 1-N `exam_results` (as evaluator).
Primary keys are INT auto-increment. Foreign keys use RESTRICT, CASCADE or SET NULL. UNIQUE: email, program code and name, one result per session, one question per session, verification hash.

### Data dictionary (as implemented)
Columns marked * are additions to the Lab 4 dictionary.

**users** - UserID INT PK - FullName VARCHAR(100) - EmailAddress VARCHAR(100) UNIQUE - PasswordHash* VARCHAR(255) - UserRole VARCHAR(20) - IsActive* BOOLEAN - DateCreated TIMESTAMP
**academic_programs** - ProgramID INT PK - ProgramCode VARCHAR(10) UNIQUE - ProgramName VARCHAR(100) UNIQUE - CutOffScore DECIMAL(5,2) - QuestionBankCategory* INT - Difficulty* VARCHAR(10) - QuestionCount* SMALLINT - TimeLimitMinutes* SMALLINT
**exam_sessions** - SessionID INT PK - UserID INT FK - TargetProgramID INT FK - ExamMode VARCHAR(15) - StartTime DATETIME - EndTime DATETIME - SessionStatus VARCHAR(15) - ExpiresAt* DATETIME - OpenOfficialKey* VARCHAR(80) UNIQUE
**exam_results** - ResultID INT PK - SessionID INT FK UNIQUE - TotalScore INT - PercentageScore DECIMAL(5,2) - QualificationStatus VARCHAR(15) - DateEvaluated TIMESTAMP - TotalQuestions* - AnsweredQuestions* - PassingScore* DECIMAL(5,2) - VerificationHash* VARCHAR(64) UNIQUE - EvaluatorID* INT FK - EvaluatorRemarks* TEXT
**question_logs** - LogID INT PK - SessionID INT FK - ExternalQuestionID VARCHAR(50) - SubjectCategory VARCHAR(150) - SelectedAnswer TEXT - CorrectAnswer TEXT - IsCorrect BOOLEAN - QuestionIndex* - QuestionText* - Difficulty* - Options* JSON - AnsweredAt*

## Security
Password hashing (bcrypt) - JWT with user id and role, expiry 1 h - role-based access (401 without/invalid token, 403 wrong role) - owner checks against Broken Object Level Authorization - input validation (whitelist, unknown fields rejected) and parameterized queries via TypeORM - login rate limit (HTTP 429) - HTTPS is a deployment setting (not enabled on localhost).

## Design decisions that differ from the Lab 5 examples (on purpose)
- The **server calculates** `isCorrect`, `TotalScore`, `PercentageScore` and `QualificationStatus` from the stored answers. Letting the client send them would let anyone submit a perfect score.
- `POST /exam-sessions` takes the user from the JWT; a `userId` in the body is accepted only if it is your own.
- In Practice mode the correct answer is returned after each answer; in Official mode it is never revealed until the session is Completed.
- Practice sessions are un-timed; only Official sessions have a timer (`remainingSeconds` in `GET /exam-sessions/{id}`).
- `DELETE /users/{id}` deactivates the account so exam history is kept.
- Not implemented (future work): e-mail notification of results and a Proctor role.

## Exporting the SQL database (deliverable)
phpMyAdmin -> `skillpass_db` -> **Export** -> *Quick* -> *SQL* -> **Export**. Run the Postman collection first so the export contains sample data.
