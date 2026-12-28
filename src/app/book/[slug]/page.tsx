import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import AuthShell from '@/components/auth/AuthShell';
import BookingChooser from '@/components/booking/BookingChooser';
import BookingHelp from '@/components/booking/BookingHelp';
import { adminFetch, clientIpFrom } from '@/lib/server/admin-api';
import { getSessionToken } from '@/lib/server/session';
import { getSharedCode } from '@/lib/server/share-code';
import { shareCodeOf, type BookingOptions } from '@/lib/booking';

export const metadata: Metadata = { title: 'Book a class', robots: { index: false } };

/** The plans, batches and rules; with a share link's code, the plans are priced with it when it takes off the most. */
async function loadOptions(slug: string, code: string | null): Promise<BookingOptions | null> {
  try {
    const query = code ? `?code=${encodeURIComponent(code)}` : '';
    const res = await adminFetch(`/api/public/booking/${encodeURIComponent(slug)}${query}`, {
      timeoutMs: 30_000,
      // The code check is limited per visitor, so say who is asking.
      ...(code ? { clientIp: clientIpFrom(await headers()) } : {}),
    });
    if (!res.ok) return null;
    return (await res.json()) as BookingOptions;
  } catch {
    return null;
  }
}

export default async function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ plan?: string; batch?: string; date?: string; mode?: string; code?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  // A share link straight to this page (?code=), or one opened earlier and remembered.
  const code = shareCodeOf(sp.code) ?? (await getSharedCode());
  const [options, session] = await Promise.all([loadOptions(slug, code), getSessionToken()]);

  if (!options || !options.bookable) {
    return (
      <AuthShell title="Online booking isn't open for this course yet" subtitle="Send us an enquiry and the studio will help you join.">
        <div className="flex flex-col gap-3">
          <Link href={`/contact?interest=${encodeURIComponent(slug)}#enquire`} className="btn-primary w-full">
            Send an enquiry
          </Link>
          <Link href="/classes" className="btn-ghost w-full">
            See all classes
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <section className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-2xl">
        <p className="eyebrow">{options.course.category === 'TEACHER_TRAINING' ? 'Teacher training' : 'Book a class'}</p>
        <h1 className="mt-2 text-4xl font-medium leading-tight sm:text-5xl">{options.course.name}</h1>
        {options.course.summary && <p className="mt-3 max-w-xl leading-relaxed text-ink/70">{options.course.summary}</p>}
        <BookingChooser options={options} signedIn={!!session} initial={sp} />
        <BookingHelp about={options.course.name} />
      </div>
    </section>
  );
}
