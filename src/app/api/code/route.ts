import { NextResponse } from 'next/server';
import { adminFetch, clientIpFrom } from '@/lib/server/admin-api';
import { errorResponse, isSameOrigin, jsonError, readJson } from '@/lib/server/request';
import { forgetSharedCode, rememberSharedCode } from '@/lib/server/share-code';
import { shareCodeOf, type SharedCodeInfo } from '@/lib/booking';

export const runtime = 'nodejs';
// The admin API is on a free tier that sleeps when idle; give it time to wake.
export const maxDuration = 60;

// POST /api/code — { code } from a share link: checked with the studio, then remembered for 30 days.
// DELETE /api/code — forget it (used up, ended, or no longer valid).
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, 'Not allowed');
  const code = shareCodeOf(String((await readJson(request))?.code ?? ''));
  if (!code) return jsonError(404, "That code isn't valid");
  try {
    const res = await adminFetch(`/api/public/discount-codes/${encodeURIComponent(code)}`, {
      clientIp: clientIpFrom(request.headers),
      userAgent: request.headers.get('user-agent'),
    });
    const body = (await res.json().catch(() => ({}))) as { code?: SharedCodeInfo; error?: string };
    if (!res.ok || !body.code) return jsonError(res.status === 200 ? 502 : res.status, body.error ?? "That code isn't valid");
    await rememberSharedCode(body.code.code);
    return NextResponse.json({ ok: true, code: body.code }, { headers: { 'cache-control': 'private, no-store' } });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, 'Not allowed');
  await forgetSharedCode();
  return NextResponse.json({ ok: true });
}
