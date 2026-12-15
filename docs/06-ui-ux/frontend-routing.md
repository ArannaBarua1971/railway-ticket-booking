# Frontend Routing & Architecture — Railway Booking System

| Field | Value |
|---|---|
| Document ID | UIUX-08 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-15 |
| Sources | [ARCH-03 — Frontend Architecture](../03-architecture/frontend-architecture.md) (binding structure) · [UIUX-01](./design-overview.md) (page IDs) · [UIUX-05](./page-specifications.md) (per-page data/API) · Next.js **16.4.6** bundled docs (`frontend/app/node_modules/next/dist/docs/`) · scaffold (`frontend/app/`) |
| Companions | [UIUX-06 components](./component-inventory.md) · [UIUX-09 responsive](./responsive-design.md) |

> **Boundary:** structure, conventions and integration strategy — **no component or application code.** ARCH-03 remains the architectural authority; this document maps it onto the installed Next.js 16 runtime and records two deviations (§1).

---

## 1. Baseline: Next.js 16 — deviations from ARCH-03

| # | ARCH-03 says | Installed reality | Action |
|---|---|---|---|
| D-1 | Edge protection in **`middleware.ts`** (ARCH-03 §1 tree, §5 layer 1) | **Next 16 renamed `middleware.ts` → `proxy.ts`** — same functionality, same matcher config ("Starting with Next.js 16, Middleware is now called Proxy") | Implement layer 1 as `frontend/app/proxy.ts`. Semantics of ARCH-03 §5 unchanged: unauthenticated redirect to `/login?next=`, return path preserved (AC-AU-09). ARCH-03 amendment noted for the doc-merge backlog |
| D-2 | App root sketched as `web/` | create-next-app ran inside `frontend/app/` → **routes live in `frontend/app/app/`**, components in `frontend/app/components/`, etc. | Use actual scaffold paths; do not rename (PROJECT_STRUCTURE.md is source of truth) |

**Confirmed unchanged in Next 16 (verified in bundled docs):** route groups `(group)` · private folders `_folder` · `layout.tsx` / `loading.tsx` / `error.tsx` / `not-found.tsx` / `global-error.tsx` file conventions · `next.config.ts` · file-segment params. **Additional runtime facts that shape specs:**

- `fetch` is **not cached by default** and blocks rendering — public catalogue reads may opt in with **`use cache`**; inventory-affecting reads never cache (ARCH-03 §6 caching rule).
- `params` / `searchParams` props are **Promises** — pages `await` them.
- Turbopack is the default bundler; no config needed for this app.

---

## 2. Directory structure (target)

```
frontend/app/
├── proxy.ts                     # layer-1 protection (Next 16 name; was middleware.ts)
├── next.config.ts
├── components.json              # shadcn: style base-nova, neutral, lucide
├── app/                         # ← routes (D-2)
│   ├── layout.tsx               # root: ThemeProvider, Toaster, fonts, skip-link, PublicHeader shell slot
│   ├── globals.css              # design tokens (UIUX-07)
│   ├── page.tsx                 # P-01 Home
│   ├── not-found.tsx            # P-04
│   ├── (public)/                # search, results, schedule detail — no guard
│   │   ├── search/page.tsx                  # P-02
│   │   ├── trains/[scheduleId]/page.tsx     # P-03
│   │   ├── layout.tsx                       # PublicHeader + SiteFooter
│   │   ├── loading.tsx  error.tsx
│   ├── (auth)/
│   │   ├── login/page.tsx                   # P-05
│   │   ├── register/page.tsx                # P-06
│   │   ├── layout.tsx                       # centred AuthCard shell (guest-only redirect)
│   ├── (passenger)/            # layer-2 guard: session + role
│   │   ├── book/travellers/page.tsx          # P-07
│   │   ├── checkout/[bookingRef]/page.tsx    # P-08
│   │   ├── payments/result/page.tsx          # P-09 (+P-10)
│   │   ├── bookings/page.tsx                # P-11
│   │   ├── bookings/[bookingRef]/page.tsx   # P-12
│   │   ├── notifications/page.tsx           # P-13
│   │   ├── profile/page.tsx                 # P-14
│   │   ├── layout.tsx  loading.tsx  error.tsx
│   ├── (operator)/             # layer-2 guard: role=operator
│   │   ├── page.tsx                         # P-15 /operator
│   │   ├── bookings/page.tsx  bookings/[bookingRef]/page.tsx   # P-16
│   │   ├── occupancy/page.tsx               # P-17
│   │   ├── passengers/page.tsx              # P-18
│   │   ├── layout.tsx  loading.tsx  error.tsx
│   │   # P-19 /bookings/new — GATED OQ-07: no route until gate lifts
│   ├── (admin)/                # layer-2 guard: role=admin
│   │   ├── page.tsx                         # P-20 /admin
│   │   ├── bookings/…  payments/…  refunds/…          # P-21…P-23
│   │   ├── users/page.tsx  staff/page.tsx             # P-24, P-25
│   │   ├── trains/…  stations/…  schedules/…          # P-26…P-28
│   │   ├── settings/page.tsx                # P-29
│   │   ├── layout.tsx  loading.tsx  error.tsx
│   │   # P-30 reports, P-31 audit — GATED (OQ-24 / AD-10): no routes
│   └── (funnel)/               # P-07…P-09 live in (passenger) [ASSUMPTION] — stepper shell only
├── components/
│   ├── ui/                     # shadcn primitives (vendored)
│   ├── layout/                 # AppShell, headers, RoleSidebar, SiteFooter
│   └── shared/                 # domain components (UIUX-06 §2–6)
├── features/                   # per ARCH-03 §4: search, booking, payment, tickets,
│   │                           #   bookings, trains, stations, schedules, accounts,
│   │                           #   refunds, dashboard — each: components + hooks + types + schemas
├── hooks/
├── lib/
│   ├── api/                    # THE API client (§8)
│   ├── format.ts               # UIUX-07 §9 helpers
│   └── utils.ts                # cn() (exists)
└── proxy.ts                    # (lives at app root — see §5)
```

**Rules (ARCH-03 §4):** pages in `app/` compose features; features never import another feature's internals — cross-feature needs go through `components/shared/` or the API. Mirrors backend module names (ARCH-02 §2).

---

## 3. Route map (page ID → URL → group → guard)

| Page | Route | Group | Layer-1 (`proxy.ts`) | Layer-2 (layout guard) |
|---|---|---|---|---|
| P-01 | `/` | root | none | — |
| P-02 | `/search` | `(public)` | none | — |
| P-03 | `/trains/[scheduleId]` | `(public)` | none | — |
| P-04 | `*` | root `not-found.tsx` | none | — |
| P-05 | `/login` | `(auth)` | redirect away if sessioned | guest-only |
| P-06 | `/register` | `(auth)` | redirect away if sessioned | guest-only |
| P-07 | `/book/travellers` | `(passenger)` | session required → `/login?next=` | role ≥ passenger |
| P-08 | `/checkout/[bookingRef]` | `(passenger)` | session required | owner via API (404) |
| P-09/P-10 | `/payments/result?ref=&outcome=` | `(passenger)` | session required | owner via API |
| P-11 | `/bookings` | `(passenger)` | session required | role |
| P-12 | `/bookings/[bookingRef]` | `(passenger)` | session required | owner via API |
| P-13 | `/notifications` | `(passenger)` | session required | role |
| P-14 | `/profile` | `(passenger)` | session required | role |
| P-15 | `/operator` | `(operator)` | session required | **role = operator** |
| P-16 | `/operator/bookings[/{ref}]` | `(operator)` | session required | role + API scope |
| P-17 | `/operator/occupancy` | `(operator)` | session required | role |
| P-18 | `/operator/passengers` | `(operator)` | session required | role |
| P-19 | `/operator/bookings/new` | — | **GATED OQ-07 — no route** | — |
| P-20 | `/admin` | `(admin)` | session required | **role = admin** |
| P-21…P-29 | `/admin/{bookings,payments,refunds,users,staff,trains,stations,schedules,settings}` | `(admin)` | session required | role |
| P-30/P-31 | `/admin/{reports,audit}` | — | **GATED — no routes** | — |

Query-param state (search, filters, funnel selection) lives in the URL — shareable, back/forward-safe (UIUX-05 P-02/P-11).

---

## 4. Layouts, loading, error boundaries

| File | Scope | Responsibility |
|---|---|---|
| `app/layout.tsx` | root | Fonts, `ThemeProvider` (class attr, system default), sonner Toaster, skip-link, metadata defaults |
| `(public)/layout.tsx` | public pages | `PublicHeader` + `SiteFooter`; session read server-side for header state |
| `(auth)/layout.tsx` | guest pages | Centred shell; guest-only redirect (layer 2) |
| `(passenger)/layout.tsx` | passenger area | `PassengerHeader` (or funnel header); **layer-2 guard**: `GET /auth/me` server-side → 401 → redirect `/login?next=`; wrong role → `NotAuthorisedView` |
| `(operator)/layout.tsx` | operator area | `RoleSidebar` (operator items); layer-2: role must be `operator` |
| `(admin)/layout.tsx` | admin area | `RoleSidebar` (admin items); layer-2: role must be `admin` |
| `loading.tsx` | per group (+ per heavy page) | Geometry-matched skeleton for that group's layout (never a bare spinner) |
| `error.tsx` | per group (+ funnel pages) | Client boundary: server `message` if available, generic copy otherwise, Retry button, correlation id if present (NFR-ERR-04); **no stack traces** |
| `not-found.tsx` | root | P-04 — also rendered for client 404s (foreign booking refs, unknown schedules) |
| `global-error.tsx` | root | Last-resort shell failure (bootstrap errors) |

**Guard composition (ARCH-03 §5, adapted):**

1. **`proxy.ts`** (edge, cheap): cookie presence + path match → redirect `/login?next=<path+query>`; never trusts client role claims (cookie is opaque `sid` anyway — ADR-003).
2. **Group layout guard** (server): resolve session → role; wrong role → 403 view. Runs once per area, not per page.
3. **Component visibility** (nav): role-filtered menu items; gated items never rendered.
4. **API enforcement**: the real control (Express role guard + ownership) — 401/403/404 handled per UIUX-01 §3.1.

---

## 5. Server / Client component split (ARCH-03 §2)

| Server (default) | Client |
|---|---|
| Initial data fetch: results, detail, dashboards, lists (SSR, payload out of bundle) | Forms + validation feedback (P-05…08, P-14, admin dialogs) |
| Role checks from server session | Pay button + redirect handoff (P-08), payment polling (P-09) |
| Ticket/printable rendering (P-12) | Filters, sort, date nav (URL updates) |
| Public metadata (P-01…03 SEO) | Toasts, dialogs, countdown timers, `window`/event listeners |

Boundary rule: a component tree is Client only from the interactive leaf up — no whole-page `"use client"` for data pages.

---

## 6. Form validation strategy **[ASSUMPTION]**

| Concern | Decision |
|---|---|
| Schema | **zod** schema per form, co-located in `features/<name>/schemas.ts`; mirrors contract ranges (API-02 §2.1, API-05 §3/§8) |
| Runner | react-hook-form for repeatable/complex forms (travellers, schedule editor); plain controlled state for 2-field forms (login) **[ASSUMPTION]** |
| Server errors | Normalised `details[]` (dot/bracket paths like `travellers[1].age`) merged into field errors by path — no re-parsing in components |
| Preserve input | On any failure every entered value stays (NFR-ERR-06, AC-BK-04); errors announced via live region |
| Submit | Disable on first click + pending label (double-submit guard, ARCH-03 §8.5) + server idempotency (`Idempotency-Key` on `POST /bookings`) |
| When | Client validation is UX sugar — the API re-validates everything (NFR-SEC-06) |

---

## 7. Data fetching & caching

| Surface | Strategy |
|---|---|
| Public search (P-01…03) | Server Components; `GET /stations`, `/settings` may use `use cache` with short revalidation **[ASSUMPTION: revalidate 60 s]**; `GET /search/schedules` and availability are **always live** (FR-AV-06, NFR-DC-10 — never cached at action time) |
| Lists/details (P-11…18, P-21…28) | Server fetch on navigation; interactive refetch (filters/page) via client hooks → `lib/api` |
| Session context | `GET /auth/me` in group layouts (ARCH-03 §7) — no client auth cache; navigation re-reads |
| Payment result (P-09) | Client polling `GET /payments/{paymentRef}` every ~3 s, cap ≈ 60 s, stop when `bookingStatus` settles (API-06 §3.3) |
| Mutations | Always re-read server state after success; **no optimistic money/status rendering** (D1) |
| `meta` pagination | Server-driven page/limit only (API-01 §7) |
| Stale UI | Detail pages refetch on focus/interval where freshness matters (dashboard occupancy) **[ASSUMPTION: 30 s while visible]** |

---

## 8. API integration (`lib/api/` — the only place the frontend talks HTTP)

| Concern | Decision (ARCH-03 §6 + API-01) |
|---|---|
| Base | Same-origin `/api/v1` (single-origin rule, ARCH-01 §3); server mode uses absolute internal base URL |
| Credentials | Client mode: `credentials: 'include'` (opaque `sid` cookie, ADR-003 — never localStorage) |
| Correlation | Generate/send `X-Correlation-Id` per request; log it on every error (NFR-ERR-04) |
| Response parsing | Success → typed `{ data, meta? }`; non-2xx → normalised `{ code, message, details? }` (API-07 §1). Components branch on `code`, render `message` |
| Auth errors | `401 AUTH_REQUIRED/SESSION_EXPIRED` → central handler redirects `/login?next=` (AC-AU-09) |
| 404 | Render P-04 — identical for unknown vs not-yours (API-01 §3) |
| 409 | Show server message; re-read resource; **never blind-retry** (API-07 §4) |
| 429 | Surface `Retry-After`, disable resubmit, no loops |
| Idempotency | `Idempotency-Key` header (UUID per checkout attempt) on `POST /bookings`; payment init reuses `409 PAYMENT_IN_FLIGHT` redirect |
| Timeouts | Bounded fetch timeout (~10 s) → typed network error with Retry |
| Types | Response types per endpoint in `features/<name>/types.ts`, mirroring API-03/04/05/06 payloads — **generated by hand from docs, never from runtime inference** |

---

## 9. Metadata & performance

- **SEO (public):** `metadata` exports on P-01…03 (title/description, `index`); auth and staff groups `robots: noindex` **[ASSUMPTION]**.
- **Payloads:** SSR data stays server-side; presentation data only crosses the wire (NFR-SEC-14).
- **Perf budgets:** search p95 ≤ 1.5 s (NFR-PERF-01) → skeletons, no blocking spinners; first interaction ≤ 3 s on 4G (NFR-PERF-03) → no heavy client JS on public pages (no chart libs, no seat map — MVP scope).
- **Env:** only `NEXT_PUBLIC_API_BASE` (if needed) and server-side base URL — **never** gateway credentials (NFR-SEC-05; those live backend-side only).

---

## 10. Traceability

| Spec | Section here |
|---|---|
| ARCH-03 §1 structure | §2 directory structure (adapted to scaffold) |
| ARCH-03 §5 protection | §4 guard composition + D-1 (`proxy.ts`) |
| ARCH-03 §6 API module | §8 |
| ARCH-03 §7 session | §7 session context row |
| UIUX-01 §2 shells / §3 rules | §3 route map, §4 layouts |
| UIUX-05 per-page APIs | §7/§8 (fetch strategies) |
| API-07 error contract | §8 response parsing rows |

---

*End of UIUX-08. Next: `responsive-design.md`.*
