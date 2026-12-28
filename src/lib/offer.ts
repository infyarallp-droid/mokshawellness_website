import { offerUntil } from './booking';
import type { FeaturedOffer } from './content';

/** The offer works until the end of its last day, India time. */
export const offerEndsAt = (endsOn: string | null) => (endsOn ? new Date(`${endsOn.slice(0, 10)}T00:00:00+05:30`).getTime() + 86_400_000 : null);

/** The big number on the banner: "15%" / "₹1,000". */
export const offerAmount = (o: FeaturedOffer) =>
  o.kind === 'PERCENT' ? `${o.percentOff}%` : `₹${(Number(o.amountOffPaise ?? 0) / 100).toLocaleString('en-IN')}`;

const listOf = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/** "Flat 15% off every class and course" / "₹700 off Morning Hatha". */
export const offerLine = (o: FeaturedOffer) => (o.courses ? `${o.label} ${listOf(o.courses.map((c) => c.name))}` : `Flat ${o.label} every class and course`);

/** The offer's name, or the line itself when it has none. */
export const offerTitle = (o: FeaturedOffer) => o.title || offerLine(o);

/** Short enough for one line on a phone: "₹1,000 off every class" / "New Year Dhamaka · 15% off". */
export const offerShort = (o: FeaturedOffer) =>
  o.title
    ? `${o.title} · ${o.label}`
    : !o.courses
      ? `${o.label} every class`
      : o.courses.length === 1
        ? `${o.label} ${o.courses[0].name}`
        : `${o.label} selected classes`;

type Kind = 'REGULAR' | 'TEACHER_TRAINING';
const PAGE: Record<Kind, string> = { REGULAR: '/classes', TEACHER_TRAINING: '/teacher-training' };
/** The id of each page's class list; the offer bar sits at its top. */
export const OFFER_LIST_ID: Record<Kind, string> = { REGULAR: 'classes', TEACHER_TRAINING: 'courses' };

/** Whether the offer is for some classes of this kind (the page then shows its offer bar). */
export const offerAppliesTo = (o: FeaturedOffer, category: Kind) => !o.courses || o.courses.some((c) => c.category === category);

/**
 * Where "Book now" goes: the list of classes the offer is for, on the page you are already on when that page
 * has some (so Teacher Training does not send people to the Classes page), otherwise on their own page.
 * An offer for one class goes straight to that class.
 */
export function offerHref(o: FeaturedOffer, pathname = ''): string {
  const here = (Object.keys(PAGE) as Kind[]).find((k) => PAGE[k] === pathname);
  const kinds = o.courses ? [...new Set(o.courses.map((c) => c.category))] : [];
  const kind: Kind = here && offerAppliesTo(o, here) ? here : kinds.length === 1 ? kinds[0] : 'REGULAR';
  const its = o.courses?.filter((c) => c.category === kind) ?? [];
  return `${PAGE[kind]}#${its.length === 1 ? its[0].slug : OFFER_LIST_ID[kind]}`;
}

/** "Thursday, 31 December". */
export const offerLastDay = (endsOn: string) =>
  new Date(`${endsOn.slice(0, 10)}T00:00:00+05:30`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });

/** Whole days left after today (0 = today is the last day), from the time left until the offer ends at midnight. */
export const daysAfterToday = (msLeft: number) => Math.max(0, Math.ceil(msLeft / 86_400_000) - 1);

/** A ticking countdown is kept for the last three days; before that, the last day is enough. */
export const countdownSoon = (msLeft: number | null) => msLeft != null && daysAfterToday(msLeft) <= 2;

/** "ends tonight" / "ends tomorrow" / "4 days left" / "until 31 Dec" (also before the page can tell the time). */
export function offerWhen(endsOn: string, msLeft: number | null): string {
  const d = msLeft == null ? null : daysAfterToday(msLeft);
  if (d === 0) return 'ends tonight';
  if (d === 1) return 'ends tomorrow';
  if (d != null && d < 7) return `${d + 1} days left`;
  return offerUntil(endsOn);
}
