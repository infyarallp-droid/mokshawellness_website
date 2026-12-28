'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { accountApi, batchText, batchWord, longDate, priceOf, rupees, savingOf, STATUS_LABEL, type BookingResponse, type BookingView } from '@/lib/booking';
import DocumentUpload from './DocumentUpload';
import { SavedNote, Was } from './Price';

const REASON: Record<string, string> = { CERTIFICATE: 'your certificate', HEALTH: 'your health answers' };

/** A booking that has been paid, or has ended: what happens next, and what the student can still do. */
export default function BookingStatusPanel({ initial }: { initial: BookingView }) {
  const router = useRouter();
  const [b, setB] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const status = STATUS_LABEL[b.status];

  const act = async (key: string, path: string, body?: unknown) => {
    setBusy(key);
    setError(null);
    const res = await accountApi<BookingResponse>(`bookings/${b.id}/${path}`, { method: 'POST', body });
    setBusy(null);
    if (res.ok) {
      setB(res.data.booking);
      router.refresh();
    } else setError(res.error);
  };

  const price = priceOf(b);
  const saving = b.discount ? savingOf(price) : null;
  const facts = (
    <>
      <dl className="mt-5 space-y-2 text-sm">
        <Row label="Class" value={`${b.course.name} — ${b.plan.title}`} />
        {b.batch && <Row label={batchWord(b.course.category)} value={batchText(b.batch)} />}
        <Row label="Starts" value={longDate(b.startDate)} />
        {b.mode === 'ONLINE' && <Row label="Where" value="Online" />}
        {b.amountDuePaise && (
          <Row
            label={b.isDeposit ? 'Deposit paid' : 'Paid'}
            value={
              <span className="inline-flex items-baseline gap-2">
                {saving && !b.isDeposit && <Was paise={Number(b.amountDuePaise) + saving.offPaise} />}
                {rupees(b.amountDuePaise)}
              </span>
            }
          />
        )}
        {b.isDeposit && b.feePaise && b.amountDuePaise && <Row label="Balance" value={`${rupees(Number(b.feePaise) - Number(b.amountDuePaise))} (invoiced)`} />}
      </dl>
      <SavedNote price={price} discount={b.discount} isDeposit={b.isDeposit} className="mt-4" />
    </>
  );

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-forest/10 bg-white/85 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-ink/60">Booking {b.bookingNo}</span>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.cls}`}>{status.label}</span>
        </div>

        {b.status === 'CONFIRMED' && (
          <>
            <h1 className="mt-4 text-3xl font-medium">You&apos;re in!</h1>
            <p className="mt-2 leading-relaxed text-ink/75">
              Your place is confirmed. {b.mode === 'ONLINE' ? 'The class link appears in your account before the first class.' : 'Please arrive 10 minutes early for your first class.'}
            </p>
            {facts}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              {b.hasConsentPdf && (
                <a href={`/api/account/bookings/${b.id}/consent-pdf`} target="_blank" rel="noopener" className="btn-ghost flex-1">
                  Download your consent form
                </a>
              )}
              <Link href="/account" className="btn-primary flex-1">
                Go to my account
              </Link>
            </div>
            {b.isDeposit && <p className="mt-4 text-sm text-ink/60">The balance invoice is in your account — you can pay it online any time before it is due.</p>}
          </>
        )}

        {b.status === 'UNDER_REVIEW' && (
          <>
            <h1 className="mt-4 text-3xl font-medium">Payment received — your seat is held</h1>
            <p className="mt-2 leading-relaxed text-ink/75">
              The studio is checking {b.review?.reasons.map((r) => REASON[r] ?? r).join(' and ') || 'your booking'} and will confirm your place, usually within 2 working days. If it
              can&apos;t be confirmed, you get a full refund.
            </p>
            {facts}
          </>
        )}

        {b.status === 'DECLINED' && (
          <>
            <h1 className="mt-4 text-3xl font-medium">We couldn&apos;t confirm this booking</h1>
            {b.studentMessage && <p className="mt-3 rounded-xl bg-sand/50 px-4 py-3 leading-relaxed">{b.studentMessage}</p>}
            <p className="mt-3 leading-relaxed text-ink/75">Your payment is being refunded in full to the account you paid from. It usually arrives within 5–7 working days.</p>
          </>
        )}

        {b.status === 'CANCELLED' && (
          <>
            <h1 className="mt-4 text-3xl font-medium">Booking cancelled</h1>
            <p className="mt-2 leading-relaxed text-ink/75">
              {b.amountDuePaise && b.review ? 'Your payment is being refunded in full; it usually arrives within 5–7 working days.' : 'Nothing was charged for this booking.'}
            </p>
          </>
        )}

        {b.status === 'EXPIRED' && (
          <>
            <h1 className="mt-4 text-3xl font-medium">This booking expired</h1>
            <p className="mt-2 leading-relaxed text-ink/75">It was not completed in time. Nothing was charged.</p>
          </>
        )}

        {(b.status === 'CANCELLED' || b.status === 'EXPIRED' || b.status === 'DECLINED') && b.course.slug && (
          <Link href={`/book/${b.course.slug}`} className="btn-primary mt-6 w-full">
            Book again
          </Link>
        )}
      </div>

      {b.status === 'UNDER_REVIEW' && b.offer && (
        <div className="rounded-3xl bg-forest p-6 text-cream sm:p-8">
          <h2 className="text-2xl font-medium text-cream">The studio suggests another course</h2>
          <p className="mt-3 leading-relaxed text-cream/85">{b.offer.message}</p>
          <dl className="mt-4 space-y-1 text-sm text-cream/85">
            <div>
              <strong className="text-cream">{b.offer.course}</strong> — {b.offer.plan}
            </div>
            {b.offer.batch && <div>{b.offer.batch.label}</div>}
            <div>Starts {longDate(b.offer.startDate)}</div>
            <div>
              Fee {rupees(b.offer.feePaise)} · your {rupees(b.amountDuePaise ?? 0)} payment counts towards it
            </div>
          </dl>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              className="btn-light flex-1"
              disabled={!!busy}
              onClick={() => act('accept', 'offer', { accept: true, agreeOnline: b.offer!.mode === 'ONLINE' ? true : undefined })}
            >
              {busy === 'accept' ? 'Confirming…' : 'Accept and confirm my place'}
            </button>
            <button
              type="button"
              className="btn flex-1 border border-cream/40 text-cream hover:bg-cream/10"
              disabled={!!busy}
              onClick={() => confirm('Decline the offer and get a full refund?') && act('decline', 'offer', { accept: false })}
            >
              {busy === 'decline' ? 'Refunding…' : 'No thanks — refund me'}
            </button>
          </div>
          {b.offer.mode === 'ONLINE' && b.mode !== 'ONLINE' && <p className="mt-3 text-xs text-cream/70">This course is online; accepting also accepts the online class terms.</p>}
        </div>
      )}

      {b.status === 'UNDER_REVIEW' && b.infoRequestedAt && !b.offer && (
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
          <h2 className="text-2xl font-medium">The studio has a question</h2>
          {b.studentMessage && <p className="mt-3 leading-relaxed">{b.studentMessage}</p>}
          <div className="mt-5 space-y-5">
            <DocumentUpload
              bookingId={b.id}
              kind={b.review?.reasons.includes('CERTIFICATE') ? 'CERTIFICATE' : 'DOCTOR_NOTE'}
              documents={b.documents}
              onChange={(documents) => setB({ ...b, documents })}
              canRemove={false}
              label="Add a file (if they asked for one)"
            />
            {b.studentReply ? (
              <p className="rounded-xl bg-white px-4 py-3 text-sm">
                <span className="text-ink/60">You replied:</span> {b.studentReply}
              </p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (reply.trim().length >= 2) act('reply', 'reply', { message: reply.trim() });
                }}
              >
                <label className="block text-sm font-medium text-ink/80">
                  Reply to the studio
                  <textarea className="field mt-1.5 min-h-20" maxLength={1000} value={reply} onChange={(e) => setReply(e.target.value)} />
                </label>
                <button type="submit" className="btn-primary mt-3" disabled={!!busy || reply.trim().length < 2}>
                  {busy === 'reply' ? 'Sending…' : 'Send reply'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {b.status === 'UNDER_REVIEW' && (
        <p className="text-center text-sm text-ink/60">
          Changed your mind?{' '}
          <button
            type="button"
            className="font-semibold text-clay underline underline-offset-4"
            disabled={!!busy}
            onClick={() => confirm('Cancel this booking? Your payment will be refunded in full.') && act('cancel', 'cancel')}
          >
            {busy === 'cancel' ? 'Cancelling…' : 'Cancel and get a full refund'}
          </button>
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-clay/10 px-4 py-3 text-sm text-clay">
          {error}
        </p>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-6">
      <dt className="text-ink/60">{label}</dt>
      <dd className="text-right text-ink">{value}</dd>
    </div>
  );
}
