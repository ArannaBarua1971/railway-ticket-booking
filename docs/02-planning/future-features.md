# Future Features — Railway Booking System

| Field | Value |
|---|---|
| Document ID | PLAN-03 |
| Version | 0.1 |
| Status | Draft — backlog reference |
| Date | 2026-12-13 |
| Source of truth | `docs/01-requirements/functional-requirements.md` (REQ-03), `non-functional-requirements.md` (REQ-04) |
| Companion | [mvp-features.md](./mvp-features.md) — what ships in v1.0 |

---

## 1. Purpose and rules of this backlog

- Everything here is **already an approved requirement** marked *Phase 2* or *Future* in REQ-03. Nothing new is introduced.
- **Nothing in this document is scheduled work.** Items enter a release only through scope change control (PLAN-01 §7).
- **Entry rule:** no Phase 2 item starts until the MVP exit criteria (REQ-07 §16) are met, unless the stakeholder formally re-prioritises.
- Each item lists its requirement reference, the trigger that makes it worth doing, and its rough size for a single developer.

**Size guide:** **S** ≤ 2 days · **M** 3–5 days · **L** 1–2 weeks · **XL** > 2 weeks.

## 2. Release 1.1 — Phase 2 (immediate next release)

Grouped by theme. Ordering within 1.1 is a recommendation based on value/effort, not a commitment.

### 2.1 Tickets and boarding

| ID | Feature | Refs | Size | Trigger to build | Depends on |
|---|---|---|---|---|---|
| F-01 | Downloadable PDF ticket | FR-TK-05 | S | Passenger demand for offline tickets | v1.0 ticket view |
| F-02 | QR/barcode on ticket | FR-TK-06 | M | Any boarding-validation process agreed | F-01 |
| F-03 | Ticket delivery via SMS/wallet pass | FR-TK-07 | M | Notification channel chosen (OQ-16) | CF-02 in MVP |

### 2.2 Booking flexibility

| ID | Feature | Refs | Size | Trigger | Depends on |
|---|---|---|---|---|---|
| F-04 | Partial (per-passenger) cancellation | FR-CN-10, **OQ-21** | M | Support volume for group bookings | Cancellation engine |
| F-05 | Traveller name correction before departure | FR-PI-07, **OQ-13** | M | Support tickets for name errors | Immutable-ticket rule relaxed |
| F-06 | Saved frequent travellers | FR-PM-05 | S | Repeat-booking friction observed | Profiles |
| F-07 | Round-trip / multi-segment booking | FR-BK-13 | L | Customer demand for return journeys | Search + booking engine |
| F-08 | Payment retry entry point from booking page | FR-PY-13 | S | Expired-booking complaints | v1.0 payment flow |

### 2.3 Search and inventory UX

| ID | Feature | Refs | Size | Trigger | Depends on |
|---|---|---|---|---|---|
| F-09 | Interactive seat-map selection | FR-AV-08, **OQ-12** | L | Decision that seats must be chosen visually | Coach layout config (FR-TR-06) |
| F-10 | Coach/seat layout configuration | FR-TR-06 | M | Required by F-09 | — |
| F-11 | Station name autocomplete | FR-ST-06 | S | Search UX improvement | Search |
| F-12 | Search filters + return-journey search | FR-SE-08 | M | Result-set growth | Search |
| F-13 | Availability search result cache | NFR-PERF-08 | M | Measured search latency misses target | Performance test data |

### 2.4 Operations and administration

| ID | Feature | Refs | Size | Trigger | Depends on |
|---|---|---|---|---|---|
| F-14 | Fully automatic refund execution | FR-RF-08, **OQ-10** | M | Refund volume too high for manual processing | Manual path proven in MVP |
| F-15 | Booking list CSV export | FR-BH-06 | S | Finance/reporting requests | History |
| F-16 | Dashboard charts and trends | FR-DB-06 | M | Management reporting needs | Dashboard KPIs |
| F-17 | Seasonal/exception calendars (special trains, cancellations) | FR-SC-09 | M | Holiday operations begin | Schedules |
| F-18 | Per-operator performance views | FR-OM-06 | M | OQ-02 = Option A (scoped operators) | Operator scoping |
| F-19 | Audit-log viewer for Admin | FR-AD-10 *(assumption)* | S | Compliance/security review | Audit logging (SH-09) |

### 2.5 Accounts and security

| ID | Feature | Refs | Size | Trigger | Depends on |
|---|---|---|---|---|---|
| F-20 | Password self-reset via email | FR-AU-08 | S | Support tickets for lost passwords | Email provider (OQ-16) |
| F-21 | Account lockout after failed logins | FR-AU-09, NFR-SEC-08 | S | Brute-force monitoring shows attempts | Auth |
| F-22 | MFA for Operator/Admin | FR-AU-10 | M | Security review or compliance requirement | Auth |

### 2.6 Notifications

| ID | Feature | Refs | Size | Trigger | Depends on |
|---|---|---|---|---|---|
| F-23 | Expiry-reminder before a pending booking lapses | FR-NT-03 | S | Abandoned-booking rate high | Notifications channel |
| F-24 | Email/SMS notifications for confirm/cancel/refund | FR-NT-02, **OQ-16** | M | Provider selected (may land in MVP as CF-02) | Provider account |

## 3. Release 2.0 and beyond — Future

| ID | Feature | Refs | Size | Trigger to consider |
|---|---|---|---|---|
| F-25 | Waiting list / RAC | FR-AV-09 | L | Frequent sell-outs reported |
| F-26 | Seat quotas (ladies/senior/PWD) | FR-AV-09 | L | Regulatory or policy requirement |
| F-27 | Dynamic/surge pricing | FR-SC-10 | XL | Revenue-management strategy agreed (**OQ-06** model must support it) |
| F-28 | Multi-language UI (Bangla) | **OQ-19** | L | Market need; requires translation + font/RTL review |
| F-29 | Native mobile apps | REQ-01 C1 | XL | Web traffic + offline-ticket demand |
| F-30 | Identity (NID/passport) verification | FR-PM-06, FR-PI-08, **OQ-08** | L | Legal requirement confirmed |
| F-31 | Passenger data export/deletion (data-subject rights) | NFR-CMP-06, **OQ-23** | M | Legal guidance received |
| F-32 | Multi-operator tenancy (disjoint fleets) | FR-TR-07, **OQ-02** | XL | Second operating company onboarded |
| F-33 | Operator self-service onboarding | FR-OM-07 | L | Multi-operator model live |
| F-34 | Live train tracking / platform information | REQ-01 §4.2 | XL | External data source secured |
| F-35 | Loyalty / rewards program | REQ-01 §4.2 | XL | Retention strategy |
| F-36 | Corporate/bulk booking accounts | REQ-01 §4.2 | L | B2B demand |
| F-37 | Travel insurance / add-ons | REQ-01 §4.2 | L | Partner agreement |
| F-38 | Advanced analytics and custom reports | FR-DB-07 | L | Management reporting outgrows dashboard |
| F-39 | Scheduled report delivery | FR-DB-07 | M | Finance workflow defined |
| F-40 | Multi-city/through-journey search | FR-SE-09 | L | Route network requires it |
| F-41 | Wallet credit / instant refund alternative | FR-RF-09 | M | Refund speed becomes a differentiator |
| F-42 | Additional payment methods | FR-PY-14 | M | Gateway/alternative provider selected |
| F-43 | Marketing notifications (opt-in) | FR-NT-04 | M | Consent/opt-in process defined |

## 4. Items that will never be built unless requirements change

Recorded so the backlog stays honest (these were excluded in REQ-01 §4.2 or conflict with constraints):

| Item | Why excluded |
|---|---|
| Any card-data handling | SSLCommerz hosted page only — constraint C2, FR-PY-07 |
| Offline/counter ticketing terminals | Not in requirements |
| Multi-currency at v1.0 | **OQ-19** pending; BDT only assumed |
| Event sourcing / multi-region / microservices split | Constraint C4 — avoid unnecessary enterprise features |

## 5. How to promote an item into development

1. Stakeholder requests the change.
2. Impact assessed against the current milestone plan and risk register (PLAN-05, PLAN-06).
3. Requirements updated first (REQ-03 priority changed), then this backlog updated, then the roadmap re-baselined.
4. Approval recorded; only then does the item get a milestone slot.

---

*End of PLAN-03. Next: `development-roadmap.md`.*
