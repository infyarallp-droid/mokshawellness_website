import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { shareCodeOf } from '@/lib/booking';

// A discount code from a share link (/classes?code=FRIEND10), remembered for 30 days so the visitor's next booking
// gets it without typing. Only this website's server reads it: the booking pages send it to the admin API, which
// lists it among the offers.
//
// The cookie is signed, so a code only gets in through /api/code, where the studio checks it (a limited number of
// times per visitor). A made-up cookie is ignored, so it can't be used to try codes.

export const SHARE_CODE_COOKIE = 'mw_code';
const THIRTY_DAYS = 30 * 24 * 60 * 60;

const signature = (code: string, key: string) => createHmac('sha256', key).update(`share-code:${code}`).digest('base64url').slice(0, 22);

export async function getSharedCode(): Promise<string | null> {
  const key = process.env.WEBSITE_SERVICE_KEY;
  const [code = '', sig = ''] = ((await cookies()).get(SHARE_CODE_COOKIE)?.value ?? '').split('.');
  if (!key || !code || !sig) return null;
  const expected = signature(code, key);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  return shareCodeOf(code);
}

/** Only from a route handler (server components cannot set cookies). */
export async function rememberSharedCode(code: string) {
  const key = process.env.WEBSITE_SERVICE_KEY;
  if (!key) return;
  (await cookies()).set(SHARE_CODE_COOKIE, `${code}.${signature(code, key)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: THIRTY_DAYS,
  });
}

export async function forgetSharedCode() {
  (await cookies()).delete(SHARE_CODE_COOKIE);
}
