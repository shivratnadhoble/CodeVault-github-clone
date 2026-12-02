# CodeVault Backend & `cv` CLI

Express 5 + Mongoose 9 + Socket.IO REST API and local/S3 version control CLI (`cv`).

---

## Directory Layout

```text
backend/
├── bin/
│   └── cv.js                       # Global `cv` CLI binary
├── index.js                        # Compatibility wrapper (re-exports createApp/startServer & delegates CLI)
├── Dockerfile
├── eslint.config.mjs
├── package.json
└── src/
    ├── app.js                      # Express app factory (Helmet, rate limiters, CORS, Swagger, error handler)
    ├── server.js                   # MongoDB connection, HTTP server & Socket.IO setup
    ├── cli/                        # Local VCS engine (.codevault/)
    │   ├── utils.js                # Repo path helpers, recursive file walker, HEAD/ref resolution
    │   ├── init.js                 # Initialize .codevault/ repository
    │   ├── add.js                  # Stage files/directories recursively (guards against traversal)
    │   ├── commit.js               # Create commit snapshot, update HEAD/branch ref, clear staging
    │   ├── status.js               # Compare working tree, staging, and HEAD commit
    │   ├── log.js                  # Walk parent chain from HEAD
    │   ├── branch.js               # Create/list branches and checkout branches/commits
    │   ├── revert.js               # Restore files from a commit ID
    │   ├── push.js                 # Upload commits to AWS S3
    │   └── pull.js                 # Download commits from AWS S3
    ├── config/
    │   ├── aws.js                  # AWS SDK v3 S3Client & S3_BUCKET resolver
    │   └── swagger.js              # OpenAPI 3.0 specification
    ├── controllers/                # HTTP request handlers
    ├── middleware/
    │   ├── auth.middleware.js      # JWT verification (rejects refresh tokens on API endpoints)
    │   └── authorize.middleware.js # ObjectId validation, owner enforcement & repo visibility checks
    ├── models/                     # Mongoose schemas
    └── routes/                     # Express routers mounted at `/`
```

---

## Environment Variables

Create `backend/.env` from `backend/.env.example`:

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `MONGODB_URI` | Yes | — | MongoDB connection string (e.g. `mongodb://localhost:27017/codevault`) |
| `JWT_SECRET_KEY` | Yes | — | Secret key used to sign/verify access (`1h`) and refresh (`7d`) JWTs |
| `PORT` | No | `3000` | HTTP server port |
| `NODE_ENV` | No | `development` | `development` or `production` |
| `ALLOWED_ORIGINS` | Prod | — | Comma-separated CORS allowlist for production browsers |
| `S3_BUCKET` | CLI Push/Pull | `""` | AWS S3 bucket name for `cv push` and `cv pull` |
| `AWS_REGION` | CLI Push/Pull | `us-east-1` | AWS region for `S3Client` |
| `AWS_ACCESS_KEY_ID` | CLI Push/Pull | — | AWS IAM access key (standard AWS SDK env vars) |
| `AWS_SECRET_ACCESS_KEY` | CLI Push/Pull | — | AWS IAM secret key |

---

## Scripts

```powershell
# Start server
npm start

# Start server with auto-reload (Node watch mode)
npm run dev

# Run ESLint across backend source and tests
npm run lint

# Run automated API & CLI tests (node:test)
npm test
```

---

## Security Controls

- **Helmet** security headers with CSP and production HSTS.
- **Rate Limiting:** Global limiter (`300` req / `15 min`) and strict auth limiter (`20` req / `1 hr` on `/signup`, `/login`) with `trust proxy` enabled.
- **Access Control & IDOR Prevention:**
  - `authMiddleware` rejects missing/invalid tokens and rejects `tokenType: "refresh"` tokens.
  - `updateUserProfile` & `deleteUserProfile` enforce `req.user.id` ownership.
  - Repository mutations (`update`, `toggle`, `delete`) enforce `authorizeRepoOwner`.
  - Private repositories (`visibility === false`) and their issues/PRs are hidden from non-owners.
  - Public queries omit `password` hashes and private `email` fields.

---

## `cv` CLI Internals (`.codevault/`)

When initialized with `cv init`, the CLI creates:

```text
.codevault/
├── config.json         # Stores configured S3 bucket name
├── HEAD                # Symbolic ref (e.g. `ref: refs/heads/main`) or detached commit UUID
├── refs/heads/         # Branch pointers (`main`, `feature-x`, ...)
├── staging/            # Staged files preserving relative paths
└── commits/<uuid>/
    ├── commit.json     # { id, parent, message, date, files }
    └── files/          # Snapshot of committed files
```

### CLI Commands Quick Reference
- `cv init`
- `cv add <files..>` (supports `.` and folders)
- `cv commit -m "<message>"` (or `cv commit "<message>"`)
- `cv status` (alias `cv st`)
- `cv log`
- `cv branch [name]`
- `cv checkout [-b] <target>`
- `cv revert <commitID>`
- `cv push` / `cv pull`
- `cv start`
