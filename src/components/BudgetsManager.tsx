import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Pencil,
  PieChart,
  Plus,
  Tag,
  Trash2,
} from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { useToast } from '../hooks/useToast';
import {
  BUDGET_PERIOD_LABELS,
  DEFAULT_CATEGORY_COLORS,
  DEFAULT_EXPENSE_CATEGORIES,
} from '../constants/financeDefaults';
import {
  numberToCurrencyInput,
  validateBudgetInput,
  validateCategoryInput,
} from '../lib/financeValidation';
import { cn, formatCurrency } from '../lib/utils';
import type { Budget } from '../types/finance';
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

export default function BudgetsManager() {
  const finance = useFinance();
  const { toast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Budget form
  const [category, setCategory] = useState('Alimentação');
  const [limitDisplay, setLimitDisplay] = useState('');
  const [limitNumeric, setLimitNumeric] = useState(0);
  const [period, setPeriod] = useState<Budget['period']>('monthly');
  const [alertThreshold, setAlertThreshold] = useState('80');
  const [notes, setNotes] = useState('');

  // Custom category modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<'expense' | 'income'>('expense');
  const [catColor, setCatColor] = useState('#10b981');
  const [catError, setCatError] = useState('');

  const expenseCategories = useMemo(() => {
    const custom = finance.categories.filter((c) => c.type === 'expense').map((c) => c.name);
    return Array.from(new Set([...DEFAULT_EXPENSE_CATEGORIES, ...custom]));
  }, [finance.categories]);

  const summary = useMemo(() => {
    const totalLimit = finance.budgetUsage.reduce((acc, u) => acc + u.budget.limitAmount, 0);
    const totalSpent = finance.budgetUsage.reduce((acc, u) => acc + u.spent, 0);
    const alertsCount = finance.budgetUsage.filter((u) => u.status !== 'ok').length;
    return {
      totalLimit,
      totalSpent,
      remaining: totalLimit - totalSpent,
      alertsCount,
    };
  }, [finance.budgetUsage]);

  const openCreate = () => {
    setEditing(null);
    const usedCats = new Set(finance.budgets.map((b) => b.category.toLowerCase()));
    const firstUnused = expenseCategories.find((c) => !usedCats.has(c.toLowerCase()));
    setCategory(firstUnused || expenseCategories[0] || 'Outros');
    setLimitDisplay('');
    setLimitNumeric(0);
    setPeriod('monthly');
    setAlertThreshold('80');
    setNotes('');
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (budget: Budget) => {
    setEditing(budget);
    setCategory(budget.category);
    setLimitDisplay(numberToCurrencyInput(budget.limitAmount));
    setLimitNumeric(budget.limitAmount);
    setPeriod(budget.period);
    setAlertThreshold(String(budget.alertThreshold ?? 80));
    setNotes(budget.notes || '');
    setErrors({});
    setModalOpen(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const thresholdNum = Math.min(100, Math.max(10, parseInt(alertThreshold, 10) || 80));
    const validation = validateBudgetInput({
      category,
      limitAmount: limitNumeric,
      period,
      alertThreshold: thresholdNum,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        category: category.trim(),
        limitAmount: limitNumeric,
        period,
        alertThreshold: thresholdNum,
        isActive: editing ? editing.isActive : true,
        notes: notes.trim() || undefined,
      };
      if (editing) {
        await finance.updateBudget(editing.id, payload);
        toast.success('Orçamento atualizado', payload.category);
      } else {
        await finance.addBudget(payload);
        toast.success('Orçamento criado', payload.category);
      }
      setModalOpen(false);
    } catch {
      toast.error('Erro ao salvar orçamento');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBudget = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await finance.deleteBudget(deleteTarget.id);
      toast.success('Orçamento removido', deleteTarget.category);
      setDeleteTarget(null);
    } catch {
      toast.error('Erro ao remover orçamento');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCategoryInput({ name: catName, type: catType });
    if (!validation.valid) {
      setCatError(validation.errors.name || 'Dados inválidos.');
      return;
    }
    setSaving(true);
    setCatError('');
    try {
      await finance.addCategory({
        name: catName.trim(),
        type: catType,
        color: catColor,
        isDefault: false,
      });
      toast.success('Categoria adicionada', catName.trim());
      setCatName('');
    } catch {
      toast.error('Erro ao criar categoria');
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
            Orçamentos e Categorias
          </h2>
          <p className="text-xs text-zinc-400">
            Defina tetos de gasto por categoria e receba alertas antes de ultrapassar o limite.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setCatModalOpen(true)}
            icon={<Tag className="h-3.5 w-3.5" />}
          >
            Categorias
          </Button>
          <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
            Novo orçamento
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Total Orçado
          </span>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-white">
            {formatCurrency(summary.totalLimit)}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {finance.budgetUsage.length} categoria(s) ativa(s)
          </p>
        </Card>
        <Card>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Gasto no Período
          </span>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-rose-400">
            {formatCurrency(summary.totalSpent)}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {summary.totalLimit > 0
              ? `${Math.round((summary.totalSpent / summary.totalLimit) * 100)}% do teto utilizado`
              : 'Sem teto definido'}
          </p>
        </Card>
        <Card>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Margem Disponível
          </span>
          <p
            className={cn(
              'mt-1.5 font-mono text-2xl font-bold tabular-nums',
              summary.remaining >= 0 ? 'text-emerald-400' : 'text-rose-400'
            )}
          >
            {formatCurrency(summary.remaining)}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {summary.remaining >= 0 ? 'Dentro do planejado' : 'Acima do planejado'}
          </p>
        </Card>
        <Card>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Em Alerta
          </span>
          <p
            className={cn(
              'mt-1.5 font-mono text-2xl font-bold tabular-nums',
              summary.alertsCount > 0 ? 'text-amber-400' : 'text-zinc-300'
            )}
          >
            {summary.alertsCount}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {summary.alertsCount > 0 ? 'Atenção ao limite' : 'Tudo sob controle'}
          </p>
        </Card>
      </div>

      {/* Budget Cards Grid */}
      {finance.budgetUsage.length === 0 ? (
        <EmptyState
          icon={<PieChart className="h-6 w-6" />}
          title="Nenhum orçamento configurado"
          description="Crie tetos mensais para categorias como Alimentação, Lazer ou Tráfego Pago para acompanhar seu ritmo de gasto em tempo real."
          action={
            <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
              Criar primeiro orçamento
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {finance.budgetUsage.map(({ budget, spent, remaining, percentage, status }) => {
            const clampedPct = Math.min(100, percentage);
            const dotColor = DEFAULT_CATEGORY_COLORS[budget.category] || '#10b981';
            const barClass =
              status === 'exceeded'
                ? 'bg-rose-400'
                : status === 'warning'
                  ? 'bg-amber-400'
                  : 'bg-emerald-400';

            return (
              <Card key={budget.id} interactive className="flex flex-col justify-between space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3 w-3 flex-shrink-0 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-base font-bold text-white">
                        {budget.category}
                      </h3>
                      <span className="text-[11px] text-zinc-500">
                        {BUDGET_PERIOD_LABELS[budget.period]} • Alerta em {budget.alertThreshold ?? 80}%
                      </span>
                    </div>
                  </div>
                  <Badge
                    tone={status === 'exceeded' ? 'rose' : status === 'warning' ? 'amber' : 'emerald'}
                  >
                    {status === 'exceeded' && <AlertTriangle className="h-2.5 w-2.5" />}
                    {percentage}%
                  </Badge>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="font-mono text-lg font-bold tabular-nums text-white">
                      {formatCurrency(spent)}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-zinc-400">
                      de {formatCurrency(budget.limitAmount)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className={cn('h-full rounded-full transition-all duration-500', barClass)}
                      style={{ width: `${clampedPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={remaining >= 0 ? 'text-zinc-400' : 'font-semibold text-rose-400'}>
                      {remaining >= 0
                        ? `Restam ${formatCurrency(remaining)}`
                        : `Excedido em ${formatCurrency(Math.abs(remaining))}`}
                    </span>
                  </div>
                </div>

                {budget.notes && (
                  <p className="line-clamp-2 text-[11px] leading-relaxed text-zinc-500">
                    {budget.notes}
                  </p>
                )}

                <div className="flex items-center justify-end gap-1 border-t border-white/[0.06] pt-3">
                  <button
                    type="button"
                    onClick={() => openEdit(budget)}
                    className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
                    aria-label={`Editar orçamento ${budget.category}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(budget)}
                    className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                    aria-label={`Excluir orçamento ${budget.category}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Budget Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar Orçamento' : 'Novo Orçamento'}
        description="Defina o teto de gastos para monitorar automaticamente."
        icon={<PieChart className="h-4 w-4" />}
        size="md"
      >
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <Select
            label="Categoria"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            error={errors.category}
          >
            {expenseCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CurrencyInput
              label="Limite do período"
              required
              value={limitDisplay}
              onChange={(display, numeric) => {
                setLimitDisplay(display);
                setLimitNumeric(numeric);
              }}
              error={errors.limitAmount}
            />
            <Select
              label="Período"
              value={period}
              onChange={(e) => setPeriod(e.target.value as Budget['period'])}
            >
              <option value="monthly">Mensal</option>
              <option value="weekly">Semanal</option>
              <option value="yearly">Anual</option>
            </Select>
          </div>

          <Input
            label="Avisar ao atingir (%)"
            type="number"
            min={10}
            max={100}
            value={alertThreshold}
            onChange={(e) => setAlertThreshold(e.target.value)}
            error={errors.alertThreshold}
          />

          <Textarea
            label="Observação (opcional)"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ex: Inclui mercado e delivery."
          />

          <div className="flex justify-end gap-2.5 border-t border-white/[0.06] pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Salvar alterações' : 'Criar orçamento'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Categories Modal */}
      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Categorias Personalizadas"
        description="Adicione categorias próprias além das opções padrão do Avrax."
        icon={<Tag className="h-4 w-4" />}
        size="md"
      >
        <div className="space-y-5">
          <form onSubmit={handleAddCategory} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input
                label="Nome"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Ex: Pets"
                error={catError}
                wrapperClassName="sm:col-span-2"
              />
              <Select
                label="Tipo"
                value={catType}
                onChange={(e) => setCatType(e.target.value as 'expense' | 'income')}
              >
                <option value="expense">Saída</option>
                <option value="income">Entrada</option>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-zinc-400">
                Cor:
                <input
                  type="color"
                  value={catColor}
                  onChange={(e) => setCatColor(e.target.value)}
                  className="h-7 w-9 cursor-pointer rounded border border-white/10 bg-transparent"
                />
              </label>
              <Button type="submit" size="sm" loading={saving} icon={<Plus className="h-3.5 w-3.5" />}>
                Adicionar
              </Button>
            </div>
          </form>

          <div className="max-h-64 space-y-1.5 overflow-y-auto custom-scrollbar border-t border-white/[0.06] pt-4">
            {finance.categories.filter((c) => !c.isDefault).length === 0 ? (
              <p className="py-4 text-center text-xs text-zinc-500">
                Nenhuma categoria personalizada criada ainda.
              </p>
            ) : (
              finance.categories
                .filter((c) => !c.isDefault)
                .map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0e1117] px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: cat.color || '#10b981' }}
                      />
                      <span className="text-xs font-semibold text-zinc-100">{cat.name}</span>
                      <Badge tone={cat.type === 'income' ? 'emerald' : 'rose'}>
                        {cat.type === 'income' ? 'Entrada' : 'Saída'}
                      </Badge>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await finance.deleteCategory(cat.id);
                        toast.info('Categoria removida');
                      }}
                      className="rounded-lg p-1 text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteBudget}
        loading={saving}
        title="Remover orçamento?"
        description={`O teto de "${deleteTarget?.category}" será excluído. Seus lançamentos não serão afetados.`}
      />
    </div>
  );
}

