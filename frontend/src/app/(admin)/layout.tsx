/**
 * (admin) route group layout.
 *
 * Route groups group pages without affecting the URL — see Next.js App Router docs.
 * Owns: navigation shell and role gate for this interface (server-side session/role check;
 * UI hiding is a convenience only — enforcement is always server-side, REQ-02 §7).
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div>{/* Admin dashboard: KPIs and exception queues (UC-A01, API-05 §7). Role-gated layout. */}{children}</div>;
}
