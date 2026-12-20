import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Destructive button: press and hold (~800ms) to confirm. Enter/Space work too. */
export function HoldButton({
  onConfirm,
  children,
  className = '',
  fillClassName = 'bg-red-200',
  duration = 800,
}: {
  onConfirm: () => void;
  children: React.ReactNode;
  className?: string;
  fillClassName?: string;
  duration?: number;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const start = () => {
    if (timer.current) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setHolding(false);
      onConfirm();
    }, duration);
  };
  const cancel = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const instant = reducedMotion();
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        if (e.button === 0) start();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter' || e.key === ' ') cancel();
      }}
      onBlur={cancel}
      className={`relative overflow-hidden select-none touch-none ${className}`}
      title="Press and hold to confirm"
    >
      <span
        aria-hidden
        className={`absolute inset-0 origin-left ${fillClassName}`}
        style={{
          transform: `scaleX(${holding ? 1 : 0})`,
          transition: instant
            ? 'none'
            : holding
              ? `transform ${duration}ms linear`
              : 'transform 200ms ease-out',
        }}
      />
      <span className="relative">{children}</span>
    </button>
  );
}

/** Primary CTA that leans toward a nearby mouse pointer; label leans a bit further. */
export function MagneticButton({
  children,
  className = '',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const btn = useRef<HTMLButtonElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || reducedMotion()) return;
    const reach = 70;
    const set = (bx: number, by: number, lx: number, ly: number) => {
      if (btn.current) btn.current.style.transform = `translate(${bx}px, ${by}px)`;
      if (label.current) label.current.style.transform = `translate(${lx}px, ${ly}px)`;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !btn.current) return;
      const r = btn.current.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const near =
        Math.abs(dx) < r.width / 2 + reach && Math.abs(dy) < r.height / 2 + reach;
      if (!near) return set(0, 0, 0, 0);
      const c = (v: number, m: number) => Math.max(-m, Math.min(m, v));
      set(c(dx * 0.12, 5), c(dy * 0.12, 5), c(dx * 0.1, 4), c(dy * 0.1, 4));
    };
    const reset = () => set(0, 0, 0, 0);
    window.addEventListener('pointermove', onMove);
    document.addEventListener('pointerleave', reset);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', reset);
    };
  }, []);

  return (
    <button
      ref={btn}
      className={className}
      style={{ transition: 'transform 200ms ease-out' }}
      {...rest}
    >
      <span ref={label} className="inline-flex items-center gap-2" style={{ transition: 'transform 200ms ease-out' }}>
        {children}
      </span>
    </button>
  );
}

/** Submit button that collapses into an indeterminate progress bar while loading. */
export function ProgressButton({
  loading,
  children,
  className = '',
  barClassName = 'bg-indigo-400',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading: boolean; barClassName?: string }) {
  const instant = reducedMotion();
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      aria-busy={loading}
      className={`relative overflow-hidden flex items-center justify-center ${className}`}
      style={{
        height: loading ? 6 : 36,
        padding: loading ? 0 : undefined,
        borderRadius: loading ? 999 : undefined,
        opacity: 1,
        transition: instant ? 'none' : 'height 250ms ease-out, border-radius 250ms ease-out',
      }}
    >
      <span
        className="inline-flex items-center gap-2"
        style={{ opacity: loading ? 0 : 1, transition: instant ? 'none' : 'opacity 150ms ease-out' }}
      >
        {children}
      </span>
      {loading && (
        <>
          <span className="sr-only">Working</span>
          <motion.span
            aria-hidden
            className={`absolute inset-y-0 left-0 rounded-full ${barClassName}`}
            style={{ width: instant ? '100%' : '35%' }}
            animate={instant ? undefined : { x: ['-100%', '290%'] }}
            transition={{ duration: 1.1, ease: 'easeInOut', repeat: Infinity }}
          />
        </>
      )}
    </button>
  );
}

/** Icon swap: old icon fades out and shrinks with a little blur, new one comes in from 0.8 scale and blur (~200ms). */
export function SwapIcon({ id, children }: { id: string | number | boolean; children: React.ReactNode }) {
  const reduce = reducedMotion();
  const away = { opacity: 0, scale: 0.8, filter: 'blur(4px)' };
  return (
    <span className="relative inline-flex items-center justify-center">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={String(id)}
          className="inline-flex"
          initial={reduce ? false : away}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={reduce ? { opacity: 0, transition: { duration: 0 } } : away}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
