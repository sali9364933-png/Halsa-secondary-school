import React, { useEffect, useRef, useState } from 'react';

type StationeryKind = 'pen' | 'pencil';

interface ActiveDrop {
  id: number;
  kind: StationeryKind;
  leftPct: number;
  durationMs: number;
  swayMidPx: number;
  swayEndPx: number;
  rotStartDeg: number;
  rotMidDeg: number;
  rotEndDeg: number;
}

interface FallingStationeryEffectProps {
  suppressed?: boolean;
}

const INITIAL_DELAY_MS = 8500;
const MIN_GAP_MS = 7500;
const MAX_GAP_MS = 12500;

const PenSvg: React.FC = () => (
  <svg
    viewBox="0 0 40 96"
    className="h-14 w-6 sm:h-16 sm:w-7 drop-shadow-[0_8px_14px_rgba(15,41,77,0.22)]"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Cap top finial */}
    <rect x="16" y="4" width="8" height="5" rx="2.5" fill="#0F294D" />
    {/* Royal blue barrel */}
    <rect
      x="13"
      y="8"
      width="14"
      height="54"
      rx="4"
      fill="#1D4ED8"
      stroke="#FFFFFF"
      strokeWidth="1.5"
    />
    {/* Crisp white shine stripe */}
    <rect x="15.5" y="13" width="2.5" height="36" rx="1.25" fill="#93C5FD" opacity="0.7" />
    {/* Silver/white pocket clip */}
    <rect x="25" y="12" width="3.5" height="24" rx="1.75" fill="#FFFFFF" stroke="#1E3A8A" strokeWidth="1" />
    {/* Center metallic ring */}
    <rect x="12.5" y="38" width="15" height="4" rx="1.5" fill="#EFF6FF" stroke="#1E3A8A" strokeWidth="1" />
    {/* Grip collar */}
    <path d="M13 60H27L24 72H16L13 60Z" fill="#0F294D" />
    {/* Metallic nib */}
    <path d="M16 72H24L20 90L16 72Z" fill="#F8FAFC" stroke="#1E3A8A" strokeWidth="1.2" />
    <line x1="20" y1="76" x2="20" y2="88" stroke="#1D4ED8" strokeWidth="1.2" />
    <circle cx="20" cy="77" r="1.4" fill="#1D4ED8" />
  </svg>
);

const PencilSvg: React.FC = () => (
  <svg
    viewBox="0 0 40 96"
    className="h-14 w-6 sm:h-16 sm:w-7 drop-shadow-[0_8px_14px_rgba(15,41,77,0.22)]"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Eraser */}
    <rect x="14" y="5" width="12" height="9" rx="3" fill="#FDA4AF" stroke="#1E3A8A" strokeWidth="1.2" />
    {/* Ferrule metal band */}
    <rect x="13.5" y="13" width="13" height="6" rx="1" fill="#F1F5F9" stroke="#1E3A8A" strokeWidth="1.2" />
    <line x1="14" y1="16" x2="26" y2="16" stroke="#94A3B8" strokeWidth="1" />
    {/* Hexagonal Royal Blue & White pencil body */}
    <rect x="13.5" y="19" width="13" height="49" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.2" />
    <rect x="17.5" y="19" width="5" height="49" fill="#EFF6FF" />
    <rect x="22.5" y="19" width="4" height="49" fill="#1E40AF" />
    {/* Sharpened wood cone */}
    <path d="M13.5 68H26.5L20 89L13.5 68Z" fill="#FDE68A" stroke="#1E3A8A" strokeWidth="1.2" />
    {/* Graphite tip */}
    <path d="M17.8 81.5H22.2L20 89L17.8 81.5Z" fill="#0F294D" />
  </svg>
);

function createDrop(id: number, kind: StationeryKind): ActiveDrop {
  const dir = Math.random() > 0.5 ? 1 : -1;
  return {
    id,
    kind,
    leftPct: 8 + Math.random() * 80,
    durationMs: 4300 + Math.round(Math.random() * 1100),
    swayMidPx: dir * (16 + Math.round(Math.random() * 20)),
    swayEndPx: -dir * (10 + Math.round(Math.random() * 16)),
    rotStartDeg: dir * (-14 - Math.round(Math.random() * 16)),
    rotMidDeg: dir * (10 + Math.round(Math.random() * 16)),
    rotEndDeg: dir * (28 + Math.round(Math.random() * 20)),
  };
}

export const FallingStationeryEffect: React.FC<FallingStationeryEffectProps> = ({
  suppressed = false,
}) => {
  const [activeDrop, setActiveDrop] = useState<ActiveDrop | null>(null);
  const dropCounterRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let nextTimer = 0;
    let clearTimer = 0;
    let cancelled = false;

    const scheduleNext = (delayMs: number) => {
      window.clearTimeout(nextTimer);
      nextTimer = window.setTimeout(() => {
        if (cancelled) return;
        if (document.hidden || suppressed) {
          scheduleNext(3000);
          return;
        }

        dropCounterRef.current += 1;
        const kind: StationeryKind =
          dropCounterRef.current % 2 === 1 ? 'pen' : 'pencil';
        const drop = createDrop(dropCounterRef.current, kind);
        setActiveDrop(drop);

        window.clearTimeout(clearTimer);
        clearTimer = window.setTimeout(() => {
          if (!cancelled) {
            setActiveDrop((cur) => (cur?.id === drop.id ? null : cur));
          }
        }, drop.durationMs + 150);

        const nextGap =
          MIN_GAP_MS + Math.round(Math.random() * (MAX_GAP_MS - MIN_GAP_MS));
        scheduleNext(nextGap);
      }, delayMs);
    };

    scheduleNext(INITIAL_DELAY_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(nextTimer);
      window.clearTimeout(clearTimer);
    };
  }, [suppressed]);

  if (!activeDrop || suppressed) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
    >
      <div
        key={activeDrop.id}
        className="animate-fall-stationery absolute top-0"
        style={
          {
            left: `${activeDrop.leftPct}%`,
            animationDuration: `${activeDrop.durationMs}ms`,
            '--sway-mid': `${activeDrop.swayMidPx}px`,
            '--sway-end': `${activeDrop.swayEndPx}px`,
            '--rot-start': `${activeDrop.rotStartDeg}deg`,
            '--rot-mid': `${activeDrop.rotMidDeg}deg`,
            '--rot-end': `${activeDrop.rotEndDeg}deg`,
          } as React.CSSProperties
        }
      >
        {activeDrop.kind === 'pen' ? <PenSvg /> : <PencilSvg />}
      </div>
    </div>
  );
};
