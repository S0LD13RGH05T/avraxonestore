import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CircleAlert,
  Clock,
  History,
  PieChart,
  Plus,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  TriangleAlert,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../hooks/useAuth';
import { useFinance } from '../hooks/useFinance';
import { PRIMARY_FOCUS_LABELS } from '../constants/financeDefaults';
import { getVisibleModules, isTabVisible } from '../lib/moduleVisibility';
import {
  cn,
  formatCurrency,
  formatCurrencyCompact,
  formatDate,
  getTodayIsoDate,
  parseLocalDate,
} from '../lib/utils';
import type { FinancialAlert, TabType } from '../types/finance';

// Subcomponents
import Sidebar from './dashboard/Sidebar';
import TransactionsLedger from './dashboard/TransactionsLedger';
import SettingsView from './dashboard/SettingsView';
import FinancialCalendar from './FinancialCalendar';
import AccountsAndCards from './AccountsAndCards';
import ClientsManager from './ClientsManager';
import InvestmentsManager from './InvestmentsManager';
import TrafficManager from './TrafficManager';
import ReportsManager from './ReportsManager';
import DebtManagement from './DebtManagement';
import GoalTracker from './GoalTracker';
import BudgetsManager from './BudgetsManager';
import RecurringManager from './RecurringManager';
import QuickActionModal, { type QuickActionType } from './QuickActionModal';
import GlobalSearchModal from './GlobalSearchModal';
import MobileBottomNav from './MobileBottomNav';
import Onboarding from './Onboarding';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  DashboardSkeleton,
  EmptyState,
} from './ui';

export type { TabType };

const TAB_TITLES: Record<TabType, string> = {
  home: 'Visão Geral',
  transactions: 'Movimentações',
  budgets: 'Orçamentos',
  recurring: 'Recorrências',
  goals: 'Objetivos',
  calendar: 'Calendário',
  investments: 'Investimentos',
  traffic: 'Tráfego Pago',
  clients: 'Clientes',
  debts: 'Dívidas',
  reports: 'Relatórios',
  history: 'Histórico',
  settings: 'Configurações',
};

export default function Dashboard() {
  const { profile } = useAuth();
  const finance = useFinance();

  const [activeTab, setActiveTab] = useState<TabType>('home');
  const [showQuickModal, setShowQuickModal] = useState(false);
  const [quickActionDefault, setQuickActionDefault] = useState<QuickActionType | null>(null);
  const [quickShowSelector, setQuickShowSelector] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showRetakeQuiz, setShowRetakeQuiz] = useState(false);
  const [chartPeriod, setChartPeriod] = useState<'week' | 'month' | 'quarter' | 'year'>('month');

  const visibleModules = useMemo(
    () => getVisibleModules(profile?.onboardingAnswers?.workProfile, finance.coupleData?.type),
    [profile?.onboardingAnswers?.workProfile, finance.coupleData?.type]
  );

  // If user switches to Personal panel while on a Business-only tab, return to home cleanly
  useEffect(() => {
    if (!isTabVisible(activeTab, visibleModules)) {
      setActiveTab('home');
    }
  }, [activeTab, visibleModules]);

  const isBusiness = finance.coupleData?.type === 'Business';

  // Register Ctrl/Cmd + K global search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSearchModal((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const getDefaultActionForTab = (tab: TabType): QuickActionType => {
    switch (tab) {
      case 'goals':
        return 'goal';
      case 'debts':
        return 'debt';
      case 'investments':
        return 'investment';
      case 'clients':
        return 'client';
      case 'calendar':
        return 'commitment';
      default:
        return 'expense';
    }
  };

  const openQuickAction = (action?: QuickActionType, withSelector: boolean = false) => {
    setQuickActionDefault(action ?? getDefaultActionForTab(activeTab));
    setQuickShowSelector(withSelector);
    setShowQuickModal(true);
  };

  // Intelligent Alerts
  const intelligentAlerts = useMemo<FinancialAlert[]>(() => {
    const alerts: FinancialAlert[] = [];

    const exceededBudgets = finance.budgetUsage.filter((u) => u.status === 'exceeded');
    if (exceededBudgets.length > 0) {
      alerts.push({
        id: 'budgets-exceeded',
        title: `Orçamento ultrapassado (${exceededBudgets[0].budget.category})`,
        desc:
          exceededBudgets.length === 1
            ? `Você já atingiu ${exceededBudgets[0].percentage}% do limite de ${formatCurrency(exceededBudgets[0].budget.limitAmount)}.`
            : `${exceededBudgets.length} categorias ultrapassaram o limite definido neste período.`,
        severity: 'danger',
        actionTab: 'budgets',
        actionLabel: 'Revisar',
      });
    } else {
      const warningBudgets = finance.budgetUsage.filter((u) => u.status === 'warning');
      if (warningBudgets.length > 0) {
        alerts.push({
          id: 'budgets-warning',
          title: `Atenção ao limite de ${warningBudgets[0].budget.category}`,
          desc: `Já foram usados ${warningBudgets[0].percentage}% do teto (${formatCurrency(warningBudgets[0].spent)} de ${formatCurrency(warningBudgets[0].budget.limitAmount)}).`,
          severity: 'warning',
          actionTab: 'budgets',
          actionLabel: 'Ver orçamentos',
        });
      }
    }

    const delayedDebts = finance.debts.filter((d) => d.status === 'delayed');
    if (delayedDebts.length > 0) {
      alerts.push({
        id: 'debts-alert',
        title: 'Dívidas em atraso',
        desc: `Você possui ${delayedDebts.length} dívida(s) marcada(s) como atrasada(s).`,
        severity: 'danger',
        actionTab: 'debts',
        actionLabel: 'Abrir dívidas',
      });
    }

    const pendingClients = finance.clients.filter(
      (c) =>
        c.status === 'ATRASADO' ||
        c.status === 'A RECEBER' ||
        c.status === 'AGUARDANDO' ||
        c.status === 'PAGAMENTO PARCIAL'
    );
    if (pendingClients.length > 0 && finance.stats.totalReceivables > 0) {
      const overdueCount = pendingClients.filter((c) => c.status === 'ATRASADO').length;
      alerts.push({
        id: 'clients-alert',
        title: overdueCount > 0 ? 'Cobranças de clientes em atraso' : 'Recebimentos pendentes',
        desc: `${pendingClients.length} cliente(s) com saldo em aberto somando ${formatCurrency(finance.stats.totalReceivables)}.`,
        severity: overdueCount > 0 ? 'danger' : 'warning',
        actionTab: 'clients',
        actionLabel: 'Ver clientes',
      });
    }

    if (finance.stats.previousMonthExpense >= 200 && finance.stats.expenseDeltaPercent >= 20) {
      alerts.push({
        id: 'expense-spike',
        title: `Saídas ${finance.stats.expenseDeltaPercent}% acima do mês passado`,
        desc: `Este mês soma ${formatCurrency(finance.stats.totalExpenseMonth)} contra ${formatCurrency(finance.stats.previousMonthExpense)} no mês anterior.`,
        severity: 'warning',
        actionTab: 'reports',
        actionLabel: 'Analisar',
      });
    }

    const closeGoals = finance.goals.filter((g) => {
      if (g.targetAmount <= 0) return false;
      const p = (g.currentAmount / g.targetAmount) * 100;
      return p >= 70 && p < 100;
    });
    if (closeGoals.length > 0) {
      const pct = Math.round((closeGoals[0].currentAmount / closeGoals[0].targetAmount) * 100);
      alerts.push({
        id: 'goals-alert',
        title: 'Meta próxima da conclusão',
        desc: `"${closeGoals[0].title}" já está em ${pct}% do objetivo.`,
        severity: 'info',
        actionTab: 'goals',
        actionLabel: 'Ver metas',
      });
    }

    return alerts.slice(0, 3);
  }, [finance.budgetUsage, finance.clients, finance.debts, finance.goals, finance.stats]);

  // Next Commitments (sorted chronologically, including partial client balances & active recurring)
  const nextCommitments = useMemo(() => {
    const todayStr = getTodayIsoDate();
    const items: Array<{
      id: string;
      title: string;
      date: string;
      amount: number;
      type: 'income' | 'expense';
      tag: string;
    }> = [];

    finance.debts
      .filter((d) => (d.status === 'active' || d.status === 'delayed') && d.dueDate)
      .forEach((d) => {
        items.push({
          id: `debt-${d.id}`,
          title: d.title,
          date: d.dueDate || todayStr,
          amount: d.monthlyPayment,
          type: 'expense',
          tag: 'Dívida',
        });
      });

    finance.clients
      .filter(
        (c) =>
          (c.status === 'A RECEBER' ||
            c.status === 'PENDENTE' ||
            c.status === 'AGUARDANDO' ||
            c.status === 'PAGAMENTO PARCIAL' ||
            c.status === 'ATRASADO') &&
          c.paymentDate
      )
      .forEach((c) => {
        const remaining = c.remainingAmount ?? c.totalAmount ?? c.amount ?? 0;
        if (remaining > 0) {
          items.push({
            id: `client-${c.id}`,
            title: c.name,
            date: c.paymentDate,
            amount: remaining,
            type: 'income',
            tag: 'Cliente',
          });
        }
      });

    finance.recurringTransactions
      .filter((r) => r.isActive && r.nextDueDate)
      .forEach((r) => {
        items.push({
          id: `rec-${r.id}`,
          title: r.title,
          date: r.nextDueDate,
          amount: r.amount,
          type: r.type,
          tag: 'Recorrente',
        });
      });

    finance.commitments
      .filter((c) => c.status === 'pending')
      .forEach((c) => {
        items.push({
          id: `comm-${c.id}`,
          title: c.title,
          date: c.dueDate,
          amount: c.amount,
          type: c.type === 'income' ? 'income' : 'expense',
          tag: 'Agenda',
        });
      });

    return items
      .sort((a, b) => parseLocalDate(a.date).getTime() - parseLocalDate(b.date).getTime())
      .slice(0, 5);
  }, [finance.debts, finance.clients, finance.commitments, finance.recurringTransactions]);

  // Evolution Chart Data
  const evolutionChartData = useMemo(() => {
    const pastDays =
      chartPeriod === 'week' ? 7 : chartPeriod === 'month' ? 30 : chartPeriod === 'quarter' ? 90 : 365;
    const now = new Date();
    now.setHours(23, 59, 59, 999);

    if (chartPeriod === 'year') {
      const months: Array<{ key: string; date: string; income: number; expense: number }> = [];
      const map: Record<string, { key: string; date: string; income: number; expense: number }> = {};
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        const label = d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
        const entry = { key, date: label, income: 0, expense: 0 };
        months.push(entry);
        map[key] = entry;
      }
      finance.transactions.forEach((t) => {
        if (t.status === 'cancelled') return;
        const td = parseLocalDate(t.date);
        const key = `${td.getFullYear()}-${td.getMonth()}`;
        if (map[key]) {
          if (t.type === 'income') map[key].income += t.amount;
          if (t.type === 'expense') map[key].expense += t.amount;
        }
      });
      return months;
    }

    const mapByDate: Record<string, { date: string; income: number; expense: number }> = {};
    for (let i = pastDays - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const isoKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const label = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      mapByDate[isoKey] = { date: label, income: 0, expense: 0 };
    }

    finance.transactions.forEach((t) => {
      if (t.status === 'cancelled') return;
      const td = parseLocalDate(t.date);
      const isoKey = `${td.getFullYear()}-${td.getMonth()}-${td.getDate()}`;
      if (mapByDate[isoKey]) {
        if (t.type === 'income') mapByDate[isoKey].income += t.amount;
        if (t.type === 'expense') mapByDate[isoKey].expense += t.amount;
      }
    });

    return Object.values(mapByDate);
  }, [finance.transactions, chartPeriod]);

  if (showRetakeQuiz) {
    return (
      <Onboarding
        mode="retake"
        existingCoupleId={profile?.currentCoupleId}
        onCancelRetake={() => setShowRetakeQuiz(false)}
      />
    );
  }

  if (finance.loading) {
    return <DashboardSkeleton />;
  }

  const firstName = (profile?.displayName || '').split(' ')[0] || 'por aqui';
  const focusLabel = profile?.onboardingAnswers?.primaryFocus
    ? PRIMARY_FOCUS_LABELS[profile.onboardingAnswers.primaryFocus]
    : null;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';

  return (
    <div className="flex min-h-screen bg-[#060709] text-zinc-100">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#060709]/80 px-4 backdrop-blur-xl lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand font-display text-xs font-extrabold">
                A
              </div>
              <span className="truncate font-display text-sm font-bold text-white">
                {TAB_TITLES[activeTab]}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowSearchModal(true)}
              className="hidden sm:flex w-56 md:w-72 items-center justify-between rounded-xl border border-white/[0.08] bg-[#0d1016] px-3 py-2 text-xs text-zinc-400 transition-colors hover:border-white/15 hover:text-zinc-200"
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5 text-brand" />
                Buscar no painel...
              </span>
              <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => finance.toggleWorkspaceType(isBusiness ? 'Personal' : 'Business')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0d1016] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 transition-colors hover:border-white/15 hover:text-white"
              title="Alternar entre Painel Pessoal e Profissional"
            >
              <span className={cn('h-1.5 w-1.5 rounded-full', isBusiness ? 'bg-[#e5b96f]' : 'bg-emerald-400')} />
              <span>{isBusiness ? 'Profissional' : 'Pessoal'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSearchModal(true)}
              className="flex sm:hidden h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0d1016] text-zinc-300"
              aria-label="Buscar"
            >
              <Search className="h-4 w-4" />
            </button>
            <Button
              size="sm"
              onClick={() => openQuickAction(undefined, true)}
              icon={<Plus className="h-4 w-4 stroke-[2.5]" />}
              className="h-9 px-3.5 sm:px-4"
            >
              <span className="hidden sm:inline">Nova operação</span>
              <span className="sm:hidden">Novo</span>
            </Button>
          </div>
        </header>

        {/* Main Viewport */}
        <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 pb-28 lg:p-8 lg:pb-10">
          {activeTab === 'home' && (
            <div className="space-y-6">
              {/* Greeting Row */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    {greeting}, {firstName}
                  </h1>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {focusLabel ? (
                      <>
                        Foco atual: <span className="font-semibold text-zinc-200">{focusLabel}</span>
                      </>
                    ) : (
                      'Acompanhe o pulso financeiro do seu espaço em tempo real.'
                    )}
                  </p>
                </div>
                {!profile?.onboardingCompleted && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowRetakeQuiz(true)}
                    icon={<Sparkles className="h-3.5 w-3.5 text-[#e5b96f]" />}
                  >
                    Personalizar com o quiz
                  </Button>
                )}
              </div>

              {/* Actionable Intelligent Alerts */}
              {intelligentAlerts.length > 0 && (
                <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
                  {intelligentAlerts.map((alert) => {
                    const styles =
                      alert.severity === 'danger'
                        ? 'border-rose-500/30 bg-rose-500/[0.06] text-rose-300'
                        : alert.severity === 'warning'
                          ? 'border-amber-500/30 bg-amber-500/[0.06] text-amber-300'
                          : 'border-sky-500/30 bg-sky-500/[0.06] text-sky-300';
                    const Icon =
                      alert.severity === 'danger'
                        ? TriangleAlert
                        : alert.severity === 'warning'
                          ? CircleAlert
                          : Target;
                    return (
                      <div
                        key={alert.id}
                        className={cn(
                          'flex items-center justify-between gap-3 rounded-2xl border px-4 py-3',
                          styles
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Icon className="h-4 w-4 flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-white">{alert.title}</p>
                            <p className="truncate text-[11px] text-zinc-300/80">{alert.desc}</p>
                          </div>
                        </div>
                        {alert.actionTab && (
                          <button
                            type="button"
                            onClick={() => setActiveTab(alert.actionTab!)}
                            className="flex-shrink-0 rounded-lg border border-white/10 bg-black/25 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-black/40"
                          >
                            {alert.actionLabel || 'Abrir'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Primary 4 KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card interactive className="relative overflow-hidden">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      Saldo Consolidado
                    </span>
                    <Wallet className="h-4 w-4 text-brand" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
                    {formatCurrency(finance.stats.balance)}
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500">
                    Lançamentos efetivados
                  </p>
                </Card>

                <Card interactive>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      Entradas no Mês
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-emerald-400" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-400">
                    +{formatCurrency(finance.stats.totalIncomeMonth)}
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500">Receitas do mês atual</p>
                </Card>

                <Card interactive>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      Saídas no Mês
                    </span>
                    <ArrowDownRight className="h-4 w-4 text-rose-400" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-rose-400">
                    -{formatCurrency(finance.stats.totalExpenseMonth)}
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500">
                    {finance.stats.previousMonthExpense > 0
                      ? `${finance.stats.expenseDeltaPercent > 0 ? '+' : ''}${finance.stats.expenseDeltaPercent}% vs. mês anterior`
                      : 'Despesas do mês atual'}
                  </p>
                </Card>

                <Card interactive>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      Resultado do Mês
                    </span>
                    <BarChart3 className="h-4 w-4 text-brand" />
                  </div>
                  <p
                    className={cn(
                      'mt-2 font-mono text-2xl font-bold tabular-nums',
                      finance.stats.monthResult >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    )}
                  >
                    {finance.stats.monthResult >= 0 ? '+' : ''}
                    {formatCurrency(finance.stats.monthResult)}
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500">
                    {finance.stats.monthResult >= 0 ? 'Superávit no período' : 'Déficit no período'}
                  </p>
                </Card>
              </div>

              {/* Secondary Strip: Investimentos / A Receber / Dívidas */}
              <div className={cn('grid grid-cols-1 gap-3', visibleModules.clients ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
                <button
                  type="button"
                  onClick={() => setActiveTab('investments')}
                  className="surface-card-interactive flex items-center justify-between rounded-2xl px-4 py-3 text-left"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Patrimônio Investido
                    </span>
                    <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-sky-400">
                      {formatCurrency(finance.stats.totalInvestmentsPortfolio)}
                    </p>
                  </div>
                  <TrendingUp className="h-4 w-4 text-sky-400/70" />
                </button>

                {visibleModules.clients && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('clients')}
                    className="surface-card-interactive flex items-center justify-between rounded-2xl px-4 py-3 text-left"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        A Receber de Clientes
                      </span>
                      <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#f0ce91]">
                        {formatCurrency(finance.stats.totalReceivables)}
                      </p>
                    </div>
                    <Clock className="h-4 w-4 text-[#e5b96f]/70" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveTab('debts')}
                  className="surface-card-interactive flex items-center justify-between rounded-2xl px-4 py-3 text-left"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Dívidas em Aberto
                    </span>
                    <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-rose-300">
                      {formatCurrency(finance.stats.totalActiveDebt)}
                    </p>
                  </div>
                  <CircleAlert className="h-4 w-4 text-rose-400/70" />
                </button>
              </div>

              {/* Chart + Upcoming Commitments */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Card padding="lg" className="lg:col-span-2">
                  <CardHeader>
                    <div>
                      <CardTitle>Fluxo Financeiro</CardTitle>
                      <CardDescription>Comparativo de entradas e saídas</CardDescription>
                    </div>
                    <div className="flex gap-1 rounded-xl border border-white/[0.08] bg-[#0e1117] p-1">
                      {(['week', 'month', 'quarter', 'year'] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setChartPeriod(p)}
                          className={cn(
                            'rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase transition-colors',
                            chartPeriod === p
                              ? 'bg-brand text-[#04110c]'
                              : 'text-zinc-400 hover:text-white'
                          )}
                        >
                          {p === 'week' ? '7D' : p === 'month' ? '30D' : p === 'quarter' ? '90D' : '12M'}
                        </button>
                      ))}
                    </div>
                  </CardHeader>

                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={evolutionChartData} margin={{ top: 6, right: 6, left: -12, bottom: 0 }}>
                        <defs>
                          <linearGradient id="avraxIncome" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity={0.28} />
                            <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="avraxExpense" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#fb7185" stopOpacity={0.22} />
                            <stop offset="100%" stopColor="#fb7185" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                        <XAxis
                          dataKey="date"
                          stroke="#6b7280"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                          minTickGap={22}
                        />
                        <YAxis
                          stroke="#6b7280"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(val) => formatCurrencyCompact(Number(val))}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0c0f15',
                            borderColor: 'rgba(255,255,255,0.12)',
                            borderRadius: '12px',
                            fontSize: '12px',
                            color: '#f4f5f7',
                          }}
                          formatter={(val: any) => formatCurrency(Number(val))}
                        />
                        <Area
                          type="monotone"
                          dataKey="income"
                          stroke="#10b981"
                          strokeWidth={2}
                          fill="url(#avraxIncome)"
                          name="Entradas"
                        />
                        <Area
                          type="monotone"
                          dataKey="expense"
                          stroke="#fb7185"
                          strokeWidth={2}
                          fill="url(#avraxExpense)"
                          name="Saídas"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card padding="lg" className="flex flex-col">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-[#e5b96f]" />
                      Próximos Vencimentos
                    </CardTitle>
                  </CardHeader>

                  <div className="flex-1 space-y-2.5">
                    {nextCommitments.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0e1117] px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-white">{item.title}</p>
                          <p className="mt-0.5 text-[10px] text-zinc-400">
                            {formatDate(item.date)} • {item.tag}
                          </p>
                        </div>
                        <span
                          className={cn(
                            'flex-shrink-0 font-mono text-xs font-bold tabular-nums',
                            item.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                          )}
                        >
                          {item.type === 'income' ? '+' : '-'}
                          {formatCurrency(item.amount)}
                        </span>
                      </div>
                    ))}
                    {nextCommitments.length === 0 && (
                      <p className="py-12 text-center text-xs text-zinc-500">
                        Nenhum vencimento pendente.
                      </p>
                    )}
                  </div>
                </Card>
              </div>

              {/* Compact Budget Pulse Widget */}
              {finance.budgetUsage.length > 0 && (
                <Card padding="lg">
                  <CardHeader>
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <PieChart className="h-4 w-4 text-brand" />
                        Ritmo dos Orçamentos
                      </CardTitle>
                      <CardDescription>Top categorias mais próximas do teto</CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveTab('budgets')}
                    >
                      Gerenciar <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </CardHeader>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {finance.budgetUsage.slice(0, 6).map(({ budget, spent, percentage, status }) => (
                      <div key={budget.id} className="space-y-1.5 rounded-xl border border-white/[0.06] bg-[#0e1117] p-3.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-semibold text-zinc-100">{budget.category}</span>
                          <Badge tone={status === 'exceeded' ? 'rose' : status === 'warning' ? 'amber' : 'emerald'}>
                            {percentage}%
                          </Badge>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all duration-500',
                              status === 'exceeded'
                                ? 'bg-rose-400'
                                : status === 'warning'
                                  ? 'bg-amber-400'
                                  : 'bg-emerald-400'
                            )}
                            style={{ width: `${Math.min(100, percentage)}%` }}
                          />
                        </div>
                        <div className="flex justify-between font-mono text-[10px] tabular-nums text-zinc-400">
                          <span>{formatCurrency(spent)}</span>
                          <span>{formatCurrency(budget.limitAmount)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {/* Financial Accounts & Visual Cards */}
              <AccountsAndCards />
            </div>
          )}

          {activeTab === 'transactions' && (
            <TransactionsLedger onNewAction={(type) => openQuickAction(type)} />
          )}
          {activeTab === 'budgets' && <BudgetsManager />}
          {activeTab === 'recurring' && <RecurringManager />}
          {activeTab === 'goals' && <GoalTracker />}
          {activeTab === 'calendar' && <FinancialCalendar />}
          {activeTab === 'investments' && <InvestmentsManager />}
          {activeTab === 'traffic' && <TrafficManager />}
          {activeTab === 'clients' && <ClientsManager />}
          {activeTab === 'debts' && <DebtManagement />}
          {activeTab === 'reports' && <ReportsManager />}

          {activeTab === 'history' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                  Histórico e Auditoria
                </h2>
                <p className="text-xs text-zinc-400">
                  Registro imutável das últimas ações realizadas no espaço.
                </p>
              </div>
              {finance.logs.length === 0 ? (
                <EmptyState
                  icon={<History className="h-6 w-6" />}
                  title="Nenhum registro ainda"
                  description="As movimentações e alterações do espaço aparecerão aqui automaticamente."
                />
              ) : (
                <Card padding="none" className="overflow-hidden">
                  <div className="divide-y divide-white/[0.05]">
                    {finance.logs.map((log) => (
                      <div
                        key={log.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-zinc-100">{log.action}</p>
                          {log.details && <p className="text-[11px] text-zinc-500">{log.details}</p>}
                        </div>
                        <span className="font-mono text-[10px] text-zinc-500">
                          {new Date(log.timestamp).toLocaleString('pt-BR')}
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <SettingsView onRetakeQuiz={() => setShowRetakeQuiz(true)} />
          )}
        </div>
      </main>

      <QuickActionModal
        isOpen={showQuickModal}
        onClose={() => setShowQuickModal(false)}
        defaultAction={quickActionDefault}
        showActionSelector={quickShowSelector}
      />

      <GlobalSearchModal
        isOpen={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        onSelectTab={(tab) => setActiveTab(tab)}
      />

      <MobileBottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
}
