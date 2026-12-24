'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { accountApi, addDaysISO, batchSchedule, batchText, longDate, meetingDates, rupees, weekdayOf, type BookingOptions, type BookingResponse } from '@/lib/booking';

/** Step 1: plan, studio/online, batch and start date. Works before sign-in; the choice survives signing in. */
export default function BookingChooser({
  options,
  signedIn,
  initial,
}: {
  options: BookingOptions;
  signedIn: boolean;
  initial: { plan?: string; batch?: string; date?: string; mode?: string };
}) {
  const router = useRouter();
  const { course, plans, batches, startWindow } = options;
  const [planId, setPlanId] = useState(plans.find((p) => p.id === initial.plan)?.id ?? (plans.length === 1 ? plans[0].id : ''));
  const [mode, setMode] = useState<'STUDIO' | 'ONLINE' | ''>(course.mode === 'BOTH' ? ((initial.mode as 'STUDIO' | 'ONLINE') ?? '') : course.mode);
  const open = batches.filter((b) => !b.full);
  const [batchId, setBatchId] = useState(batches.find((b) => b.id === initial.batch && !b.full)?.id ?? (open.length === 1 ? open[0].id : ''));
  const batch = batches.find((b) => b.id === batchId) ?? null;
  const [date, setDate] = useState(initial.date ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);

  const needsBatch = batches.length > 0;
  const fixedStart = batch?.startsOn ?? null;
  const lastDay = addDaysISO(startWindow.from, startWindow.days);
  const suggestions = needsBatch && !batch ? [] : meetingDates(startWindow.from, startWindow.days, batch?.days ?? [], 8);
  const startDate = fixedStart ?? date;
  const dateProblem =
    !fixedStart && date && batch?.days.length && !batch.days.includes(weekdayOf(date))
      ? 'This batch does not meet on that day — pick one of the dates above.'
      : !fixedStart && date && (date < startWindow.from || date > lastDay)
        ? `Choose a date between ${longDate(startWindow.from)} and ${longDate(lastDay)}.`
        : null;
  const ready = !!planId && (course.mode !== 'BOTH' || !!mode) && (!needsBatch || !!batch) && !!startDate && !dateProblem;
  // Say what is still needed rather than just greying out the button.
  const stillNeeded = [
    course.mode === 'BOTH' && !mode && 'studio or online',
    !planId && 'a plan',
    needsBatch && !batch && (course.category === 'TEACHER_TRAINING' ? 'your group' : 'a class time'),
    (!needsBatch || batch) && !startDate && 'a start date',
  ].filter(Boolean) as string[];
  const plan = plans.find((p) => p.id === planId);

  const query = new URLSearchParams({ ...(planId && { plan: planId }), ...(batchId && { batch: batchId }), ...(date && { date }), ...(mode && { mode }) }).toString();

  const submit = async () => {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(`/book/${course.slug}?${query}`)}`);
      return;
    }
    setBusy(true);
    setError(null);
    const res = await accountApi<BookingResponse>('bookings', {
      method: 'POST',
      body: { coursePlanId: planId, classTimingId: batch?.id ?? null, startDate: fixedStart ? null : date, mode: course.mode === 'BOTH' ? mode : null },
    });
    if (res.ok) {
      router.push(`/account/bookings/${res.data.booking.id}`);
      return;
    }
    if (res.status === 401) {
      router.push(`/login?next=${encodeURIComponent(`/book/${course.slug}?${query}`)}`);
      return;
    }
    setError({ message: res.error, code: res.code });
    setBusy(false);
  };

  return (
    <div className="mt-8 space-y-8">
      {course.mode === 'BOTH' && (
        <Fieldset legend="How will you join?">
          <div className="grid gap-3 sm:grid-cols-2">
            {(['STUDIO', 'ONLINE'] as const).map((m) => (
              <Choice key={m} name="mode" checked={mode === m} onChange={() => setMode(m)} title={m === 'STUDIO' ? 'In the studio' : 'Online, live'} />
            ))}
          </div>
        </Fieldset>
      )}

      <Fieldset legend="Choose a plan">
        <div className="grid gap-3">
          {plans.map((p) => (
            <Choice
              key={p.id}
              name="plan"
              checked={planId === p.id}
              onChange={() => setPlanId(p.id)}
              title={p.title}
              aside={<span className="font-display text-xl text-forest">{rupees(p.totalPaise)}</span>}
              detail={
                p.depositPaise
                  ? `Book with a ${rupees(p.depositPaise)} deposit · balance ${rupees(Number(p.totalPaise) - Number(p.depositPaise))} due before the start`
                  : Number(p.taxPaise) > 0
                    ? `Includes ${rupees(p.taxPaise)} tax`
                    : undefined
              }
            />
          ))}
        </div>
      </Fieldset>

      {needsBatch && (
        <Fieldset legend={course.category === 'TEACHER_TRAINING' ? 'Choose your group' : 'Choose your class time'}>
          <div className="grid gap-3">
            {batches.map((b) => (
              <Choice
                key={b.id}
                name="batch"
                checked={batchId === b.id}
                disabled={b.full}
                onChange={() => {
                  setBatchId(b.id);
                  setDate('');
                }}
                title={b.label}
                detail={
                  batchText(b) === b.label
                    ? b.startsOn && !b.label.toLowerCase().startsWith('starts')
                      ? `Starts ${longDate(b.startsOn)}`
                      : undefined
                    : [b.startsOn ? `Starts ${longDate(b.startsOn)}` : null, batchSchedule(b)].filter(Boolean).join(' · ') || undefined
                }
                aside={
                  b.full ? (
                    <span className="text-sm font-semibold text-clay">Full</span>
                  ) : b.seatsLeft != null && b.seatsLeft <= 5 ? (
                    <span className="text-sm font-semibold text-amber-700">{b.seatsLeft === 1 ? '1 seat left' : `${b.seatsLeft} seats left`}</span>
                  ) : null
                }
              />
            ))}
          </div>
          {open.length === 0 && (
            <p className="mt-3 text-sm text-clay">
              Every batch is full right now.{' '}
              <Link href={`/contact?interest=${course.slug}#enquire`} className="font-semibold underline">
                Ask us to tell you when a seat opens
              </Link>
              .
            </p>
          )}
        </Fieldset>
      )}

      {(!needsBatch || batch) && !fixedStart && (
        <Fieldset legend="When would you like to start?">
          <div className="flex flex-wrap gap-2">
            {suggestions.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDate(d)}
                aria-pressed={date === d}
                className={`rounded-full border px-4 py-2 text-sm transition ${date === d ? 'border-forest bg-forest text-cream' : 'border-forest/20 bg-white hover:border-forest/50'}`}
              >
                {longDate(d).replace(/,? \d{4}$/, '')}
              </button>
            ))}
          </div>
          <label className="mt-4 block text-sm text-ink/70">
            Or pick another date
            <input type="date" className="field mt-1.5 max-w-xs" min={startWindow.from} max={lastDay} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          {dateProblem && <p className="mt-2 text-sm text-clay">{dateProblem}</p>}
        </Fieldset>
      )}

      <div className="rounded-3xl border border-forest/10 bg-white/80 p-5 sm:p-6">
        {plan && startDate && (
          <p className="mb-4 text-sm leading-relaxed text-ink/75">
            <strong className="text-ink">{plan.title}</strong>
            {batch ? ` · ${batch.label}` : ''} · starts {longDate(startDate)}
          </p>
        )}
        <p className="mb-4 text-sm leading-relaxed text-ink/60">
          Next: a few details, a short health questionnaire and the consent form (about 5 minutes), then payment.
          {course.requiresCertificate ? ' Keep a photo or PDF of your teacher training certificate ready.' : ''}
        </p>
        <button type="button" className="btn-primary w-full !py-4 text-base" disabled={!ready || busy} onClick={submit}>
          {busy ? 'Starting your booking…' : signedIn ? 'Continue' : 'Sign in to continue'}
        </button>
        {!ready && stillNeeded.length > 0 && <p className="mt-2 text-center text-sm text-ink/60">Choose {stillNeeded.join(', ')} above to continue.</p>}
        {!signedIn && (
          <p className="mt-3 text-center text-sm text-ink/60">
            New here?{' '}
            <Link href={`/signup?next=${encodeURIComponent(`/book/${course.slug}?${query}`)}`} className="font-semibold text-forest underline underline-offset-4">
              Create an account
            </Link>{' '}
            — your choice is kept.
          </p>
        )}
        {error && (
          <div role="alert" className="mt-4 rounded-xl bg-clay/10 px-4 py-3 text-sm text-clay">
            {error.message}
            {(error.code === 'LINK_REQUIRED' || error.code === 'ALREADY_ENROLLED') && (
              <>
                {' '}
                <Link href="/contact#enquire" className="font-semibold underline">
                  Contact the studio
                </Link>
              </>
            )}
            {error.code === 'ALREADY_BOOKED' && (
              <>
                {' '}
                <Link href="/account" className="font-semibold underline">
                  See my bookings
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Fieldset({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-lg font-medium">{legend}</legend>
      {children}
    </fieldset>
  );
}

function Choice({
  name,
  checked,
  onChange,
  title,
  detail,
  aside,
  disabled,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  detail?: string;
  aside?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition ${
        disabled ? 'cursor-not-allowed border-forest/10 bg-ink/5 opacity-60' : checked ? 'border-forest bg-white shadow-sm ring-2 ring-forest/15' : 'border-forest/15 bg-white/70 hover:border-forest/40'
      }`}
    >
      <input type="radio" name={name} className="h-4 w-4 accent-[rgb(var(--forest))]" checked={checked} onChange={onChange} disabled={disabled} />
      <span className="flex-1">
        <span className="block font-medium">{title}</span>
        {detail && <span className="mt-0.5 block text-sm text-ink/60">{detail}</span>}
      </span>
      {aside}
    </label>
  );
}
