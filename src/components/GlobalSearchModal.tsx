import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  CreditCard,
  PieChart,
  Search,
  Target,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { formatCurrency, formatDate } from '../lib/utils';
import type { TabType } from '../types/finance';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab?: (tab: TabType) => void;
}

export default function GlobalSearchModal({
  isOpen,
  onClose,
  onSelectTab,
}: GlobalSearchModalProps) {
  const finance = useFinance();
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSearchTerm('');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const jump = (tab: TabType) => {
    onSelectTab?.(tab);
    onClose();
  };

  const term = searchTerm.toLowerCase().trim();

  const matchingTransactions = term
    ? finance.transactions.filter(
        (t) =>
          t.description.toLowerCase().includes(term) ||
          t.category.toLowerCase().includes(term)
      )
    : [];

  const matchingClients = term
    ? finance.clients.filter(
        (c) => c.name.toLowerCase().includes(term) || c.service.toLowerCase().includes(term)
      )
    : [];

  const matchingDebts = term
    ? finance.debts.filter((d) => d.title.toLowerCase().includes(term))
    : [];

  const matchingInvestments = term
    ? finance.investments.filter(
        (i) => i.asset.toLowerCase().includes(term) || i.category.toLowerCase().includes(term)
      )
    : [];

  const matchingGoals = term
    ? finance.goals.filter((g) => g.title.toLowerCase().includes(term))
    : [];

  const matchingBudgets = term
    ? finance.budgets.filter((b) => b.category.toLowerCase().includes(term))
    : [];

  const totalResults =
    matchingTransactions.length +
    matchingClients.length +
    matchingDebts.length +
    matchingInvestments.length +
    matchingGoals.length +
    matchingBudgets.length;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 p-4 pt-16 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[78vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0b0d11] shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.06] bg-[#0e1117] px-4 py-3.5">
              <Search className="h-4 w-4 text-brand" />
              <input
                type="text"
                autoFocus
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar lançamentos, clientes, orçamentos, metas, dívidas..."
                className="flex-1 bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/5 hover:text-white"
                aria-label="Fechar busca"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto custom-scrollbar p-5">
              {!term ? (
                <div className="space-y-3 py-4 text-center">
                  <p className="text-xs text-zinc-400">
                    Digite para pesquisar em todo o seu espaço financeiro.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {(
                      [
                        { tab: 'transactions', label: 'Movimentações' },
                        { tab: 'budgets', label: 'Orçamentos' },
                        { tab: 'recurring', label: 'Recorrências' },
                        { tab: 'goals', label: 'Objetivos' },
                        { tab: 'clients', label: 'Clientes' },
                      ] as const
                    ).map((shortcut) => (
                      <button
                        key={shortcut.tab}
                        type="button"
                        onClick={() => jump(shortcut.tab)}
                        className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-white/20 hover:text-white"
                      >
                        Ir para {shortcut.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : totalResults === 0 ? (
                <p className="py-10 text-center text-xs text-zinc-500">
                  Nenhum resultado encontrado para “{searchTerm}”.
                </p>
              ) : (
                <>
                  {matchingTransactions.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        <ArrowUpRight className="h-3 w-3 text-emerald-400" />
                        Movimentações ({matchingTransactions.length})
                      </h4>
                      {matchingTransactions.slice(0, 5).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => jump('transactions')}
                          className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-[#0e1117] px-3.5 py-2.5 text-left transition-colors hover:border-white/15"
                        >
                          <div>
                            <p className="text-xs font-bold text-white">{t.description}</p>
                            <p className="text-[10px] text-zinc-500">
                              {t.category} • {formatDate(t.date)}
                            </p>
                          </div>
                          <span
                            className={`font-mono text-xs font-bold tabular-nums ${
                              t.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {t.type === 'income' ? '+' : '-'}
                            {formatCurrency(t.amount)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {matchingBudgets.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        <PieChart className="h-3 w-3 text-brand" />
                        Orçamentos ({matchingBudgets.length})
                      </h4>
                      {matchingBudgets.slice(0, 4).map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => jump('budgets')}
                          className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-[#0e1117] px-3.5 py-2.5 text-left hover:border-white/15"
                        >
                          <span className="text-xs font-bold text-white">{b.category}</span>
                          <span className="font-mono text-xs font-bold text-brand">
                            {formatCurrency(b.limitAmount)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {matchingGoals.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        <Target className="h-3 w-3 text-teal-400" />
                        Objetivos ({matchingGoals.length})
                      </h4>
                      {matchingGoals.slice(0, 4).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => jump('goals')}
                          className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-[#0e1117] px-3.5 py-2.5 text-left hover:border-white/15"
                        >
                          <span className="text-xs font-bold text-white">{g.title}</span>
                          <span className="font-mono text-xs text-zinc-300">
                            {formatCurrency(g.currentAmount)} / {formatCurrency(g.targetAmount)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {matchingClients.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        <Users className="h-3 w-3 text-[#e5b96f]" />
                        Clientes ({matchingClients.length})
                      </h4>
                      {matchingClients.slice(0, 5).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => jump('clients')}
                          className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-[#0e1117] px-3.5 py-2.5 text-left hover:border-white/15"
                        >
                          <div>
                            <p className="text-xs font-bold text-white">{c.name}</p>
                            <p className="text-[10px] text-zinc-500">
                              {c.service} • {c.status}
                            </p>
                          </div>
                          <span className="font-mono text-xs font-bold text-emerald-400">
                            {formatCurrency(c.totalAmount ?? c.amount ?? 0)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {matchingDebts.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        <CreditCard className="h-3 w-3 text-rose-400" />
                        Dívidas ({matchingDebts.length})
                      </h4>
                      {matchingDebts.slice(0, 5).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => jump('debts')}
                          className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-[#0e1117] px-3.5 py-2.5 text-left hover:border-white/15"
                        >
                          <div>
                            <p className="text-xs font-bold text-white">{d.title}</p>
                            <p className="text-[10px] text-zinc-500">
                              Parcelas: {d.paidInstallments}/{d.totalInstallments}
                            </p>
                          </div>
                          <span className="font-mono text-xs font-bold text-rose-400">
                            {formatCurrency(d.remainingAmount)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {matchingInvestments.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        <TrendingUp className="h-3 w-3 text-sky-400" />
                        Investimentos ({matchingInvestments.length})
                      </h4>
                      {matchingInvestments.slice(0, 5).map((i) => (
                        <button
                          key={i.id}
                          type="button"
                          onClick={() => jump('investments')}
                          className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-[#0e1117] px-3.5 py-2.5 text-left hover:border-white/15"
                        >
                          <div>
                            <p className="text-xs font-bold text-white">{i.asset}</p>
                            <p className="text-[10px] text-zinc-500">{i.category}</p>
                          </div>
                          <span className="font-mono text-xs font-bold text-sky-400">
                            {formatCurrency(i.currentAmount || i.investedAmount)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
