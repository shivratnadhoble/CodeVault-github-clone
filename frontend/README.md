# CodeVault Frontend

React 19 + Vite 8 single-page application for CodeVault, featuring automatic JWT refresh, real-time Socket.IO updates, and a fluid responsive UI supporting **mobile (`320px`) through 4K UHD (`3840px+`)**.

---

## Directory Layout

```text
frontend/
├── Dockerfile                  # Multi-stage build -> Nginx Alpine
├── nginx.conf                  # SPA fallback + `/api/` & `/socket.io/` reverse proxy
├── vercel.json                 # Vercel SPA rewrite configuration
├── index.html
├── eslint.config.js
├── vite.config.js
├── package.json
└── src/
    ├── main.jsx                # React root wrapped in ErrorBoundary + AuthProvider + Router
    ├── index.css               # Design tokens, fluid typography (`clamp()`), touch targets & 4K breakpoints
    ├── styles/
    │   └── layout.css          # Reusable responsive grids, cards, buttons, tabs, badges & modals
    ├── app/
    │   └── AppRoutes.jsx       # Route table & auth guards (`/` .. `*`)
    ├── context/
    │   ├── AuthContext.jsx     # Auth state & logout cleanup
    │   └── useAuth.js          # `useAuth()` hook
    ├── services/
    │   ├── api.js              # Axios client with Bearer injection & automatic 401 refresh-token retry
    │   └── socket.js           # Singleton Socket.IO client
    ├── assets/
    │   └── brand-logo.svg      # Original CodeVault geometric SVG mark
    ├── components/
    │   ├── common/ErrorBoundary.jsx
    │   ├── layout/Navbar.jsx   # Responsive navbar with mobile drawer (`< 960px`) & 4K container alignment
    │   └── profile/HeatMap.jsx # Activity contribution heatmap
    └── pages/
        ├── auth/               # Login, Signup
        ├── dashboard/          # Dashboard (3-col desktop, prioritized main column on mobile, 2-col repo grid on 1080p+/4K)
        ├── explore/            # Paginated public repository search & collections
        ├── repos/              # RepoList, CreateRepo, RepoDetail (Code, Issues, Pull Requests)
        ├── profile/            # Overview, Repositories, Starred Repositories, Settings (edit/delete account)
        ├── issues/             # User issues filter view
        ├── pulls/              # User pull requests filter view
        ├── codespaces/         # MongoDB-persisted cloud workspace manager
        └── marketplace/        # Searchable workflow integrations catalog
```

---

## Environment Variables

Create `frontend/.env.local` from `frontend/.env.example`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:3000` | Backend API base URL (uses `/api` inside Docker Compose Nginx build) |

---

## Scripts

```powershell
# Start Vite dev server
npm run dev

# Run ESLint (React Hooks + React Refresh + JS rules)
npm run lint

# Build production bundle into dist/
npm run build

# Preview production build locally
npm run preview
```

---

## Responsive Design Breakpoints

Defined in `src/index.css` and `src/styles/layout.css`:

- **Mobile (`320px–767px`):** Collapsible navbar drawer, `44px` minimum touch targets, single-column stacking (Dashboard puts user repositories first).
- **Tablet (`768px–1120px`):** Two-column dashboard grid, horizontally scrollable tabs, fluid modals (`max-height: 90vh`).
- **Desktop (`1121px–1919px`):** `1360px` container width, 3-column dashboard, multi-column repo/explore/marketplace grids.
- **Full HD / 2K / 4K (`1920px+`, `2560px+`, `3400px+`):** Container scales up to `1720px` / `2320px` / `2960px`, typography scales via `clamp()`, and wide card grids adapt cleanly without stretching lines excessively.
