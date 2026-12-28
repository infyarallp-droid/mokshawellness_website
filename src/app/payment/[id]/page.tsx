import type { Metadata } from 'next';
import Link from 'next/link';
import AuthShell from '@/components/auth/AuthShell';
import AutoRefresh from '@/components/account/AutoRefresh';
import { SavedNote } from '@/components/booking/Price';
import { priceOf, type BookingView } from '@/lib/booking';
import { rupees } from '@/lib/content';
import { loadForAccount } from '@/lib/server/account';

export const metadata: Metadata = { title: 'Payment status', robots: { index: false } };

interface Order {
  id: string;
  amountPaise: string;
  description: string;
  status: 'CREATED' | 'ATTEMPTED' | 'PAID' | 'FAILED' | 'EXPIRED' | 'NEEDS_REVIEW' | 'ON_HOLD' | 'REFUNDED';
  failureReason: string | null;
  purpose: 'INVOICE' | 'PLAN' | 'BOOKING';
  /** Online bookings (older API versions do not send it). */
  bookingId?: string | null;
  paidAt: string | null;
}

export default async function PaymentStatusPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { order } = await loadForAccount<{ order: Order }>(`/api/account/payments/orders/${encodeURIComponent(id)}`, `/payment/${id}`);
  const bookingHref = order.bookingId ? `/account/bookings/${order.bookingId}` : null;

  if (order.status === 'PAID' && bookingHref) {
    // Only to say what a discount code saved: the page still works if the booking cannot be loaded.
    const booking = await loadForAccount<{ booking: BookingView }>(`/api/account/bookings/${encodeURIComponent(order.bookingId!)}`, `/payment/${id}`)
      .then((r) => r.booking)
      .catch(() => null);
    return (
      <AuthShell title="You're booked!" subtitle={`${rupees(order.amountPaise)} · ${order.description}`}>
        <div className="mb-6 grid h-16 w-16 place-items-center rounded-full bg-brand/15 text-3xl text-forest" aria-hidden="true">
          ✓
        </div>
        <p className="leading-relaxed text-ink/75">Payment received and your place is confirmed. Your receipt and signed consent form are ready.</p>
        {booking && <SavedNote price={priceOf(booking)} discount={booking.discount} isDeposit={booking.isDeposit} className="mt-5" />}
        <Link href={bookingHref} className="btn-primary mt-6 w-full">
          See my booking
        </Link>
      </AuthShell>
    );
  }

  if (order.status === 'ON_HOLD') {
    return (
      <AuthShell title="Payment received" subtitle={`${rupees(order.amountPaise)} · ${order.description}`}>
        <div className="mb-6 grid h-16 w-16 place-items-center rounded-full bg-sky-100 text-3xl text-sky-800" aria-hidden="true">
          ✓
        </div>
        <p className="leading-relaxed text-ink/75">
          Your seat is held. The studio will check your booking — usually within 2 working days — and then confirm your place. If it can&apos;t be confirmed, you get a full refund.
        </p>
        <Link href={bookingHref ?? '/account'} className="btn-primary mt-6 w-full">
          See my booking
        </Link>
      </AuthShell>
    );
  }

  if (order.status === 'REFUNDED') {
    return (
      <AuthShell title="Payment refunded" subtitle={`${rupees(order.amountPaise)} · ${order.description}`}>
        <p className="leading-relaxed text-ink/75">This payment has been refunded in full to the account you paid from. It usually arrives within 5–7 working days.</p>
        <Link href={bookingHref ?? '/account'} className="btn-primary mt-6 w-full">
          {bookingHref ? 'See my booking' : 'Go to my account'}
        </Link>
      </AuthShell>
    );
  }

  if (order.status === 'PAID') {
    return (
      <AuthShell title="Payment successful" subtitle={`${rupees(order.amountPaise)} · ${order.description}`}>
        <div className="mb-6 grid h-16 w-16 place-items-center rounded-full bg-brand/15 text-3xl text-forest" aria-hidden="true">
          ✓
        </div>
        <p className="leading-relaxed text-ink/75">
          Thank you. {order.purpose === 'PLAN' ? 'You are enrolled — the studio will share your class timing.' : 'Your invoice has been updated.'} Your receipt is ready in your account.
        </p>
        <Link href="/account" className="btn-primary mt-6 w-full">
          Go to my account
        </Link>
      </AuthShell>
    );
  }

  if (order.status === 'NEEDS_REVIEW') {
    return (
      <AuthShell title="Payment received" subtitle={`${rupees(order.amountPaise)} · ${order.description}`}>
        <p className="leading-relaxed text-ink/75">
          We received your payment, but it needs a quick check by the studio before it is applied (for example, the invoice was already paid another way). The studio has been notified
          and will contact you. If needed, it will be refunded in full.
        </p>
        <Link href="/account" className="btn-primary mt-6 w-full">
          Go to my account
        </Link>
      </AuthShell>
    );
  }

  if (order.status === 'FAILED' || order.status === 'EXPIRED') {
    return (
      <AuthShell title="Payment not completed" subtitle={`${rupees(order.amountPaise)} · ${order.description}`}>
        <p className="leading-relaxed text-ink/75">
          {order.failureReason ? `${order.failureReason}. ` : ''}No money was taken for this attempt. If your bank shows a debit, it is reversed automatically by your bank within a few days.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/account" className="btn-primary flex-1">
            Try again from my account
          </Link>
          <Link href="/contact" className="btn-ghost flex-1">
            Contact the studio
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Confirming your payment…" subtitle={`${rupees(order.amountPaise)} · ${order.description}`}>
      <div className="mb-6 h-10 w-10 animate-spin rounded-full border-4 border-forest/15 border-t-forest" role="status" aria-label="Checking" />
      <p className="mb-4 leading-relaxed text-ink/75">We are waiting for Razorpay to confirm the payment. This usually takes a few seconds.</p>
      <AutoRefresh />
    </AuthShell>
  );
}
