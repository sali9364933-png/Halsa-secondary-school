import React, { useEffect, useRef, useState } from 'react';

interface AnimatedStatCardProps {
  target: number;
  suffix: string;
  label: string;
  sublabel: string;
}

export const AnimatedStatCard: React.FC<AnimatedStatCardProps> = ({
  target,
  suffix,
  label,
  sublabel,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [value, setValue] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setValue(target);
      setHasAnimated(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          const duration = 1200;
          const start = performance.now();

          const step = (now: number) => {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(Math.round(eased * target));
            if (progress < 1) {
              requestAnimationFrame(step);
            }
          };
          requestAnimationFrame(step);
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasAnimated, target]);

  return (
    <div
      ref={ref}
      className="group rounded-2xl border border-slate-400/20 bg-[#334155]/40 backdrop-blur-md p-7 transition-all duration-300 hover:border-[#F59E0B]/55 hover:-translate-y-1 hover:shadow-[0_20px_44px_-16px_rgba(245,158,11,0.22)]"
    >
      <div className="font-mono text-4xl sm:text-5xl font-semibold tracking-tight text-[#F59E0B] tabular-nums">
        {value}
        <span>{suffix}</span>
      </div>
      <div className="mt-3 text-lg font-semibold text-[#F8FAFC]">{label}</div>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{sublabel}</p>
    </div>
  );
};
