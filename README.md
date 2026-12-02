# CodeVault — Full-Stack Version Control System & `cv` CLI

CodeVault is a full-stack collaborative version control web platform paired with a Git-inspired local/S3 CLI (`cv`). Built on the **MERN** stack (**MongoDB, Express 5, React 19, Node.js**) with **Vite 8**, **Socket.IO**, **JWT access/refresh authentication**, **AWS S3** commit sync, and a responsive UI scaling from **mobile (`320px`) to 4K UHD (`3840px+`)**.

---

## Table of Contents

1. [Features](#features)
2. [Project Structure](#project-structure)
3. [Prerequisites](#prerequisites)
4. [Environment Configuration](#environment-configuration)
5. [Running Locally](#running-locally)
6. [Running with Docker Compose](#running-with-docker-compose)
7. [`cv` CLI Complete Command Reference](#cv-cli-complete-command-reference)
8. [REST API & Real-Time Events](#rest-api--real-time-events)
9. [Testing, Linting & Building](#testing-linting--building)
10. [Additional Documentation](#additional-documentation)

---

## Features

- **User Authentication & Profile Management:** Registration, email/username login, short-lived JWT access tokens (`1h`) with automatic `7d` refresh-token rotation, profile settings update, cascading account deletion, and follow/unfollow relationships.
- **Repository Hosting:** Public and private repositories, content/snippet management, visibility toggling, starring, paginated discovery (`Explore`), and dashboard search.
- **Issue Tracker & Pull Requests:** Per-repository and global user issue tracking (`open`/`closed`), pull requests (`open`/`closed`/`merged`) with owner-only merge enforcement, and real-time updates via Socket.IO.
- **Codespaces Management:** Persistent MongoDB-backed cloud workspace metadata (create, start/stop, delete).
- **`cv` Version Control CLI:** Local staging, commits with parent history, branching, checkout, revert, status inspection, commit log, and AWS S3 `push`/`pull`.
- **Multi-Device to 4K Responsive UI:** Fluid CSS design tokens (`clamp()`), mobile navigation drawer, `44px` touch targets, and adaptive multi-column grids up to `3840px`.

---

## Project Structure

```text
.
├── .github/workflows/ci-cd.yml     # CI pipeline (lint, test, build, Docker images)
├── docker-compose.yml              # Multi-container MongoDB + Backend + Nginx Frontend
├── package.json                    # Root monorepo scripts
├── README.md
├── backend/                        # Express API, Socket.IO, Mongoose models & `cv` CLI
│   ├── bin/cv.js                   # Global `cv` CLI binary entrypoint
│   ├── index.js                    # Compatibility wrapper
│   ├── Dockerfile
│   ├── eslint.config.mjs
│   ├── package.json
│   ├── README.md
│   ├── src/
│   │   ├── app.js                  # Express app factory (Helmet, rate limits, CORS, routes)
│   │   ├── server.js               # HTTP + Socket.IO + MongoDB bootstrap
│   │   ├── cli/                    # `cv` commands (init, add, commit, status, log, branch, revert, push, pull)
│   │   ├── config/                 # AWS S3 client & Swagger OpenAPI config
│   │   ├── controllers/            # REST controllers
│   │   ├── middleware/             # JWT auth & repo ownership authorization
│   │   ├── models/                 # Mongoose schemas (User, Repository, Issue, PullRequest, Codespace)
│   │   └── routes/                 # Modular Express routers
│   └── tests/                      # Automated API & CLI tests (node:test)
└── frontend/                       # React 19 + Vite 8 web application
    ├── Dockerfile                  # Multi-stage Vite build + Nginx server
    ├── nginx.conf                  # SPA fallback + `/api/` & `/socket.io/` reverse proxy
    ├── vercel.json                 # Vercel SPA rewrite rules
    ├── package.json
    ├── README.md
    └── src/
        ├── app/AppRoutes.jsx       # Route guards & page routes
        ├── assets/                 # Original CodeVault SVG marks
        ├── components/             # Reusable layout, profile heatmap & error boundary
        ├── context/                # AuthContext & useAuth hook
        ├── pages/                  # Feature pages (auth, dashboard, repos, profile, issues, pulls, codespaces, explore, marketplace)
        ├── services/               # Axios client (auto JWT refresh) & Socket.IO client
        └── styles/layout.css       # Fluid responsive layout & 4K utility classes
```

---

## Prerequisites

- **Node.js** `>= 20` (tested on Node `v24`) & **npm** `>= 10`
- **MongoDB** (local MongoDB instance, MongoDB Atlas, or Docker)
- **Docker & Docker Compose** (optional, for containerized deployment)
- **AWS S3 Bucket & IAM credentials** (optional, only required for `cv push` / `cv pull`)

---

## Environment Configuration

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:

```env
MONGODB_URI=mongodb://localhost:27017/codevault
PORT=3000
JWT_SECRET_KEY=replace-with-a-strong-random-secret
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:5173
S3_BUCKET=
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
```

Generate a strong JWT secret with:
```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Frontend (`frontend/.env.local`)
Copy `frontend/.env.example` to `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:3000
```

---

## Running Locally

1. **Install dependencies:**
   ```powershell
   cd backend; npm install
   cd ..\frontend; npm install
   ```

2. **Link the `cv` CLI globally (once):**
   ```powershell
   cd ..\backend
   npm link
   ```

3. **Start Backend & Frontend (from project root in two terminals):**
   ```powershell
   # Terminal 1 — API & Socket.IO server (http://localhost:3000)
   npm run dev:backend

   # Terminal 2 — React Vite dev server (http://localhost:5173)
   npm run dev:frontend
   ```

- **Web App:** `http://localhost:5173`
- **Swagger API Docs:** `http://localhost:3000/api-docs`
- **Health Check:** `http://localhost:3000/health`

---

## Running with Docker Compose

1. Export a strong `JWT_SECRET_KEY`:
   ```powershell
   $env:JWT_SECRET_KEY="replace-with-your-64-byte-hex-secret"
   ```
2. Build and start MongoDB, Backend, and Frontend (Nginx):
   ```powershell
   docker compose up --build
   ```
3. Access the app at `http://localhost` (Nginx serves the SPA and proxies `/api/` and `/socket.io/` to the backend).

---

## `cv` CLI Complete Command Reference

Once linked via `npm link` inside `backend/`, `cv` works from **any folder** on your system. Metadata is stored inside `.codevault/` in the repository root.

*(If you haven't run `npm link`, replace `cv` with `node "c:\MERN Project\Version Control System\backend\bin\cv.js"`.)*

### Quick Command Table

| Command | Alias / Flags | Description | Example |
| :--- | :--- | :--- | :--- |
| `cv init` | — | Initialize `.codevault/`, `main` branch, and `HEAD` | `cv init` |
| `cv status` | `cv st` | Show active branch, staged, modified, and untracked files | `cv status` |
| `cv add <files..>` | `.` | Stage one/multiple files or an entire directory recursively | `cv add .` |
| `cv commit [message]` | `-m`, `--message` | Snapshot staged files into a new commit and clear staging | `cv commit -m "Initial commit"` |
| `cv log` | — | Display commit history walking `parent` pointers from `HEAD` | `cv log` |
| `cv branch [name]` | — | List branches (with `*` on active) or create a branch | `cv branch feature-auth` |
| `cv checkout <target>` | `-b` | Switch to a branch/commit, or create & switch with `-b` | `cv checkout -b feature-auth` |
| `cv revert <commitID>` | — | Restore working directory files from a specific commit | `cv revert <uuid>` |
| `cv push` | — | Upload all `.codevault/commits/` objects to AWS S3 | `cv push` |
| `cv pull` | — | Download commits from AWS S3 into `.codevault/` | `cv pull` |
| `cv start` | — | Start the CodeVault HTTP + Socket.IO server | `cv start` |
| `cv --help` | `--version` | Display CLI help or version | `cv --help` |

### Step-by-Step `cv` Workflow Example

```powershell
# 1. Create and initialize a new project folder
mkdir C:\projects\demo-app
cd C:\projects\demo-app
cv init

# 2. Add files and inspect working tree status
"console.log('hello');" | Out-File index.js -Encoding utf8
mkdir src
"export const v = 1;" | Out-File src\config.js -Encoding utf8
cv st

# 3. Stage everything (preserving subdirectories) and commit
cv add .
cv commit -m "Initial project setup"

# 4. Create a feature branch and switch to it in one step
cv checkout -b feat/api
"export const v = 2;" | Out-File src\config.js -Encoding utf8
cv status
cv add src\config.js
cv commit -m "Bump config version"

# 5. View commit log and switch back to main
cv log
cv checkout main

# 6. Revert to a specific commit ID from `cv log`
cv revert <commitID>
```

### Syncing Commits with AWS S3 (`push` & `pull`)

Set your S3 bucket and AWS credentials in your environment (or `backend/.env` when running from `backend/`):

```powershell
$env:S3_BUCKET="my-codevault-bucket"
$env:AWS_REGION="us-east-1"
$env:AWS_ACCESS_KEY_ID="YOUR_ACCESS_KEY"
$env:AWS_SECRET_ACCESS_KEY="YOUR_SECRET_KEY"

cv push
cv pull
```

> **Note:** `cv` commits are stored locally in `.codevault/` and synced with AWS S3 via `push`/`pull`. The web application stores repository metadata, content entries, issues, pull requests, and codespaces in MongoDB.

---

## REST API & Real-Time Events

Interactive OpenAPI documentation is available at **`/api-docs`** when the backend is running.

### Core Endpoint Groups
- **Auth & Users:** `POST /signup`, `POST /login`, `POST /auth/refresh`, `GET /allUsers`, `GET /userProfile`, `PUT /updateProfile`, `DELETE /deleteProfile`, `POST /user/follow/:id`, `POST /repo/star/:id`
- **Repositories:** `POST /repo/create`, `GET /repo/all`, `GET /repo/name/:name`, `GET /repo/user/:userID`, `GET /repo/:id`, `PUT /repo/update/:id`, `PATCH /repo/toggle/:id`, `DELETE /repo/delete/:id`
- **Issues:** `POST /issue/create/:id`, `GET /issue/user`, `GET /issue/all`, `GET /issue/all/:id`, `GET /issue/:id`, `PUT /issue/update/:id`, `DELETE /issue/delete/:id`
- **Pull Requests:** `POST /pulls/create/:id`, `GET /pulls/user`, `GET /pulls/repo/:id`, `PUT /pulls/update/:id`, `DELETE /pulls/delete/:id`
- **Codespaces:** `GET /codespaces`, `POST /codespaces`, `PATCH /codespaces/:id/toggle`, `DELETE /codespaces/:id`
- **Health:** `GET /health`

### Socket.IO Events
- Clients join repository rooms via `socket.emit("joinRoom", "repo:<repositoryId>")`.
- Server emits: `repoCreated`, `repoUpdated`, `issueCreated`, `issueUpdated`, `prCreated`, `prUpdated`.

---

## Testing, Linting & Building

Run from the root directory:

```powershell
# Run ESLint on both backend and frontend
npm run lint

# Run backend API & CLI automated tests (node:test)
npm test

# Build frontend production bundle
npm run build
```

---

## Additional Documentation

- [Quick Launch Guide](QUICKLAUNCH.md) — 2-minute setup for Local Dev, Docker Compose, and the `cv` CLI.
- [Backend Documentation](backend/README.md) — Server architecture, schemas, middleware, API specs, and CLI internals.
- [Frontend Documentation](frontend/README.md) — Routing, state/interceptors, real-time Socket.IO hooks, and responsive 4K design system.
