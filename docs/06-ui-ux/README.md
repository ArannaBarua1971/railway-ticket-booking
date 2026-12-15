# UI/UX Documentation — Railway Booking System

| Field | Value |
|---|---|
| Document ID | UIUX-00 |
| Version | 0.2 |
| Status | **Phase complete — for design review** (was: placeholder) |
| Date | 2026-12-15 |
| Prerequisite | [REQ-01…REQ-07](../01-requirements/) · [PLAN-02 MVP features](../02-planning/mvp-features.md) · [ARCH-03 — Frontend Architecture](../03-architecture/frontend-architecture.md) · [API-01…API-08](../05-api/) |

> **This directory now holds the complete frontend implementation blueprint** — user flows, page specifications, component inventory, design system, routing and responsive rules for the Next.js App Router + Tailwind + Shadcn UI frontend. **Specs only: no component code and no application code** (prompt boundary). Codes `UIUX-01…UIUX-09` and page IDs `P-01…P-31` are the cross-referencing keys for this phase.

## Documents

| ID | Document | Contents |
|---|---|---|
| UIUX-00 | [README](./README.md) | This index and phase rules |
| UIUX-01 | [design-overview.md](./design-overview.md) | Principles D1–D7 · shells & navigation · **page inventory P-01…P-31** · booking funnel state model · cross-cutting UX rules (error branching, formatting, status vocabulary) · open questions · traceability |
| UIUX-02 | [passenger-user-flow.md](./passenger-user-flow.md) | 8 Mermaid flows: registration, search, booking, SSLCommerz payment, success, failed, pending, cancellation (+ 5 supporting flows) |
| UIUX-03 | [operator-user-flow.md](./operator-user-flow.md) | Login/dashboard, bookings & occupancy, passenger lookup, master data; on-behalf booking & assist-cancel **GATED** (OQ-07/OQ-11) |
| UIUX-04 | [admin-user-flow.md](./admin-user-flow.md) | Dashboard & exceptions, **train management (primary)**, staff provisioning, payment exceptions, refunds, support cancellation, settings; reports/audit **GATED** |
| UIUX-05 | [page-specifications.md](./page-specifications.md) | 10-attribute spec per page (purpose, layout, components, interactions, data, API, loading, empty, error, access) for P-01…P-31 + page↔API quick reference |
| UIUX-06 | [component-inventory.md](./component-inventory.md) | Layout/funnel/data/form/feedback components with four-state contract + **Shadcn UI strategy** (primitive map, deliberate customs, not-built list) |
| UIUX-07 | [design-system.md](./design-system.md) | oklch tokens (codifies existing `globals.css`) · typography · spacing · breakpoints · light/dark · status→tone mapping · formatters · a11y baseline |
| UIUX-08 | [frontend-routing.md](./frontend-routing.md) | Next.js 16 structure (**`proxy.ts` replaces `middleware.ts`** — deviation D-1) · route map · groups/layouts/loading/error guards · forms (zod+RHF) · `lib/api` strategy |
| UIUX-09 | [responsive-design.md](./responsive-design.md) | 360 px baseline · shell/page/component behaviour per breakpoint · touch rules · print · verification checklist |

## How these feed the build

| Blueprint section | Target |
|---|---|
| UIUX-08 route map | `frontend/app/app/(group)/**` route groups + `proxy.ts` |
| UIUX-06 §7 Shadcn map | `frontend/app/components/ui/` via `npx shadcn add` |
| UIUX-07 tokens | `frontend/app/app/globals.css` (extend with semantic status tokens §1.2) |
| UIUX-06 §1.2 placement | `components/{layout,shared}` + `features/*` (ARCH-03 §4/§6) |
| UIUX-05 per-page APIs | `lib/api/` client + `features/*` hooks/types/schemas |

## Rules for this phase (carried from UIUX-00 v0.1)

1. Do **not** overwrite `01-requirements/` … `05-api/` — UI/UX derives from them, never the reverse.
2. Every screen must map to an approved use case (REQ-06) or be flagged as new scope.
3. Role gating shown in the UI is convenience only; enforcement stays server-side (REQ-02 §7).
4. Tag decisions `[CONFIRMED]` / `[ASSUMPTION]` / `[OPEN QUESTION]` like every other doc set.
5. **GATED** pages/flows (P-19, P-30, P-31, operator cancel/assist) get no route, nav entry, or API client method until their open questions close (OQ-07, OQ-11, OQ-24, AD-10).
6. Changing a spec = amend the UI/UX doc first, then build (specs are contracts).

## Key open questions carried into design

OQ-02/03 (operator scope) · OQ-07 (on-behalf booking) · OQ-09/09a (payment window, cancellation tiers — read live from `GET /settings`) · OQ-10 (late payment / refund mode) · OQ-11 (who cancels/approves) · OQ-12 (seat map = Phase 2) · OQ-14 (public search assumed) · OQ-16 (in-app notifications only) · OQ-19 (English/BDT/Asia-Dhaka assumed) · OQ-20 (max seats, stepper from settings) · OQ-24 / AD-10 (reports / audit viewer) · OQ-18 (login identifier = email).

---

*Phase index — UIUX-00. Documents UIUX-01…09 are the deliverables.*
