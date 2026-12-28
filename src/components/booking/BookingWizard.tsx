'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';
import { loadCheckout, openCheckout, type CheckoutInfo, type ServerOrder } from '@/lib/checkout';
import {
  accountApi,
  ageOn,
  batchText,
  batchWord,
  longDate,
  priceOf,
  rupees,
  offerUntil,
  savingOf,
  sharedNoteKey,
  type BookingAgreements,
  type BookingDetails,
  type BookingDocument,
  type BookingHealth,
  type BookingResponse,
  type BookingTraining,
  type BookingOffer,
  type BookingView,
} from '@/lib/booking';
import DocumentUpload from './DocumentUpload';
import { CheckIcon, PriceNow, SaveBadge, TagIcon, Was } from './Price';
import SignaturePad from './SignaturePad';

type Step = 'details' | 'health' | 'training' | 'sign' | 'pay';
const STEP_TITLE: Record<Step, string> = {
  details: 'Your details',
  health: 'Health',
  training: 'About your practice',
  sign: 'Agree & sign',
  pay: 'Review & pay',
};
/** The API names the agreement step separately; on the website it is part of "Agree & sign". */
const toStep = (s: string): Step => (s === 'agreements' ? 'sign' : (s as Step));

/** Follow-up prompts for some conditions (the answer is optional). */
const NOTE_HINT: Record<string, string> = {
  pregnancy_postpartum: 'How many weeks pregnant, or how long since the birth?',
  recent_surgery: 'What surgery, and when?',
  joint_injury: 'Which joint, and when did it happen?',
  back_neck: 'What is the problem, and does it hurt now?',
  current_pain: 'Where, and since when?',
  medication: 'Which medication (if you are happy to say)?',
};

export default function BookingWizard({
  initial,
  accountName,
  testMode,
}: {
  initial: BookingResponse;
  accountName: string;
  testMode: boolean;
}) {
  const [data, setData] = useState(initial);
  const { booking, form } = data;
  const price = priceOf(booking);
  const isTraining = booking.course.category === 'TEACHER_TRAINING';
  const steps: Step[] = ['details', 'health', ...(isTraining ? (['training'] as Step[]) : []), 'sign', 'pay'];

  const allAgreed = (a: BookingAgreements | null) =>
    !!a && a.safety && a.policies && a.conduct && a.final && a.dataProcessing && a.refundPolicy && (!form?.clauses.online.length || !!a.online);
  const firstOpen = (): Step => {
    if (!booking.details) return 'details';
    if (!booking.health) return 'health';
    if (isTraining && !booking.training) return 'training';
    if (!allAgreed(booking.agreements) || !booking.signed) return 'sign';
    return 'pay';
  };
  const [step, setStep] = useState<Step>(firstOpen);
  // Returning students: offer "Yes, all still correct" instead of the details and health steps.
  const quick = data.prefill?.quickConfirm ?? null;
  const [offerQuick, setOfferQuick] = useState(!!quick && !booking.details && !booking.health);
  const [quickBusy, setQuickBusy] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  if (!form) return null;
  const go = (s: Step) => {
    setStep(s);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const next = () => go(steps[Math.min(steps.indexOf(step) + 1, steps.length - 1)]);
  const back = () => go(steps[Math.max(steps.indexOf(step) - 1, 0)]);
  const done = (s: Step) => steps.indexOf(s) < steps.indexOf(firstOpen());

  const summary = (
    <div className="rounded-2xl bg-sand/50 px-5 py-4 text-sm leading-relaxed">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-60">
          <span className="block font-medium text-ink">
            {booking.course.name} · {booking.plan.title}
          </span>
          <span className="text-ink/70">
            {booking.batch ? `${booking.batch.label} · ` : ''}
            {booking.mode === 'ONLINE' ? 'Online · ' : ''}
            {/* A teacher-training group's name already says when it starts. */}
            {booking.batch?.label.toLowerCase().startsWith('starts') ? '' : `starts ${longDate(booking.startDate)} · `}booking {booking.bookingNo}
          </span>
        </div>
        <div className="shrink-0 sm:text-right">
          <PriceNow price={price} />
          <span className="mt-1 block text-xs text-ink/60">
            {price.depositPaise ? `${rupees(price.depositPaise)} deposit now · the rest invoiced later` : 'in total'}
          </span>
        </div>
      </div>
      {booking.discount && savingOf(price) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-forest/10 pt-3 text-ink/70">
          <SaveBadge price={price} />
          <span>
            with code <strong className="tracking-wide text-ink">{booking.discount.code}</strong>
          </span>
        </div>
      )}
    </div>
  );

  if (offerQuick && quick) {
    const confirmQuick = async () => {
      setQuickBusy(true);
      setQuickError(null);
      const res = await accountApi<BookingResponse>(`bookings/${booking.id}`, { method: 'PATCH', body: { details: quick.details, health: quick.health } });
      setQuickBusy(false);
      if (!res.ok) {
        setQuickError(res.error);
        return;
      }
      setData(res.data);
      setOfferQuick(false);
      go(isTraining ? 'training' : 'sign');
    };
    const d = quick.details;
    return (
      <div className="space-y-6">
        {summary}
        <div className="rounded-3xl border border-forest/10 bg-white/85 p-6 sm:p-8">
          <h2 className="text-3xl font-medium">Welcome back!</h2>
          <p className="mt-2 leading-relaxed text-ink/75">We already have these from your last form ({longDate(quick.signedOn)}). Is everything still the same?</p>
          <dl className="mt-5 space-y-3 rounded-2xl bg-sand/40 p-5 text-sm">
            <div>
              <dt className="text-ink/60">Date of birth</dt>
              <dd>{longDate(d.dob)}</dd>
            </div>
            <div>
              <dt className="text-ink/60">Address</dt>
              <dd>{d.address}</dd>
            </div>
            <div>
              <dt className="text-ink/60">Emergency contact</dt>
              <dd>
                {d.emergencyContact.name} ({d.emergencyContact.relation}) · {d.emergencyContact.phone}
              </dd>
            </div>
            <div>
              <dt className="text-ink/60">Health</dt>
              <dd>
                {quick.healthSummary.length ? (
                  <ul className="list-disc pl-5">
                    {quick.healthSummary.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                ) : (
                  'You told us you are fit to take part, with no health conditions.'
                )}
                {Object.values(quick.health.notes ?? {}).filter(Boolean).length > 0 && (
                  <p className="mt-1">Your notes: {Object.values(quick.health.notes ?? {}).filter(Boolean).join('; ')}</p>
                )}
                {quick.health.other && <p className="mt-1">Also: {quick.health.other}</p>}
              </dd>
            </div>
          </dl>
          {quickError && (
            <p role="alert" className="mt-4 rounded-xl bg-clay/10 px-4 py-3 text-sm text-clay">
              {quickError}
            </p>
          )}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button type="button" className="btn-primary flex-1" disabled={quickBusy} onClick={confirmQuick}>
              {quickBusy ? 'Saving…' : 'Yes, all still correct'}
            </button>
            <button
              type="button"
              className="btn-ghost flex-1"
              disabled={quickBusy}
              onClick={() => {
                setOfferQuick(false);
                go('details');
              }}
            >
              Something has changed
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {summary}
      <ol className="flex flex-wrap gap-2" aria-label="Booking steps">
        {steps.map((s, i) => {
          const current = s === step;
          const reachable = current || done(s);
          return (
            <li key={s}>
              <button
                type="button"
                disabled={!reachable}
                onClick={() => go(s)}
                aria-current={current ? 'step' : undefined}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  current ? 'bg-forest text-cream' : done(s) ? 'bg-brand/15 text-forest hover:bg-brand/25' : 'bg-ink/5 text-ink/40'
                }`}
              >
                {i + 1}. {STEP_TITLE[s]}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="rounded-3xl border border-forest/10 bg-white/85 p-5 sm:p-8">
        <h2 className="mb-5 text-2xl font-medium">{STEP_TITLE[step]}</h2>
        {step === 'details' && <DetailsStep data={data} onSaved={(d) => (setData(d), next())} />}
        {step === 'health' && <HealthStep data={data} onSaved={(d) => (setData(d), next())} onBack={back} />}
        {step === 'training' && <TrainingStep data={data} onSaved={(d) => (setData(d), next())} onDocs={(documents) => setData({ ...data, booking: { ...booking, documents } })} onBack={back} />}
        {step === 'sign' && <AgreeSignStep data={data} accountName={accountName} onData={setData} onSaved={(d) => (setData(d), next())} onBack={back} onJump={go} />}
        {step === 'pay' && <PayStep data={data} testMode={testMode} onBack={back} onJump={go} onData={setData} />}
      </div>
    </div>
  );
}

// ───────────────────────── shared bits ─────────────────────────

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink/80">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink/50">{hint}</span>}
    </label>
  );
}

function Actions({ busy, label, onBack, disabled }: { busy: boolean; label: string; onBack?: () => void; disabled?: boolean }) {
  return (
    <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
      {onBack ? (
        <button type="button" className="btn-ghost" onClick={onBack}>
          Back
        </button>
      ) : (
        <span />
      )}
      <button type="submit" className="btn-primary sm:min-w-48" disabled={busy || disabled}>
        {busy ? 'Saving…' : label}
      </button>
    </div>
  );
}

function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-4 rounded-xl bg-clay/10 px-4 py-3 text-sm text-clay">
      {message}
    </p>
  );
}

async function save(bookingId: string, body: Record<string, unknown>) {
  return accountApi<BookingResponse>(`bookings/${bookingId}`, { method: 'PATCH', body });
}

// ───────────────────────── Step: details ─────────────────────────

function DetailsStep({ data, onSaved }: { data: BookingResponse; onSaved: (d: BookingResponse) => void }) {
  const known = data.booking.details ?? null;
  const pre = data.prefill?.details;
  const [d, setD] = useState<BookingDetails>({
    dob: known?.dob ?? pre?.dob ?? '',
    gender: known?.gender ?? pre?.gender ?? '',
    address: known?.address ?? pre?.address ?? '',
    emergencyContact: {
      name: known?.emergencyContact.name ?? pre?.emergencyContact.name ?? '',
      relation: known?.emergencyContact.relation ?? pre?.emergencyContact.relation ?? '',
      phone: known?.emergencyContact.phone ?? pre?.emergencyContact.phone ?? '',
    },
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ec = (k: keyof BookingDetails['emergencyContact'], v: string) => setD({ ...d, emergencyContact: { ...d.emergencyContact, [k]: v } });

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const res = await save(data.booking.id, { details: { ...d, gender: d.gender || undefined } });
        setBusy(false);
        if (res.ok) onSaved(res.data);
        else setError(res.error);
      }}
    >
      {pre && !known && <p className="mb-5 rounded-xl bg-sage/40 px-4 py-3 text-sm text-ink/75">We filled in what the studio already has. Please check it is up to date.</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Date of birth">
          <input type="date" className="field" required value={d.dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setD({ ...d, dob: e.target.value })} />
        </Field>
        <Field label="Gender (optional)">
          <select className="field" value={d.gender} onChange={(e) => setD({ ...d, gender: e.target.value })}>
            <option value="">Prefer not to say</option>
            <option>Female</option>
            <option>Male</option>
            <option>Other</option>
          </select>
        </Field>
      </div>
      <div className="mt-5">
        <Field label="Address">
          <textarea className="field min-h-20" required minLength={5} maxLength={300} value={d.address} onChange={(e) => setD({ ...d, address: e.target.value })} />
        </Field>
      </div>
      <h3 className="mt-8 text-lg font-medium">Emergency contact</h3>
      <p className="mb-4 text-sm text-ink/60">Someone we can call if you are unwell in class.</p>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Name">
          <input className="field" required minLength={2} value={d.emergencyContact.name} onChange={(e) => ec('name', e.target.value)} />
        </Field>
        <Field label="Relationship">
          <input className="field" required minLength={2} placeholder="e.g. Sister" value={d.emergencyContact.relation} onChange={(e) => ec('relation', e.target.value)} />
        </Field>
        <Field label="Mobile">
          <input className="field" required inputMode="tel" placeholder="98765 43210" value={d.emergencyContact.phone} onChange={(e) => ec('phone', e.target.value)} />
        </Field>
      </div>
      <ErrorNote message={error} />
      <Actions busy={busy} label="Save and continue" />
    </form>
  );
}

// ───────────────────────── Step: health ─────────────────────────

function HealthStep({ data, onSaved, onBack }: { data: BookingResponse; onSaved: (d: BookingResponse) => void; onBack: () => void }) {
  const form = data.form!;
  const previous = data.prefill?.previousConsent;
  const start = data.booking.health ?? (previous?.sameWording ? { flags: previous.health.flags, other: previous.health.other ?? undefined } : null);
  const [h, setH] = useState<BookingHealth>({ flags: start?.flags ?? {}, other: start?.other ?? '', notes: data.booking.health?.notes ?? {}, doctorClearance: data.booking.health?.doctorClearance });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasFitOption = form.healthOptions.some((o) => o.key === 'none_fit');
  const ticked = Object.keys(h.flags).filter((k) => h.flags[k] && k !== 'none_fit');
  const highRisk = ticked.some((k) => form.highRiskKeys.includes(k));
  // Most students are fit: they answer with one tap. The list only opens for "I have something to tell you".
  const [telling, setTelling] = useState(!hasFitOption || ticked.length > 0 || !!start?.other?.trim());
  const toggle = (key: string, on: boolean) => {
    const flags = { ...h.flags, [key]: on, none_fit: false };
    const notes = { ...h.notes };
    if (!on) delete notes[key];
    setH({ ...h, flags, notes });
  };

  const submit = async (health: BookingHealth) => {
    setBusy(true);
    setError(null);
    const res = await save(data.booking.id, { health });
    setBusy(false);
    if (res.ok) onSaved(res.data);
    else setError(res.error);
  };

  const previousNote = previous && !data.booking.health && (
    <p className="mb-5 rounded-xl bg-sage/40 px-4 py-3 text-sm text-ink/75">
      {previous.sameWording
        ? `You last filled this in on ${longDate(previous.signedOn)}. We have kept your answers from then — change anything that is different now.`
        : `The form has changed since you last filled it in (${longDate(previous.signedOn)}), so please answer again.`}
    </p>
  );

  if (!telling) {
    const choice = 'block w-full rounded-2xl border-2 p-5 text-left transition hover:border-forest/50 disabled:opacity-60';
    return (
      <div>
        {previousNote}
        <p className="mb-4 font-medium">How is your health right now?</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            className={`${choice} ${h.flags.none_fit ? 'border-forest bg-white' : 'border-forest/15 bg-white/70'}`}
            disabled={busy}
            onClick={() => submit({ flags: { none_fit: true } })}
          >
            <span className="block text-lg font-medium">{busy ? 'Saving…' : 'I’m fit and healthy'}</span>
            <span className="mt-1 block text-sm leading-relaxed text-ink/65">No injuries, health conditions or medication to tell you about.</span>
          </button>
          <button
            type="button"
            className={`${choice} border-forest/15 bg-white/70`}
            disabled={busy}
            onClick={() => {
              setH({ ...h, flags: { ...h.flags, none_fit: false } });
              setTelling(true);
            }}
          >
            <span className="block text-lg font-medium">I have something to tell you</span>
            <span className="mt-1 block text-sm leading-relaxed text-ink/65">
              An injury, a condition, pregnancy, medication… It won’t stop you booking — your trainer will adapt your practice.
            </span>
          </button>
        </div>
        <ErrorNote message={error} />
        <div className="mt-8">
          <button type="button" className="btn-ghost" onClick={onBack}>
            Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ticked.length && !h.other?.trim()) {
          setError('Tick what applies to you, or describe it under "Anything else?".');
          return;
        }
        const notes = Object.fromEntries(Object.entries(h.notes ?? {}).filter(([k, v]) => h.flags[k] && v.trim()));
        await submit({
          flags: Object.fromEntries(ticked.map((k) => [k, true])),
          other: h.other?.trim() || undefined,
          notes,
          doctorClearance: highRisk ? h.doctorClearance : undefined,
        });
      }}
    >
      {previousNote}
      <p className="mb-4 text-sm leading-relaxed text-ink/70">
        Tick everything that applies. Your trainer reads your answers and adapts your practice; they are only shared with your trainers.
        {hasFitOption && (
          <>
            {' '}
            <button type="button" className="font-semibold text-forest underline underline-offset-4" onClick={() => setTelling(false)}>
              I’m fit and healthy after all
            </button>
          </>
        )}
      </p>
      <fieldset className="space-y-2">
        <legend className="sr-only">Health conditions</legend>
        {form.healthOptions
          .filter((o) => o.key !== 'none_fit')
          .map((o) => (
            <div key={o.key} className={`rounded-xl border px-4 py-3 ${h.flags[o.key] ? 'border-forest/40 bg-white' : 'border-forest/10 bg-white/60'}`}>
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" className="mt-1 h-4 w-4 accent-[rgb(var(--forest))]" checked={!!h.flags[o.key]} onChange={(e) => toggle(o.key, e.target.checked)} />
                <span>{o.label}</span>
              </label>
              {h.flags[o.key] && (
                <input
                  className="field mt-3"
                  maxLength={300}
                  placeholder={NOTE_HINT[o.key] ?? 'Anything we should know? (optional)'}
                  value={h.notes?.[o.key] ?? ''}
                  onChange={(e) => setH({ ...h, notes: { ...h.notes, [o.key]: e.target.value } })}
                  aria-label={`Details: ${o.label}`}
                />
              )}
            </div>
          ))}
      </fieldset>
      <div className="mt-5">
        <Field label="Anything else? (optional)">
          <textarea className="field min-h-16" maxLength={1000} value={h.other ?? ''} onChange={(e) => setH({ ...h, other: e.target.value })} />
        </Field>
      </div>
      {highRisk && (
        <fieldset className="mt-6 rounded-2xl bg-amber-50 p-5">
          <legend className="sr-only">Doctor&apos;s clearance</legend>
          <p className="font-medium">
            Has your doctor cleared you to exercise? <span className="font-normal text-ink/60">(optional — it helps your trainer)</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-5">
            {[
              { v: true, l: 'Yes' },
              { v: false, l: 'No / not sure' },
            ].map(({ v, l }) => (
              <label key={l} className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="clearance" className="h-4 w-4 accent-[rgb(var(--forest))]" checked={h.doctorClearance === v} onChange={() => setH({ ...h, doctorClearance: v })} />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <ErrorNote message={error} />
      <Actions busy={busy} label="Save and continue" onBack={onBack} />
    </form>
  );
}

// ───────────────────────── Step: teacher training ─────────────────────────

function TrainingStep({
  data,
  onSaved,
  onDocs,
  onBack,
}: {
  data: BookingResponse;
  onSaved: (d: BookingResponse) => void;
  onDocs: (docs: BookingDocument[]) => void;
  onBack: () => void;
}) {
  const { booking } = data;
  const [t, setT] = useState<BookingTraining>(booking.training ?? { practiceMonths: 0, styles: '', goals: '' });
  const [months, setMonths] = useState(booking.training ? String(booking.training.practiceMonths) : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needCert = booking.course.requiresCertificate && !booking.documents.some((d) => d.kind === 'CERTIFICATE');

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (needCert) {
          setError('Please add your teacher training certificate.');
          return;
        }
        setBusy(true);
        setError(null);
        const res = await save(booking.id, { training: { ...t, practiceMonths: Number(months) || 0, styles: t.styles?.trim() || undefined, goals: t.goals?.trim() || undefined } });
        setBusy(false);
        if (res.ok) onSaved(res.data);
        else setError(res.error);
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="How long have you been practising yoga?" hint="In months — an estimate is fine.">
          <input type="number" min={0} max={600} className="field" required value={months} onChange={(e) => setMonths(e.target.value)} />
        </Field>
        <Field label="Which styles? (optional)">
          <input className="field" maxLength={200} placeholder="e.g. Hatha, Vinyasa" value={t.styles ?? ''} onChange={(e) => setT({ ...t, styles: e.target.value })} />
        </Field>
      </div>
      <div className="mt-5">
        <Field label="What do you hope to get from the training? (optional)">
          <textarea className="field min-h-20" maxLength={1000} value={t.goals ?? ''} onChange={(e) => setT({ ...t, goals: e.target.value })} />
        </Field>
      </div>
      {booking.course.requiresCertificate && (
        <div className="mt-6 rounded-2xl bg-sand/40 p-5">
          <DocumentUpload
            bookingId={booking.id}
            kind="CERTIFICATE"
            documents={booking.documents}
            onChange={onDocs}
            canRemove
            label="Your certificate from a completed foundational (200-hour) training"
          />
        </div>
      )}
      <ErrorNote message={error} />
      <Actions busy={busy} label="Save and continue" onBack={onBack} />
    </form>
  );
}

// ───────────────────────── Step: agree & sign ─────────────────────────

function Check({ checked, onChange, children, optional }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode; optional?: boolean }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-forest/10 bg-white/70 px-4 py-3 text-sm leading-relaxed">
      <input type="checkbox" className="mt-1 h-4 w-4 accent-[rgb(var(--forest))]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        {children}
        {optional && <span className="ml-1 text-ink/50">(optional)</span>}
      </span>
    </label>
  );
}

interface SigState {
  method: 'DRAWN' | 'TYPED';
  name: string;
  image: string | null;
}
const sigBody = (s: SigState) => (s.method === 'DRAWN' ? { method: 'DRAWN', name: s.name.trim(), image: s.image } : { method: 'TYPED', name: s.name.trim() });
const sigReady = (s: SigState) => s.name.trim().length >= 2 && (s.method === 'TYPED' || !!s.image);

/** Typing the name is the default: drawing with a finger on a phone is fiddly. */
function SignatureInput({ value, onChange, who }: { value: SigState; onChange: (s: SigState) => void; who: string }) {
  return (
    <div className="space-y-4">
      <Field label={`${who}: full name`}>
        <input className="field" required minLength={2} maxLength={80} value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} />
      </Field>
      <div role="radiogroup" aria-label="How to sign" className="inline-flex rounded-full bg-ink/5 p-1 text-sm">
        {(['TYPED', 'DRAWN'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={value.method === m}
            className={`rounded-full px-4 py-1.5 font-semibold transition ${value.method === m ? 'bg-white text-forest shadow-sm' : 'text-ink/60'}`}
            onClick={() => onChange({ ...value, method: m })}
          >
            {m === 'TYPED' ? 'Typed name' : 'Draw instead'}
          </button>
        ))}
      </div>
      {value.method === 'DRAWN' ? (
        <SignaturePad label={`${who} signature`} onChange={(image) => onChange({ ...value, image })} />
      ) : (
        <p className="rounded-2xl border border-forest/20 bg-white px-5 py-6 font-serif text-3xl italic text-ink/80">{value.name || 'Your name'}</p>
      )}
    </div>
  );
}

function AgreeSignStep({
  data,
  accountName,
  onData,
  onSaved,
  onBack,
  onJump,
}: {
  data: BookingResponse;
  accountName: string;
  onData: (d: BookingResponse) => void;
  onSaved: (d: BookingResponse) => void;
  onBack: () => void;
  onJump: (s: Step) => void;
}) {
  const { booking } = data;
  const form = data.form!;
  const online = form.clauses.online.length > 0;
  const saved = booking.agreements;
  const savedAll = !!saved && saved.safety && saved.policies && saved.conduct && saved.final && saved.dataProcessing && saved.refundPolicy && (!online || !!saved.online);
  // One tick agrees to everything on the form; each part is still recorded on the signed copy.
  const [agreed, setAgreed] = useState(savedAll);
  const [whatsappOptIn, setWhatsappOptIn] = useState(!!saved?.whatsappOptIn);
  const minor = !!booking.details && ageOn(booking.details.dob, booking.startDate) < 18;
  const [student, setStudent] = useState<SigState>({ method: 'TYPED', name: booking.signed?.name ?? accountName, image: null });
  const [guardian, setGuardian] = useState<SigState>({ method: 'TYPED', name: '', image: null });
  const [relation, setRelation] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = agreed && sigReady(student) && (!minor || (sigReady(guardian) && relation.trim().length >= 2 && phone.trim().length >= 10));
  const sections: { key: string; title: string; items: string[] }[] = [
    { key: 'safety', title: 'Consent, safety & personal responsibility', items: form.clauses.safety },
    { key: 'policies', title: 'Studio policies', items: form.clauses.policies },
    { key: 'conduct', title: 'Code of conduct — I agree to', items: form.clauses.conduct },
    ...(online ? [{ key: 'online', title: 'Online classes', items: form.clauses.online }] : []),
    { key: 'final', title: 'Final acknowledgement', items: form.clauses.final },
    { key: 'privacy', title: 'Your health information and refunds', items: [form.texts.dataProcessing, form.texts.refundPolicy] },
  ];

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ready) return;
        setBusy(true);
        setError(null);
        // Saving the agreement clears an earlier signature, so only save it when something changed.
        if (!savedAll || !!saved?.whatsappOptIn !== whatsappOptIn) {
          const agreements: BookingAgreements = {
            safety: true,
            policies: true,
            conduct: true,
            final: true,
            ...(online && { online: true }),
            dataProcessing: true,
            refundPolicy: true,
            whatsappOptIn,
          };
          const r = await save(booking.id, { agreements });
          if (!r.ok) {
            setBusy(false);
            setError(r.error);
            return;
          }
          onData(r.data);
        }
        const res = await accountApi<BookingResponse>(`bookings/${booking.id}/sign`, {
          method: 'POST',
          body: { signature: sigBody(student), ...(minor ? { guardian: { relation: relation.trim(), phone: phone.trim(), signature: sigBody(guardian) } } : {}) },
        });
        setBusy(false);
        if (res.ok) onSaved(res.data);
        else {
          setError(res.error);
          if (res.step && toStep(res.step) !== 'sign') onJump(toStep(res.step));
        }
      }}
    >
      {booking.signed && (
        <p className="mb-5 rounded-xl bg-sage/40 px-4 py-3 text-sm text-ink/75">
          You signed on {new Date(booking.signed.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })}. Sign again only if you changed something.{' '}
          <button type="button" className="font-semibold text-forest underline" onClick={() => onJump('pay')}>
            Go to payment
          </button>
        </p>
      )}
      <p className="mb-4 text-sm leading-relaxed text-ink/70">
        Please read the consent form, then tick once and sign below. You can download a copy once your booking is confirmed.
      </p>
      <div tabIndex={0} aria-label="Consent form" className="max-h-[55vh] space-y-5 overflow-y-auto rounded-2xl border border-forest/10 bg-white/70 p-5">
        {sections.map((s) => (
          <section key={s.key}>
            <h3 className="font-medium">{s.title}</h3>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink/75">
              {s.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
        <p className="text-sm">
          <Link href="/refund-policy" target="_blank" className="font-semibold text-forest underline underline-offset-4">
            Read the refund policy
          </Link>
        </p>
      </div>
      <div className="mt-4 space-y-3">
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-forest/30 bg-white px-4 py-4 font-medium text-forest">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-[rgb(var(--forest))]" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>
            I have read and agree to all of the above
            {online ? ', including the online class rules' : ''}, the refund policy, and the studio keeping my health answers to share with my trainers.
          </span>
        </label>
        <Check checked={whatsappOptIn} onChange={setWhatsappOptIn} optional>
          {form.texts.whatsapp}
        </Check>
      </div>

      <div className="mt-8">
        <h3 className="text-lg font-medium">Your signature</h3>
        <p className="mb-4 mt-1 text-sm leading-relaxed text-ink/70">
          By signing you confirm your details and health answers are true, and you agree to the consent form above for {booking.course.name}.
        </p>
        <SignatureInput value={student} onChange={setStudent} who="Student" />
      </div>
      {minor && (
        <div className="mt-8 rounded-2xl bg-sand/40 p-5">
          <h3 className="text-lg font-medium">Parent or guardian</h3>
          <p className="mb-4 text-sm text-ink/70">The student is under 18, so a parent or guardian must also sign.</p>
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <Field label="Relationship to the student">
              <input className="field" required placeholder="e.g. Mother" value={relation} onChange={(e) => setRelation(e.target.value)} />
            </Field>
            <Field label="Guardian's mobile">
              <input className="field" required inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
          </div>
          <SignatureInput value={guardian} onChange={setGuardian} who="Guardian" />
        </div>
      )}
      <ErrorNote message={error} />
      <Actions busy={busy} label="Agree and sign" onBack={onBack} disabled={!ready} />
    </form>
  );
}

// ───────────────────────── Step: review & pay ─────────────────────────

function PayStep({
  data,
  testMode,
  onBack,
  onJump,
  onData,
}: {
  data: BookingResponse;
  testMode: boolean;
  onBack: () => void;
  onJump: (s: Step) => void;
  onData: (d: BookingResponse) => void;
}) {
  const router = useRouter();
  const { booking, form } = data;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const price = priceOf(booking);
  const saving = booking.discount ? savingOf(price) : null;
  const deposit = price.depositPaise;
  const due = price.dueNowPaise;
  // Only a course flagged as needing a certificate is checked after paying (none today); everything else is confirmed on payment.
  const review = booking.course.requiresCertificate;

  const pay = async () => {
    setBusy(true);
    setError(null);
    const [ready, res] = await Promise.all([
      loadCheckout(),
      accountApi<BookingResponse & { order: ServerOrder; checkout: CheckoutInfo }>(`bookings/${booking.id}/pay`, { method: 'POST' }),
    ]);
    if (!res.ok) {
      setBusy(false);
      setError({ message: res.error, code: res.code });
      if (res.step) onJump(toStep(res.step));
      // A code that ended or was used up was taken off: show the new price before they pay again.
      if (res.code === 'DISCOUNT_INVALID') {
        const fresh = await accountApi<BookingResponse>(`bookings/${booking.id}`);
        if (fresh.ok) onData(fresh.data);
      }
      return;
    }
    if (!ready) {
      setBusy(false);
      setError({ message: 'The payment window could not load. Check your connection or disable content blockers, then try again.' });
      return;
    }
    try {
      openCheckout({
        order: res.data.order,
        checkout: res.data.checkout,
        onPaid: (orderId) => router.push(`/payment/${orderId}`),
        onClosed: () => {
          setBusy(false);
          setError({ message: `Payment window closed. Your seat stays held for ${form?.holdMinutes ?? 15} minutes — you can try again.` });
        },
        onFailed: (message) => setError({ message }),
      });
    } catch (err) {
      setBusy(false);
      setError({ message: (err as Error).message });
    }
  };

  return (
    <div>
      {testMode && (
        <p className="mb-5 rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">
          <strong>Test mode:</strong> no real money is charged. In the payment window choose <strong>Netbanking</strong>, pick any bank and press <strong>Success</strong>. Don&apos;t scan the QR code with a real UPI app.
        </p>
      )}
      <dl className="space-y-2 text-sm">
        <Row label="Class" value={`${booking.course.name} — ${booking.plan.title}`} />
        {booking.batch && <Row label={batchWord(booking.course.category)} value={batchText(booking.batch)} />}
        <Row label="Starts" value={longDate(booking.startDate)} />
        {booking.mode === 'ONLINE' && <Row label="Where" value="Online — the class link appears in your account" />}
      </dl>

      <section aria-labelledby="price-heading" className="mt-6 overflow-hidden rounded-2xl border border-forest/10 bg-white">
        <div className="space-y-4 p-4 sm:p-5">
          <h3 id="price-heading" className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-ink/50">
            Price
          </h3>
          <div className="flex items-start justify-between gap-6 text-sm">
            <span className="text-ink/75">
              {deposit ? 'Course fee' : 'Fee'}
              <span className="block text-xs text-ink/50">{booking.plan.title}</span>
            </span>
            <span className="text-base text-ink">{rupees(price.fullPaise)}</span>
          </div>
          <DiscountCodes booking={booking} offers={data.offers} offPaise={saving?.offPaise ?? 0} onData={(d) => (setError(null), onData(d))} />
        </div>

        <div className="space-y-3 border-t border-dashed border-forest/15 bg-cream/70 p-4 text-sm sm:p-5">
          {deposit && (
            <>
              {saving && (
                <div className="flex items-baseline justify-between gap-6">
                  <span className="text-ink/75">Fee after discount</span>
                  <span className="flex items-baseline gap-2">
                    <Was paise={price.fullPaise} />
                    <span className="text-ink">{rupees(price.totalPaise)}</span>
                  </span>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-6">
                <span className="text-ink/75">
                  Balance
                  <span className="block text-xs text-ink/50">Invoiced, due a week before the start</span>
                </span>
                <span className="flex items-baseline gap-2">
                  {saving && <Was paise={Number(price.fullPaise) - Number(deposit)} />}
                  <span className="text-ink">{rupees(Number(price.totalPaise) - Number(deposit))}</span>
                </span>
              </div>
            </>
          )}
          <div className={`flex flex-wrap items-end justify-between gap-x-4 gap-y-1 ${deposit ? 'border-t border-forest/10 pt-3' : ''}`}>
            <span className="whitespace-nowrap text-base font-semibold text-ink">{deposit ? 'Deposit to pay now' : 'To pay now'}</span>
            <span className="ml-auto flex items-baseline gap-2">
              {saving && !deposit && <Was paise={price.fullPaise} className="text-base" />}
              <span className="font-display text-3xl leading-none text-forest">
                {saving && !deposit && <span className="sr-only">now </span>}
                {rupees(due)}
              </span>
            </span>
          </div>
          {saving && (
            <div role="status" className="flex animate-pop items-center gap-3 rounded-xl bg-brand/10 px-4 py-3 text-forest">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-cream">
                <CheckIcon className="h-4 w-4" />
              </span>
              <p className="leading-snug">
                <strong>You save {rupees(saving.offPaise)}</strong>
                {saving.percent > 0 ? ` — ${saving.percent}% off the usual price.` : ' on this booking.'}
                {deposit && <span className="block text-forest/80">It comes off your balance; the deposit stays the same.</span>}
              </p>
            </div>
          )}
        </div>
      </section>

      {review && (
        <p className="mt-5 rounded-xl bg-sky-50 px-4 py-3 text-sm leading-relaxed text-sky-900">
          After you pay, the studio checks your certificate — usually within 2 working days — and then confirms your place. If
          it can&apos;t be confirmed, you get a full refund.
        </p>
      )}
      <p className="mt-5 text-sm text-ink/60">We hold your seat for {form?.holdMinutes ?? 15} minutes while you pay.</p>
      <button type="button" className="btn-primary mt-5 w-full !py-4 text-base" onClick={pay} disabled={busy} aria-label={busy ? undefined : `Pay ${rupees(due)}`}>
        {busy ? (
          'Opening secure payment…'
        ) : (
          <>
            Pay {rupees(due)}
            {saving && !deposit && (
              <s className="font-normal text-cream/60 decoration-cream/60" aria-hidden="true">
                {rupees(price.fullPaise)}
              </s>
            )}
          </>
        )}
      </button>
      {error && (
        <div role="alert" className="mt-4 rounded-xl bg-clay/10 px-4 py-3 text-sm text-clay">
          {error.message}
          {error.code === 'BATCH_FULL' && booking.course.slug && (
            <>
              {' '}
              <Link href={`/book/${booking.course.slug}?plan=${booking.plan.id}`} className="font-semibold underline">
                Choose another batch
              </Link>
            </>
          )}
        </div>
      )}
      <div className="mt-6 flex items-center justify-between">
        <button type="button" className="btn-ghost" onClick={onBack}>
          Back
        </button>
        <p className="flex items-center gap-2 text-xs text-ink/50">Secure payment by Razorpay · UPI, cards, netbanking</p>
      </div>
    </div>
  );
}

const noSubscribe = () => () => undefined;
/** Why a share link's code wasn't added when this booking started (saved by the booking page), if it wasn't. */
function useSharedNote(bookingId: string): { code: string; message: string } | null {
  const raw = useSyncExternalStore(
    noSubscribe,
    () => {
      try {
        return sessionStorage.getItem(sharedNoteKey(bookingId));
      } catch {
        return null;
      }
    },
    () => null,
  );
  try {
    const note = raw ? (JSON.parse(raw) as { code?: unknown; message?: unknown }) : null;
    return note && typeof note.code === 'string' && typeof note.message === 'string' ? { code: note.code, message: note.message } : null;
  } catch {
    return null;
  }
}

/**
 * Discount codes in the price card. One code per booking: the best one is already on (the studio's system picks it),
 * and the list shows every other choice with what it saves, or why it can't be used, so the student can swap.
 * A code can still be typed. The totals below update as soon as a code goes on.
 */
function DiscountCodes({
  booking,
  offers,
  offPaise,
  onData,
}: {
  booking: BookingView;
  offers: BookingOffer[] | null | undefined;
  offPaise: number;
  onData: (d: BookingResponse) => void;
}) {
  const [typing, setTyping] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const note = useSharedNote(booking.id);

  // An older server sends no list: show the code on the booking on its own.
  const rows: BookingOffer[] =
    offers ??
    (booking.discount
      ? [{ ...booking.discount, title: null, endsOn: null, newStudentsOnly: false, offPaise: String(offPaise), why: null, fromLink: false, best: true, applied: true }]
      : []);
  const best = rows.find((o) => o.best);
  const applied = rows.find((o) => o.applied);
  const missing = best && !best.applied ? Number(best.offPaise) - Number(applied?.offPaise ?? 0) : 0;

  const apply = async (value: string, which: string) => {
    setBusy(which);
    setError(null);
    const res = await accountApi<BookingResponse>(`bookings/${booking.id}/discount`, { method: 'POST', body: { code: value } });
    setBusy(null);
    if (!res.ok) return setError(res.error);
    try {
      sessionStorage.removeItem(sharedNoteKey(booking.id)); // the student has chosen for themselves now
    } catch {
      // Storage blocked: nothing was saved either.
    }
    setCode('');
    setTyping(false);
    onData(res.data);
  };

  const errorNote = error && (
    <p id="discount-error" role="alert" className="mt-2 text-sm text-clay">
      {error}
    </p>
  );

  const typedForm = (
    <form
      className="rounded-xl border border-forest/10 bg-sand/30 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.trim()) apply(code, 'typed');
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="discount-code" className="flex items-center gap-2 text-sm font-medium text-ink">
          <TagIcon className="h-4 w-4 text-forest" />
          Discount code
        </label>
        <button
          type="button"
          className="text-xs text-ink/50 underline underline-offset-2 hover:text-ink"
          onClick={() => (setTyping(false), setError(null), setCode(''))}
        >
          Cancel
        </button>
      </div>
      <div className="mt-2 flex gap-2">
        <input
          id="discount-code"
          className={`field flex-1 font-semibold uppercase tracking-wider placeholder:font-normal placeholder:normal-case placeholder:tracking-normal ${error ? '!border-clay/50' : ''}`}
          value={code}
          maxLength={20}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          autoFocus
          aria-invalid={!!error}
          aria-describedby={error ? 'discount-error' : undefined}
          onChange={(e) => (setCode(e.target.value.toUpperCase()), setError(null))}
          placeholder="Enter your code"
        />
        <button type="submit" className="btn-ghost shrink-0 bg-white" disabled={!!busy || !code.trim()}>
          {busy === 'typed' ? 'Checking…' : 'Apply'}
        </button>
      </div>
    </form>
  );

  // Nothing to choose from: just the place to type a code.
  if (!rows.length) {
    return (
      <div>
        {note && <p className="mb-2 text-sm leading-relaxed text-ink/60">{note.message}.</p>}
        {typing ? (
          typedForm
        ) : (
          <button
            type="button"
            className="group flex w-full items-center gap-3 rounded-xl border border-dashed border-forest/20 px-4 py-3 text-left text-sm transition hover:border-forest/40 hover:bg-sage/30"
            onClick={() => setTyping(true)}
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sand/70 text-forest">
              <TagIcon />
            </span>
            <span className="flex-1 font-medium text-forest">Have a discount code?</span>
            <span className="text-xs font-semibold text-ink/45 group-hover:text-forest">Add code</span>
          </button>
        )}
        {errorNote}
      </div>
    );
  }

  return (
    <div>
      {/* Why the share link's code isn't listed (it was used before, for example). */}
      {note && !rows.some((o) => o.code === note.code) && <p className="mb-2 text-sm leading-relaxed text-ink/60">{note.message}.</p>}
      <div className="mb-2 flex items-start gap-2">
        <TagIcon className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
        <p className="text-sm font-medium text-ink">
          {rows.length > 1 ? 'Offers for you' : 'Offer'}
          {rows.length > 1 && <span className="block text-xs font-normal text-ink/50">The best one is added for you. Tap Apply to use another.</span>}
        </p>
      </div>
      <ul className="space-y-2" aria-label="Discount codes">
        {rows.map((o) => (
          <OfferRow key={o.code} offer={o} busy={busy} onApply={() => apply(o.code, o.code)} />
        ))}
      </ul>
      {best && !best.applied && missing > 0 && (
        <p className="mt-2 text-sm text-clay">
          You&apos;d save {rupees(missing)} more with {best.code}.
        </p>
      )}
      <div className="mt-3">
        {typing ? (
          typedForm
        ) : (
          <button type="button" className="py-1 text-sm font-medium text-forest underline decoration-forest/30 underline-offset-4 hover:decoration-forest" onClick={() => setTyping(true)}>
            Have another code?
          </button>
        )}
      </div>
      {errorNote}
    </div>
  );
}

/** One code in the list: what it saves and Apply, or Applied; greyed with the reason when it can't be used. */
function OfferRow({ offer: o, busy, onApply }: { offer: BookingOffer; busy: string | null; onApply: () => void }) {
  const usable = o.offPaise != null;
  const details = [o.title, o.label, usable && o.endsOn && offerUntil(o.endsOn), usable && o.newStudentsOnly && 'for new students'].filter(Boolean).join(' · ');
  return (
    <li
      className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-sm transition ${
        o.applied ? 'animate-pop border-brand/45 bg-sage/60' : usable ? 'border-forest/10 bg-white' : 'border-dashed border-forest/10 bg-sand/20'
      }`}
    >
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${o.applied ? 'bg-brand/15 text-forest' : usable ? 'bg-sand/70 text-forest' : 'bg-sand/40 text-ink/30'}`}
      >
        {o.applied ? <CheckIcon /> : <TagIcon />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 leading-snug">
          <span className={`font-semibold uppercase tracking-wider ${usable ? 'text-forest' : 'text-ink/45'}`}>{o.code}</span>
          {o.best && <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[0.7rem] font-semibold text-forest">Best</span>}
          {o.fromLink && <span className="rounded-full bg-sand px-2 py-0.5 text-[0.7rem] font-semibold text-ink/70">From your link</span>}
        </p>
        <p className={`mt-0.5 text-xs leading-relaxed ${usable ? 'text-ink/60' : 'text-ink/45'}`}>{details}</p>
        {!usable && o.why && <p className="text-xs font-medium text-clay/90">{o.why}</p>}
      </div>
      {usable && (
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="font-semibold text-brand">−{rupees(o.offPaise!)}</span>
          {o.applied ? (
            <span className="text-xs font-semibold text-forest">Applied</span>
          ) : (
            <button
              type="button"
              onClick={onApply}
              disabled={!!busy}
              aria-label={`Apply ${o.code}`}
              className="min-h-8 rounded-full border border-forest/20 bg-white px-3.5 text-xs font-semibold text-forest transition hover:border-forest/40 hover:bg-sage/40 disabled:opacity-60"
            >
              {busy === o.code ? 'Applying…' : 'Apply'}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-6">
      <dt className="text-ink/60">{label}</dt>
      <dd className="text-right text-ink">{value}</dd>
    </div>
  );
}
