'use client';

import { useState } from 'react';
import { accountApi, type BookingDocument } from '@/lib/booking';

const MAX_BYTES = 3 * 1024 * 1024;

/** Photos are shrunk in the browser (phone photos are often 5+ MB); PDFs are sent as they are. */
async function toDataUrl(file: File): Promise<string> {
  const read = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(new Error('The file could not be read'));
      r.readAsDataURL(blob);
    });
  if (file.type === 'application/pdf') {
    if (file.size > MAX_BYTES) throw new Error('This PDF is larger than 3 MB. Please send a smaller copy or a photo of it.');
    return read(file);
  }
  if (!file.type.startsWith('image/')) throw new Error('Choose a photo or a PDF.');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This photo format is not supported here. Please choose a JPG or PNG, or a PDF.');
  }
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL('image/jpeg', 0.85);
  if (url.length * 0.75 > MAX_BYTES) throw new Error('This photo is too large. Please try a smaller one.');
  return url;
}

export default function DocumentUpload({
  bookingId,
  kind,
  documents,
  onChange,
  canRemove,
  label,
}: {
  bookingId: string;
  kind: 'CERTIFICATE' | 'DOCTOR_NOTE';
  documents: BookingDocument[];
  onChange: (docs: BookingDocument[]) => void;
  canRemove: boolean;
  label: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mine = documents.filter((d) => d.kind === kind);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const dataUrl = await toDataUrl(file);
      const res = await accountApi<{ document: BookingDocument }>(`bookings/${bookingId}/documents`, { method: 'POST', body: { kind, fileName: file.name, dataUrl } });
      if (!res.ok) throw new Error(res.error);
      onChange([...documents, res.data.document]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    const res = await accountApi(`bookings/${bookingId}/documents/${id}`, { method: 'DELETE' });
    if (res.ok) onChange(documents.filter((d) => d.id !== id));
    else setError(res.error);
  };

  return (
    <div>
      <p className="mb-2 text-sm font-medium text-ink/80">{label}</p>
      {mine.length > 0 && (
        <ul className="mb-3 space-y-2">
          {mine.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 rounded-xl bg-sage/40 px-4 py-2 text-sm">
              <span className="truncate">✓ {d.fileName ?? (d.mimeType === 'application/pdf' ? 'Document.pdf' : 'Photo')}</span>
              {canRemove && (
                <button type="button" className="font-semibold text-clay underline" onClick={() => remove(d.id)}>
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <label className={`btn-ghost cursor-pointer ${busy ? 'pointer-events-none opacity-60' : ''}`}>
        {busy ? 'Uploading…' : mine.length ? 'Add another file' : 'Choose a photo or PDF'}
        <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} disabled={busy} />
      </label>
      <p className="mt-2 text-xs text-ink/50">A clear photo or PDF, up to 3 MB. Only the studio team can see it.</p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-clay">
          {error}
        </p>
      )}
    </div>
  );
}
