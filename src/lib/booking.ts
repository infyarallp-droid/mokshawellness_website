// Types and helpers shared by the booking pages (server and browser).
// Browser-safe: never import lib/content here (it uses server-only Next.js APIs).

/** ₹ amount from paise (same format as lib/content's rupees, usable in client components). */
export const rupees = (paise: string | number) =>
  `₹${(Number(paise) / 100).toLocaleString('en-IN', { maximumFractionDigits: Number(paise) % 100 ? 2 : 0 })}`;

export type BookingStatus = 'DRAFT' | 'PAYMENT_PENDING' | 'UNDER_REVIEW' | 'CONFIRMED' | 'DECLINED' | 'CANCELLED' | 'EXPIRED';

export interface BookingBatch {
  id: string;
  label: string;
  days: string[];
  startTime: string | null;
  endTime: string | null;
  startsOn: string | null;
}

export interface BookingDetails {
  dob: string;
  gender?: string;
  address: string;
  emergencyContact: { name: string; relation: string; phone: string };
}
export interface BookingHealth {
  flags: Record<string, boolean>;
  other?: string;
  notes?: Record<string, string>;
  doctorClearance?: boolean;
}
export interface BookingAgreements {
  safety: boolean;
  policies: boolean;
  conduct: boolean;
  final: boolean;
  online?: boolean;
  dataProcessing: boolean;
  refundPolicy: boolean;
  whatsappOptIn?: boolean;
}
export interface BookingTraining {
  practiceMonths: number;
  styles?: string;
  /** No longer asked; only on bookings saved before the change. */
  attendAll?: boolean;
  goals?: string;
}
export interface BookingDocument {
  id: string;
  kind: 'CERTIFICATE' | 'DOCTOR_NOTE';
  fileName: string | null;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

/** A discount code the studio advertises on the website for a plan; it is added to the booking automatically. */
export interface PlanOffer {
  code: string;
  /** The offer's name, e.g. "New Year Dhamaka" (older APIs do not send it). */
  title?: string | null;
  label: string;
  offPaise: string;
  endsOn: string | null;
  newStudentsOnly: boolean;
}

/** "New Year Dhamaka · 15% off", or just "15% off" when the offer has no name. */
export const offerName = (o: Pick<PlanOffer, 'title' | 'label'>) => (o.title ? `${o.title} · ${o.label}` : o.label);

/** "until 31 Dec" for an offer's last day. */
export const offerUntil = (iso: string) =>
  `until ${new Date(`${iso.slice(0, 10)}T00:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }).replace(' ', '\u00a0')}`;

export interface BookingPrice {
  fullPaise: string;
  offPaise: string;
  totalPaise: string;
  depositPaise: string | null;
  dueNowPaise: string;
}

/** What a booking costs after any discount code (the plan price if the studio's server is older). */
export function priceOf(b: Pick<BookingView, 'price' | 'plan'>): BookingPrice {
  return (
    b.price ?? {
      fullPaise: b.plan.totalPaise,
      offPaise: '0',
      totalPaise: b.plan.totalPaise,
      depositPaise: b.plan.depositPaise,
      dueNowPaise: b.plan.depositPaise ?? b.plan.totalPaise,
    }
  );
}

/** How much a discount code saves, in paise and as a whole percentage of the usual price (null when nothing is off). */
export function savingOf(p: BookingPrice): { offPaise: number; percent: number } | null {
  const off = Number(p.offPaise);
  const full = Number(p.fullPaise);
  if (!(off > 0)) return null;
  return { offPaise: off, percent: full > 0 ? Math.round((off / full) * 100) : 0 };
}

export interface BookingView {
  id: string;
  bookingNo: string;
  status: BookingStatus;
  mode: 'STUDIO' | 'ONLINE';
  course: { id: string; name: string; slug: string | null; category: 'REGULAR' | 'TEACHER_TRAINING'; requiresCertificate: boolean; minAge: number | null };
  plan: { id: string; title: string; pricePaise: string; totalPaise: string; depositPaise: string | null };
  batch: BookingBatch | null;
  startDate: string;
  endDate: string;
  /** After any discount code: the fee in total, how much the code takes off and what Pay charges now. */
  price?: BookingPrice;
  discount?: { code: string; label: string } | null;
  feePaise: string | null;
  amountDuePaise: string | null;
  isDeposit: boolean;
  holdExpiresAt: string | null;
  details: BookingDetails | null;
  health: BookingHealth | null;
  agreements: BookingAgreements | null;
  training: BookingTraining | null;
  signed: { at: string; method: 'DRAWN' | 'TYPED'; name: string } | null;
  documents: BookingDocument[];
  review: { reasons: string[]; startedAt: string | null } | null;
  studentMessage: string | null;
  infoRequestedAt: string | null;
  studentReply: string | null;
  repliedAt: string | null;
  offer: {
    course: string | null;
    plan: string | null;
    batch: BookingBatch | null;
    mode: 'STUDIO' | 'ONLINE';
    startDate: string;
    endDate: string;
    feePaise: string;
    message: string;
    offeredAt: string;
  } | null;
  hasConsentPdf: boolean;
  confirmedAt: string | null;
  createdAt: string;
}

export interface BookingForm {
  templateVersion: number;
  title: string;
  healthOptions: { key: string; label: string }[];
  highRiskKeys: string[];
  clauses: { safety: string[]; policies: string[]; conduct: string[]; final: string[]; online: string[] };
  texts: { dataProcessing: string; refundPolicy: string; whatsapp: string };
  holdMinutes: number;
}

export interface BookingPrefill {
  details: {
    dob: string | null;
    gender: string | null;
    address: string | null;
    emergencyContact: { name: string | null; relation: string | null; phone: string | null };
  };
  previousConsent: { signedOn: string; sameWording: boolean; health: { flags: Record<string, boolean>; other: string | null } } | null;
  /** Returning students: everything is known, so they can confirm it in one tap (older APIs do not send it). */
  quickConfirm?: { signedOn: string; details: BookingDetails; health: BookingHealth; healthSummary: string[] } | null;
}

export interface BookingResponse {
  booking: BookingView;
  form: BookingForm | null;
  prefill?: BookingPrefill | null;
  /** When a booking starts with a share link's code: whether it went on, and if not, why. */
  sharedCode?: SharedCodeOutcome | null;
  /** While it can still be paid: the codes it can choose between (older APIs do not send it). */
  offers?: BookingOffer[] | null;
}

/**
 * A discount code the pay step lists: the website's offers for the class, the share link's code and the code on the
 * booking now. One code per booking; the one taking off the most is put on automatically and the student may swap.
 */
export interface BookingOffer {
  code: string;
  title: string | null;
  label: string;
  endsOn: string | null;
  newStudentsOnly: boolean;
  /** What it takes off this booking; null when this student can't use it. */
  offPaise: string | null;
  /** A few words on why not, e.g. "For new students only". */
  why: string | null;
  fromLink: boolean;
  best: boolean;
  applied: boolean;
}

// ───────────────────────── Share links ─────────────────────────
// A link such as /classes?code=FRIEND10 makes the website remember the code for 30 days and add it to the
// visitor's bookings, so private codes (referrals, partners) need no typing.

/** The same rule as the studio's codes: 3–20 letters, numbers or dashes. */
export const SHARE_CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,19}$/;
export const shareCodeOf = (raw: string | null | undefined) => {
  const code = (raw ?? '').trim().toUpperCase().replace(/\s+/g, '');
  return SHARE_CODE_PATTERN.test(code) ? code : null;
};

/** What a share link's code gives, for the "Code saved" note (GET /api/public/discount-codes/:code). */
export interface SharedCodeInfo {
  code: string;
  title: string | null;
  label: string;
  startsOn: string | null;
  endsOn: string | null;
  newStudentsOnly: boolean;
  courses: { name: string; slug: string; category: 'REGULAR' | 'TEACHER_TRAINING' }[] | null;
}

/** The remembered code on a class's booking page: whether it can be used for this class, and if not, why. */
export interface SharedCodeView {
  code: string;
  title: string | null;
  label: string | null;
  usable: boolean;
  note: string | null;
  /** False: the website forgets it (ended, used up, not a code). */
  keep: boolean;
}

export interface SharedCodeOutcome {
  code: string;
  applied: boolean;
  message: string | null;
  keep: boolean;
}

/** Why a share link's code wasn't added to a booking, kept for its pay step (sessionStorage key; JSON { code, message }). */
export const sharedNoteKey = (bookingId: string) => `mw_code_note:${bookingId}`;

/** Public booking options for one programme (GET /api/public/booking/:slug). */
export interface BookingOptions {
  bookable: boolean;
  course: { id: string; slug: string; name: string; category: 'REGULAR' | 'TEACHER_TRAINING'; mode: 'STUDIO' | 'ONLINE' | 'BOTH'; requiresCertificate: boolean; minAge: number | null; summary: string | null };
  plans: {
    id: string;
    title: string;
    durationType: string;
    durationValue: number | null;
    sessionsPerWeek: number | null;
    pricePaise: string;
    taxPaise: string;
    totalPaise: string;
    depositPaise: string | null;
    /** An advertised code, with the total after it (older APIs do not send it). */
    offer?: (PlanOffer & { totalPaise: string }) | null;
  }[];
  batches: (BookingBatch & { seatsLeft: number | null; full: boolean })[];
  startWindow: { from: string; days: number };
  /** A discount code could be used for this class today (older APIs do not send it). */
  discountCodes?: boolean;
  /** The share link's code the visitor's browser remembers, when there is one. */
  sharedCode?: SharedCodeView | null;
}

export const DAY_NAMES: Record<string, string> = { MON: 'Mon', TUE: 'Tue', WED: 'Wed', THU: 'Thu', FRI: 'Fri', SAT: 'Sat', SUN: 'Sun' };
const DAY_CODES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export const time12 = (hhmm: string | null) => {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};

export function batchSchedule(b: BookingBatch) {
  const days = b.days.length === 7 ? 'Every day' : b.days.map((d) => DAY_NAMES[d] ?? d).join(', ');
  const time = b.startTime ? ` · ${time12(b.startTime)}${b.endTime ? `–${time12(b.endTime)}` : ''}` : '';
  return `${days}${time}`;
}

/**
 * How to show a class time: its name, plus the days/time when the name does not already say them.
 * (Names made on the admin Classes page already read like "Mon, Wed, Fri · 7–8 am".)
 */
export function batchText(b: BookingBatch) {
  const n = b.label.toLowerCase();
  const alreadyDescribed = (b.days.length && (n.includes('every day') || n.includes('mon–') || b.days.every((d) => n.includes((DAY_NAMES[d] ?? d).toLowerCase())))) || (!b.days.length && !b.startTime);
  if (alreadyDescribed) return b.label;
  return [b.label, b.days.length || b.startTime ? batchSchedule(b) : null].filter(Boolean).join(' · ');
}

/** "Class time" for regular classes, "Group" for teacher training — the same words staff use. */
export const batchWord = (category: 'REGULAR' | 'TEACHER_TRAINING') => (category === 'TEACHER_TRAINING' ? 'Group' : 'Class time');

export const addDaysISO = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const weekdayOf = (iso: string) => DAY_CODES[new Date(`${iso}T00:00:00Z`).getUTCDay()];

/** Dates (YYYY-MM-DD) from `from` within `days` that fall on the batch's meeting days. */
export function meetingDates(from: string, days: number, meetingDays: string[], limit = 8): string[] {
  const out: string[] = [];
  for (let i = 0; i <= days && out.length < limit; i++) {
    const iso = addDaysISO(from, i);
    if (!meetingDays.length || meetingDays.includes(weekdayOf(iso))) out.push(iso);
  }
  return out;
}

export const longDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00+05:30`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

export const istToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

/** Full years on a day. */
export function ageOn(dob: string, on: string) {
  const [by, bm, bd] = dob.split('-').map(Number);
  const [y, m, d] = on.split('-').map(Number);
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}

export const STATUS_LABEL: Record<BookingStatus, { label: string; cls: string }> = {
  DRAFT: { label: 'Not finished', cls: 'bg-ink/10 text-ink/70' },
  PAYMENT_PENDING: { label: 'Waiting for payment', cls: 'bg-amber-100 text-amber-800' },
  UNDER_REVIEW: { label: 'Being reviewed', cls: 'bg-sky-100 text-sky-800' },
  CONFIRMED: { label: 'Confirmed', cls: 'bg-brand/15 text-forest' },
  DECLINED: { label: 'Not accepted', cls: 'bg-clay/10 text-clay' },
  CANCELLED: { label: 'Cancelled', cls: 'bg-ink/10 text-ink/60' },
  EXPIRED: { label: 'Expired', cls: 'bg-ink/10 text-ink/60' },
};

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string; code?: string; step?: string };

/** Browser → this website's /api/account/* (which adds the session and forwards to the admin API). */
export async function accountApi<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`/api/account/${path}`, {
      method: init.method ?? 'GET',
      headers: init.body !== undefined ? { 'content-type': 'application/json' } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return { ok: false, status: res.status, error: typeof json.error === 'string' ? json.error : 'Something went wrong. Please try again.', code: json.code as string | undefined, step: json.step as string | undefined };
    }
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, status: 0, error: 'Could not reach the website. Check your connection and try again.' };
  }
}
