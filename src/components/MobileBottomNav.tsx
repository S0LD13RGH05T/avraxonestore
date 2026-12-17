import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  BarChart3,
  CalendarDays,
  CircleAlert,
  Grid3X3,
  History,
  LayoutDashboard,
  PieChart,
  Repeat,
  Settings,
  Target,
  TrendingUp,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useFinance } from '../hooks/useFinance';
import { getVisibleModules, isTabVisible } from '../lib/moduleVisibility';
import { cn } from '../lib/utils';
import type { TabType } from '../types/finance';

interface MobileBottomNavProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
}

const SECONDARY_ITEMS: Array<{
  id: TabType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}> = [
  { id: 'budgets', label: 'Orçamentos', icon: PieChart, color: 'text-emerald-300 bg-emerald-500/12 border-emerald-500/25' },
  { id: 'recurring', label: 'Recorrências', icon: Repeat, color: 'text-[#f0ce91] bg-[#e5b96f]/12 border-[#e5b96f]/25' },
  { id: 'investments', label: 'Investimentos', icon: TrendingUp, color: 'text-sky-300 bg-sky-500/12 border-sky-500/25' },
  { id: 'clients', label: 'Clientes', icon: Users, color: 'text-teal-300 bg-teal-500/12 border-teal-500/25' },
  { id: 'traffic', label: 'Tráfego', icon: Zap, color: 'text-amber-300 bg-amber-500/12 border-amber-500/25' },
  { id: 'debts', label: 'Dívidas', icon: CircleAlert, color: 'text-rose-300 bg-rose-500/12 border-rose-500/25' },
  { id: 'reports', label: 'Relatórios', icon: BarChart3, color: 'text-emerald-300 bg-emerald-500/12 border-emerald-500/25' },
  { id: 'history', label: 'Histórico', icon: History, color: 'text-sky-300 bg-sky-500/12 border-sky-500/25' },
  { id: 'settings', label: 'Ajustes', icon: Settings, color: 'text-zinc-200 bg-white/[0.06] border-white/15' },
];

export default function MobileBottomNav({ activeTab, setActiveTab }: MobileBottomNavProps) {
  const { profile } = useAuth();
  const finance = useFinance();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const visibleModules = getVisibleModules(
    profile?.onboardingAnswers?.workProfile,
    finance.coupleData?.type
  );
  const visibleSecondary = SECONDARY_ITEMS.filter((item) => isTabVisible(item.id, visibleModules));

  const handleSelectTab = (tab: TabType) => {
    setActiveTab(tab);
    setIsMenuOpen(false);
  };

  return (
    <>
      <AnimatePresence>
        {isMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              className="absolute bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 right-3 space-y-4 rounded-3xl border border-white/10 bg-[#0b0d11] p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <div className="flex items-center gap-2">
                  <Grid3X3 className="h-4 w-4 text-brand" />
                  <span className="font-display text-sm font-bold text-white">
                    Módulos do Avrax
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMenuOpen(false)}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-1.5 text-zinc-400 hover:text-white"
                  aria-label="Fechar menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {visibleSecondary.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTab(item.id)}
                      className={cn(
                        'flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all active:scale-95',
                        isActive
                          ? 'border-brand bg-brand-soft'
                          : 'border-white/[0.07] bg-[#10131a] hover:border-white/15'
                      )}
                    >
                      <div
                        className={cn(
                          'mb-1.5 flex h-9 w-9 items-center justify-center rounded-xl border',
                          item.color
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="line-clamp-1 text-[11px] font-semibold text-zinc-100">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#080a0e]/95 px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 items-center">
          {(
            [
              { id: 'home', label: 'Início', icon: LayoutDashboard },
              { id: 'transactions', label: 'Extrato', icon: ArrowLeftRight },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={cn(
                  'flex flex-col items-center justify-center py-1 transition-colors',
                  active ? 'text-brand' : 'text-zinc-500'
                )}
              >
                <Icon className="mb-0.5 h-5 w-5" />
                <span className="text-[10px] font-semibold">{item.label}</span>
              </button>
            );
          })}

          <div className="relative z-10 -mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => setIsMenuOpen((v) => !v)}
              aria-label="Abrir todos os módulos"
              className={cn(
                'flex h-12 w-12 items-center justify-center rounded-2xl border transition-all active:scale-90',
                isMenuOpen
                  ? 'rotate-45 border-transparent bg-brand text-[#04110c] shadow-brand'
                  : 'border-brand bg-[#0c0f15] text-brand shadow-lg'
              )}
            >
              <Grid3X3 className="h-5 w-5" />
            </button>
          </div>

          {(
            [
              { id: 'goals', label: 'Objetivos', icon: Target },
              { id: 'calendar', label: 'Agenda', icon: CalendarDays },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={cn(
                  'flex flex-col items-center justify-center py-1 transition-colors',
                  active ? 'text-brand' : 'text-zinc-500'
                )}
              >
                <Icon className="mb-0.5 h-5 w-5" />
                <span className="text-[10px] font-semibold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
