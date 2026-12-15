# Design System — Railway Booking System

| Field | Value |
|---|---|
| Document ID | UIUX-07 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-15 |
| Sources | [UIUX-01](./design-overview.md) (principles, formatting rules) · [NFR-CMP-01…07](../01-requirements/non-functional-requirements.md) · scaffold reality: `frontend/app/app/globals.css` (Tailwind v4 `@theme`, neutral oklch tokens, `--radius: 0.625rem`), `components/theme-provider.tsx` (next-themes, `attribute="class"`, `defaultTheme="system"`, Cmd/Ctrl+D hotkey) |
| Companions | [UIUX-06 components](./component-inventory.md) · [UIUX-09 responsive](./responsive-design.md) |

> **Boundary:** tokens and usage rules only — no component code. **This document codifies what already exists in `globals.css`; it does not restyle it.** Deviations require amending this file first.

---

## 1. Foundations

| Concern | Decision | Source |
|---|---|---|
| Color space | **oklch** CSS custom properties (shadcn `base-nova` default) | scaffold |
| Base palette | **neutral** (achromatic) — status color is semantic, not decorative | `components.json` `baseColor: neutral` |
| Radius | `--radius: 0.625rem` (10 px) → `sm 6px · md 8px · lg 10px · xl 14px` via multipliers | `globals.css` |
| Font | `--font-sans` (Next `next/font` family wired in root layout) + `--font-heading` alias → same stack | `globals.css` `@theme` |
| Icons | **lucide-react** only (shadcn `iconLibrary: lucide`) | `components.json` |
| Animation | `tw-animate-css` for enter/exit; **no parallax, no infinite decorative motion** (reduced-motion respected by primitives) | scaffold |
| Theming | next-themes: `class` attribute, **system default**, `disableTransitionOnChange`, hotkey Cmd/Ctrl+D | `theme-provider.tsx` |

### 1.1 Semantic color tokens (as defined today)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--background` / `--foreground` | `oklch(1 0 0)` / `oklch(0.145 0 0)` | `oklch(0.145 0 0)` / `oklch(0.985 0 0)` | Page canvas / body text |
| `--card` (+fg) | white / near-black | `0.205` / `0.985` | Cards, ticket, dialogs |
| `--primary` (+fg) | `oklch(0.205 0 0)` / `0.985` | `oklch(0.922 0 0)` / `0.205` | Primary actions (Pay, Search, Save) |
| `--secondary`, `--muted`, `--accent` (+fg) | `0.97` grayscale | `0.269` grayscale | Secondary buttons, table zebra-free hover, chips |
| `--muted-foreground` | `0.556` | `0.708` | Labels, helper text, metadata |
| `--destructive` (+fg) | `oklch(0.577 0.245 27.3)` | `oklch(0.704 0.191 22.2)` | Errors, destructive confirm — **never** for status badges alone |
| `--border` / `--input` / `--ring` | `0.922` / `0.922` / `0.708` | `white/10%` / `white/15%` / `0.556` | Dividers, fields, focus |
| `--sidebar*` | `0.985` family | `0.205` family (+ blue-ish `sidebar-primary` dark) | Operator/Admin shells |

**Rule:** components consume **semantic tokens only** (`bg-primary`, `text-muted-foreground`, `border-border`) — raw oklch values never appear in component code.

### 1.2 Semantic additions (define before build) **[ASSUMPTION]**

Status needs colour **plus text** (WCAG 1.4.1) — extend tokens, don't inline hues:

| Token | Purpose | Values |
|---|---|---|
| `--success` (+fg) | `confirmed`, `validated`, `completed` refunds/tickets | green family, AA-checked against card bg in both themes |
| `--warning` (+fg) | `pending_payment`, `pending_reported`, `session_active` | amber family |
| `--info` (+fg) | `refund_pending`, `processing`, `departed` | blue family |
| `--destructive` (existing) | `failed`, `cancelled_no_refund`, mismatches | as defined |

Contrast gate: every foreground/background pair ≥ **4.5:1** (body) / **3:1** (large text, icons) in **both** themes — verified with a contrast checker at build time (NFR-CMP-02).

---

## 2. Typography

| Role | Scale | Weight | Use |
|---|---|---|---|
| Page title (h1) | `text-2xl` (24 px) mobile → `text-3xl` (30 px) ≥ md | 600–700 | One per page |
| Section (h2) | `text-lg` (18) → `text-xl` (20) | 600 | Card/section headers |
| Body | `text-sm` (14) → `text-base` (16) | 400 | Default copy; **16 px on inputs ≥16 px to prevent iOS zoom** |
| Small/meta | `text-xs` (12) | 400–500 | Timestamps, helpers, table meta |
| Numeric/refs | `font-mono` for `RB-…`, `PY-…`, `RF-…`, train numbers in tables | 500 | Copyability, glyph disambiguation |

Rules: sentence case everywhere (no ALL-CAPS sentences; badges may be short labels), max line length ~70ch for prose, headings never rely on colour, tabular figures for money/count columns (`tabular-nums`).

---

## 3. Spacing, density, layout

| Concern | Rule |
|---|---|
| Scale | Tailwind default 4 px scale (`p-1…p-8`); section rhythm `py-6` mobile → `py-8/10` desktop |
| Page gutter | `px-4` mobile → `px-6` ≥ md (see UIUX-09) |
| Content widths | Prose/forms `max-w-xl`; lists/funnel `max-w-3xl`; admin detail `max-w-5xl`; full-bleed tables only inside shell main |
| Card padding | `p-4` mobile → `p-6` desktop |
| Table density | Row height ~44 px (touch target); header `text-xs text-muted-foreground` |
| Grid | Flex/grid with `gap-4` default; no 12-column ceremony — shadcn defaults |
| Elevation | Borders first (`border`), shadows only for overlays/popovers (`shadow-md`); **no card soup** (flat, bordered sections) |

---

## 4. Layout conventions

1. **Shells** per UIUX-01 §2.1: public header / passenger header / role sidebar — one `AppShell` composition, role chosen server-side.
2. **Main landmark** `<main id="main">` + skip-to-content link (a11y baseline).
3. **Sticky elements**: P-02 compact search bar; P-03/P-07/P-08 mobile action bar (bottom, safe-area aware). Max one sticky region at a time.
4. **Funnel pages** drop global nav density (stepper instead) to keep the single primary action visible.
5. **Dialogs vs pages**: confirmations/destructive = dialog; multi-field create/edit = dialog on desktop, **full-screen sheet on mobile** (UIUX-09); detail = its own route (shareable, back-safe).
6. **Z-order**: header/sidebar → content → sticky bar → sheet/dialog → toast (sonner top-right desktop, bottom mobile **[ASSUMPTION]**).

---

## 5. Responsive breakpoints (source of truth = Tailwind defaults)

| Token | Width | Role |
|---|---|---|
| base | 0–639 px | **Design baseline (360 px min — NFR-CMP-01)** |
| `sm` | ≥ 640 | Wide cards, filter sheets → inline |
| `md` | ≥ 768 | Sidebars appear, tables > 2 columns, two-column forms |
| `lg` | ≥ 1024 | Full admin density, sticky rails |
| `xl` | ≥ 1280 | Max-width containers take effect |

Full behaviour matrix: [responsive-design.md](./responsive-design.md).

---

## 6. Status vocabulary → visual tokens (single source)

Badges: **dot + text label**; colour is redundant reinforcement (WCAG 1.4.1). Never icon-only.

| Domain | Value | Label (UI) | Tone token |
|---|---|---|---|
| Booking | `pending_payment` | Pending payment | warning |
| | `confirmed` | Confirmed | success |
| | `expired` | Expired | muted |
| | `cancelled_no_refund` | Cancelled (no refund) | destructive |
| | `cancelled` | Cancelled | destructive-muted **[ASSUMPTION: neutral-red]** |
| | `refund_pending` | Refund pending | info |
| | `refunded` | Refunded | success-muted **[ASSUMPTION: neutral-green]** |
| | `departed` | Departed | muted |
| | `completed` | Completed | success |
| Payment | `initiated` | Initiated | muted |
| | `session_active` | Awaiting payment | warning |
| | `validated` | Paid | success |
| | `failed` | Failed | destructive |
| | `cancelled` | Cancelled at gateway | muted |
| | `pending_reported` | **Awaiting confirmation** (D1) | warning |
| | `expired` | Session expired | muted |
| Refund | `requested` | Requested | muted |
| | `approved` | Approved | info |
| | `processing` | Processing | info |
| | `completed` | Completed | success |
| | `failed` | Failed — retrying/reprocessed | destructive |
| Role | `passenger` / `operator` / `admin` | same lowercase value | neutral chip |

---

## 7. Motion & feedback

| Event | Feedback |
|---|---|
| Button click | Pending label + disabled within one frame (double-submit guard) |
| List refetch | Keep rows, subtle opacity — never blank the list |
| Route change | `loading.tsx` skeleton (no full-page spinner) |
| Success mutation | sonner toast (≤ 4 s) + inline state change |
| Error mutation | Inline `AlertBanner`/field error — **toast alone is never sufficient** |
| Countdown | 1 s tick, no animation; state change at 0 triggers re-read |
| `prefers-reduced-motion` | All non-essential transitions off (tw-animate + primitive support) |

---

## 8. Accessibility baseline (NFR-CMP-02 — WCAG 2.1 AA on booking flows)

- Keyboard: every action reachable; visible `--ring` focus; focus trapped in dialogs, restored on close (primitives guarantee).
- Targets: ≥ 44 × 44 px primary touch targets; ≥ 40 px list rows.
- Semantics: one `h1`/page, landmark regions, labels tied via `htmlFor`, errors via `aria-describedby` + `aria-invalid`, live regions for async results (`PaymentStatus`, search result counts).
- Colour: never the sole channel (badges), contrast pairs per §1.2 gate.
- Images/icons: decorative `aria-hidden`; meaningful have text alternatives.
- Forms: preserve input on any failure (NFR-ERR-06); errors announced, not just coloured.
- Print: ticket view print CSS (A4, greyscale-legible — AC-TK-03).

---

## 9. Formatting helpers (shared `lib/format` — see UIUX-08 §5)

| Helper | Output | Ref |
|---|---|---|
| `formatMoney(bdt)` | `BDT 1,490.00` (2 dp, separators, never rounded) | NFR-CMP-04 **[ASSUMPTION pending OQ-19]** |
| `formatServiceDate(iso)` | `20 Dec 2026` in Asia/Dhaka | NFR-CMP-03 |
| `formatTime(hhmm)` | `16:30` (24 h) | **[ASSUMPTION]** |
| `formatDuration(min)` | `6h 30m` | FR-SE-02 |
| `formatRelative(iso)` | `2 min ago` for notifications; absolute shown alongside | — |
| `maskEmail` / `maskPhone` | `jo***@e***.com`, `017***4567` | NFR-SEC-14 |

All locale-dependent formatting goes through these helpers — components never call `toLocaleString` ad hoc (single-locale English MVP, OQ-19).

---

## 10. Token change process

Changing `globals.css` tokens, this palette, or badge tone mappings = **amend UIUX-07 first**, then code (docs are contracts). New semantic tokens (§1.2) are a build-time task under this document's authority — no per-component colour invention.

---

*End of UIUX-07. Next: `frontend-routing.md`.*
