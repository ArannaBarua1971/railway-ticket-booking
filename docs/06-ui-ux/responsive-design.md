# Responsive Design — Railway Booking System

| Field | Value |
|---|---|
| Document ID | UIUX-09 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-15 |
| Sources | [NFR-CMP-01…04, NFR-PERF-03](../01-requirements/non-functional-requirements.md) · [UIUX-01](./design-overview.md) (D7, shells) · [UIUX-05](./page-specifications.md) (per-page layouts) · [UIUX-07](./design-system.md) (breakpoint tokens) · [ARCH-03 §10](../03-architecture/frontend-architecture.md) |
| Companions | [UIUX-06 components](./component-inventory.md) · [UIUX-08 routing](./frontend-routing.md) |

> **Boundary:** behaviour across viewports — no component code. Governing constraint: **360 px minimum width, last-two-versions browsers (NFR-CMP-01)**; WCAG 2.1 AA on the booking flow at every width (NFR-CMP-02).

---

## 1. Principles

1. **Mobile-first funnel** (D7): the booking path (P-01→P-12) is designed at 360 px first; desktop is the enhancement. Dashboards degrade gracefully rather than shrink.
2. **One primary action per screen** stays visible without scrolling on mobile (sticky bottom bar where needed).
3. **No horizontal scrolling** anywhere at ≥ 360 px — tables restructure, they don't overflow.
4. **Content priority over density**: on narrow viewports metadata collapses below the primary fact (train/time before train number; fare before counters).
5. **Touch ergonomics**: primary targets ≥ 44 × 44 px; list rows ≥ 40 px; spacing prevents mis-taps on destructive actions (cancel sits away from "view").

---

## 2. Breakpoints (Tailwind defaults; UIUX-07 §5)

| Token | Range | Typical role |
|---|---|---|
| base | 0–639 px | Phones (design baseline **360 px**); single column, card lists, sheets |
| `sm` | 640–767 | Large phones: wider cards, inline filters begin |
| `md` | 768–1023 | Tablets: sidebars appear, tables multi-column, two-column forms |
| `lg` | 1024–1279 | Laptops: full admin density, sticky detail rails |
| `xl` | ≥ 1280 | Desktop: max-width containers engage (`max-w-3xl/5xl`), generous gutters |

No custom breakpoints — Tailwind defaults only (consistency, shadcn compatibility).

---

## 3. Shell behaviour by viewport

| Shell | 360–639 | 640–767 | ≥ 768 |
|---|---|---|---|
| **Public header** | Hamburger/sheet menu: Search · My bookings · Bell · Login/user | same as base, wider padding | inline nav links |
| **Passenger header** | compact: logo, bell, user avatar menu | + inline "My bookings" | full inline nav |
| **Funnel (P-07…09)** | stepper compressed to dots + current label; summary + CTA in **sticky bottom bar** (`env(safe-area-inset-bottom)`) | bar inline-visible | stepper full labels; summary side rail (`lg`) |
| **Operator/Admin sidebar** | off-canvas **sheet** opened from header icon; scrim; focus-trap | same | persistent sidebar (`RoleSidebar`, collapsible to icons) |
| **Footer** | stacked single column | 2 columns | multi-column |

Sticky rule: **max one sticky element visible at a time** (header OR action bar — header becomes static when an action bar is present, on funnel pages) **[ASSUMPTION]**.

---

## 4. Per-page responsive matrix

Legend: **C** = card/list layout · **T** = table · **S** = sheet/dialog full-screen · **R** = rail/side panel · **—** = no change.

| Page | base (360–639) | `sm` | `md`+ |
|---|---|---|---|
| P-01 Home | Hero + search stacked, full-width fields | wider card | centred `max-w-2xl`, route strip horizontal scroll |
| P-02 Search results | `TrainCard` list (C), compact sticky search, date arrows below | + sort inline | `max-w-3xl`, sort right-aligned |
| P-03 Train details | class rows stacked (C), qty stepper + Continue in sticky bar | table-ish rows | `AvailabilityTable` columns (T) |
| P-05/06 Auth | full-bleed card, 16 px inputs | centred `max-w-sm` | — |
| P-07 Travellers | rows stacked with labels above, summary in bottom bar | 2-col traveller grid | summary rail (R) |
| P-08 Checkout | sections stacked, countdown beside ref, Pay full-width | — | price breakdown 2-col |
| P-09/10 Result | icon+headline centred, CTAs stacked full-width | — | inline CTAs |
| P-11 My bookings | **card list** (C): ref+badge top, route/date/total below | rows begin | `DataTable` (T) |
| P-12 Ticket | ticket stacked, print button in action row | — | ticket card `max-w-2xl`, actions right |
| P-13/14 | single column forms/lists | — | `max-w-xl` |
| P-15 Dashboard | KPI `StatStrip` 2-col grid, departures as cards (C) | 3–4 col KPIs | full strip + table rows |
| P-16/17/18 (operator) | cards (C) + filter sheet (S) | filter bar collapses in | `DataTable` (T) + inline filters |
| P-20 Admin dashboard | KPI 2-col, queue cards stacked, recent as cards | 3-col | full-width tables, queues 2-col grid |
| P-21…P-28 (admin lists) | **card list** (C) + filter sheet (S); detail full-page | filter bar inline | `DataTable` (T), filter bar always visible |
| Dialogs/forms (P-24…29) | **full-screen sheet** (S) | bottom sheet ≥ 60 vh | centred dialog `max-w-lg` |
| Detail panels | full page route (never a squeezed drawer at base) | — | optional `lg` side rail for reference data **[ASSUMPTION]** |
| P-29 Settings | stacked form cards, tier rows stacked | 2-col numbers | grid |
| P-30/31 | *(GATED — same pattern as P-21 when built)* | | |

**Data table rule:** below `md`, every `DataTable` renders as its configured **card list** (same columns as labels) — one component, two presentations (UIUX-06). Column sets are chosen so card mode shows ≤ 4 primary facts.

---

## 5. Component-level rules

| Component | Rule |
|---|---|
| `DataTable` | ≥ `md`: table · < `md`: card list · no horizontal scroll ever; long refs wrap with `break-all` in mono |
| `FilterBar` | ≥ `md`: inline controls · < `md`: "Filters" button → sheet (S); active-filter count badge persists |
| Dialogs | < `md`: full-screen sheet with fixed header (title + close) and footer (actions) · ≥ `md`: centred `alert-dialog` |
| `SearchForm` | Fields stack vertically < `sm`; origin/destination swap button ≥ 32 px hit area |
| `QuantityStepper` | − / + buttons 44 px; numeric value read-only |
| `BookingSummary` | Collapsible (details/summary pattern) < `md` on P-07; expanded by default on P-08 |
| `StatusBadge` | Never truncates — label text wins; wraps with row if needed |
| `StatStrip` | 2-col grid base → 4/5-col ≥ `md`; revenue figure never abbreviates (full `BDT n,nnn.00`) |
| `OccupancyBar` | Bar + numbers stack < `sm`; inline ≥ `md` |
| `CountdownBadge` | Fixed width (`tabular-nums`) to avoid layout jump |
| Nav (`RoleSidebar`) | Sheet < `md` with scrim + focus trap + Esc close; persistent ≥ `md` |
| Ticket (P-12) | Screen: card · Print: A4, chrome hidden, greyscale-legible (AC-TK-03) — independent of viewport |

---

## 6. Input & ergonomics specifics

| Concern | Rule | Ref |
|---|---|---|
| iOS zoom | All text inputs ≥ **16 px** font-size | UX standard |
| Keyboard types | `type="tel"` phone, `type="email"` email, `inputMode="decimal"` for money-adjacent admin fields | — |
| Safe areas | Sticky bars use `env(safe-area-inset-bottom/right)` padding | notch devices |
| Focus visibility | Focus ring survives sheet/dialog transitions; scroll-into-view for first invalid field | NFR-CMP-02 |
| Zoom | Page usable at **200 % browser zoom** without loss (reflow, no fixed-width traps) | WCAG 1.4.4/1.4.10 |
| Orientation | Portrait AND landscape usable at 360 px height-minimum contexts; sticky bars don't cover focused inputs (scroll-margin) | — |
| Reduced motion | `prefers-reduced-motion` kills non-essential transitions | UIUX-07 §7 |

---

## 7. Print

| Item | Behaviour |
|---|---|
| P-12 ticket | `@media print`: hide header/sidebar/buttons/footer/watermark-adjacent chrome; ticket block full-width A4; status + refs legible in greyscale; page margins 12 mm **[ASSUMPTION]** |
| Other pages | Printing allowed but not optimised (no print buttons offered) |

---

## 8. Performance on small devices (NFR-PERF-03)

- Public pages: server-rendered, no client chart/map/seat-map JS (MVP scope), fonts self-hosted via `next/font`.
- Skeletons are lightweight divs; no image assets required for empty states beyond inline SVG icons (lucide).
- Target: usable interaction ≤ 3 s on 4G at 360 px — verify with Lighthouse mobile on P-01/P-02/P-05 at build.

---

## 9. Verification checklist (per page before sign-off)

1. **360 × 640**: no horizontal scroll, primary action visible/reachable, all targets ≥ 44 px, badges untruncated.
2. **390 × 844** (common phone): sanity.
3. **768 × 1024**: sidebar/sheet transition correct; tables restructure, not squish.
4. **1280 × 800**: max-widths engage; dashboards use full density.
5. **200 % zoom** at 360: reflow OK, no content loss.
6. **Keyboard-only** pass at base width (sheets/dialogs: trap + Esc + focus restore).
7. **Light/dark** at every step (token pairs hold contrast — UIUX-07 §1.2).
8. **Print** P-12 → greyscale A4 legible.

Record results against page IDs P-01…P-31 in the UI/UX review checklist; failures amend the page spec first (specs are contracts).

---

*End of UIUX-09. Phase index: `README.md`.*
