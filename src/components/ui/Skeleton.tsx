import React from 'react';
import { cn } from '../../lib/utils';

export function Skeleton({ className }: { className?: string; key?: React.Key }) {
  return <div className={cn('skeleton-shimmer rounded-xl', className)} />;
}

export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-[#060709] flex">
      <div className="hidden lg:flex w-[264px] flex-col gap-4 border-r border-white/[0.06] bg-[#090b0f] p-4">
        <Skeleton className="h-14 w-full rounded-2xl" />
        <div className="space-y-2 pt-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-xl" />
          ))}
        </div>
      </div>
      <div className="flex-1 flex flex-col">
        <div className="h-16 border-b border-white/[0.06] px-6 flex items-center justify-between">
          <Skeleton className="h-9 w-60 rounded-xl" />
          <Skeleton className="h-9 w-32 rounded-xl" />
        </div>
        <div className="p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-80" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Skeleton className="lg:col-span-2 h-80 rounded-2xl" />
            <Skeleton className="h-80 rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
