# Backend tests

Placeholder — no test framework is selected yet (not decided in docs/).

Planned layout (kept flat until the first real test lands, to avoid empty folders):

- `src/tests/unit/` — services and pure logic (booking state machine, inventory
  guards, cancellation policy math)
- `src/tests/integration/` — module route + middleware behaviour against an
  in-memory MongoDB
- Contract/IDOR suites: role matrix (403 vs 404 rule) and error-envelope
  snapshots are required by ARCH-06 §10 and API-07 §7.

Do not put business logic in tests’ helpers that is not also covered by docs/.
