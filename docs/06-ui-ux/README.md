# UI/UX Documentation — Railway Booking System

| Field | Value |
|---|---|
| Document ID | UIUX-00 |
| Version | 0.1 |
| Status | Placeholder — reserved directory |
| Date | 2026-12-13 |
| Prerequisite | [REQ-01…REQ-07](../01-requirements/) · [ARCH-03 — Frontend Architecture](../03-architecture/frontend-architecture.md) |

> **This directory is intentionally empty of content.** The UI/UX phase has not run yet, and this scaffolding step must not invent design decisions (no wireframes, no design tokens, no component inventory) — those belong to a dedicated UI/UX prompt after the documentation set is approved.

## What will live here (planned, not designed)

| Expected artifact | Feeds |
|---|---|
| Information architecture / page inventory | route groups in `frontend/src/app/` |
| Wireframes per role (public, passenger, operator, admin) | `frontend/src/features/*` |
| Design system / tokens (colors, typography, spacing) | `frontend/src/app/globals.css`, shadcn theme |
| Component inventory & states (loading, empty, error) | `frontend/src/components/{ui,shared,layout}` |
| Accessibility requirements | NFR-A11Y items in REQ-04 |

## Rules when this phase runs

1. Do **not** overwrite `01-requirements/` … `05-api/` — UI/UX derives from them, never the reverse.
2. Every screen must map to an approved use case (REQ-06) or be flagged as new scope.
3. Role gating shown in the UI is convenience only; enforcement stays server-side (REQ-02 §7).
4. Tag decisions `[CONFIRMED]` / `[ASSUMPTION]` / `[OPEN QUESTION]` like every other doc set.
