// components/PianoRoll/ZoomBarTW.jsx
import React, { useCallback, useEffect, useRef } from "react";

const FULL_RANGE = [0, 100];

export function normalizeWindowRange(range, minWidth = 2) {
  if (!Array.isArray(range) || range.length !== 2 ||
      !Number.isFinite(range[0]) || !Number.isFinite(range[1])) return FULL_RANGE;

  const minimum = Number.isFinite(minWidth) ? Math.min(100, Math.max(1, minWidth)) : 2;
  const [a, b] = range;
  const width = Math.min(100, Math.max(minimum, Math.abs(b - a)));
  const start = Math.max(0, Math.min(100 - width, Math.min(a, b)));
  return [start, start + width];
}

export default function ZoomBarTW({
  windowRange,
  setWindowRange,
  minWindowPercent = 2,
}) {
  const safeRange = normalizeWindowRange(windowRange, minWindowPercent);

  const barRef   = useRef(null);
  const dragRef  = useRef(null);
  const rangeRef = useRef(safeRange);

  useEffect(() => { rangeRef.current = safeRange; }, [safeRange]);

  const pxToPercent = useCallback((dxPx) => {
    const w = barRef.current?.clientWidth || 1;
    return (dxPx / w) * 100;
  }, []);

  const onPointerDown = useCallback((e, mode) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { mode, startX: e.clientX, startRange: rangeRef.current };
  }, []);

  // Pointermove/up — monté une fois
  useEffect(() => {
    const onMove = (e) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = pxToPercent(e.clientX - drag.startX);
      const [s0, e0] = drag.startRange;
      const w = e0 - s0;

      const minimum = Math.min(w, normalizeWindowRange([0, 0], minWindowPercent)[1]);
      if (drag.mode === "left") setWindowRange([Math.max(0, Math.min(e0 - minimum, s0 + dx)), e0]);
      if (drag.mode === "right") setWindowRange([s0, Math.min(100, Math.max(s0 + minimum, e0 + dx))]);
      if (drag.mode === "track") setWindowRange(normalizeWindowRange([s0 + dx, e0 + dx], minWindowPercent));
    };
    const onUp = () => { dragRef.current = null; };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup",   onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup",   onUp);
    };
  }, [pxToPercent, setWindowRange, minWindowPercent]);

  // Wheel — monté une fois, lit rangeRef
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const onWheel = (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const rect      = el.getBoundingClientRect();
      if (!rect.width) return;
      const cursorPct = ((e.clientX - rect.left) / rect.width) * 100;
      const [s, ep]   = rangeRef.current;
      const w         = ep - s;
      const factor    = 1.15;
      const newW      = Math.max(minWindowPercent, Math.min(100, e.deltaY > 0 ? w * factor : w / factor));
      const ratio     = w > 0 ? (cursorPct - s) / w : 0;
      const ns        = cursorPct - ratio * newW;
      setWindowRange(normalizeWindowRange([ns, ns + newW], minWindowPercent));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [setWindowRange, minWindowPercent]);

  const [start, end] = safeRange;

  return (
    <div className="px-0 select-none">
      <div
        ref={barRef}
        className="relative h-7 rounded-md bg-slate-800/80 border border-white/10"
      >
        <div className="absolute inset-1 rounded-sm bg-slate-700/60" />
        <div
          className="absolute top-1 bottom-1 rounded bg-white/20 backdrop-blur-[1px] ring-1 ring-white/20 cursor-grab active:cursor-grabbing"
          style={{ left: `${start}%`, width: `${end - start}%` }}
          onPointerDown={(e) => onPointerDown(e, "track")}
          title="Scroll"
        >
          <div
            className="absolute inset-y-0 -left-1 w-2 rounded-l ring-1 ring-white/40 bg-white/70 cursor-ew-resize"
            onPointerDown={(e) => { e.stopPropagation(); onPointerDown(e, "left"); }}
            title="Zoom gauche"
          />
          <div
            className="absolute inset-y-0 -right-1 w-2 rounded-r ring-1 ring-white/40 bg-white/70 cursor-ew-resize"
            onPointerDown={(e) => { e.stopPropagation(); onPointerDown(e, "right"); }}
            title="Zoom droit"
          />
        </div>
      </div>
    </div>
  );
}
