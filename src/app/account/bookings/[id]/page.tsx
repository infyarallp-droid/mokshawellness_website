import type { Metadata } from 'next';
import Link from 'next/link';
import BookingHelp from '@/components/booking/BookingHelp';
import BookingStatusPanel from '@/components/booking/BookingStatusPanel';
import BookingWizard from '@/components/booking/BookingWizard';
import { loadForAccount, type AccountInfo } from '@/lib/server/account';
import type { BookingResponse } from '@/lib/booking';

export const metadata: Metadata = { title: 'Your booking', robots: { index: false } };

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const returnTo = `/account/bookings/${id}`;
  const [info, data] = await Promise.all([
    loadForAccount<AccountInfo>('/api/account', returnTo),
    loadForAccount<BookingResponse>(`/api/account/bookings/${encodeURIComponent(id)}`, returnTo),
  ]);
  const editable = data.booking.status === 'DRAFT' || data.booking.status === 'PAYMENT_PENDING';

  return (
    <section className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-2xl">
        <Link href="/account" className="text-sm font-semibold text-forest underline underline-offset-4">
          ← My account
        </Link>
        <div className="mt-4">
          {editable ? (
            <>
              <h1 className="mb-5 text-4xl font-medium">Complete your booking</h1>
              <BookingWizard initial={data} accountName={info.account.fullName} testMode={info.payments.mode === 'test'} />
            </>
          ) : (
            <BookingStatusPanel initial={data.booking} />
          )}
        </div>
        <BookingHelp about={`${data.booking.course.name} (${data.booking.bookingNo})`} />
      </div>
    </section>
  );
}
