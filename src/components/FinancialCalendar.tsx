import React, { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  isSameDay,
  isToday,
  startOfMonth,
  subMonths,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Repeat,
} from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { cn, formatCurrency, parseLocalDate } from '../lib/utils';
import QuickActionModal from './QuickActionModal';
import { Badge, Button, Card } from './ui';

interface CalendarEvent {
  id: string;
  title: string;
  amount: number;
  type: 'income' | 'expense' | 'investment';
  category: string;
  source: 'Lançamento' | 'Dívida' | 'Compromisso' | 'Recorrente';
}

export default function FinancialCalendar() {
  const { transactions, debts, commitments, recurringTransactions } = useFinance();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [showAddModal, setShowAddModal] = useState(false);

  const daysInMonth = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfMonth(currentMonth),
        end: endOfMonth(currentMonth),
      }),
    [currentMonth]
  );

  const startDayOfWeek = startOfMonth(currentMonth).getDay();

  // Group all financial events by YYYY-MM-DD key
  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    const pushEvent = (dateStr: string | undefined, ev: CalendarEvent) => {
      if (!dateStr) return;
      const d = parseLocalDate(dateStr);
      if (Number.isNaN(d.getTime())) return;
      const key = format(d, 'yyyy-MM-dd');
      if (!map[key]) map[key] = [];
      map[key].push(ev);
    };

    transactions.forEach((t) => {
      if (t.status === 'cancelled') return;
      pushEvent(t.date, {
        id: `t-${t.id}`,
        title: t.description,
        amount: t.amount,
        type: t.type === 'income' ? 'income' : t.type === 'investment' ? 'investment' : 'expense',
        category: t.category,
        source: 'Lançamento',
      });
    });

    debts
      .filter((d) => d.status !== 'paid' && d.dueDate)
      .forEach((d) => {
        pushEvent(d.dueDate, {
          id: `d-${d.id}`,
          title: d.title,
          amount: d.monthlyPayment,
          type: 'expense',
          category: 'Dívida',
          source: 'Dívida',
        });
      });

    commitments
      .filter((c) => c.status === 'pending')
      .forEach((c) => {
        pushEvent(c.dueDate, {
          id: `c-${c.id}`,
          title: c.title,
          amount: c.amount,
          type: c.type === 'income' ? 'income' : 'expense',
          category: c.category || 'Compromisso',
          source: 'Compromisso',
        });
      });

    recurringTransactions
      .filter((r) => r.isActive && r.nextDueDate)
      .forEach((r) => {
        pushEvent(r.nextDueDate, {
          id: `r-${r.id}`,
          title: r.title,
          amount: r.amount,
          type: r.type,
          category: r.category,
          source: 'Recorrente',
        });
      });

    return map;
  }, [transactions, debts, commitments, recurringTransactions]);

  const selectedKey = format(selectedDate, 'yyyy-MM-dd');
  const selectedEvents = eventsByDate[selectedKey] || [];
  const selectedTotals = useMemo(() => {
    const income = selectedEvents.filter((e) => e.type === 'income').reduce((a, e) => a + e.amount, 0);
    const expense = selectedEvents.filter((e) => e.type === 'expense').reduce((a, e) => a + e.amount, 0);
    return { income, expense };
  }, [selectedEvents]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-white">
            Calendário Financeiro
          </h2>
          <p className="text-xs text-zinc-400">
            Visualize entradas, saídas, vencimentos e recorrências dia a dia.
          </p>
        </div>
        <Button onClick={() => setShowAddModal(true)} icon={<Plus className="h-4 w-4" />}>
          Agendar compromisso
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Calendar Grid */}
        <Card padding="lg" className="lg:col-span-8 rounded-3xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand bg-brand-soft text-brand">
                <CalendarIcon className="h-4 w-4" />
              </div>
              <h3 className="font-display text-lg font-bold capitalize text-white">
                {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
              </h3>
            </div>

            <div className="flex items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-[#0e1117] p-1">
              <button
                type="button"
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                className="rounded-xl p-2 text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
                aria-label="Mês anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCurrentMonth(now);
                  setSelectedDate(now);
                }}
                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:bg-white/5 hover:text-white"
              >
                Hoje
              </button>
              <button
                type="button"
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                className="rounded-xl p-2 text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
                aria-label="Próximo mês"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="mb-2 grid grid-cols-7 gap-1.5 text-center">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
              <div
                key={d}
                className="py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Organic Rounded Day Cells */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {Array.from({ length: startDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-14 sm:h-16" />
            ))}

            {daysInMonth.map((day) => {
              const key = format(day, 'yyyy-MM-dd');
              const dayEvents = eventsByDate[key] || [];
              const hasIncome = dayEvents.some((e) => e.type === 'income');
              const hasExpense = dayEvents.some((e) => e.type === 'expense');
              const isSelected = isSameDay(day, selectedDate);
              const today = isToday(day);

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDate(day)}
                  className={cn(
                    'group relative flex h-14 flex-col items-center justify-between rounded-2xl border p-2 transition-all sm:h-16',
                    isSelected
                      ? 'border-brand bg-brand-soft shadow-lg shadow-emerald-500/10'
                      : today
                        ? 'border-white/20 bg-[#12161f]'
                        : 'border-white/[0.05] bg-[#0d1016]/70 hover:border-white/15 hover:bg-[#12161f]'
                  )}
                >
                  <span
                    className={cn(
                      'font-mono text-xs font-bold',
                      isSelected
                        ? 'text-brand'
                        : today
                          ? 'text-white'
                          : 'text-zinc-300 group-hover:text-white'
                    )}
                  >
                    {format(day, 'd')}
                  </span>

                  {/* Event Indicators */}
                  <div className="flex items-center gap-1">
                    {hasIncome && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
                    {hasExpense && <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />}
                    {dayEvents.length > 2 && (
                      <span className="font-mono text-[9px] font-bold text-zinc-400">
                        +{dayEvents.length - 2}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/[0.06] pt-4 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Entradas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-400" /> Saídas / Vencimentos
            </span>
          </div>
        </Card>

        {/* Selected Day Agenda */}
        <Card padding="lg" className="lg:col-span-4 flex flex-col rounded-3xl">
          <div className="mb-4 border-b border-white/[0.06] pb-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Agenda do dia
            </p>
            <h3 className="mt-0.5 font-display text-lg font-bold capitalize text-white">
              {format(selectedDate, "EEEE, d 'de' MMMM", { locale: ptBR })}
            </h3>
            {selectedEvents.length > 0 && (
              <div className="mt-3 flex gap-2">
                {selectedTotals.income > 0 && (
                  <Badge tone="emerald">+{formatCurrency(selectedTotals.income)}</Badge>
                )}
                {selectedTotals.expense > 0 && (
                  <Badge tone="rose">-{formatCurrency(selectedTotals.expense)}</Badge>
                )}
              </div>
            )}
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto custom-scrollbar max-h-[420px]">
            {selectedEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Clock className="mb-2.5 h-8 w-8 text-zinc-600" />
                <p className="text-xs font-semibold text-zinc-300">Dia livre de vencimentos</p>
                <p className="mt-1 text-[11px] text-zinc-500">
                  Nenhum lançamento ou conta prevista para esta data.
                </p>
              </div>
            ) : (
              selectedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#0e1117] p-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className={cn(
                        'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border',
                        ev.type === 'income'
                          ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
                          : 'border-rose-500/25 bg-rose-500/10 text-rose-400'
                      )}
                    >
                      {ev.source === 'Recorrente' ? (
                        <Repeat className="h-3.5 w-3.5" />
                      ) : ev.type === 'income' ? (
                        <ArrowUpRight className="h-4 w-4" />
                      ) : (
                        <ArrowDownRight className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">{ev.title}</p>
                      <p className="truncate text-[10px] text-zinc-400">
                        {ev.category} • {ev.source}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'flex-shrink-0 font-mono text-xs font-bold tabular-nums',
                      ev.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                    )}
                  >
                    {ev.type === 'income' ? '+' : '-'}
                    {formatCurrency(ev.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <QuickActionModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        defaultAction="commitment"
      />
    </div>
  );
}
