'use client';

import { useEffect, useRef, useState } from 'react';

/** Finger / mouse / stylus signature. Calls onChange with a PNG data URL, or null when cleared. */
export default function SignaturePad({ onChange, label }: { onChange: (dataUrl: string | null) => void; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [empty, setEmpty] = useState(true);

  // Size the drawing surface once, for sharp lines on high-density screens. (Resizing a canvas clears it.)
  useEffect(() => {
    prepare(canvasRef.current);
  }, []);

  const clear = () => {
    prepare(canvasRef.current);
    setEmpty(true);
    onChange(null);
  };

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = point(e);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !last.current) return;
    const ctx = e.currentTarget.getContext('2d')!;
    const p = point(e);
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
    if (empty) setEmpty(false);
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    if (!empty && canvasRef.current) onChange(canvasRef.current.toDataURL('image/png'));
  };

  return (
    <div>
      <div className="relative rounded-2xl border border-forest/20 bg-white">
        <canvas
          ref={canvasRef}
          aria-label={label}
          role="img"
          className="h-40 w-full touch-none rounded-2xl"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={up}
        />
        {empty && <span className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm text-ink/35">Sign here</span>}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 bottom-8 border-b border-dashed border-forest/20" />
      </div>
      <button type="button" className="mt-2 text-sm font-semibold text-forest underline underline-offset-4" onClick={clear}>
        Clear
      </button>
    </div>
  );
}

function prepare(canvas: HTMLCanvasElement | null) {
  if (!canvas) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const { width, height } = canvas.getBoundingClientRect();
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(ratio, ratio);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1b1b1b';
}
