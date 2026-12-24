# BSDO Sale - Node.js (NestJS) + React Migration

This workspace contains a **full-stack Node.js rewrite foundation** of the original PHP BSDO Sale project (`C:\xampp\htdocs\bsdosale`).

## Stack (chosen)
- **Backend:** Node.js + NestJS (REST API) + PostgreSQL (`pg`)
- **Frontend:** React (Vite)
- **Database:** PostgreSQL schema (`bsdo_sale`) converted from the legacy MySQL database, with all data migrated (2,241 rows)

## What was migrated/implemented
### Backend (`backend/`)
- NestJS app with modular structure
- PostgreSQL connection to the `bsdo_sale` database (`.env`)
- Auth: register, login, logout, me (JWT, bcrypt) - compatible with existing `users` table
- API endpoints (compatible with the original PHP API paths):
  - `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
  - `GET /api/products/list`, `GET /api/products/detail?id=`
  - `GET /api/categories/list`
  - `GET /api/cart/list`, `POST /api/cart/add`, `POST /api/cart/remove`
  - `POST /api/orders/create`, `GET /api/orders/my`
  - `POST /api/inquiries/create`, `GET /api/inquiries/my`
  - `GET /api/live_streams/list`
  - `GET /api/seller/dashboard|products|orders|inquiries` (role-protected)
  - `GET /api/admin/dashboard|users` (role-protected)
  - `GET /api/health`
- Static serving of existing uploads (`UPLOADS_DIR`)

### Frontend (`frontend/`)
- React + Vite SPA
- Pages: product listing/search, product detail, login, register, cart, checkout, my orders, seller dashboard, admin dashboard
- JWT auth stored in localStorage, role-aware navigation

## Database note
- The database is now **PostgreSQL**. The schema lives in `backend/sql/postgres-schema.sql`.
- All 2,241 rows from the legacy MySQL `bsdo_sale` database were preserved.
- Compatibility tables (`cart_items`, password resets, legal consent records) are included in the PostgreSQL schema.
- To re-migrate from the legacy MySQL database, run `node backend/scripts/migrate-mysql-to-postgres.js` with MySQL running and PostgreSQL reachable (set `MYSQL_*` / `PG_*` env vars as needed).

## How to run
### 1) Backend
```bash
cd backend
cp .env.example .env   # adjust DB credentials if needed
npm install
npm run start:dev
```
API runs on `http://localhost:4000/api`.

### 2) Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

## What still needs to be ported (from PHP)
The original PHP app is large. These areas still need full migration into NestJS/React:
- Full seller/admin CRUD pages (products, categories, carousel, payment channels/slips, withdrawals, referrals)
- Product creation/editing with image upload (frontend + NestJS upload endpoints)
- Inquiry chat/messages, notifications, read/unread flows
- Live streaming full flow (start/stop stream, WebRTC signaling, RTMP/HLS integration, viewer/chat)
- Orders admin/seller status management, shipping addresses
- Referral/wallet/withdrawal flows
- Social/support links, settings, ads, FAQ/static pages
- Android/iOS API parity testing against the mobile apps

## Migration approach
- Keep PostgreSQL schema as source of truth.
- Port remaining PHP endpoints into NestJS modules under `backend/src/modules/`.
- Port PHP pages into React pages under `frontend/src/pages/`.
- Reuse the existing `node-media-server`/RTMP streaming component for live streaming.

## Update (next step completed)
- Added **image upload** endpoint: POST /api/uploads/image (multipart, JWT-protected) -> saves into existing uploads dir.
- Added **product CRUD** for sellers/admin: GET /api/products/mine, POST /api/products, PUT /api/products/:id, DELETE /api/products/:id.
- Added **category CRUD** for admin: POST/PUT/DELETE /api/categories/:id.
- Frontend: added Seller "My Products" page (/seller/products) with create/edit/delete + image upload.

Next recommended steps: inquiry chat/messages (real-time), live stream start/stop + WebRTC signaling in NestJS, order status management, admin management pages (categories/users/products/orders).

## Update (hardening + remaining flows)
- **Security:** `helmet`, global rate limiting (`@nestjs/throttler`), tighter CORS, per-route auth throttling, and a global exception filter returning a consistent `{ success: false, message, error, statusCode, path }` shape.
- **Validation:** DTO validation applied to auth, cart, orders, addresses, withdrawals, products, categories, inquiries, live streams, payment slips, carousel, social links, support links, and settings.
- **Transactions:** Order creation (row locking + stock checks) and admin withdrawal approval run in DB transactions.
- **Password reset:** `POST /api/auth/forgot-password` and `POST /api/auth/reset-password` (token hashed in `password_resets`, 30-minute expiry, single use). Frontend page at `/forgot-password`.
- **Payment slips:** sellers can upload a slip image + amount from the Wallet page; admins can review slips, open the image, and set `pending|verified|rejected`.
- **Admin CRUD UI:** carousel, social links, support links, settings, categories, channels, slips, withdrawals, users, and orders are all manageable in `/admin`. The admin console uses its own full-screen layout (dark sidebar, dedicated top bar, dashboard) with its own styling, separate from the customer and seller views. Signing in as an admin lands on `/admin` (not the storefront); `View storefront` opens `/?browse=1` to keep shopping in the same tab.
- **Seller studio:** `/seller` and its sub-pages now run in a dedicated console (plum/apricot sidebar, studio top bar, its own dashboard and styling) with the customer nav/footer removed. Signing in as a seller lands on `/seller`; `Marketplace` opens `/?browse=1` so the storefront can stay open in the same tab. The seller navigation groups studio home, products/orders/messages, live studio/wallet, and account settings, and the seller inbox opens in seller mode by default. `/seller/profile` lets sellers update contact details, store name/business type and password through the existing `/api/users/profile` endpoint; the sidebar user block links there too. The BSDO logo is shown in the studio sidebar and gate screens. The admin console remains a separate visual system at `/admin`.
- **WebSocket auth:** Socket.IO `/live` validates a JWT from `auth.token` when present; chat uses the authenticated user id.
- **Mobile/API contract:** list endpoints now include legacy top-level keys (`products`, `categories`, `cart_items`, `streams`, `pagination`, `product`, `total_items`) alongside the nested `data.*` shape; `products/list` also accepts legacy `search`, `category`, `location`, `min_price`, `max_price` params; successful POSTs return HTTP 200.
- **Tests:** `backend/scripts/api-smoke.js`, `backend/scripts/password-reset-flow.js`, `backend/scripts/contract-flow.js`.
- **Schema/migrations:** `backend/sql/postgres-schema.sql` (all tables incl. cart, password resets, legal consent records for accounts, orders, inquiries, and seller listing rights, plus indexes). Apply with `node backend/scripts/init-database.js`.
- **Deployment:** `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `docker-compose.yml`, `.env.example` files, and root `.gitignore`.

## Run the checks
```bash
cd backend
node scripts/api-smoke.js
node scripts/password-reset-flow.js
node scripts/contract-flow.js
```

## Docker (reference)
```bash
cp backend/.env.example backend/.env   # fill in real DB credentials
docker compose up --build
# frontend: http://localhost:8080  backend: http://localhost:4000/api
```

## Vercel (frontend)
The **frontend** (`frontend/`) is Vercel-ready (Vite build + SPA rewrites in `frontend/vercel.json`).

1. In Vercel, **Add New Project** → import `hermogene2001/nodebsdov1`.
2. Set **Root Directory** to `frontend`.
3. Build settings (auto-detected): Build `npm run build`, Output `dist`.
4. Add Environment Variable: `VITE_API_URL` = `https://<your-backend-host>/api`.
5. Deploy.

> The **backend** (NestJS + PostgreSQL + Socket.IO + file uploads) is not a good fit for Vercel serverless as-is. Host it on a Node-friendly service (Railway/Render/Fly/VPS) with PostgreSQL access, set `CORS_ORIGIN` to your Vercel domain, and point `VITE_API_URL` at it.

### Hosted PostgreSQL with Vercel
Vercel can connect to PostgreSQL through its Marketplace integrations; the database is hosted by the selected provider (for example, Neon), not by Vercel itself. The backend accepts the provider connection string from `DATABASE_URL` or `POSTGRES_URL`, while existing `DB_*` configuration remains supported. Add the connection string to the backend host's environment as well as configuring the integration in Vercel if the backend runs elsewhere. Initialize a new database with `node backend/scripts/init-database.js`; this creates the schema but does not migrate existing rows.

## Mobile apps (Android & iOS)
`mobile/` contains Capacitor projects for Android and iOS (`store.bsdosale.app`, app name **BSDO Sale**) that load `https://www.bsdosale.store` directly in a WebView — all content is rendered from the website only. Navigation is gated to `bsdosale.store` domains; external links open in the device browser. CI builds are configured in `.github/workflows/mobile-android.yml` (APK), `.github/workflows/mobile-ios.yml` (signed IPA on a macOS runner), and `codemagic.yaml` (alternative signed IPA). See `mobile/README.md` for build and store submission instructions.
