import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { useToast } from '../hooks/useToast';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  FREQUENCY_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_OPTIONS,
} from '../constants/financeDefaults';
import { numberToCurrencyInput, validateRecurringInput } from '../lib/financeValidation';
import { cn, formatCurrency, formatDate, getTodayIsoDate } from '../lib/utils';
import type { PaymentMethod, RecurringTransaction } from '../types/finance';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  CurrencyInput,
  EmptyState,
  Input,
  Modal,
  Select,
  Textarea,
} from './ui';

export default function RecurringManager() {
  const finance = useFinance();
  const { toast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringTransaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RecurringTransaction | null>(null);
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Form
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [category, setCategory] = useState('Assinaturas');
  const [amountDisplay, setAmountDisplay] = useState('');
  const [amountNumeric, setAmountNumeric] = useState(0);
  const [frequency, setFrequency] = useState<RecurringTransaction['frequency']>('monthly');
  const [nextDueDate, setNextDueDate] = useState(getTodayIsoDate());
  const [accountId, setAccountId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit_card');
  const [notes, setNotes] = useState('');

  const categories = useMemo(() => {
    const base = type === 'income' ? DEFAULT_INCOME_CATEGORIES : DEFAULT_EXPENSE_CATEGORIES;
    const custom = finance.categories.filter((c) => c.type === type).map((c) => c.name);
    return Array.from(new Set([...base, ...custom]));
  }, [finance.categories, type]);

  const sortedItems = useMemo(() => {
    return [...finance.recurringTransactions].sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      return a.nextDueDate.localeCompare(b.nextDueDate);
    });
  }, [finance.recurringTransactions]);

  const activeCount = finance.recurringTransactions.filter((r) => r.isActive).length;
  const netMonthly = finance.stats.monthlyRecurringIncome - finance.stats.monthlyRecurringExpenses;
  const today = getTodayIsoDate();

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setType('expense');
    setCategory('Assinaturas');
    setAmountDisplay('');
    setAmountNumeric(0);
    setFrequency('monthly');
    setNextDueDate(getTodayIsoDate());
    setAccountId(finance.accounts[0]?.id || '');
    setPaymentMethod('credit_card');
    setNotes('');
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (item: RecurringTransaction) => {
    setEditing(item);
    setTitle(item.title);
    setType(item.type);
    setCategory(item.category);
    setAmountDisplay(numberToCurrencyInput(item.amount));
    setAmountNumeric(item.amount);
    setFrequency(item.frequency);
    setNextDueDate(item.nextDueDate);
    setAccountId(item.accountId || '');
    setPaymentMethod((item.paymentMethod as PaymentMethod) || 'pix');
    setNotes(item.notes || '');
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateRecurringInput({
      title,
      type,
      category,
      amount: amountNumeric,
      nextDueDate,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setSaving(true);
    try {
      const dayOfMonth = parseInt(nextDueDate.split('-')[2] || '1', 10);
      const selectedAcc = finance.accounts.find((a) => a.id === accountId);
      const payload = {
        title: title.trim(),
        type,
        category,
        amount: amountNumeric,
        frequency,
        dayOfMonth,
        nextDueDate,
        accountId: accountId || undefined,
        accountName: selectedAcc?.name,
        paymentMethod,
        isActive: editing ? editing.isActive : true,
        notes: notes.trim() || undefined,
      };
      if (editing) {
        await finance.updateRecurringTransaction(editing.id, payload);
        toast.success('Recorrência atualizada', payload.title);
      } else {
        await finance.addRecurringTransaction(payload);
        toast.success('Recorrência criada', payload.title);
      }
      setModalOpen(false);
    } catch {
      toast.error('Erro ao salvar recorrência');
    } finally {
      setSaving(false);
    }
  };

  const handleLaunch = async (item: RecurringTransaction) => {
    setLaunchingId(item.id);
    try {
      await finance.launchRecurringTransaction(item);
      toast.success(
        'Lançamento gerado',
        `${item.title} foi adicionado ao extrato e o próximo vencimento foi atualizado.`
      );
    } catch {
      toast.error('Erro ao lançar recorrência');
    } finally {
      setLaunchingId(null);
    }
  };

  const handleToggleActive = async (item: RecurringTransaction) => {
    try {
      await finance.updateRecurringTransaction(item.id, { isActive: !item.isActive });
      toast.info(item.isActive ? 'Recorrência pausada' : 'Recorrência reativada', item.title);
    } catch {
      toast.error('Erro ao atualizar status');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await finance.deleteRecurringTransaction(deleteTarget.id);
      toast.success('Recorrência removida', deleteTarget.title);
      setDeleteTarget(null);
    } catch {
      toast.error('Erro ao remover recorrência');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-white">
            Recorrências e Assinaturas
          </h2>
          <p className="text-xs text-zinc-400">
            Centralize contas fixas, salários e assinaturas para lançar com um clique.
          </p>
        </div>
        <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
          Nova recorrência
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Saídas Fixas / Mês
          </span>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-rose-400">
            -{formatCurrency(finance.stats.monthlyRecurringExpenses)}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">Estimativa mensalizada</p>
        </Card>
        <Card>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Entradas Fixas / Mês
          </span>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-400">
            +{formatCurrency(finance.stats.monthlyRecurringIncome)}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">Salário, contratos fixos</p>
        </Card>
        <Card>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Impacto Líquido
          </span>
          <p
            className={cn(
              'mt-1.5 font-mono text-2xl font-bold tabular-nums',
              netMonthly >= 0 ? 'text-emerald-400' : 'text-amber-400'
            )}
          >
            {netMonthly >= 0 ? '+' : ''}
            {formatCurrency(netMonthly)}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">Saldo fixo previsto</p>
        </Card>
        <Card>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Itens Ativos
          </span>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-white">
            {activeCount}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            de {finance.recurringTransactions.length} cadastrado(s)
          </p>
        </Card>
      </div>

      {/* List */}
      {sortedItems.length === 0 ? (
        <EmptyState
          icon={<Repeat className="h-6 w-6" />}
          title="Nenhuma recorrência cadastrada"
          description="Adicione aluguel, internet, ferramentas SaaS, streamings ou salário mensal para manter sua previsibilidade em dia."
          action={
            <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
              Cadastrar recorrência
            </Button>
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="divide-y divide-white/[0.05]">
            {sortedItems.map((item) => {
              const isDue = item.isActive && item.nextDueDate <= today;
              return (
                <div
                  key={item.id}
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:bg-white/[0.02]',
                    !item.isActive && 'opacity-55'
                  )}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={cn(
                        'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border',
                        item.type === 'income'
                          ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
                          : 'border-rose-500/25 bg-rose-500/10 text-rose-400'
                      )}
                    >
                      {item.type === 'income' ? (
                        <ArrowUpRight className="h-5 w-5" />
                      ) : (
                        <ArrowDownRight className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-bold text-white">{item.title}</p>
                        <Badge tone="neutral">{FREQUENCY_LABELS[item.frequency]}</Badge>
                        {isDue && <Badge tone="amber">Vencendo / Atrasado</Badge>}
                        {!item.isActive && <Badge tone="neutral">Pausada</Badge>}
                      </div>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-zinc-400">
                        <span>{item.category}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-3 w-3" />
                          Próximo: {formatDate(item.nextDueDate)}
                        </span>
                        {item.paymentMethod && (
                          <>
                            <span>•</span>
                            <span>{PAYMENT_METHOD_LABELS[item.paymentMethod] || item.paymentMethod}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        'font-mono text-base font-bold tabular-nums',
                        item.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                      )}
                    >
                      {item.type === 'income' ? '+' : '-'}
                      {formatCurrency(item.amount)}
                    </span>
                    <div className="flex items-center gap-1">
                      {item.isActive && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleLaunch(item)}
                          loading={launchingId === item.id}
                        >
                          Lançar
                        </Button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleActive(item)}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white"
                        title={item.isActive ? 'Pausar' : 'Reativar'}
                      >
                        {item.isActive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white"
                        title="Editar"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-400"
                        title="Excluir"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar Recorrência' : 'Nova Recorrência'}
        description="Configure contas fixas, assinaturas ou receitas recorrentes."
        icon={<Repeat className="h-4 w-4" />}
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { value: 'expense', label: 'Despesa / Assinatura' },
                { value: 'income', label: 'Receita fixa' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setType(opt.value);
                  setCategory(opt.value === 'income' ? 'Salário' : 'Assinaturas');
                }}
                className={cn(
                  'rounded-xl border px-3 py-2 text-xs font-semibold transition-all',
                  type === opt.value
                    ? opt.value === 'income'
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                    : 'border-white/10 bg-[#0e1117] text-zinc-400'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Input
            label="Título"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Aluguel, ChatGPT Plus, Salário"
            error={errors.title}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CurrencyInput
              label="Valor"
              required
              value={amountDisplay}
              onChange={(display, numeric) => {
                setAmountDisplay(display);
                setAmountNumeric(numeric);
              }}
              error={errors.amount}
            />
            <Select
              label="Frequência"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as RecurringTransaction['frequency'])}
            >
              <option value="monthly">Mensal</option>
              <option value="weekly">Semanal</option>
              <option value="yearly">Anual</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Categoria"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
            <Input
              label="Próximo vencimento"
              type="date"
              required
              value={nextDueDate}
              onChange={(e) => setNextDueDate(e.target.value)}
              error={errors.nextDueDate}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Método de pagamento"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            >
              {PAYMENT_METHOD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
            <Select
              label="Conta vinculada"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
            >
              <option value="">Sem conta específica</option>
              {finance.accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </Select>
          </div>

          <Textarea
            label="Observações (opcional)"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <div className="flex justify-end gap-2.5 border-t border-white/[0.06] pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Salvar alterações' : 'Criar recorrência'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Remover recorrência?"
        description={`"${deleteTarget?.title}" deixará de aparecer aqui. Lançamentos já feitos no extrato permanecem intactos.`}
      />
    </div>
  );
}

