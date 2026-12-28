'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { offerUntil, shareCodeOf, type SharedCodeInfo } from '@/lib/booking';
import { TagIcon } from './booking/Price';

type Note = { saved: true; info: SharedCodeInfo } | { saved: false; code: string; error: string };

/** The booking pages say it themselves (the booking page prices with the code, the pay step shows it). */
const QUIET = /^\/(book|account)(\/|$)/;

const listOf = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const todayInIndia = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const longDay = (iso: string) => new Date(`${iso}T00:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });

/**
 * A share link (/classes?code=FRIEND10): the code is checked with the studio and remembered for 30 days, so the next
 * booking gets it without typing. A small note says so; the code is then taken out of the address bar.
 */
export default function ShareCodeNote() {
  const pathname = usePathname() ?? '';
  const [note, setNote] = useState<Note | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const raw = url.searchParams.get('code');
    if (raw == null) return;
    url.searchParams.delete('code');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    const code = shareCodeOf(raw) ?? raw.trim().slice(0, 20).toUpperCase();
    fetch('/api/code', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as { code?: SharedCodeInfo; error?: string };
        setNote(res.ok && body.code ? { saved: true, info: body.code } : { saved: false, code, error: body.error ?? "That code isn't valid" });
      })
      .catch(() => undefined); // Offline: nothing saved and nothing to say.
  }, [pathname]);

  if (!note || QUIET.test(pathname)) return null;

  let title: string;
  let lines: string[];
  if (note.saved) {
    const c = note.info;
    const scope = c.courses ? listOf(c.courses.map((x) => x.name)) : 'every class';
    title = `Code ${c.code} saved`;
    lines = [
      `${c.title ? `${c.title}: ` : ''}${c.label} ${scope}. It's added for you when you book.`,
      [c.newStudentsOnly && 'For new students', c.startsOn && c.startsOn > todayInIndia() && `From ${longDay(c.startsOn)}`, c.endsOn && `${offerUntil(c.endsOn).replace(/^u/, 'U')}`]
        .filter(Boolean)
        .join(' · '),
    ].filter(Boolean);
  } else {
    title = `Code ${note.code} can't be used`;
    lines = [`${note.error}.`];
  }

  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-24 z-50 animate-pop rounded-2xl bg-white p-4 pr-12 shadow-[0_24px_60px_-20px_rgb(var(--forest)/0.45)] ring-1 ring-forest/10 sm:inset-x-0 sm:bottom-6 sm:mx-auto sm:w-[26rem]"
    >
      <div className="flex items-start gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${note.saved ? 'bg-brand/15 text-forest' : 'bg-clay/10 text-clay'}`}>
          <TagIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0 text-sm leading-relaxed">
          <p className="font-semibold text-forest">{title}</p>
          {lines.map((l, i) => (
            <p key={i} className={i === 0 ? 'text-ink/75' : 'mt-0.5 text-xs text-ink/55'}>
              {l}
            </p>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setNote(null)}
        aria-label="Close"
        className="absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-full text-ink/45 transition hover:bg-sand/60 hover:text-ink"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </div>
  );
}
