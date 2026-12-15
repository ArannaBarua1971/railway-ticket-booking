# Component Inventory & Shadcn UI Strategy — Railway Booking System

| Field | Value |
|---|---|
| Document ID | UIUX-06 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-15 |
| Sources | [UIUX-01](./design-overview.md) · [UIUX-05 page specs](./page-specifications.md) (usage references) · [ARCH-03 §6/§8](../03-architecture/frontend-architecture.md) · scaffold: `frontend/app/components.json` (style `base-nova`, neutral, lucide) |
| Companions | [UIUX-07 design system](./design-system.md) · [UIUX-08 routing](./frontend-routing.md) |

> **Boundary:** component contracts and composition only — **no component code**. Rule of thumb (prompt): reuse Shadcn before writing custom; custom components exist only where Shadcn has no equivalent.

---

## 1. Inventory conventions

### 1.1 The four-state contract

Every data-bearing component declares all four states; none is optional (D4, NFR-ERR-02):

| State | Rule |
|---|---|
| **Loading** | Skeleton matching the component's own final geometry — never a bare spinner inside a list (§UIUX-01 §3.2) |
| **Empty** | Icon/illustration + one sentence + next action; filtered-empty differs from first-use-empty ("Clear filters" vs CTA) |
| **Error** | Server `message` + Retry (GET) or re-read guidance (mutation); branch on `code` |
| **Disabled** | Visual + `aria-disabled`; explains *why* (e.g. "Sold out", pending payment) |

### 1.2 Placement (ARCH-03 §6)

| Folder | Contents | Rule |
|---|---|---|
| `components/ui/` | Shadcn primitives (installed, vendored) | Never business logic |
| `components/layout/` | Shells, headers, sidebars, footers | Role-aware, server-driven |
| `components/shared/` | Domain components in this inventory (funnel, tables, badges) | API-contract-aware, no fetch inside presentational leafs |
| `features/<name>/` | Feature composites + hooks (booking, search, admin…) | Composes shared + ui |
| `hooks/`, `lib/` | `useApi`-style hooks, API client, formatters | See UIUX-08 §5 |

### 1.3 Props discipline

Components receive **contract-shaped data** (`ScheduleRow`, `BookingDetail`, `meta`) and callbacks; they never call `fetch` directly (data hooks / server components own that) and never compute money or availability (D1).

---

## 2. Layout & navigation components

| ID | Purpose | Used by | Key props / notes | States |
|---|---|---|---|---|
| `PublicHeader` | Unauth/role-aware top bar: logo, Search, My bookings, bell, login/user menu | P-01…06, funnel | Session from server (`GET /auth/me`); bell shows `meta.unreadCount` | session / no-session skeletons |
| `PassengerHeader` | Header + passenger nav (My bookings, Notifications, Profile) | P-07…14 | Funnel variant drops nav (stepper instead) | — |
| `RoleSidebar` | Operator/Admin sidebar nav, collapsible | P-15…31 | Items = role-filtered route list; **gated items never rendered** (OQ-07/11/24, AD-10) | collapsed / mobile sheet |
| `AppShell` | Root composition: providers → header/sidebar → `<main>` → footer | all | Server component; wraps `loading/error` slots | — |
| `FunnelStepper` | Search → Details → Pay progress | P-07…09 | Current step from route, not state | 3 steps fixed |
| `SiteFooter` | Policy links/values from `GET /settings` | P-01…03 | Values are data (NFR-MNT-02) | defaults on fetch failure |
| `UserMenu` | Avatar → name, role chip, dashboard-by-role, Profile, Log out | all authed | Role chip never editable (REQ-02 §7) | — |
| `NotificationBell` | Unread badge → popover (5 latest) → `/notifications` | all authed | Click marks read (idempotent) | 0 / n unread |

## 3. Booking funnel components

| ID | Purpose | Used by | Key props / notes | States |
|---|---|---|---|---|
| `SearchForm` | Origin/destination/date search (compact variant for P-02) | P-01, P-02 | `StationSelect` pair + `DatePicker`; validation origin≠destination, horizon | pickers loading / disabled |
| `StationSelect` | Station picker from `GET /stations` | SearchForm, admin forms | code value, name label; **no autocomplete in MVP** (FR-ST-06 Phase 2) | loading / empty / error-retry |
| `DatePicker` | Business-date picker (Asia/Dhaka) | search, filters, admin | min=today, max=horizon from `/settings`; disabled dates styled | — |
| `TrainCard` | Result row: train, route, times, duration, class chips (fare + remaining) | P-02 | Whole-card link to P-03; sold-out chip variant | skeleton / empty-list handled by page |
| `AvailabilityTable` | Per-class fare/capacity/remaining + select | P-03 | `remaining: 0` → "Sold out", row shown not hidden | loading rows / no-classes |
| `QuantityStepper` | Seat count 1…max | P-03, P-19 | max from `GET /settings.maxSeatsPerBooking` (OQ-20) | disabled at bounds |
| `TravellerRowList` | Repeatable name/age/gender rows locked to seatCount | P-07 | `travellers.length === seatCount`; no seat-number field ever | add/remove |
| `BookingSummary` | Journey + travellers + server price breakdown | P-07, P-08, P-19 | Displays `pricing.*` from server — never computes | loading |
| `CountdownBadge` | Time left to `expiresAt` | P-08, P-11 | Ends → refresh state (expired view), never client-converts | ticking / ended |
| `PaymentStatus` | Result icon + headline + body per state | P-09, P-10 | States map to `payment.status` + `bookingStatus`; copy distinct per fail/cancel/pending (NFR-ERR-05) | pending-spinner / settled |
| `TicketCard` | Printable ticket payload | P-12 | Print CSS wrapper; CANCELLED watermark variant | loading |
| `StatusTimeline` | Booking lifecycle steps rendered from status enum | P-12, P-16, P-21 | 9-status order from contract; future steps dimmed | — |
| `RefundBlock` | Refund ref/status/amount/policy snapshot | P-12, P-21, P-23 | Read-only for passengers | absent / loading |

## 4. Data display components

| ID | Purpose | Used by | Key props / notes | States |
|---|---|---|---|---|
| `DataTable` | Generic table: columns config + rows + meta pagination | P-11, P-16, P-20…28 | Client-safe sort disabled — **server sorts**; row click → detail; mobile renders as card list (UIUX-09) | skeleton rows / empty / error-retry |
| `FilterBar` | Query-driven filter controls resetting page to 1 | P-11, P-16, P-21…28 | All state in URL params (shareable, back-safe) | applied-count badge |
| `StatusBadge` | Enum → dot + text badge | everywhere | **Colour never replaces text** (WCAG 1.4.1); token map in UIUX-07 §6; 9/7/5 enums complete | — |
| `RoleChip` | `passenger\|operator\|admin` chip | P-25, user menus | Lowercase contract values | — |
| `Pagination` | Page/limit controls from `meta` | all lists | Server-driven only (API-01 §7); mobile: compact | single-page hidden |
| `StatStrip` | KPI figures row | P-15, P-20 | Money `BDT n,nnn.00`; no charts (Phase 2) | loading / empty-range |
| `QueueCard` | Exception queue: count + ≤10 items + drill link | P-20 | Exact count = truth (API-05 §7.2) | 0-count "all clear" |
| `OccupancyBar` | capacity/held/consumed/remaining bar + numbers | P-15, P-17 | Numbers from API — never summed client-side | loading |
| `DepartureRow` | Dashboard departure line item | P-15 | Link to P-17 | skeleton |
| `MaskedValue` | `jo***@example.com` display | P-16, P-18 lists | Full value only in opened detail (NFR-SEC-14) | — |
| `CopyButton` | Copy ref/text with confirmation | P-08, P-10, P-12 | Booking refs monospace | copied feedback |
| `EmptyState` | Icon + sentence + action | all lists/forms | Two variants: first-use vs filtered | — |
| `Skeleton*` | `SkeletonCard`, `SkeletonRow`, `SkeletonTicket`, `SkeletonForm` | matching pages | Geometry-matched; Shadcn `Skeleton` primitive underneath | — |

## 5. Form components

| ID | Purpose | Used by | Key props / notes | States |
|---|---|---|---|---|
| `FormField` | Label + control + description + **error** wrapper | all forms | Error text = server `details[]` message for the field path (dot/bracket → form path) | pristine / touched / error / disabled |
| `Input`, `Textarea`, `Select`, `Checkbox`, `RadioGroup`, `Switch` | Shadcn primitives (vendored) | everywhere | Ids + `aria-describedby` wired by `FormField` | — |
| `PasswordInput` | Password + show/hide | P-05, P-06, P-14, dialogs | Never logs value | — |
| `NumberInput` | Numeric policy values | P-29 | min/max from contract ranges | — |
| `TravellerRow`, `ClassRowEditor`, `TierEditor` | Domain row editors (repeatable) | P-07, P-28, P-29 | Add/remove with keyboard re-focus; field-path errors | empty-row / error-row |
| `TrainFormDialog`, `StationFormDialog`, `ScheduleForm`, `CreateStaffDialog` | Master-data forms | P-25…28 | Partial PATCH semantics; unsaved-changes confirm **[ASSUMPTION]** | submit-pending / server-error banner |
| `ConfirmDialog` | Destructive confirmation stating consequence + money | cancel/deactivate/role/pause (D5) | `AlertDialog` primitive; reason textarea variant (admin cancel requires reason) | pending / denied |
| `PasswordResetDialog` | One-time temp password display | P-24, P-25 | Shown once, copyable; never retrievable | created / copied |

**Forms strategy [ASSUMPTION]:** zod schema per form (client mirror of contract ranges) + react-hook-form; server `details[]` merged into RHF errors by field path. If the `base-nova` registry's `Field`/`Form` primitives cover this, prefer them over hand-rolling labels/errors (confirmed at first build).

## 6. Feedback & overlay components

| ID | Purpose | Used by | Notes |
|---|---|---|---|
| `AlertBanner` | Inline error/success with `code`-driven copy | forms, pages | Message from server; correlation id when present (NFR-ERR-04) |
| `Toast` (sonner) | Transient confirmations | mutations | Success + retryable failures; never the only error surface for forms |
| `RateLimitNotice` | `Retry-After` countdown, resubmit disabled | any 429 | No retry loops (API-07 §4) |
| `ErrorBoundary` (`error.tsx`) | Route-level recovery | per group (UIUX-08 §4) | Generic copy + Retry + correlation id; **no stack traces** |
| `NotFoundView` (P-04) | 404 + "not yours" | global | Identical render for both (API-01 §3) |
| `NotAuthorisedView` | 403 surface | role gate fallback | "Log in as different account" CTA |
| `ThemeToggle` | light/dark/system (Cmd/Ctrl+D already wired) | headers | next-themes; `disableTransitionOnChange` |

---

## 7. Shadcn UI strategy

### 7.1 Ground rules

1. **Shadcn is the primary library** — vendored into `components/ui/` via `npx shadcn add …` (style `base-nova`, base colour neutral, lucide icons — matches existing `components.json`).
2. **Install on demand per milestone**, not the whole registry; every added primitive must be used by ≥ 1 inventory component.
3. **No new component libraries** and no hand-rolled equivalents of existing primitives (prompt: avoid unnecessary custom components).
4. **No behaviour overrides** that break a11y — focus rings, roles, keyboard support come from the primitive; we supply content and theming only.
5. Custom components (§2–6) **compose** primitives; they don't re-implement popovers, dialogs, tables, or selects.

### 7.2 Primitive → usage map

| Shadcn primitive | Consumed by |
|---|---|
| `button` (exists) | everywhere — variants: default / secondary / destructive / outline / ghost |
| `dialog`, `alert-dialog` | `ConfirmDialog`, master-data form dialogs, `PasswordResetDialog` |
| `dropdown-menu`, `popover`, `sheet` | `UserMenu`, `NotificationBell`, mobile `RoleSidebar`, filters on mobile |
| `table` | `DataTable` (desktop rendering) |
| `badge`, `separator`, `card` | `StatusBadge`, `RoleChip`, page sections, `AuthCard` |
| `skeleton` | all `Skeleton*` components |
| `field`, `label`, `input`, `textarea`, `select`, `checkbox`, `radio-group`, `switch` | form layer (§5) |
| `tabs` | detail sub-views (P-21/P-22 detail sections) **[ASSUMPTION]** |
| `tooltip` | disabled-action explanations ("cancellation closed") |
| `sonner` (toast) | `Toast` |
| `pagination` | wrapped by domain `Pagination` (server `meta`) |
| `sidebar` | `RoleSidebar` base (operator/admin shells) |
| `calendar` | `DatePicker` base (business-date constraints layered on top) |
| `avatar` | `UserMenu`, passenger rows |
| `command` | **not used** — no command palette in MVP (complexity guard) |
| `chart` | **not used** — charts Phase 2 (FR-DB-06) |

### 7.3 Deliberately custom (no Shadcn equivalent)

`SearchForm`, `TrainCard`, `AvailabilityTable`, `QuantityStepper`, `TravellerRowList`, `BookingSummary`, `CountdownBadge`, `PaymentStatus`, `TicketCard`, `StatusTimeline`, `RefundBlock`, `StatusBadge` (token-mapped), `OccupancyBar`, `StatStrip`, `QueueCard`, `MaskedValue`, `FunnelStepper`, `DateNav`, `EmptyState`, role shells. Each is specified in UIUX-05/§2–6 above.

### 7.4 What we will **not** build (MVP)

Charts · seat map · PDF/QR renderers · CSV import/export · command palette · rich-text editors · file uploads · in-app chat · custom date-range libraries beyond `calendar` · Bangla typography stack (OQ-19).

---

## 8. Inventory → page coverage check

Every component referenced in [UIUX-05](./page-specifications.md) appears in §2–6 above; every §2–6 component is used by ≥ 1 page spec. New components during build require a page-spec amendment first (README rule: specs are contracts).

---

*End of UIUX-06. Next: `design-system.md`.*
