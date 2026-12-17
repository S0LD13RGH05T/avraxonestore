import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  CalendarDays,
  ChevronDown,
  CircleAlert,
  History,
  LayoutDashboard,
  LogOut,
  PieChart,
  Plus,
  Repeat,
  Settings,
  Target,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useFinance } from '../../hooks/useFinance';
import { getVisibleModules, isTabVisible } from '../../lib/moduleVisibility';
import { cn } from '../../lib/utils';
import type { TabType } from '../../types/finance';

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
}

interface NavGroup {
  label: string;
  items: Array<{
    id: TabType;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Dia a dia',
    items: [
      { id: 'home', label: 'Início', icon: LayoutDashboard },
      { id: 'transactions', label: 'Movimentações', icon: ArrowLeftRight },
      { id: 'calendar', label: 'Calendário', icon: CalendarDays },
    ],
  },
  {
    label: 'Planejamento',
    items: [
      { id: 'budgets', label: 'Orçamentos', icon: PieChart },
      { id: 'recurring', label: 'Recorrências', icon: Repeat },
      { id: 'goals', label: 'Objetivos', icon: Target },
      { id: 'debts', label: 'Dívidas', icon: CircleAlert },
      { id: 'investments', label: 'Investimentos', icon: TrendingUp },
    ],
  },
  {
    label: 'Negócios',
    items: [
      { id: 'clients', label: 'Clientes', icon: Users },
      { id: 'traffic', label: 'Tráfego Pago', icon: Zap },
      { id: 'reports', label: 'Relatórios', icon: BarChart3 },
    ],
  },
  {
    label: 'Sistema',
    items: [
      { id: 'history', label: 'Histórico', icon: History },
      { id: 'settings', label: 'Configurações', icon: Settings },
    ],
  },
];

export default function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  const { profile, workspaces, logout, switchWorkspace, clearCurrentWorkspace } = useAuth();
  const finance = useFinance();
  const [showWorkspaceMenu, setShowWorkspaceMenu] = useState(false);

  const priorityModules = new Set(profile?.onboardingPlan?.priorityModules || []);
  const budgetAlertCount = finance.budgetUsage.filter((u) => u.status !== 'ok').length;
  const isBusiness = finance.coupleData?.type === 'Business';
  const visibleModules = getVisibleModules(
    profile?.onboardingAnswers?.workProfile,
    finance.coupleData?.type
  );

  return (
    <aside className="sticky top-0 z-30 hidden h-screen w-[264px] flex-shrink-0 flex-col border-r border-white/[0.06] bg-[#090b0f]/95 lg:flex">
      {/* Brand + Workspace Switcher */}
      <div className="relative border-b border-white/[0.06] p-4">
        <div className="mb-3 flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand font-display text-xs font-extrabold">
              A
            </div>
            <span className="font-display text-sm font-bold tracking-tight text-white">
              Avrax Finance
            </span>
          </div>
          <span className="rounded-md border border-white/8 bg-white/[0.03] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-zinc-400">
            {isBusiness ? 'Negócio' : 'Pessoal'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowWorkspaceMenu((v) => !v)}
          className="group flex w-full items-center justify-between rounded-2xl border border-white/[0.08] bg-[#0f1218] p-2.5 transition-colors hover:border-white/15"
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border border-brand bg-brand-soft text-brand">
              {isBusiness ? <Briefcase className="h-4 w-4" /> : <Wallet className="h-4 w-4" />}
            </div>
            <div className="overflow-hidden text-left">
              <span className="block truncate text-xs font-bold text-white">
                {finance.coupleData?.name || 'Espaço Principal'}
              </span>
              <span className="mt-0.5 flex items-center gap-1 text-[10px] font-medium text-zinc-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {finance.partner ? 'Compartilhado' : 'Individual'}
              </span>
            </div>
          </div>
          <ChevronDown
            className={cn(
              'h-4 w-4 flex-shrink-0 text-zinc-500 transition-transform',
              showWorkspaceMenu && 'rotate-180'
            )}
          />
        </button>

        <AnimatePresence>
          {showWorkspaceMenu && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.14 }}
              className="absolute left-4 right-4 top-[calc(100%+6px)] z-50 space-y-1 rounded-2xl border border-white/10 bg-[#0d1016] p-2 shadow-2xl"
            >
              <div className="mb-1 border-b border-white/[0.06] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Seus espaços
              </div>
              {workspaces.length > 0
                ? workspaces.map((ws) => (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={async () => {
                        await switchWorkspace(ws.id);
                        setShowWorkspaceMenu(false);
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors',
                        profile?.currentCoupleId === ws.id
                          ? 'bg-brand-soft text-brand'
                          : 'text-zinc-300 hover:bg-white/5'
                      )}
                    >
                      <span className="truncate">{ws.name}</span>
                      <span className="text-[9px] uppercase text-zinc-500">
                        {ws.type === 'Business' ? 'PJ' : 'PF'}
                      </span>
                    </button>
                  ))
                : profile?.workspaceIds?.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={async () => {
                        await switchWorkspace(id);
                        setShowWorkspaceMenu(false);
                      }}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold',
                        profile.currentCoupleId === id
                          ? 'bg-brand-soft text-brand'
                          : 'text-zinc-400 hover:bg-white/5'
                      )}
                    >
                      Espaço {id.slice(0, 8).toUpperCase()}
                    </button>
                  ))}
              <button
                type="button"
                onClick={async () => {
                  setShowWorkspaceMenu(false);
                  await finance.toggleWorkspaceType(isBusiness ? 'Personal' : 'Business');
                }}
                className="mt-1.5 flex w-full items-center justify-between gap-2 border-t border-white/[0.06] px-2.5 pt-2.5 pb-1 text-xs font-semibold text-zinc-200 transition-colors hover:text-brand"
              >
                <span>Alternar para {isBusiness ? 'Pessoal' : 'Profissional'}</span>
                <span className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9px] uppercase text-zinc-400">
                  {isBusiness ? 'PF' : 'PJ'}
                </span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  setShowWorkspaceMenu(false);
                  await clearCurrentWorkspace();
                }}
                className="flex w-full items-center gap-2 px-2.5 pb-1.5 pt-1.5 text-xs font-bold text-brand transition-colors hover:opacity-80"
              >
                <Plus className="h-3.5 w-3.5" />
                Criar novo espaço
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto custom-scrollbar px-3 py-4">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => isTabVisible(item.id, visibleModules));
          if (visibleItems.length === 0) return null;
          return (
          <div key={group.label} className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-500">
              {group.label}
            </p>
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const isPriority =
                priorityModules.has(item.id) &&
                item.id !== 'home' &&
                item.id !== 'transactions';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-all',
                    isActive
                      ? 'border-brand bg-brand-soft text-white'
                      : 'border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={cn('h-4 w-4', isActive ? 'text-brand' : 'text-zinc-500')} />
                    {item.label}
                  </span>
                  {item.id === 'budgets' && budgetAlertCount > 0 ? (
                    <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      {budgetAlertCount}
                    </span>
                  ) : isPriority ? (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-brand opacity-70"
                      title="Módulo priorizado pelo seu perfil"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
          );
        })}
      </nav>

      {/* Footer User Info */}
      <div className="flex items-center justify-between border-t border-white/[0.06] bg-[#080a0e] p-3.5">
        <div className="flex items-center gap-2.5 overflow-hidden">
          {profile?.photoURL ? (
            <img
              src={profile.photoURL}
              alt={profile.displayName || 'Usuário'}
              className="h-8 w-8 rounded-full border border-white/10 object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#141820] text-xs font-bold text-zinc-200">
              {profile?.displayName?.charAt(0) || 'U'}
            </div>
          )}
          <div className="overflow-hidden">
            <p className="truncate text-xs font-bold text-zinc-100">
              {profile?.displayName || 'Usuário'}
            </p>
            <p className="truncate text-[10px] text-zinc-500">{profile?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => logout()}
          className="rounded-xl p-2 text-zinc-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
          aria-label="Sair da conta"
          title="Sair"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}

