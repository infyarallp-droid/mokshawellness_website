'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import type { FeaturedOffer } from '@/lib/content';
import { offerHref } from '@/lib/offer';

/** "Book now" for an offer: to its classes, staying on the Classes or Teacher Training page when you are on one. */
export default function OfferLink({ offer, className, children }: { offer: FeaturedOffer; className?: string; children: ReactNode }) {
  return (
    <Link href={offerHref(offer, usePathname())} className={className}>
      {children}
    </Link>
  );
}
