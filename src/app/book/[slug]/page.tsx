import type { Metadata } from 'next';
import Link from 'next/link';
import AuthShell from '@/components/auth/AuthShell';
import BookingChooser from '@/components/booking/BookingChooser';
import BookingHelp from '@/components/booking/BookingHelp';
import { adminFetch } from '@/lib/server/admin-api';
import { getSessionToken } from '@/lib/server/session';
import type { BookingOptions } from '@/lib/booking';

export const metadata: Metadata = { title: 'Book a class', robots: { index: false } };

async function loadOptions(slug: string): Promise<BookingOptions | null> {
  try {
    const res = await adminFetch(`/api/public/booking/${encodeURIComponent(slug)}`, { timeoutMs: 30_000 });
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
  searchParams: Promise<{ plan?: string; batch?: string; date?: string; mode?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const [options, session] = await Promise.all([loadOptions(slug), getSessionToken()]);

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
