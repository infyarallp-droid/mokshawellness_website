'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

// The floating chat and contact buttons sit over the page corners. On a phone they would cover
// the booking form as it scrolls, so booking pages hide them below the `sm` width and show an
// inline "Message us on WhatsApp" link instead (BookingHelp).
const BOOKING_PAGES = [/^\/book\//, /^\/account\/bookings\//];

export default function FloatingShortcuts({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '';
  return <div className={BOOKING_PAGES.some((r) => r.test(pathname)) ? 'max-sm:hidden' : undefined}>{children}</div>;
}
