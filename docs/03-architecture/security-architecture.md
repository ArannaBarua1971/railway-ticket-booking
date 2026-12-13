# Security Architecture — Railway Booking System

| Field | Value |
|---|---|
| Document ID | ARCH-06 |
| Version | 0.1 |
| Status | Draft — for stakeholder approval |
| Date | 2026-12-13 |
| Sources | REQ-01…REQ-07 (esp. REQ-04 §2 NFR-SEC-01…14, REQ-02 permissions) · [ARCH-02](./backend-architecture.md), [ARCH-03](./frontend-architecture.md), [ARCH-04](./payment-architecture.md) |

---

## 1. Security posture

| Principle | Meaning here |
|---|---|
| **Server is authoritative** | The browser is never trusted for identity, role, ownership, price, availability, or payment outcome |
| **Least privilege** | Every role gets exactly the capabilities in the REQ-02 §5 matrix — nothing inferred |
| **Defence in depth** | Four independent layers for access control (ARCH-03 §5); no single control carries the guarantee |
| **No card data, ever** | SSLCommerz hosted page means card data never enters our systems — the strongest possible PCI-reduction posture (FR-PY-07, constraint C2) |
| **Fail closed** | Missing/ambiguous state rejects the action; unknown payment outcomes never confirm |

## 2. Authentication

| Aspect | Design | Requirement |
|---|---|---|
| Credential storage | Salted adaptive hash (bcrypt/argon2 class); plaintext never stored or logged | NFR-SEC-01, AUTH-02 |
| Credential transport | HTTPS only; login over POST; no credentials in URLs or client storage | NFR-SEC-02 |
| Session mechanism | **httpOnly, Secure, SameSite=Lax cookie** carrying an opaque reference resolved server-side against the session store | ADR-003, FR-AU-06 |
| Why server-side sessions | Requirements mandate **server-side logout invalidation** (AUTH-04) and immediate effect of deactivation/role change (REQ-02 §7) — both are natural with a server-resolved session and awkward with a self-contained bearer token |
| Session lifecycle | Inactivity timeout + absolute expiry; logout invalidates server-side (AC-AU-08) | FR-AU-06, AUTH-04 |
| XSS resistance | Opaque httpOnly cookie is unreadable by JavaScript — a successful XSS cannot exfiltrate a usable credential | ADR-003 |
| Brute force | Rate limiting per account and per IP on auth endpoints; temporary lockout in Phase 2 (FR-AU-09) | NFR-SEC-08 |
| Account provisioning | Passengers self-register; **Operator/Admin accounts only ever created by an Admin** | FR-AU-02, AC-AU-07 |
| Password reset | Admin-initiated in MVP; self-service email reset is Phase 2 (FR-AU-08) | FR-AU-07 |

**Multi-factor and OAuth:** Future (FR-AU-10) — not designed into the MVP session flow, but the auth module isolates credential verification so MFA can be added as a step without touching session handling.

## 3. Authorization

### 3.1 Model

Centralised **RBAC + ownership**: every protected request passes through a role guard, and every *resource-scoped* request additionally passes an ownership/scope check.

```mermaid
flowchart LR
    R[Request] --> V[Session resolves identity + role]
    V --> G{Role guard<br/>REQ-02 matrix}
    G -->|deny| E[403 · logged]
    G -->|allow| O{Ownership / scope check<br/>resource belongs to caller?}
    O -->|deny| E2[404/403 · logged]
    O -->|allow| C[Controller → Service]
```

### 3.2 Controls

| Control | Implementation locus | Requirement |
|---|---|---|
| Role guard on every protected route | Middleware (ARCH-02 §1.5) | FR-AU-04, NFR-SEC-03 |
| **Ownership check on every resource access** — a passenger can only touch their own bookings/tickets/refunds/profile | Service layer (it knows the resource), never UI | FR-AU-05, AC-AU-06 |
| Operator scope (own trains/schedules/bookings) | Service query scoping — **shape depends on OQ-02** | FR-BH-04, OQ-02 |
| Permission matrix as a single source | One module owns the matrix; routes declare required roles from it | REQ-02 §5 |
| UI hiding is cosmetic | Nav renders by role for UX only — layers 1–3 of ARCH-03 §5 | NFR-SEC-03 |
| Privileged actions audited | Audit module, append-only | NFR-SEC-10 |

**IDOR is the specific threat this design targets** (AC-AU-06): guessing another booking's reference must return *not found/forbidden*, and the attempt is logged.

### 3.3 Segregation of duties

| Rule | Source |
|---|---|
| Only Admin manages staff accounts | FR-OM-04 |
| Only Admin configures policies and payment credentials | FR-DB/OM scope, AD-04 |
| Refund approval authority: Admin (Operator optional — **OQ-11**) | FR-RF-04, OQ-11 |
| No self-deactivation of the last Admin | ARCH-02, AC-OM |
| Financial records are append-only for everyone — including Admin | NFR-DC-08 |

## 4. Input validation and output safety

| Threat | Control | Requirement |
|---|---|---|
| Malformed/malicious input | Schema validation at the HTTP boundary on every request; server-side re-validation of business fields | NFR-SEC-06 |
| Injection (NoSQL) | Query values constrained by validated schemas; no user-controlled query operators pass through | NFR-SEC-06 |
| XSS | React's escaping by default; no `dangerouslySetInnerHTML` on user content; Content-Security-Policy header | NFR-SEC-07 |
| CSRF | SameSite=Lax cookie + same-origin production topology; state-changing requests are POST with server-side session check | NFR-SEC-07 |
| Mass assignment | Controllers map only expected fields into services — request bodies are never spread onto documents | NFR-SEC-06 |
| Oversized payloads | Body size limits at Express level | NFR-ERR-07 |

## 5. API security

| Control | Design |
|---|---|
| Transport | TLS 1.2+ everywhere; HTTP→HTTPS redirect; HSTS in production (NFR-SEC-02) |
| CORS | Locked to the app origin; effectively unnecessary in production because of the single-origin topology (ARCH-01 §3) — enabled only for local development |
| Rate limiting | Class-based: strict on auth and payment-initiation, standard on search (NFR-SEC-08/09) |
| Error responses | Uniform contract; no stack traces, connection strings, or query details (NFR-SEC-13, NFR-ERR-04) |
| Health endpoint | Liveness/readiness only — reveals no configuration (NFR-REL-07) |
| Dependency hygiene | CI dependency audit + secret scanning; critical CVEs patched within the agreed window (NFR-SEC-11/12) |
| Logging hygiene | Structured logs with PII/secret redaction; correlation IDs; privileged actions recorded (NFR-SEC-10/14) |

## 6. Payment-specific security

Full detail in [ARCH-04](./payment-architecture.md); the security-relevant controls:

| Control | Guarantee |
|---|---|
| No card data collection or storage | FR-PY-07, NFR-SEC-04 — the gateway page is the only place card data exists |
| Gateway credentials server-side only, never in the client bundle | FR-PY-12, NFR-SEC-05 |
| Confirmation only via server-side validation | FR-PY-04, NFR-DC-03 — faked success redirects are inert (AC-PY-03) |
| Amount/currency/store verification on every validation | FR-PY-11, AC-PY-08 — blocks underpayment and cross-merchant replay |
| Idempotent callback/IPN handling | FR-PY-05 — duplicate deliveries cannot double-confirm or double-refund |
| Callback payload treated as untrusted | ARCH-04 §6 — every claim re-verified with the gateway |
| Refund authority enforced by role guard, not by gateway permissions alone | OQ-11, FR-RF-04 |

## 7. Sensitive data protection

| Data class | Handling |
|---|---|
| **Card data** | Never collected, transmitted, or stored (constraint C2) |
| **Gateway credentials** | Environment variables only; redacted from logs; absent from client bundles; rotated on compromise |
| **Passwords** | Salted adaptive hash; never logged; never returned by any API |
| **Session tokens** | Opaque, httpOnly, Secure; invalidation on logout/deactivation |
| **Passenger PII** (name, age, contact, traveller details) | Minimised to what travel requires (FR-PI-01/02); visible only to the booking owner and authorised staff (FR-PI-06); excluded from logs |
| **Booking/payment history** | Append-only; deletions prohibited — deactivation instead (NFR-DC-08, FR-TR-04) |
| **Retention & data-subject rights** | Guided by **OQ-23** (legal) — architecture provides export/deletion capability only if required (NFR-CMP-05/06) |

**Data classification rule for logs:** identifiers (booking reference, correlation ID) are safe; anything a person could be identified by is redacted unless it is the explicit subject of an audit entry.

## 8. Audit and monitoring

| Event class | Recorded | Retention |
|---|---|---|
| Staff account create/edit/deactivate, role change | Actor, action, target, timestamp | ≥ 12 months (NFR-SEC-10) |
| Schedule/fares changes | Actor, before/after, timestamp | ≥ 12 months |
| Cancellations and refunds | Actor, reason, amount | Part of financial record — permanent |
| Access-control denials (IDOR attempts) | Caller, resource, result | ≥ 12 months |
| Payment exceptions (mismatch, late success) | Full context, correlation ID | Until resolved + retention |

**Operational monitoring (hypercare):** payment success rate, pending-booking age, expiry-job cadence, reconciliation mismatches (PLAN-04 §5).

## 9. NFR-SEC coverage matrix

| ID | Control | Where implemented | Status |
|---|---|---|---|
| NFR-SEC-01 | Password hashing | auth module | Covered (§2) |
| NFR-SEC-02 | TLS everywhere | deployment | Covered (§5) |
| NFR-SEC-03 | Server-side authorization | middleware + services | Covered (§3) |
| NFR-SEC-04 | No card data | hosted checkout | Covered (§6) |
| NFR-SEC-05 | Secrets server-side | config + gateway wrapper | Covered (§7) |
| NFR-SEC-06 | Input validation | HTTP boundary | Covered (§4) |
| NFR-SEC-07 | Headers/CORS/CSRF/XSS | middleware | Covered (§4/§5) |
| NFR-SEC-08 | Auth rate limiting | auth routes | Covered (§5) |
| NFR-SEC-09 | Search rate limiting | public routes | Covered (§5) |
| NFR-SEC-10 | Privileged audit | audit module | Covered (§8) |
| NFR-SEC-11 | No secrets in repo | CI secret scan | Covered (§5) |
| NFR-SEC-12 | Dependency audit | CI | Covered (§5) |
| NFR-SEC-13 | No internals in errors | error middleware | Covered (§5) |
| NFR-SEC-14 | PII minimisation | API payload shaping + logs | Covered (§7) |

## 10. Security verification (feeds M1 QG-2 and M8 task 8.1)

1. **Role-matrix test suite** — every protected endpoint × every role, including unauthenticated.
2. **IDOR suite** — cross-user access attempts on bookings, tickets, refunds, profile.
3. **Fuzz/negative tests** — malformed payloads, injection attempts, oversized bodies.
4. **Header/CSP/CORS inspection** and dependency/secret scans in CI.
5. **Payment trust tests** — forged success redirect, wrong amount, replayed IPN (AC-PY-03/07/08).
6. **Log inspection** — no PII, no credentials, no card data.

---

*End of ARCH-06. Next: `architecture-decisions.md`.*
