import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Download,
  Plus,
  Search,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useFinance } from '../../hooks/useFinance';
import { useToast } from '../../hooks/useToast';
import { PAYMENT_METHOD_LABELS } from '../../constants/financeDefaults';
import { sanitizeCsvCell } from '../../lib/financeValidation';
import { cn, formatCurrency, formatDate, getTodayIsoDate } from '../../lib/utils';
import type { Transaction, TransactionStatus, TransactionType } from '../../types/finance';
import { Badge, Button, Card, ConfirmDialog, EmptyState } from '../ui';

interface TransactionsLedgerProps {
  onNewAction: (type: 'income' | 'expense') => void;
}

export default function TransactionsLedger({ onNewAction }: TransactionsLedgerProps) {
  const finance = useFinance();
  const { toast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TransactionStatus>('ALL');
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState(false);

  const availableCategories = useMemo<string[]>(() => {
    const set = new Set<string>(finance.transactions.map((t) => t.category).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [finance.transactions]);

  const filtered = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return finance.transactions.filter((t) => {
      const matchesSearch =
        !term ||
        t.description.toLowerCase().includes(term) ||
        t.category.toLowerCase().includes(term) ||
        (t.accountName || '').toLowerCase().includes(term);
      const matchesType = typeFilter === 'ALL' || t.type === typeFilter;
      const matchesCat = categoryFilter === 'ALL' || t.category === categoryFilter;
      const currentStatus = t.status || 'paid';
      const matchesStatus = statusFilter === 'ALL' || currentStatus === statusFilter;
      return matchesSearch && matchesType && matchesCat && matchesStatus;
    });
  }, [finance.transactions, searchTerm, typeFilter, categoryFilter, statusFilter]);

  const totals = useMemo(() => {
    const income = filtered.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0);
    const expense = filtered.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
    return { income, expense, net: income - expense };
  }, [filtered]);

  const exportToCSV = () => {
    const headers = ['Data', 'Descrição', 'Categoria', 'Tipo', 'Status', 'Método', 'Conta/Cartão', 'Valor (R$)'];
    const rows = filtered.map((t) =>
      [
        formatDate(t.date),
        t.description,
        t.category,
        t.type,
        t.status || 'paid',
        t.paymentMethod ? PAYMENT_METHOD_LABELS[t.paymentMethod] || t.paymentMethod : '',
        t.creditCardName || t.accountName || '',
        t.amount.toFixed(2).replace('.', ','),
      ]
        .map(sanitizeCsvCell)
        .join(';')
    );
    const csvContent = '\uFEFF' + [headers.map(sanitizeCsvCell).join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `avrax_extrato_${getTodayIsoDate()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Extrato exportado', `${filtered.length} registro(s) no arquivo CSV.`);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await finance.deleteTransaction(deleteTarget.id);
      toast.success('Movimentação excluída', deleteTarget.description);
      setDeleteTarget(null);
    } catch {
      toast.error('Erro ao excluir movimentação');
    } finally {
      setDeleting(false);
    }
  };

  const getSourceBadge = (source?: Transaction['source']) => {
    if (source === 'CLIENT_PAYMENT') return <Badge tone="emerald">Cliente</Badge>;
    if (source === 'TRAFFIC_EXPENSE') return <Badge tone="amber">Tráfego</Badge>;
    if (source === 'DEBT_PAYMENT') return <Badge tone="rose">Dívida</Badge>;
    if (source === 'INVESTMENT') return <Badge tone="sky">Investimento</Badge>;
    if (source === 'RECURRING') return <Badge tone="gold">Recorrente</Badge>;
    return null;
  };

  const getStatusBadge = (status?: TransactionStatus) => {
    if (!status || status === 'paid') return null;
    if (status === 'pending') return <Badge tone="amber">Pendente</Badge>;
    if (status === 'scheduled') return <Badge tone="sky">Agendado</Badge>;
    return <Badge tone="neutral">Cancelado</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-white">
            Extrato e Movimentações
          </h2>
          <p className="text-xs text-zinc-400">
            Histórico completo de entradas, saídas, investimentos e lançamentos recorrentes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={exportToCSV}
            disabled={filtered.length === 0}
            icon={<Download className="h-4 w-4 text-brand" />}
          >
            Exportar CSV
          </Button>
          <Button onClick={() => onNewAction('expense')} icon={<Plus className="h-4 w-4" />}>
            Novo lançamento
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar por descrição, categoria ou conta..."
              className="w-full rounded-xl border border-white/10 bg-[#0e1117] py-2 pl-9 pr-3 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-400/60 focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0e1117] px-3 py-2 text-xs text-zinc-200 focus:border-emerald-400/60 focus:outline-none"
          >
            <option value="ALL">Todas categorias</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | TransactionStatus)}
            className="rounded-xl border border-white/10 bg-[#0e1117] px-3 py-2 text-xs text-zinc-200 focus:border-emerald-400/60 focus:outline-none"
          >
            <option value="ALL">Todos status</option>
            <option value="paid">Pago / Recebido</option>
            <option value="pending">Pendente</option>
            <option value="scheduled">Agendado</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.05] pt-3">
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'income', 'expense', 'investment'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={cn(
                  'rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                  typeFilter === t
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-white/[0.08] bg-[#0e1117] text-zinc-400 hover:text-zinc-200'
                )}
              >
                {t === 'ALL'
                  ? 'Todos'
                  : t === 'income'
                    ? 'Entradas'
                    : t === 'expense'
                      ? 'Saídas'
                      : 'Investimentos'}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] tabular-nums">
            <span className="text-zinc-400">{filtered.length} item(ns)</span>
            <span className="text-emerald-400">+{formatCurrency(totals.income)}</span>
            <span className="text-rose-400">-{formatCurrency(totals.expense)}</span>
          </div>
        </div>
      </Card>

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<ArrowLeftRight className="h-6 w-6" />}
          title="Nenhuma movimentação encontrada"
          description={
            finance.transactions.length === 0
              ? 'Comece registrando sua primeira entrada ou saída usando o botão acima.'
              : 'Tente ajustar os filtros ou limpar o termo de busca.'
          }
          action={
            finance.transactions.length === 0 ? (
              <Button onClick={() => onNewAction('expense')} icon={<Plus className="h-4 w-4" />}>
                Registrar lançamento
              </Button>
            ) : (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearchTerm('');
                  setTypeFilter('ALL');
                  setCategoryFilter('ALL');
                  setStatusFilter('ALL');
                }}
              >
                Limpar filtros
              </Button>
            )
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="divide-y divide-white/[0.05]">
            {filtered.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-4 p-4 transition-colors hover:bg-white/[0.02]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={cn(
                      'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border',
                      t.type === 'income'
                        ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
                        : t.type === 'investment'
                          ? 'border-sky-500/25 bg-sky-500/10 text-sky-400'
                          : 'border-rose-500/25 bg-rose-500/10 text-rose-400'
                    )}
                  >
                    {t.type === 'income' ? (
                      <ArrowUpRight className="h-5 w-5" />
                    ) : t.type === 'investment' ? (
                      <TrendingUp className="h-5 w-5" />
                    ) : (
                      <ArrowDownRight className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-white">{t.description}</p>
                      {getSourceBadge(t.source)}
                      {getStatusBadge(t.status)}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                      {formatDate(t.date)} • {t.category}
                      {t.creditCardName ? ` • ${t.creditCardName}` : t.accountName ? ` • ${t.accountName}` : ''}
                      {t.paymentMethod
                        ? ` • ${PAYMENT_METHOD_LABELS[t.paymentMethod] || t.paymentMethod}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <p
                    className={cn(
                      'font-mono text-sm font-bold tabular-nums sm:text-base',
                      t.type === 'income'
                        ? 'text-emerald-400'
                        : t.type === 'investment'
                          ? 'text-sky-400'
                          : 'text-rose-400'
                    )}
                  >
                    {t.type === 'income' ? '+' : '-'}
                    {formatCurrency(t.amount)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(t)}
                    className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                    aria-label={`Excluir ${t.description}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Excluir movimentação?"
        description={`"${deleteTarget?.description}" será removida e o saldo da conta/cartão vinculado será ajustado automaticamente.`}
      />
    </div>
  );
}
