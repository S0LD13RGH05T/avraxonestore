import React from 'react';
import { cn } from '../../lib/utils';

type BadgeTone = 'emerald' | 'rose' | 'amber' | 'sky' | 'gold' | 'neutral';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  className?: string;
  children?: React.ReactNode;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  emerald: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25',
  rose: 'bg-rose-500/12 text-rose-300 border-rose-500/25',
  amber: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
  sky: 'bg-sky-500/12 text-sky-300 border-sky-500/25',
  gold: 'bg-[#e5b96f]/12 text-[#f0ce91] border-[#e5b96f]/25',
  neutral: 'bg-white/5 text-zinc-300 border-white/10',
};

export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap',
        TONE_CLASSES[tone],
        className
      )}
      {...props}
    />
  );
}
