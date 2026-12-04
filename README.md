# TradeLink — Production B2B Raw-Material Exchange & RFQ Procurement Platform

[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL%2016%2B%20%2F%20PGlite-336791?style=for-the-badge&logo=postgresql)](http://localhost:5000/api/ready)
[![Backend](https://img.shields.io/badge/Backend-Express%20REST%20%2B%20JWT-111827?style=for-the-badge&logo=express)](http://localhost:5000/api/health)
[![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-1d68ed?style=for-the-badge&logo=react)](http://localhost:5173)

**TradeLink** is a production-ready, full-stack B2B industrial procurement and trading platform featuring three cleanly isolated portals backed by **PostgreSQL**:
1. **Buyer Portal** (`/`) — Browse Admin-approved materials, place atomic multi-item Escrow orders, publish 4-step RFQs with printable A4 PDF dossiers, compare sealed bids, award contracts, confirm physical delivery, and raise disputes.
2. **Seller Portal** (`/`) — Manage only your own material inventory (create, edit stock/pricing, delete), submit or revise confidential sealed bids on open RFQs (competitor bids are strictly hidden), and confirm/dispatch incoming sales orders with carrier waybills.
3. **Standalone Admin Portal** (`/admin.html` or `/admin`) — Platform governance console for Anvi (`anvi@admin.in`) to verify KYC, approve/suspend catalog listings, resolve disputes, manage platform settings & audit logs, browse PostgreSQL tables, and execute read-only SQL diagnostics.

---

## 🗄️ Dual-Mode PostgreSQL Architecture

The backend (`server/db/engine.js`) runs **genuine PostgreSQL SQL** (`server/schema.sql`, parameterized `$1, $2` queries, `JSONB`, foreign keys, ACID transactions) in two modes:

| Mode | When Used | Driver | Persistence |
| :--- | :--- | :--- | :--- |
| **External PostgreSQL (Production)** | When `DATABASE_URL` is set or `DB_DRIVER=postgres` | `pg` (`node-postgres` Pool + SSL) | External PostgreSQL 16+ (Docker, Local, Neon, Supabase, Render, RDS) |
| **Embedded PostgreSQL (Zero-Config Showcase)** | Default when no `DATABASE_URL` is set | `@electric-sql/pglite` (PostgreSQL 19 WASM) | Disk-persisted PGDATA cluster at `server/data/pgdata` |

Both modes execute the **exact same relational schema** (`server/schema.sql`) and **exact same SQL queries**.

---

## 🔐 Demo & Admin Credentials

| Role | Email | Password | Organization |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `anvi@admin.in` | `12345678` | TradeLink Operations Center |
| **Backup Admin** | `admin@tradelink.com` | `admin123` | TradeLink Operations Center |
| **Buyer** | `buyer@apexcorp.in` | `password123` | Apex Manufacturing Corp |
| **Buyer 2** | `supply@novacomponents.com` | `password123` | Nova Components Pvt Ltd |
| **Seller** | `seller@atlaspolymers.com` | `password123` | Atlas Polymers |
| **Seller 2** | `sales@greencycle.in` | `password123` | GreenCycle Materials |
| **Seller 3** | `trade@bharatnonferrous.com` | `password123` | Bharat Non-Ferrous |
| **Seller 4 (Pending KYC)** | `compliance@chemsolv.in` | `password123` | ChemSolv India |

All passwords are hashed with **bcrypt** (`bcryptjs`) and authenticated via **JWT** (`Authorization: Bearer` + `httpOnly` cookie).

---

## 🛠️ How to Access & Modify Database Data from the Admin Portal

Open **[http://localhost:5173/admin.html](http://localhost:5173/admin.html)** (or `http://localhost:5000/admin.html` in production) and sign in as `anvi@admin.in` / `12345678`:

### 1. Modify Domain Data via Governance Sections (Recommended)
Every action below persists directly to PostgreSQL and writes an immutable entry to `audit_logs`:
- **Users & KYC** (`PUT /api/admin/users/:id`, `POST /api/admin/users`, `DELETE /api/admin/users/:id`):
  - Create buyers/sellers/admins, change user roles, **Verify / Revoke KYC** (automatically cascades `seller_verified` to that seller's listings), or **Suspend / Activate** accounts.
- **Materials Catalog** (`PUT /api/admin/materials/:id/status`, `PUT /api/materials/:id`, `DELETE /api/materials/:id`):
  - Approve **`Pending review`** listings into **`Published`** (making them visible on the Buyer Marketplace), **Suspend** listings, edit spot price / stock / MOQ, or delete rows.
- **RFQs & Orders** (`PUT /api/rfqs/:id/status`, `DELETE /api/admin/rfqs/:id`, `PUT /api/admin/quotations/:id/status`, `PUT /api/admin/orders/:id`):
  - Override RFQ status, delete RFQs (cascades linked bids), override bid status, and update Order fulfillment stage (`Processing` / `Confirmed` / `Dispatched` / `Delivered` / `Disputed` / `Cancelled`) or Escrow payment status.
- **Moderation & Messages** (`PUT /api/moderation/:id`, `POST /api/admin/moderation`, `DELETE /api/admin/messages/:id`):
  - Approving a `Business` ticket verifies the user's KYC; approving a `Listing` ticket publishes the material; approving a disputed `Report` restores the order; moderate chat messages.
- **Settings & Audit Logs** (`PUT /api/admin/settings`, `POST /api/reset`):
  - Configure `platformFeePercent`, `gstRatePercent`, `escrowEnabled`, `requireKycForRfqs`, `autoApproveVerifiedSellers`, and `maintenanceMode`, or click **Reset Demo DB**.

### 2. Inspect, Query & Delete Rows via PostgreSQL Manager
Open **PostgreSQL Manager** in the Admin sidebar:
- **Table Explorer**: Inspect live rows from all 9 PostgreSQL tables (`users`, `materials`, `rfqs`, `quotations`, `orders`, `messages`, `moderation_queue`, `audit_logs`, `platform_settings`), export JSON, or click **Drop Row** (`DELETE /api/admin/postgres/tables/:table/rows/:id`).
- **SQL Query Runner**: Execute real PostgreSQL read-only queries inside `SET TRANSACTION READ ONLY` (`SHOW TABLES;`, `\dt`, `SELECT ...`, `WITH ...`, `EXPLAIN ...`). Password hashes are automatically redacted.
- **PostgreSQL Schema (.sql)**: View and download `server/schema.sql`.
- **Backend & PG Connection**: Point the Admin Portal to any remote backend URL or update runtime PostgreSQL host/port metadata.

---

## 🔄 Redefined Buyer & Seller Workflows

### Buyer Portal Workflow
1. **Marketplace & Direct Cart**: Only `Published` materials appear. Buyers check MOQ & stock, add multiple lots from different sellers, and run an **atomic multi-item checkout** (`POST /api/orders`) that locks and decrements `materials.stock` in a PostgreSQL transaction.
2. **RFQ Creation & PDF**: Enforces `requireKycForRfqs` and `maintenanceMode`. Generates an official printable A4 RFQ PDF dossier.
3. **Sealed-Bid Comparison & Award**: Buyers view all competing quotations side-by-side (with price variance vs target benchmark), shortlist bids, and click **Award** (`PUT /api/quotations/:id/award`) to atomically mark competing bids `Not selected`, set RFQ `Awarded`, create a confirmed Purchase Order, and notify the supplier.
4. **Delivery Confirmation & Disputes**: Once a Seller dispatches an order, the Buyer clicks **Confirm Delivery & Release Escrow** (`Dispatched -> Delivered`) or **Report Quality / Transit Issue** (`POST /api/orders/:id/dispute`), which freezes Escrow and creates an Admin Moderation case.

### Seller Portal Workflow
1. **My Inventory (`SellerListings`)**: Strictly scoped to the logged-in seller (`GET /api/materials?mine=true`). Sellers can **Create**, **Edit** (price, stock, MOQ, lead time), and **Delete** their own listings. When `autoApproveVerifiedSellers` is off, new listings enter `Pending review` and auto-create an Admin Moderation ticket.
2. **Sealed-Bid Tendering (`SellerDashboard` & `SubmitQuotation`)**: Sellers see open RFQs without any ability to impersonate other sellers. When viewing an RFQ, competitor bids are strictly hidden by the backend—only the seller's own bid is returned, and submitting again revises their existing un-awarded bid cleanly.
3. **Order Fulfillment (`Orders`)**: Sellers see incoming orders for their company, advance `Processing -> Confirmed` (QC start), and `Confirmed -> Dispatched` with Carrier Name and Waybill Tracking Number.

---

## 🚀 Running Locally & Production Deployment

### Option A: Zero-Config Local / Academic Showcase
```bash
cd TradeLink_Separate_Features
npm install
npm run dev
```
- Frontend Storefront: `http://localhost:5173`
- Admin Portal: `http://localhost:5173/admin.html`
- Express + PostgreSQL API: `http://localhost:5000` (Health: `/api/health`, Readiness: `/api/ready`)

### Option B: Docker Compose (Production Node + PostgreSQL 16)
```bash
cp .env.example .env
docker compose up --build -d
```
Visit `http://localhost:5000` (Storefront) and `http://localhost:5000/admin.html` (Admin Portal).

### Option C: Cloud PaaS (Render / Railway / Fly.io + Neon / Supabase PostgreSQL)
1. Provision a PostgreSQL database and copy its `DATABASE_URL`.
2. Set environment variables (see `.env.example`):
   - `NODE_ENV=production`
   - `DB_DRIVER=postgres`
   - `DATABASE_URL=postgres://...`
   - `JWT_SECRET=<64-char-random-secret>`
   - `ENABLE_DEMO_LOGIN=false` (optional for strict production)
   - `ENABLE_DB_RESET=false`
3. Build & Start commands:
   - Build: `npm ci && npm run build`
   - Start: `npm start` (`node server/index.js`) — automatically ensures `server/schema.sql` and seeds `anvi@admin.in` if empty.

---

## 🧪 Automated Integration Tests

```bash
npm test
```
Runs `server/tests/api.test.js` against an in-memory PostgreSQL instance verifying authentication, RBAC, sealed-bid confidentiality, atomic checkout stock decrement, RFQ award workflow, seller dispatch -> buyer delivery escrow release, dispute escalation, and Admin PostgreSQL SQL queries.
