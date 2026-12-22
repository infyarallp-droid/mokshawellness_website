// Video link helpers shared by the click-to-play player (a client component) and the
// blog article renderer (a server component), so they live outside any 'use client' file.

export type VideoSource = 'YOUTUBE' | 'VIMEO' | 'UPLOAD';

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([A-Za-z0-9_-]{6,})/);
  return m?.[1] ?? null;
}

export const vimeoId = (url: string) => url.match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1] ?? null;

/**
 * What kind of video an address points to: a YouTube or Vimeo page, or an uploaded
 * MP4/WebM/MOV file. Anything else (a photo, a broken link) is not a video.
 */
export function videoSourceOf(url: string): VideoSource | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, '');
  if ((host === 'youtube.com' || host === 'youtu.be') && youtubeId(url)) return 'YOUTUBE';
  if ((host === 'vimeo.com' || host === 'player.vimeo.com') && vimeoId(url)) return 'VIMEO';
  if (/\.(mp4|webm|mov)$/i.test(u.pathname)) return 'UPLOAD';
  return null;
}
