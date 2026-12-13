/** @type {import('next').NextConfig} */
const nextConfig = {
  // Same-origin topology (ARCH-01 §3): the browser only ever talks to this origin;
  // /api/v1 is proxied to the Express server, so no CORS config is needed here.
  // PLACEHOLDER — add rewrites/headers when the proxy is wired at implementation.
};

export default nextConfig;
