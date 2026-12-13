# Risk Analysis — Railway Booking System

| Field | Value |
|---|---|
| Document ID | PLAN-06 |
| Version | 0.1 |
| Status | Draft — reviewed at each milestone |
| Date | 2026-12-13 |
| Source of truth | REQ-01…REQ-07 · mitigations mapped to [milestones.md](./milestones.md) |

---

## 1. Method

**Score = Likelihood × Impact**, each rated 1 (Low) / 2 (Medium) / 3 (High) → range 1–9.

| Score | Rating | Response required |
|---|---|---|
| 7–9 | **Critical** | Active mitigation with a named milestone; reviewed weekly |
| 4–6 | **High** | Mitigation planned and tracked; reviewed at each milestone |
| 1–3 | **Moderate** | Monitor; contingency documented |

**Response types:** *Avoid* (remove the cause) · *Mitigate* (reduce likelihood/impact) · *Transfer* (external party bears it) · *Accept* (documented, with contingency).

Every risk has: **preventive mitigation** (what we do now) and **contingency** (what we do if it happens anyway).

---

## 2. Risk register

### R-01 — Unresolved requirements block design *(Critical)*

| Field | Content |
|---|---|
| Category | Requirements / schedule |
| Description | 24 open questions (REQ-05 §4) remain unanswered. Six block MVP design (OQ-01, 02, 04, 07, 09, 10). Slip in answers slips every downstream milestone day-for-day. |
| Likelihood × Impact | 3 × 3 = **9** |
| Preventive | Decision gate **G0 in M0** (PLAN-01 §6); stakeholder walks the checklist in week 1; critical-path questions prioritised; work proceeds on documented assumptions if a non-critical answer is late |
| Contingency | Build the affected module against the REQ-05 §3 assumption and budget rework (≈ 1–4 days per late answer); escalate to a same-week decision call |
| Early warning | Checklist not returned by end of week 1 |
| Owner | Stakeholder (answers) / PM (tracking) |
| Residual | Low once G0–G4 clear |

### R-02 — Double booking / overselling *(Critical)*

| Field | Content |
|---|---|
| Category | Double booking |
| Description | Two buyers obtain the same seat, or availability goes negative. Directly violates OBJ-3 and destroys trust; hardest defect to detect late. |
| Likelihood × Impact | 2 × 3 = **6** (High) |
| Preventive | Availability model **design-reviewed before coding** (M3 task 3.1, M4 task 4.1, gate QG-3); capacity check and decrement as **one atomic action** (DB-02, NFR-DC-01); time-bounded holds with deterministic release (DB-03); no in-process locks (NFR-SCA-02) since the API must scale horizontally; automated concurrency suite (task 4.7) run on every merge |
| Contingency | If any inconsistency is found: freeze booking feature, add compensating reconciliation report, fix and re-run the full concurrency suite before release; manual seat audit of affected schedule |
| Early warning | Concurrency test flakes; availability queries showing negative or impossible values |
| Owner | Developer |
| Residual | Medium → Low after AC-AV-02 passes at agreed load (QG-5) |

### R-03 — Database consistency failures *(Critical)*

| Field | Content |
|---|---|
| Category | Data consistency |
| Description | MongoDB document operations are atomic per document only. Cross-document flows (booking + seat count + payment + refund) risk torn states: seats released without a cancellation record, confirmations without payments, lost updates on schedule edits. |
| Likelihood × Impact | 2 × 3 = **6** (High) |
| Preventive | Single explicit booking state machine with only legal transitions (REQ-05 §6, NFR-DC-02); all invariants expressed as acceptance tests (AC-NFR-10); design review of the inventory model in M3/M4; optimistic concurrency on schedule/fares edits (NFR-DC-09); append-only financial records (NFR-DC-08); nightly reconciliation check |
| Contingency | Reconciliation report identifies mismatches → manual correction with audit trail; if systemic, roll back the offending release and repair from the payment log |
| Early warning | Reconciliation mismatches; orphaned pending bookings older than the payment window |
| Owner | Developer |
| Residual | Low after AC-NFR-10 holds for a full test cycle (QG-6) |

### R-04 — Unauthorized access / IDOR *(Critical)*

| Field | Content |
|---|---|
| Category | Security |
| Description | A passenger reads another passenger's booking/traveller PII, or a non-admin reaches staff functions — through UI-only checks or a forgotten ownership test. |
| Likelihood × Impact | 2 × 3 = **6** (High) |
| Preventive | Server-side role **and** ownership checks on every protected route (FR-AU-04/05); IDOR test suite built in M1 (task 1.5) and extended with every new endpoint; permission matrix from REQ-02 implemented once, centrally; security review gate **QG-2**; audit logging of privileged actions (SH-09) |
| Contingency | Immediately revoke affected credentials, patch the check, add a regression test, notify affected users if PII was exposed (per OQ-23 guidance) |
| Early warning | Test coverage gaps on new endpoints; any access-control finding in review |
| Owner | Developer |
| Residual | Low |

### R-05 — Schedule changes after tickets are sold *(High)*

| Field | Content |
|---|---|
| Category | Schedule changes |
| Description | An Operator edits or pauses a schedule and unknowingly invalidates already-sold tickets, changes times passengers relied on, or orphans bookings — the classic "edit the past" error. |
| Likelihood × Impact | 2 × 2 = **4** (High) |
| Preventive | Edit rules restrict changes to **future instances** (FR-SC-03); referenced records can only be deactivated, never deleted (FR-TR-04, FR-ST-03); pause stops **new** bookings only (FR-SC-04); past tickets immutable (NFR-DC-08); explicit confirmation prompt for edits affecting sold dates; audit log of schedule changes |
| Contingency | Revert the change from audit history; contact affected passengers through support process (manual at MVP volume) |
| Early warning | Support contacts about changed times; audit entries showing edits to sold dates |
| Owner | Developer (rules) / Admin (process) |
| Residual | Low |

### R-06 — Ticket cancellation and refund errors *(High)*

| Field | Content |
|---|---|
| Category | Ticket cancellations |
| Description | Seats released twice or not at all; refund amount wrong (too high, negative, duplicated); cancellation allowed after departure; a cancelled ticket still accepted as valid. |
| Likelihood × Impact | 2 × 3 = **6** (High) |
| Preventive | Cancellation is a single guarded state transition (REQ-05 §6); refund = paid − policy fee, hard-capped at amount paid (FR-RF-05, AC-CN-02); double-cancel is a no-op (AC-CN-07); eligibility checks for deadline and departure (FR-CN-05); cancellation policy values confirmed at **G3** (OQ-09a) before M6; test matrix for edge cases (task 6.9) |
| Contingency | Refund queue keeps failed/incorrect refunds visible until manually corrected (FR-RF-07); seat audit for the affected schedule |
| Early warning | Duplicate refund records; failed refund spikes; reconciliation mismatch on cancelled bookings |
| Owner | Developer |
| Residual | Low after AC-CN-01…09 pass |

### R-07 — Third-party payment integration failure *(High)*

| Field | Content |
|---|---|
| Category | Payment / third-party |
| Description | Gateway downtime, IPN never arriving or arriving late/out of order, verification API failing, refund API not enabled for the merchant, API behaviour differing between sandbox and production, or certificate/URL misconfiguration at go-live. |
| Likelihood × Impact | 2 × 3 = **6 (High)** |
| Preventive | IPN is authoritative but **always re-verified server-side** (FR-PY-04); every callback idempotent (FR-PY-05); explicit handling of all four outcomes incl. *pending* (FR-PY-08…10); bounded timeouts and retries (NFR-ERR-07, NFR-REL-01); gateway isolated behind one module (NFR-MNT-09); sandbox certification gate **QG-4** covering success/fail/cancel/pending/duplicate/delayed/wrong-amount; refund capability of the merchant account confirmed at **G4** (OQ-10) |
| Contingency | Feature-flag payments off: app continues read-only on search/history/tickets (NFR-AVA-03); bookings stay pending and are reconciled manually from the gateway dashboard when service returns; rollback release if production behaves unlike sandbox |
| Early warning | Callback latency beyond 5 s; rising pending-booking count; verification error rate above baseline |
| Owner | Developer |
| Residual | Medium (external dependency cannot be eliminated) — monitored during hypercare |

### R-08 — Late payment after booking expiry *(High)*

| Field | Content |
|---|---|
| Category | Payment edge case |
| Description | A payment succeeds after the payment window closed and seats were released → customer charged without a seat. Rare but a guaranteed complaint and refund. |
| Likelihood × Impact | 2 × 2 = **4** (High) |
| Preventive | Decision captured at **G4**: the OQ-10 late-payment rule (auto-reject/refund, re-confirm, or manual exception) is implemented explicitly in M5 (AC-PY-11) rather than left to chance; expiry job never releases a booking that has been confirmed (DB-05) |
| Contingency | Payment exceptions queue (FR-DB-04) surfaces unmatched successes for manual resolution within one business day |
| Early warning | Successful transactions whose order references are already expired |
| Owner | Developer |
| Residual | Low once the rule is implemented |

### R-09 — Single-developer capacity risk *(High)*

| Field | Content |
|---|---|
| Category | Resource / schedule |
| Description | One developer means no parallelisation, no review pairing, and a hard stop on progress through illness, burnout, or a competing production issue. The 16-week plan has ≈ 1 week of total float. |
| Likelihood × Impact | 2 × 3 = **6** (High) |
| Preventive | Realistic sizing (80 days) with float concentrated in M8; milestones small enough to resume mid-stream; automated tests as documentation; no unapproved scope additions (PLAN-01 §7); buffer spent deliberately on the highest-risk milestone (M4) |
| Contingency | Descope from the **Could Have** list first (PLAN-02 §4), then **Should Have** with written approval; extend the release date rather than cut M8 hardening — quality gates QG-5…QG-8 are not skippable |
| Early warning | Milestone exit criteria slipping by more than 2 days; tests not being written alongside features |
| Owner | PM / Developer |
| Residual | Medium — accepted as a structural constraint (L-01) |

### R-10 — Scope creep *(High)*

| Field | Content |
|---|---|
| Category | Scope |
| Description | Mid-build requests ("just add seat maps", "also do buses") that conflict with the approved requirements and consume the schedule silently. |
| Likelihood × Impact | 3 × 2 = **6** (High) |
| Preventive | Requirements are the contract (PLAN-01 §9); change control (PLAN-01 §7) logs, assesses, and requires approval; conditional features pre-scoped with day estimates (PLAN-02 §5) so nothing is absorbed informally; MVP/Phase 2 boundary documented in PLAN-03 |
| Contingency | Approved change consumes M8 buffer first, then moves the release date; rejected change goes to the Phase 2 backlog |
| Early warning | Work items that cannot be traced to a REQ ID |
| Owner | PM |
| Residual | Low |

### R-11 — Missing external credentials or environment *(Moderate)*

| Field | Content |
|---|---|
| Category | Dependency |
| Description | SSLCommerz sandbox/production credentials, IPN URL registration, email/SMS provider, domain, or staging environment not ready when needed. |
| Likelihood × Impact | 2 × 2 = **4** (High) |
| Preventive | Credential needs listed at **M0** (task 0.5) with a named owner; production credentials requested at M7 (well before M8); environment provisioned in M1 |
| Contingency | Mock the gateway behind the isolated payment module (NFR-MNT-09) so M5 development can proceed; re-schedule the sandbox certification gate |
| Early warning | No credential confirmation by end of M2 |
| Owner | PM |
| Residual | Low |

### R-12 — Performance misses targets *(Moderate)*

| Field | Content |
|---|---|
| Category | Performance |
| Description | Search or availability queries slow down as data grows; dashboard aggregations block the API; targets in REQ-04 unmet at UAT. |
| Likelihood × Impact | 2 × 2 = **4** (High) |
| Preventive | Indexing on hot paths from M3 (NFR-PERF-07); query-plan review as a completion criterion; dashboard queries bounded and paginated; performance baseline measured in M8 task 8.3 rather than discovered at go-live |
| Contingency | Add short-TTL caching for reads that may be stale, never for booking validation (NFR-DC-10); paginate; defer dashboard charts (CH-04) |
| Early warning | p95 search time trending above 1.5 s in staging |
| Owner | Developer |
| Residual | Low |

### R-13 — Data loss or unrecoverable corruption *(Moderate)*

| Field | Content |
|---|---|
| Category | Reliability |
| Description | Failed deployment, botched data migration, or accidental deletion loses bookings or payments. |
| Likelihood × Impact | 1 × 3 = **3** (Moderate) |
| Preventive | Daily backups + point-in-time change capture (NFR-REL-04); reversible migrations (NFR-MNT-10); no hard deletes of financial records (FR-AD/NFR-DC-08); rollback rehearsal in M8 task 8.8 |
| Contingency | Restore per RPO ≤ 24 h / RTO ≤ 4 h; reconcile restored data against gateway transaction log |
| Early warning | Failed migration logs; restore drill exceeding RTO |
| Owner | Developer |
| Residual | Low after the restore drill passes (AC-NFR-06) |

### R-14 — Security vulnerability introduced late *(Moderate)*

| Field | Content |
|---|---|
| Category | Security |
| Description | Vulnerable dependency, leaked secret, or a new endpoint shipped without authorization checks. |
| Likelihood × Impact | 2 × 3 = **6** (High) |
| Preventive | Dependency audit + secret scan in CI (NFR-SEC-11/12); authorization test suite grows with every endpoint (M1 task 1.5 pattern); security pass as M8 task 8.1; error responses never leak internals (NFR-SEC-13) |
| Contingency | Patch immediately; if exploited, revoke credentials, audit logs (NFR-SEC-10), and notify per OQ-23 |
| Early warning | CI audit findings; any access-control test failing |
| Owner | Developer |
| Residual | Low |

### R-15 — Notification provider unavailable or unchosen *(Moderate)*

| Field | Content |
|---|---|
| Category | Dependency |
| Description | OQ-16 undecided means email/SMS may never be built; if chosen late, confirmation emails slip. |
| Likelihood × Impact | 3 × 1 = **3** (Moderate) |
| Preventive | Notifications are **not** on the critical path: in-app notifications (FR-NT-01) always ship; CF-02 is optional in M6 |
| Contingency | Ship v1.0 with in-app notifications only; add email/SMS in Phase 2 (F-24) |
| Early warning | OQ-16 unanswered by end of M5 |
| Owner | PM |
| Residual | Low |

### R-16 — UAT unavailable or reveals late defects *(Moderate)*

| Field | Content |
|---|---|
| Category | Schedule / quality |
| Description | Stakeholder unavailable in W16, or UAT uncovers issues requiring more than the remaining buffer. |
| Likelihood × Impact | 2 × 2 = **4** (High) |
| Preventive | UAT scheduled in M8 with a booked slot (PA-06); continuous stakeholder demos at each milestone reduce surprise; acceptance criteria written up-front (REQ-07) so testing is not improvised |
| Contingency | Fix critical/high defects and extend M8 by up to 1 week from buffer; defer Should/Could items to v1.1 (never QG-5…QG-8) |
| Early warning | UAT slot not confirmed by end of M7 |
| Owner | PM |
| Residual | Low |

---

## 3. Risk summary by required category

| Required area | Risks | Highest score | Primary mitigation |
|---|---|---|---|
| Payment failures | R-07, R-08 | 6 | Server-side verification, explicit outcome mapping, payment exceptions queue (M5) |
| Double booking | **R-02** | 6 | Design review + atomic consume + concurrency suite proving AC-AV-02 (M3/M4/M8) |
| Database consistency | **R-03** | 6 | Explicit state machine, append-only records, reconciliation invariant AC-NFR-10 |
| Unauthorized access | **R-04** | 6 | Server-side role + ownership checks, IDOR test suite, QG-2 review (M1) |
| Schedule changes | **R-05** | 4 | Future-only edits, deactivate-not-delete, pause-not-delete, audit log (M2) |
| Ticket cancellations | **R-06** | 6 | Guarded single transition, capped refunds, double-cancel no-op, edge-case test matrix (M6) |
| Third-party payment | **R-07, R-08, R-11, R-15** | 6 | Isolated gateway module, sandbox certification QG-4, payment feature-flag, mock fallback |
| Additional: schedule/resource | R-01, R-09, R-10, R-16 | 9 | Decision gates, realistic sizing, change control, buffer in M8 |

## 4. Top risks to watch (score ≥ 6)

| Rank | ID | Risk | Score | Gate / milestone |
|---|---|---|---|---|
| 1 | R-01 | Unresolved requirements block design | **9** | G0 / M0 |
| 2 | R-02 | Double booking / overselling | **6** | QG-3 / M3–M4, proven M8 |
| 3 | R-03 | Database consistency failures | **6** | QG-6 / M4, proven M8 |
| 4 | R-04 | Unauthorized access | **6** | QG-2 / M1 |
| 5 | R-07 | Third-party payment failure | **6** | QG-4 / M5 |
| 6 | R-06 | Cancellation/refund errors | **6** | M6 |
| 7 | R-09 | Single-developer capacity | **6** | Continuous |
| 8 | R-10 | Scope creep | **6** | Continuous |
| 9 | R-14 | Late-introduced security vulnerability | **6** | M8 |

## 5. Review cadence

| When | Action |
|---|---|
| Start of each milestone | Review register; update scores and statuses; confirm mitigations for that milestone's tasks |
| End of each milestone | Record realised issues as lessons; adjust residual scores |
| Each stakeholder demo | Flag decision-gate slippage (R-01) explicitly |
| Go-live (M8) | Full register review; hypercare monitors R-07 and R-02 daily |

---

*End of PLAN-06. Next: `feature-dependencies.md`.*
