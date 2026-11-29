<div align="center">

<img src="public/logo.png" alt="Viridian Nexus Development Ltd. Logo" width="110" />

# Viridian Nexus Development Ltd.

### *"Homes Woven in Nature."*

Luxury Real Estate Digital Flagship, Client Portal & Property Operations Platform

[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?style=flat-square&logo=typescript&logoColor=white)](tsconfig.json)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](package.json)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite&logoColor=white)](package.json)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](tailwind.config.ts)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](supabase_schema.sql)
[![Vitest](https://img.shields.io/badge/Tested_with-Vitest_5-6E9F18?style=flat-square&logo=vitest&logoColor=white)](tests/)

[Live Website](https://www.viridiannexus.com) · [Platform Capabilities](#platform-capabilities) · [Architecture](#repository-structure) · [Local Setup](#local-development-setup) · [Deployment](#deployment) · [Documentation](#documentation)

</div>

---

## Overview

**Viridian Nexus Development Ltd.** (`RAJUK Enlisted • Cantt. Board Enlisted • Bangladesh Army Approved`) develops low-density, eco-integrated luxury residences across Dhaka's premier zones.

This repository powers the end-to-end digital ecosystem:
1. **Public Architectural Showcase** — Curated portfolio discovery, interactive concierge search, floor-plan comparison, construction timelines, investment journal, and expression-of-interest booking.
2. **Authenticated Client Portal (`/dashboard`)** — Real-time booking progress, unit/parking allocation details, saved wishlist, notifications, and downloadable payment schedules/receipts.
3. **Admin & Super Admin Operations Suite (`/admin`)** — Full property inventory and media lifecycle, unit & parking allocation locking, multi-stage booking governance, installment ledger management, printable/PDF A4 invoices with tamper-evident QR verification, user & RBAC governance, and site settings.

---

## Platform Capabilities

| Domain | Key Capabilities |
| :--- | :--- |
| **Public Luxury Showcase** | Multi-facet filtering (community, type, status, price tier), dynamic unit-range specs, per-property unit & parking price visibility toggles (`Price on Request` by default), editorial architectural journal, interactive 3D/virtual walkthroughs, and dynamic XML sitemap (`/sitemap.xml`). |
| **Client Portal (`/dashboard`)** | Portfolio overview, milestone tracking with construction photo galleries, agreed-price payment progress, saved wishlist synced with live pricing visibility, and profile/KYC management. |
| **Property & Media Lifecycle** | Slug-isolated Supabase Storage folders (`property-media/<property-id>/...`), drag-and-drop gallery reordering, automatic orphan-upload cleanup, DB-first safe property deletion blocking active bookings, and custom property type taxonomy. |
| **Booking, Inventory & Ledger** | Atomic unit and parking spot allocation (`bookingAllocation.ts`), down-payment & installment scheduling, stage-gate enforcement (`EOI` → `Handover`), credit/cancellation disbursement workflows, and full audit trails (`booking_activity_log`). |
| **QR-Verified Financial Documents** | Deterministic verification codes bound to live ledger records for Demand Invoices, Installment Receipts, Settlement Statements, Cancellation Memos, and Refund Vouchers (`VN-VER-...`), verifiable publicly at `/verify/:code` via `/api/verifyDocument`. |
| **Automated WhatsApp Notifications** | Inquiry submissions (`Contact`, `VIP Consultation`, `Property Details`, `Journal`) persist to PostgreSQL and dispatch formatted executive briefs via **Meta WhatsApp Cloud API**, **Twilio**, or **Webhook Gateways** (`/api/notifyInquiry`). |

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | TypeScript 7 (strict mode), React 19, Vite 8, React Router 7, Tailwind CSS 3, Framer Motion, Lucide React, React Toastify, `@dnd-kit` |
| **PDF & Document Engine** | `qrcode`, `jspdf`, `html2canvas` (commercial A4 portrait export & print sheets) |
| **Backend & Database** | Supabase Auth, PostgreSQL (RLS + Security-Definer RPCs), Realtime Subscriptions, Supabase Storage |
| **Serverless APIs** | Vercel Serverless Functions ([api/](api/)) & Cloudflare Pages Functions parity ([functions/api/](functions/api/)) |
| **Quality & Testing** | Vitest 5 (`vitest run`), `oxlint`, strict `tsc --noEmit` & `tsc -p api/tsconfig.json --noEmit` |

---

## Repository Structure

```text
├── api/                          # Vercel Serverless Functions & Node TypeScript config
│   ├── deleteMedia.ts            # Authenticated admin-only Supabase Storage cleanup
│   ├── notifyInquiry.ts          # Server-side WhatsApp inquiry notification dispatcher
│   ├── sitemap.ts                # Dynamic XML sitemap (/sitemap.xml rewrite)
│   ├── verifyDocument.ts         # Public server-verified invoice/receipt QR lookup
│   └── tsconfig.json             # Node/Vercel serverless TypeScript compiler config
├── functions/api/                # Cloudflare Pages Functions equivalents
│   ├── deleteMedia.ts
│   ├── notifyInquiry.ts
│   └── verifyDocument.ts
├── docs/                         # System architecture & QA test specifications
├── public/                       # Static corporate brand assets & robots.txt
├── src/
│   ├── components/               # Shared UI, route guards, invoice sheets & home sections
│   ├── context/                  # AuthContext & GlobalState providers
│   ├── data/                     # Corporate profile (companyInfo.ts) & journal articles
│   ├── hooks/                    # Realtime Supabase hooks (e.g., usePropertyTypes)
│   ├── pages/
│   │   ├── Admin/                # Admin & Super Admin management modules (/admin/*)
│   │   ├── Dashboard/            # Client portal views (/dashboard/*)
│   │   └── ...                   # Public showcase routes, Project details & /verify/:code
│   ├── types/                    # Strict domain & database row TypeScript definitions
│   ├── utils/                    # Mappers, allocation, stage gates, QR verification, SEO, storage
│   ├── App.tsx                   # Application router and RBAC route guards
│   ├── main.tsx                  # React root entry point
│   └── supabase.ts               # Supabase client & session token utilities
├── tests/                        # Comprehensive Vitest suites across all subsystems
├── supabase_schema.sql           # Complete PostgreSQL schema, RLS policies, triggers & RPCs
├── tsconfig.json                 # Strict frontend/shared TypeScript configuration
├── vercel.json                   # Vercel build config, /sitemap.xml & SPA rewrites
└── .env.example                  # Environment variable template
```

---

## Serverless Endpoints

| Endpoint | Purpose | Auth & Security | Runtimes |
| :--- | :--- | :--- | :--- |
| `POST /api/deleteMedia` | Safely removes replaced or orphaned media from Supabase Storage | Bearer JWT + verified non-banned `admin`/`super_admin` + `is_session_valid()` + origin/path checks | Vercel & Cloudflare |
| `GET /api/verifyDocument` | Verifies invoice, receipt, statement, and refund QR codes against live ledger state | Public read via signed/hashed server verification against `booking_payments` & `bookings` | Vercel & Cloudflare |
| `POST /api/notifyInquiry` | Sends executive brief alerts for new client inquiries | Verifies stored `inquiries` DB record; keeps provider tokens strictly server-side | Vercel & Cloudflare |
| `GET /api/sitemap` | Generates dynamic XML sitemap for all live properties & routes (`/sitemap.xml`) | Public read-only query of `properties` table | Vercel |

---

## Local Development Setup

### Prerequisites
- **Node.js 20+** and **npm**
- A configured **Supabase** project

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy [.env.example](.env.example) to `.env`:

```bash
# macOS / Linux
cp .env.example .env
```
```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

Populate `.env` with your project credentials from **Supabase Dashboard → Project Settings → API**:

| Variable | Scope | Required | Description |
| :--- | :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Client + Server | Yes | Root Supabase project URL (`https://<project-ref>.supabase.co`, without `/rest/v1`). |
| `VITE_SUPABASE_ANON_KEY` | Client | Yes | Supabase public anonymous key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server Only | Yes | Service role key for `/api/*` handlers. **Never prefix with `VITE_`.** |
| `PUBLIC_SITE_URL` | Server Only | Recommended | Canonical production domain (e.g., `https://www.viridiannexus.com`) for QR verification links and alerts. |
| `WHATSAPP_PROVIDER` | Server Only | Optional | `meta_cloud_api`, `twilio`, or `webhook` for automated inquiry alerts. |
| `WHATSAPP_RECIPIENT_NUMBER` | Server Only | Optional | Fallback WhatsApp number if not configured in Admin → Site Settings. |
| `WHATSAPP_CLOUD_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_GRAPH_VERSION`, `WHATSAPP_TEMPLATE_NAME`, `WHATSAPP_TEMPLATE_LANGUAGE` | Server Only | Optional | Credentials & utility template config for Meta WhatsApp Cloud API. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` | Server Only | Optional | Credentials for Twilio WhatsApp API. |
| `WHATSAPP_WEBHOOK_URL`, `WHATSAPP_WEBHOOK_SECRET` | Server Only | Optional | Endpoint & secret for Make / Zapier / n8n / WATI / Evolution API gateways. |

> **Security Notice:** Never expose `SUPABASE_SERVICE_ROLE_KEY` or any WhatsApp provider secret in client-side `VITE_*` variables.

### 3. Initialize Database Schema & Storage
1. Open **Supabase Dashboard → SQL Editor** and execute [supabase_schema.sql](supabase_schema.sql) to provision all tables, RLS policies, triggers, RPCs, and default `settings` rows.
2. Verify Storage buckets (`property-media`, `brochures`, `milestones`, `avatars`) and upload/delete policies are active.
3. Under **Authentication → URL Configuration**, set your **Site URL** and **Redirect URLs** for local development (`http://localhost:5173/**`) and production.

### 4. Start Development Server
```bash
npm run dev
```

> **Local Serverless Testing:** `npm run dev` serves the Vite frontend only. To test `/api/*` endpoints locally, run `vercel dev` or build first (`npm run build`) and run `npx wrangler pages dev dist`.

---

## Available Scripts & Verification

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite development server with HMR |
| `npm run build` | Build production client bundle into `dist/` |
| `npm run preview` | Preview the built `dist/` bundle locally |
| `npm test` | Run the full Vitest test suite (`vitest run`) |
| `npm run lint` | Run `oxlint` static code analysis across the repository |
| `npx tsc --noEmit` | Strict TypeScript check for frontend, functions, and tests |
| `npx tsc -p api/tsconfig.json --noEmit` | Strict TypeScript check for Vercel serverless functions (`api/`) |

---

## Security & Governance Architecture

- **Strict Type Safety:** Enforces `strict`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, and `verbatimModuleSyntax`.
- **Session Lifecycle & Revocation:** Client session enforcement ([sessionManager.ts](src/utils/sessionManager.ts)) pairs with PostgreSQL `public.is_session_valid()` ([supabase_schema.sql](supabase_schema.sql)) to cap admin sessions (`2h` idle / `24h` absolute) and user sessions (`7d` idle / `14d` absolute), reject banned accounts, and block post-logout JWT replay. Enable **Refresh Token Rotation & Reuse Detection** in Supabase Auth settings for defense in depth.
- **Role-Based Access Control:** Multi-tier route guards ([ProtectedRoute.tsx](src/components/ProtectedRoute.tsx), [SuperAdminRoute.tsx](src/components/SuperAdminRoute.tsx), [ProtectedUserRoute.tsx](src/components/ProtectedUserRoute.tsx)) backed by database RLS policies across every table and storage bucket.
- **Input & Asset Sanitization:** [urlHelpers.ts](src/utils/urlHelpers.ts) validates external `http(s)` links, internal redirects, YouTube embeds, contact links, and Supabase Storage paths against open-redirect, XSS, and path-traversal vectors.
- **Referential Integrity & Media Isolation:** Each property stores assets inside its own isolated storage prefix and cannot be deleted while active bookings exist; old/replaced media cleanup executes only after verified DB commits.

---

## Deployment

### Vercel (Primary)
[vercel.json](vercel.json) configures Vite production builds (`dist/`), routes `/sitemap.xml` to `/api/sitemap`, and applies SPA rewrites while keeping `/api/*`, `/sitemap.xml`, and `/robots.txt` intact.
1. Import the repository into **Vercel → Add New → Project** (branch `main`).
2. Add the required `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `PUBLIC_SITE_URL` variables in **Project Settings → Environment Variables**.
3. Deploy and attach your custom domain (updating **Supabase → Authentication → URL Configuration** with the live URLs).

For detailed CLI, DNS, and domain verification steps, refer to [vercel_deployment_guide.md](vercel_deployment_guide.md).

### Cloudflare Pages (Alternative)
1. Connect the repository in **Cloudflare Dashboard → Workers & Pages**.
2. Set build command to `npm run build` and output directory to `dist`.
3. Add the environment variables above; Cloudflare automatically deploys [functions/api/](functions/api/) routes.

---

## Documentation

| Document | Coverage |
| :--- | :--- |
| [BOOKING_MANAGEMENT_SYSTEM.md](docs/BOOKING_MANAGEMENT_SYSTEM.md) | End-to-end booking architecture, unit/parking allocation, ledger rules & stage gates |
| [TEST_CASES_BOOKING_SYSTEM.md](docs/TEST_CASES_BOOKING_SYSTEM.md) | Booking lifecycle, stage gates, QR verification & disbursement test specification |
| [TEST_CASES_PROPERTY_SYSTEM.md](docs/TEST_CASES_PROPERTY_SYSTEM.md) | Property CRUD, price visibility toggles, media isolation & safe deletion test specification |
| [TEST_CASES_PROGRESS_SYSTEM.md](docs/TEST_CASES_PROGRESS_SYSTEM.md) | Construction milestone tracking & storage governance test specification |
| [TEST_CASES_USER_MANAGEMENT_SYSTEM.md](docs/TEST_CASES_USER_MANAGEMENT_SYSTEM.md) | User profiles, RBAC gates & session security test specification |
| [TEST_CASES_SITE_SETTINGS_SYSTEM.md](docs/TEST_CASES_SITE_SETTINGS_SYSTEM.md) | Site configuration & property taxonomy test specification |
| [TEST_CASES_MESSAGE_SYSTEM.md](docs/TEST_CASES_MESSAGE_SYSTEM.md) | Client inquiry, notification & WhatsApp dispatch test specification |
| [TEST_CASES_NEWSLETTER_SYSTEM.md](docs/TEST_CASES_NEWSLETTER_SYSTEM.md) | Public subscription, admin export & governance test specification |

---

<div align="center">

**Viridian Nexus Development Ltd.**
Sector #04, Road #07, House #85, Uttara, Dhaka-1230, Bangladesh
`RAJUK Enlisted` · `Cantt. Board Enlisted` · `Bangladesh Army Approved`

</div>
