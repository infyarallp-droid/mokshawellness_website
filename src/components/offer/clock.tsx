'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { countdownSoon, daysAfterToday, offerLastDay, offerWhen } from '@/lib/offer';

const subscribe = (tick: () => void) => {
  const t = setInterval(tick, 1000);
  return () => clearInterval(t);
};
const nowSecond = () => Math.floor(Date.now() / 1000);
const notYet = () => null;

/** Milliseconds until endsAt, ticking every second; null on the server and before the page is interactive. */
function useTimeLeft(endsAt: number | null): number | null {
  const now = useSyncExternalStore(subscribe, nowSecond, notYet);
  if (now == null || endsAt == null) return null;
  return Math.max(0, endsAt - now * 1000);
}

const pad = (n: number) => String(n).padStart(2, '0');
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function parts(ms: number) {
  const s = Math.floor(ms / 1000);
  return { d: Math.floor(s / 86_400), h: Math.floor((s % 86_400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/** Shows its children until the offer ends (a page opened before midnight hides the offer at midnight). */
export function OfferGate({ endsAt, children }: { endsAt: number | null; children: ReactNode }) {
  return useTimeLeft(endsAt) === 0 ? null : <>{children}</>;
}

/** "ends tonight" / "4 days left" / "until 31 Dec", as plain text. */
export function OfferWhen({ endsAt, endsOn, upper = false }: { endsAt: number; endsOn: string; upper?: boolean }) {
  const when = offerWhen(endsOn, useTimeLeft(endsAt));
  return <>{upper ? capital(when) : when}</>;
}

/** A small pill with the same words, pulsing in the last three days (the offer bar on the class pages). */
export function EndsChip({ endsAt, endsOn }: { endsAt: number; endsOn: string }) {
  const left = useTimeLeft(endsAt);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-amber-100 ring-1 ring-inset ring-white/15">
      {countdownSoon(left) && <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />}
      {capital(offerWhen(endsOn, left))}
    </span>
  );
}

/** Days · Hours · Mins · Secs tiles (no Days tile on the last day). */
function CountdownTiles({ endsAt, days }: { endsAt: number; days: boolean }) {
  const left = useTimeLeft(endsAt);
  const p = left == null ? null : parts(left);
  const tiles: [string, number | undefined][] = [
    ...(days ? ([['Days', p?.d]] as [string, number | undefined][]) : []),
    ['Hours', p?.h],
    ['Mins', p?.m],
    ['Secs', p?.s],
  ];
  return (
    <div aria-hidden="true" className="flex justify-center gap-2 sm:gap-3 md:justify-start">
      {tiles.map(([label, v], i) => (
        <div key={label} className="flex items-start gap-2 sm:gap-3">
          <div className="w-[3.75rem] rounded-2xl bg-white/[0.07] px-1.5 pb-2 pt-2.5 text-center ring-1 ring-inset ring-white/15 backdrop-blur-sm min-[380px]:w-[4.1rem] sm:w-[4.75rem] sm:px-2">
            <span className="block font-display text-[1.8rem] leading-none tabular-nums text-cream min-[380px]:text-[2rem] sm:text-[2.6rem]">{v == null ? '––' : pad(v)}</span>
            <span className="mt-1.5 block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-cream/55 min-[380px]:tracking-[0.2em]">{label}</span>
          </div>
          {i < tiles.length - 1 && <span className="hidden pt-3 font-display text-2xl text-amber-200/50 sm:block">:</span>}
        </div>
      ))}
    </div>
  );
}

/**
 * The banner's time row. In the last three days: a ticking countdown under "Last day — ends at midnight tonight".
 * Before that (and before the page can tell the time): just "Until Thursday, 31 December".
 */
export function OfferTime({ endsAt, endsOn }: { endsAt: number; endsOn: string }) {
  const left = useTimeLeft(endsAt);
  if (left == null || !countdownSoon(left)) {
    return (
      <p className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] px-4 py-2 text-sm text-cream/85 ring-1 ring-inset ring-white/15">
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-amber-200" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
          <path d="M3.5 10h17M8 3v4M16 3v4" />
        </svg>
        Until {offerLastDay(endsOn)}
      </p>
    );
  }
  const lastDay = daysAfterToday(left) === 0;
  return (
    <div>
      <p className="text-sm font-medium text-amber-100">{lastDay ? 'Last day — ends at midnight tonight' : `Ends at midnight, ${offerLastDay(endsOn)}`}</p>
      <div className="mt-3">
        <CountdownTiles endsAt={endsAt} days={!lastDay} />
      </div>
    </div>
  );
}

/** The strip's chip: "Ends in 2d 04:12:33" in the last three days, otherwise "5 days left" / "Until 31 Dec". */
export function CountdownChip({ endsAt, endsOn, className = '' }: { endsAt: number; endsOn: string; className?: string }) {
  const left = useTimeLeft(endsAt);
  const p = countdownSoon(left) ? parts(left!) : null;
  return (
    <span className={`items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-0.5 text-xs font-medium tabular-nums text-amber-100 ring-1 ring-inset ring-white/10 ${className}`}>
      {p ? (
        <>
          <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />
          <span className="sr-only">{offerWhen(endsOn, left)}</span>
          <span aria-hidden="true">
            Ends in {p.d > 0 ? `${p.d}d ` : ''}
            {pad(p.h)}:{pad(p.m)}:{pad(p.s)}
          </span>
        </>
      ) : (
        capital(offerWhen(endsOn, left))
      )}
    </span>
  );
}

/** The code on a ticket, with a copy button (the code is added automatically when booking, but people share it). */
export function CopyCode({ code, className = '' }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the code is on screen to read.
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className={`group inline-flex items-center gap-3 rounded-full border border-dashed border-amber-200/50 bg-white/[0.04] py-2 pl-4 pr-2 text-sm text-cream transition hover:border-amber-200 hover:bg-white/10 ${className}`}
    >
      <span className="text-cream/60">Code</span>
      <span className="font-mono font-semibold tracking-[0.14em] text-amber-100">{code}</span>
      <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-cream transition group-hover:bg-white/20" aria-live="polite">
        {copied ? 'Copied ✓' : 'Copy'}
      </span>
    </button>
  );
}
