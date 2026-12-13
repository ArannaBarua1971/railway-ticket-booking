/**
 * (public) route group layout.
 *
 * Route groups group pages without affecting the URL — see Next.js App Router docs.
 * Owns: navigation shell and role gate for this interface (server-side session/role check;
 * UI hiding is a convenience only — enforcement is always server-side, REQ-02 §7).
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div>{/* Public landing + train search entry (UC-P03). No session required. */}{children}</div>;
}
