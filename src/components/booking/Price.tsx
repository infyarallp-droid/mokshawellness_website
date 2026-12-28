// Price pieces shared by the booking pages: the usual price struck out next to the new one, and how much a
// discount code saves. No hooks, so the payment page (a server component) can use them too.
import { rupees, savingOf, type BookingPrice } from '@/lib/booking';

export function TagIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 12.2V4a1 1 0 0 1 1-1h8.2a1 1 0 0 1 .7.3l8 8a1.5 1.5 0 0 1 0 2.1l-7.5 7.5a1.5 1.5 0 0 1-2.1 0l-8-8a1 1 0 0 1-.3-.7Z" />
      <circle cx="7.6" cy="7.6" r="1.4" />
    </svg>
  );
}

export function CheckIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

/** The usual price, struck out (read out as "usual price"). */
export function Was({ paise, className = '' }: { paise: string | number; className?: string }) {
  return (
    <s className={`text-ink/40 decoration-clay/60 decoration-[1.5px] ${className}`}>
      <span className="sr-only">Usual price </span>
      {rupees(paise)}
    </s>
  );
}

/** "₹2,500 ₹2,125": the price, with the usual one struck out before it when a code takes something off. */
export function PriceNow({ price, size = 'text-2xl', className = '' }: { price: BookingPrice; size?: string; className?: string }) {
  const saving = savingOf(price);
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 ${className}`}>
      {saving && <Was paise={price.fullPaise} className="text-sm" />}
      <span className={`font-display leading-none text-forest ${size}`}>
        {saving && <span className="sr-only">now </span>}
        {rupees(price.totalPaise)}
      </span>
    </span>
  );
}

/** A short green line: "You save ₹375 · 15% off". */
export function SaveBadge({ price, className = '' }: { price: BookingPrice; className?: string }) {
  const saving = savingOf(price);
  if (!saving) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-brand/15 px-2.5 py-1 text-xs font-semibold text-forest ${className}`}>
      <TagIcon className="h-3.5 w-3.5" />
      You save {rupees(saving.offPaise)}
      {saving.percent > 0 && <span className="font-normal text-forest/80">· {saving.percent}% off</span>}
    </span>
  );
}

/** After paying: "You saved ₹375 with code NEWYEAR20 (15% off)". */
export function SavedNote({
  price,
  discount,
  isDeposit,
  className = '',
}: {
  price: BookingPrice;
  discount: { code: string; label: string } | null | undefined;
  isDeposit?: boolean;
  className?: string;
}) {
  const saving = savingOf(price);
  if (!saving || !discount) return null;
  return (
    <p className={`flex items-center gap-3 rounded-xl bg-brand/10 px-4 py-3 text-sm leading-relaxed text-forest ${className}`}>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand/15">
        <TagIcon />
      </span>
      <span>
        You saved <strong>{rupees(saving.offPaise)}</strong> with code <strong className="tracking-wide">{discount.code}</strong> ({discount.label})
        {isDeposit ? ' — it came off your balance' : ''}.
      </span>
    </p>
  );
}
