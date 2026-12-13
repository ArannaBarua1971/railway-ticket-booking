# Frontend Architecture — Railway Booking System

| Field | Value |
|---|---|
| Document ID | ARCH-03 |
| Version | 0.1 |
| Status | Draft — for stakeholder approval |
| Date | 2026-12-13 |
| Sources | REQ-01…REQ-07 · PLAN-01…PLAN-07 · [ARCH-01](./system-architecture.md), [ARCH-06](./security-architecture.md) |

> **Boundary:** structure, patterns, and responsibilities only — no component code and no endpoint inventory.

---

## 1. Application structure (Next.js App Router)

Routes are organised by **audience**, because the permission matrix (REQ-02 §5) is the primary split in this product.

```
web/
├── app/
│   ├── (public)/            # unauthenticated: search, results, schedule detail
│   ├── (auth)/              # login, register, password flows
│   ├── (passenger)/         # my bookings, ticket view, cancel, profile
│   ├── (operator)/          # operator-scoped management + operational view
│   ├── (admin)/             # trains, stations, schedules, users, refunds, dashboard
│   ├── layout.tsx           # root shell: providers, header, toast
│   └── not-found.tsx        # global 404
├── middleware.ts            # edge route protection (first line only)
├── features/                # feature modules — see §4
├── components/
│   ├── ui/                  # shadcn primitives (owned copies)
│   ├── layout/              # header, nav, role-aware menu, footer
│   └── shared/              # status badges, empty states, confirm dialogs
├── lib/
│   ├── api/                 # the single API client — see §6
│   ├── auth/                # session context helpers
│   └── utils/               # formatting (dates in Asia/Dhaka, BDT currency)
└── styles/                  # Tailwind tokens
```

**Why audience-based route groups:** each group gets its own layout with role-appropriate navigation, and the group boundary is where server-side role guarding happens once per area instead of per page.

## 2. Server vs. Client Component strategy

**Default: Server Components.** A component becomes a Client Component only when it needs interactivity, browser APIs, or local state.

| Use Server Components for | Use Client Components for |
|---|---|
| Initial page data fetch (search results, booking detail, dashboard KPIs) | Forms and validation feedback (registration, booking, traveller details) |
| Role/permission checks that only need the server session | Payment "Proceed to Pay" action and redirect handling |
| Data-heavy lists (SSR keeps payloads out of the bundle) | Filters, sorting controls, date navigation (interactive) |
| Ticket/printable view rendering | Toasts, dialogs, optimistic UI |
| Metadata and SEO for public pages | Anything using `window`, timers, or event listeners |

**Consequences:**
- Search pages are server-rendered → fast first load (NFR-PERF-03) and indexable (public search per OQ-14).
- Booking and payment flows are client-interactive but never hold secrets — they call the API, which is the only place gateway credentials exist.
- The payload sent to the browser contains presentation data, not raw database documents (NFR-SEC-14: PII minimisation).

## 3. Shadcn UI usage

| Rule | Rationale |
|---|---|
| Primitives from `components/ui` are **owned code** — copied into the repo, not imported from a package | Shadcn's model; full control, no upstream surprises |
| Composition over configuration: build feature-specific components *from* primitives | Keeps primitives stable and upgrades cheap |
| Variants expressed through design tokens (Tailwind) — no bespoke per-page colour values | Visual consistency across roles (NFR-MNT-01 spirit) |
| Accessibility inherited from primitives (labels, focus states, keyboard) and verified | NFR-CMP-02, WCAG 2.1 AA for booking flows |
| Forms use the same field/error pattern everywhere | Consistent validation UX (NFR-ERR-06: input preserved on failure) |

**Scope discipline:** the MVP needs only the primitives the requirements imply — button, input, select, card, table, dialog, badge, toast, tabs, skeleton. Anything else waits for a requirement.

## 4. Feature-based organisation

```
features/
├── search/          # search form, results list, date navigator
├── booking/         # seat selector, traveller form, summary
├── payment/         # checkout handoff, result/status pages
├── tickets/         # ticket view, print layout
├── bookings/        # history list, detail, cancel dialog
├── trains/          # admin/operator train management
├── stations/
├── schedules/
├── accounts/        # profile, passenger admin, staff management
├── refunds/         # refund queue (admin)
└── dashboard/       # KPI cards, exception queues
```

Each feature owns: its components, its data-fetch hooks, its types, and its validation schemas. A feature is consumed by pages in `app/`, never by another feature's internals — cross-feature needs go through `components/shared/` or the API.

**Why:** this mirrors the backend module map (ARCH-02 §2), so a requirement change touches the same-named folder on both sides.

## 5. Role-based route protection (defence in depth)

Four layers — **none is sufficient alone** (FR-AU-04/05 require server enforcement):

| # | Layer | Where | Catches |
|---|---|---|---|
| 1 | **Middleware redirect** | `middleware.ts` (edge) | Unauthenticated users hitting protected areas; cheap redirect to login with return path (AC-AU-09) |
| 2 | **Layout guard** | Server layout per route group | Wrong role inside a group (e.g. passenger in `/admin`); renders 403/unauthorised page |
| 3 | **Component visibility** | Nav/menu rendering by role | UX only — hides what the user cannot use (REQ-02 matrix) |
| 4 | **API enforcement** | Express role guard + ownership checks | **The actual control** — layers 1–3 are conveniences (ARCH-06 §3) |

**Session source of truth is always the API cookie.** The frontend never trusts a role value stored in `localStorage` or passed in a URL.

## 6. API communication strategy

One module — `lib/api/` — is the only place the frontend talks to the backend.

| Concern | Decision |
|---|---|
| Transport | Same-origin HTTPS JSON; base path from environment (ARCH-01 §3 single-origin rule) |
| Server Components | Fetch through the same client with an explicit "server" mode (absolute base URL, no cookie forwarding issues) |
| Client Components | Thin wrapper that attaches credentials (`credentials: 'include'`), adds the correlation ID, and parses the uniform error contract |
| Errors | Every call resolves to a typed success or a normalised error `{ code, message, details? }`; components render `details` field errors without re-parsing |
| Loading/empty states | Standard pattern per list view: loading skeleton → results → explicit empty state (FR-SE-06) |
| Caching | Public search pages may use short revalidation; **anything affecting inventory is always fetched live at action time** — the client never decides availability (FR-AV-06, NFR-DC-10) |
| Retries | Only for idempotent GETs; mutations are never blindly retried (booking/payment go through server-side idempotency instead) |
| Types | Response types shared/duplicated per feature; the API contract is versioned informally in this document set |

## 7. Authentication handling

| Aspect | Approach |
|---|---|
| Credential transport | Form POST over HTTPS to the auth module; never stored in JS-accessible storage |
| Session | **httpOnly, Secure, SameSite=Lax cookie** issued by the API; invisible to JavaScript (XSS-resistant, ADR-003) |
| Session visibility | The frontend learns *who am I and what role* from a session-context call made by Server Components on layout render |
| Login state updates | Navigation/refresh re-reads the layout — no client-side auth cache to invalidate |
| Logout | Calls the API (server-side invalidation, AUTH-04), then redirects |
| Expiry | API rejects with a typed "session expired" code → middleware redirects to login preserving the return path (AC-AU-09) |
| Role changes | Reflected on next request — no client state to patch (REQ-02 §7) |

## 8. Forms and validation

1. **Server is authoritative.** Client validation is UX sugar only (NFR-SEC-06).
2. Field schemas are shared per feature so client hints and server rules cannot drift apart.
3. On validation failure the form keeps every entered value and renders field-level errors (NFR-ERR-06, AC-BK-04).
4. Destructive actions (cancel booking, deactivate user) require an explicit confirm dialog stating the consequence.
5. Payment initiation disables the submit button after first click to prevent duplicate sessions (belt-and-braces beside server idempotency, FR-BK-09).

## 9. Print and ticket presentation

- The ticket view is a dedicated printable layout: screen chrome hidden via print CSS, A4-friendly, legible in greyscale (AC-TK-03).
- PDF download and QR/barcode are **Phase 2** (FR-TK-05/06) — the architecture keeps ticket rendering in one component so a PDF renderer can be added without touching booking logic.

## 10. Responsive and accessibility baseline

- Breakpoint target: functional down to 360 px (NFR-CMP-01) — the booking flow is the constraint, not the dashboard.
- Keyboard-navigable booking flow; visible focus; labelled inputs; live-region announcements for form errors (NFR-CMP-02).
- Dates displayed in Asia/Dhaka, currency as BDT with locale formatting (NFR-CMP-03/04).

---

*End of ARCH-03. Next: `payment-architecture.md`.*
