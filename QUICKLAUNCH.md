# CodeVault — Quick Launch Guide

Get the **CodeVault Web App**, **API Server**, and **`cv` CLI** running in under 2 minutes.

---

## 1. Prerequisites

- **Node.js** `>= 20` and **npm** `>= 10`
- **MongoDB** running locally (`mongodb://localhost:27017`) or a MongoDB Atlas URI
- *(Optional)* **Docker Desktop** if using Docker Compose

---

## 2. Option A — Local Development Launch (Recommended)

### Step 1: Configure Environment Files

1. **Backend (`backend/.env`):**
   Ensure `backend/.env` exists (copy from `backend/.env.example` if needed):
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
   Generate a secure JWT secret and set `MONGODB_URI` + `JWT_SECRET_KEY` inside `backend/.env`:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```

2. **Frontend (`frontend/.env.local`):**
   ```powershell
   Copy-Item frontend\.env.example frontend\.env.local
   ```
   Default content:
   ```env
   VITE_API_URL=http://localhost:3000
   ```

### Step 2: Install Dependencies & Link `cv` CLI

```powershell
cd "c:\MERN Project\Version Control System\backend"
npm install
npm link

cd "c:\MERN Project\Version Control System\frontend"
npm install
```

### Step 3: Start Backend & Frontend

Open **two PowerShell terminals** in `c:\MERN Project\Version Control System`:

- **Terminal 1 (Backend API + Socket.IO on port `3000`):**
  ```powershell
  npm run dev:backend
  ```
- **Terminal 2 (Frontend Vite app on port `5173`):**
  ```powershell
  npm run dev:frontend
  ```

### Step 4: Open in Browser

- **Web App:** http://localhost:5173
- **Swagger API Docs:** http://localhost:3000/api-docs
- **Health Check:** http://localhost:3000/health

Create an account on `/signup`, then create your first repository, open issues, create/merge pull requests, or launch a codespace.

---

## 3. Option B — One-Command Docker Compose Launch

Run the entire stack (MongoDB 7 + Backend + Nginx Frontend on port `80`):

```powershell
cd "c:\MERN Project\Version Control System"
$env:JWT_SECRET_KEY="replace-with-your-generated-64-byte-hex-secret"
docker compose up --build
```

Then open **http://localhost** in your browser.

To stop containers:
```powershell
docker compose down
```

---

## 4. `cv` CLI 1-Minute Quickstart

Run from **any folder** on your machine after `npm link`:

```powershell
mkdir C:\temp\hello-cv
cd C:\temp\hello-cv

cv init
"console.log('hello codevault');" | Out-File index.js -Encoding utf8
cv status
cv add .
cv commit -m "Initial commit"
cv checkout -b feat/v2
"console.log('v2');" | Out-File index.js -Encoding utf8
cv add index.js
cv commit -m "Update to v2"
cv log
cv checkout main
```

Optional AWS S3 sync (`cv push` / `cv pull`):
```powershell
$env:S3_BUCKET="your-bucket-name"
$env:AWS_REGION="us-east-1"
$env:AWS_ACCESS_KEY_ID="your-access-key"
$env:AWS_SECRET_ACCESS_KEY="your-secret-key"

cv push
cv pull
```

---

## 5. Verification Commands

Run from `c:\MERN Project\Version Control System`:

```powershell
# Lint backend and frontend
npm run lint

# Run backend API & CLI automated tests
npm test

# Build frontend production bundle
npm run build

# Verify global CLI binary
cv --help
```

---

## 6. Quick Troubleshooting

- **`MONGODB_URI is missing` / `DB Connection Failed`:** Ensure MongoDB service is running and `backend/.env` has a valid `MONGODB_URI`.
- **`JWT_SECRET_KEY is missing`:** Set `JWT_SECRET_KEY` in `backend/.env` (local) or your shell before `docker compose up`.
- **`cv` command not recognized:** Re-run `cd backend; npm link`, then open a new terminal so Windows picks up `%AppData%\npm`.
- **Duplicate repository error across different users (legacy DB only):** If upgrading an older MongoDB database, drop the legacy global index once: `db.repositories.dropIndex("name_1")`.
