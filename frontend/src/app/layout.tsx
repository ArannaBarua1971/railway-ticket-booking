import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Railway Booking',
  description: 'Train search, booking and ticketing (see docs/ for the approved specification).',
};

/**
 * Root layout — global html shell only. Route-group layouts
 * ((public), (passenger), (operator), (admin)) own their own chrome/navigation.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
