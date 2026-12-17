import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CreditCard,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useFinance } from '../hooks/useFinance';
import { useToast } from '../hooks/useToast';
import { getVisibleModules } from '../lib/moduleVisibility';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  DEFAULT_INVESTMENT_CATEGORIES,
  PAYMENT_METHOD_OPTIONS,
} from '../constants/financeDefaults';
import {
  numberToCurrencyInput,
  validateDebtInput,
  validateGoalInput,
  validateTransactionInput,
} from '../lib/financeValidation';
import { addMonthsIso, cn, getTodayIsoDate } from '../lib/utils';
import { parseQuickTransaction } from '../services/aiService';
import type { InvestmentCategory, PaymentMethod, TransactionStatus } from '../types/finance';
import { Badge, Button, CurrencyInput, Input, Modal, Select, Textarea } from './ui';

export type QuickActionType =
  | 'income'
  | 'expense'
  | 'investment'
  | 'debt'
  | 'client'
  | 'goal'
  | 'commitment';

interface QuickActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultAction?: QuickActionType | null;
}

const ACTION_BUTTONS: Array<{
  id: QuickActionType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}> = [
  { id: 'expense', label: 'Saída', icon: ArrowDownRight, activeClass: 'text-rose-300 bg-rose-500/15 border-rose-500/40' },
  { id: 'income', label: 'Entrada', icon: ArrowUpRight, activeClass: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/40' },
  { id: 'investment', label: 'Investimento', icon: TrendingUp, activeClass: 'text-sky-300 bg-sky-500/15 border-sky-500/40' },
  { id: 'debt', label: 'Dívida', icon: CreditCard, activeClass: 'text-amber-300 bg-amber-500/15 border-amber-500/40' },
  { id: 'client', label: 'Cliente', icon: Users, activeClass: 'text-[#f0ce91] bg-[#e5b96f]/15 border-[#e5b96f]/40' },
  { id: 'goal', label: 'Objetivo', icon: Target, activeClass: 'text-teal-300 bg-teal-500/15 border-teal-500/40' },
  { id: 'commitment', label: 'Compromisso', icon: CalendarDays, activeClass: 'text-orange-300 bg-orange-500/15 border-orange-500/40' },
];

export default function QuickActionModal({
  isOpen,
  onClose,
  defaultAction,
}: QuickActionModalProps) {
  const { profile } = useAuth();
  const finance = useFinance();
  const { toast } = useToast();

  const visibleModules = getVisibleModules(
    profile?.onboardingAnswers?.workProfile,
    finance.coupleData?.type
  );
  const visibleActionButtons = ACTION_BUTTONS.filter(
    (btn) => btn.id !== 'client' || visibleModules.clients
  );

  const [activeAction, setActiveAction] = useState<QuickActionType>(defaultAction || 'expense');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Smart text entry
  const [smartText, setSmartText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parseOrigin, setParseOrigin] = useState<'ai' | 'smart_engine' | null>(null);

  // Common fields
  const [description, setDescription] = useState('');
  const [amountDisplay, setAmountDisplay] = useState('');
  const [amountNumeric, setAmountNumeric] = useState(0);
  const [category, setCategory] = useState('Alimentação');
  const [date, setDate] = useState(getTodayIsoDate());
  const [notes, setNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);

  // Structured transaction fields
  const [accountId, setAccountId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [creditCardId, setCreditCardId] = useState('');
  const [status, setStatus] = useState<TransactionStatus>('paid');

  // Debt fields
  const [installments, setInstallments] = useState('1');
  const [monthlyDisplay, setMonthlyDisplay] = useState('');
  const [monthlyNumeric, setMonthlyNumeric] = useState(0);
  const [creditor, setCreditor] = useState('');

  // Client fields
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [serviceName, setServiceName] = useState('');

  // Goal fields
  const [targetDisplay, setTargetDisplay] = useState('');
  const [targetNumeric, setTargetNumeric] = useState(0);
  const [deadline, setDeadline] = useState(addMonthsIso(6));

  // Investment fields
  const [assetName, setAssetName] = useState('');
  const [invCategory, setInvCategory] = useState<InvestmentCategory>('renda_fixa');

  // Commitment type
  const [commitmentType, setCommitmentType] = useState<'expense' | 'income'>('expense');

  const expenseCategories = useMemo(() => {
    const custom = finance.categories.filter((c) => c.type === 'expense').map((c) => c.name);
    return Array.from(new Set([...DEFAULT_EXPENSE_CATEGORIES, ...custom]));
  }, [finance.categories]);

  const incomeCategories = useMemo(() => {
    const custom = finance.categories.filter((c) => c.type === 'income').map((c) => c.name);
    return Array.from(new Set([...DEFAULT_INCOME_CATEGORIES, ...custom]));
  }, [finance.categories]);

  const currentCategories =
    activeAction === 'income' || (activeAction === 'commitment' && commitmentType === 'income')
      ? incomeCategories
      : expenseCategories;

  const resetForm = (nextAction?: QuickActionType) => {
    const target = nextAction || defaultAction || 'expense';
    setActiveAction(target);
    setErrors({});
    setSmartText('');
    setParseOrigin(null);
    setDescription('');
    setAmountDisplay('');
    setAmountNumeric(0);
    setCategory(target === 'income' ? incomeCategories[0] || 'Outros' : expenseCategories[0] || 'Outros');
    setDate(getTodayIsoDate());
    setNotes('');
    setShowNotes(false);
    setAccountId(finance.accounts[0]?.id || '');
    setPaymentMethod('pix');
    setCreditCardId(finance.creditCards[0]?.id || '');
    setStatus('paid');
    setInstallments('1');
    setMonthlyDisplay('');
    setMonthlyNumeric(0);
    setCreditor('');
    setClientName('');
    setClientPhone('');
    setClientEmail('');
    setServiceName('');
    setTargetDisplay('');
    setTargetNumeric(0);
    setDeadline(addMonthsIso(6));
    setAssetName('');
    setInvCategory('renda_fixa');
    setCommitmentType('expense');
  };

  useEffect(() => {
    if (isOpen) {
      resetForm(defaultAction || 'expense');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, defaultAction]);

  const handleSwitchAction = (next: QuickActionType) => {
    setActiveAction(next);
    setErrors({});
    if (next === 'income' && !incomeCategories.includes(category)) {
      setCategory(incomeCategories[0] || 'Outros');
    } else if (next === 'expense' && !expenseCategories.includes(category)) {
      setCategory(expenseCategories[0] || 'Outros');
    }
  };

  const handleSmartParse = async () => {
    if (!smartText.trim()) return;
    setParsing(true);
    setErrors({});
    try {
      const parsed = await parseQuickTransaction(smartText, {
        income: incomeCategories,
        expense: expenseCategories,
      });
      setActiveAction(parsed.type);
      setDescription(parsed.description);
      if (parsed.amount > 0) {
        setAmountNumeric(parsed.amount);
        setAmountDisplay(numberToCurrencyInput(parsed.amount));
      }
      setCategory(parsed.category);
      setPaymentMethod(parsed.paymentMethod);
      setDate(parsed.date);
      setParseOrigin(parsed.source);
      toast.info(
        'Campos preenchidos',
        'Revise os dados abaixo e clique em Confirmar para salvar.'
      );
    } catch {
      toast.error('Não foi possível interpretar o texto');
    } finally {
      setParsing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    try {
      setSubmitting(true);

      if (activeAction === 'income' || activeAction === 'expense') {
        const validation = validateTransactionInput({
          type: activeAction,
          description,
          amount: amountNumeric,
          category,
          date,
        });
        if (!validation.valid) {
          setErrors(validation.errors);
          return;
        }
        const selectedAcc = finance.accounts.find((a) => a.id === accountId);
        const selectedCard =
          paymentMethod === 'credit_card'
            ? finance.creditCards.find((c) => c.id === creditCardId)
            : undefined;

        await finance.addTransaction({
          description: description.trim(),
          amount: amountNumeric,
          category,
          date,
          type: activeAction,
          status,
          accountId: paymentMethod === 'credit_card' && selectedCard ? undefined : accountId || undefined,
          accountName: paymentMethod === 'credit_card' && selectedCard ? undefined : selectedAcc?.name,
          creditCardId: selectedCard?.id,
          creditCardName: selectedCard?.name,
          paymentMethod,
          notes: notes.trim() || undefined,
        });
        toast.success(
          activeAction === 'income' ? 'Entrada registrada' : 'Saída registrada',
          description.trim()
        );
      } else if (activeAction === 'investment') {
        const nextErrors: Record<string, string> = {};
        if (!assetName.trim()) nextErrors.assetName = 'Nome do ativo é obrigatório.';
        if (amountNumeric <= 0) nextErrors.amount = 'Valor do aporte deve ser maior que zero.';
        if (Object.keys(nextErrors).length > 0) {
          setErrors(nextErrors);
          return;
        }
        await finance.addInvestment({
          asset: assetName.trim(),
          category: invCategory,
          investedAmount: amountNumeric,
          currentAmount: amountNumeric,
          date,
          notes: notes.trim() || undefined,
        });
        toast.success('Investimento registrado', assetName.trim());
      } else if (activeAction === 'debt') {
        const inst = Math.max(1, parseInt(installments, 10) || 1);
        const validation = validateDebtInput({
          title: description,
          totalAmount: amountNumeric,
          totalInstallments: inst,
        });
        if (!validation.valid) {
          setErrors({
            description: validation.errors.title || '',
            amount: validation.errors.totalAmount || '',
            installments: validation.errors.totalInstallments || '',
          });
          return;
        }
        const monthly =
          monthlyNumeric > 0 ? monthlyNumeric : Math.round((amountNumeric / inst) * 100) / 100;
        await finance.addDebt({
          title: description.trim(),
          creditor: creditor.trim() || undefined,
          totalAmount: amountNumeric,
          remainingAmount: amountNumeric,
          totalInstallments: inst,
          paidInstallments: 0,
          status: 'active',
          monthlyPayment: monthly,
          dueDate: date,
          notes: notes.trim() || undefined,
        });
        toast.success('Dívida cadastrada', description.trim());
      } else if (activeAction === 'client') {
        const nextErrors: Record<string, string> = {};
        if (!clientName.trim()) nextErrors.clientName = 'Nome do cliente é obrigatório.';
        if (amountNumeric <= 0) nextErrors.amount = 'Valor do contrato deve ser maior que zero.';
        if (Object.keys(nextErrors).length > 0) {
          setErrors(nextErrors);
          return;
        }
        await finance.addClient({
          name: clientName.trim(),
          phone: clientPhone.trim(),
          email: clientEmail.trim(),
          service: serviceName.trim() || 'Serviço',
          totalAmount: amountNumeric,
          contractDate: date,
          paymentDate: date,
          notes: notes.trim(),
        });
        toast.success('Cliente cadastrado', clientName.trim());
      } else if (activeAction === 'goal') {
        const validation = validateGoalInput({
          title: description,
          targetAmount: targetNumeric,
          deadline,
        });
        if (!validation.valid) {
          setErrors({
            description: validation.errors.title || '',
            targetAmount: validation.errors.targetAmount || '',
            deadline: validation.errors.deadline || '',
          });
          return;
        }
        await finance.addGoal({
          title: description.trim(),
          category: category || 'Metas',
          targetAmount: targetNumeric,
          currentAmount: amountNumeric,
          deadline,
          status: amountNumeric >= targetNumeric ? 'completed' : 'in_progress',
          description: notes.trim() || undefined,
        });
        toast.success('Objetivo criado', description.trim());
      } else if (activeAction === 'commitment') {
        const nextErrors: Record<string, string> = {};
        if (!description.trim()) nextErrors.description = 'Título é obrigatório.';
        if (amountNumeric <= 0) nextErrors.amount = 'Valor deve ser maior que zero.';
        if (Object.keys(nextErrors).length > 0) {
          setErrors(nextErrors);
          return;
        }
        await finance.addCommitment({
          title: description.trim(),
          amount: amountNumeric,
          type: commitmentType,
          category,
          dueDate: date,
          status: 'pending',
          notes: notes.trim() || undefined,
        });
        toast.success('Compromisso agendado', description.trim());
      }

      onClose();
    } catch (err) {
      console.error('Error submitting quick action:', err);
      toast.error('Erro ao salvar', 'Não foi possível concluir o registro.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Nova Operação"
      description="Registre lançamentos manualmente ou descreva em uma frase."
      icon={<Plus className="h-4 w-4" />}
      size="lg"
    >
      {/* Action Selector */}
      <div className="mb-4 flex gap-1.5 overflow-x-auto custom-scrollbar pb-1">
        {visibleActionButtons.map((btn) => {
          const Icon = btn.icon;
          const isSelected = activeAction === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => handleSwitchAction(btn.id)}
              className={cn(
                'inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition-all',
                isSelected
                  ? btn.activeClass
                  : 'border-white/[0.08] bg-[#0e1117] text-zinc-400 hover:border-white/15 hover:text-zinc-100'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {btn.label}
            </button>
          );
        })}
      </div>

      {/* Smart Natural-Language Quick Entry */}
      {(activeAction === 'expense' || activeAction === 'income') && (
        <div className="mb-5 rounded-2xl border border-[#e5b96f]/25 bg-[#e5b96f]/[0.05] p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#f0ce91]">
              <Sparkles className="h-3 w-3" />
              Preenchimento rápido por texto
            </span>
            {parseOrigin && (
              <Badge tone={parseOrigin === 'ai' ? 'gold' : 'emerald'}>
                {parseOrigin === 'ai' ? 'Gemini IA' : 'Automático'}
              </Badge>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={smartText}
              onChange={(e) => setSmartText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSmartParse();
                }
              }}
              placeholder="Ex: Gastei 45,90 no iFood no crédito ontem"
              className="flex-1 rounded-xl border border-white/10 bg-[#0b0d11] px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-[#e5b96f]/60 focus:outline-none"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={handleSmartParse}
              loading={parsing}
              disabled={!smartText.trim()}
              className="h-auto px-3.5"
            >
              Preencher
            </Button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {activeAction === 'client' ? (
          <div className="space-y-3">
            <Input
              label="Nome do Cliente"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Ex: João da Silva"
              error={errors.clientName}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Serviço Contratado"
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                placeholder="Ex: Consultoria / Landing Page"
              />
              <Input
                label="Telefone / WhatsApp"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="(11) 99999-9999"
              />
            </div>
            <Input
              label="E-mail (opcional)"
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="cliente@empresa.com"
            />
          </div>
        ) : activeAction === 'investment' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Ativo / Aplicação"
              required
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
              placeholder="Ex: Tesouro Selic, PETR4, BTC"
              error={errors.assetName}
            />
            <Select
              label="Classe do Ativo"
              value={invCategory}
              onChange={(e) => setInvCategory(e.target.value as InvestmentCategory)}
            >
              {DEFAULT_INVESTMENT_CATEGORIES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>
        ) : (
          <Input
            label="Descrição / Título"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              activeAction === 'goal'
                ? 'Ex: Reserva de Emergência'
                : activeAction === 'debt'
                  ? 'Ex: Financiamento do carro'
                  : 'Ex: Supermercado / Fatura / Salário'
            }
            error={errors.description}
          />
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <CurrencyInput
            label={activeAction === 'goal' ? 'Valor já acumulado (opcional)' : 'Valor'}
            required={activeAction !== 'goal'}
            value={amountDisplay}
            onChange={(display, numeric) => {
              setAmountDisplay(display);
              setAmountNumeric(numeric);
            }}
            error={errors.amount}
          />
          {activeAction === 'goal' ? (
            <CurrencyInput
              label="Valor alvo do objetivo"
              required
              value={targetDisplay}
              onChange={(display, numeric) => {
                setTargetDisplay(display);
                setTargetNumeric(numeric);
              }}
              error={errors.targetAmount}
            />
          ) : (
            <Input
              label={activeAction === 'commitment' ? 'Vencimento' : 'Data'}
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              error={errors.date}
            />
          )}
        </div>

        {(activeAction === 'expense' || activeAction === 'income') && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Categoria"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                error={errors.category}
              >
                {currentCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </Select>
              <Select
                label="Método de Pagamento"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                {PAYMENT_METHOD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {paymentMethod === 'credit_card' && activeAction === 'expense' && finance.creditCards.length > 0 ? (
                <Select
                  label="Cartão de Crédito"
                  value={creditCardId}
                  onChange={(e) => setCreditCardId(e.target.value)}
                >
                  <option value="">Sem cartão vinculado</option>
                  {finance.creditCards.map((card) => (
                    <option key={card.id} value={card.id}>
                      {card.name} {card.lastFourDigits ? `•••• ${card.lastFourDigits}` : ''}
                    </option>
                  ))}
                </Select>
              ) : (
                <Select
                  label="Conta Bancária / Carteira"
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
              )}

              <Select
                label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TransactionStatus)}
              >
                <option value="paid">{activeAction === 'income' ? 'Recebido' : 'Pago'}</option>
                <option value="pending">Pendente</option>
                <option value="scheduled">Agendado</option>
              </Select>
            </div>
          </>
        )}

        {activeAction === 'commitment' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Tipo"
              value={commitmentType}
              onChange={(e) => setCommitmentType(e.target.value as 'expense' | 'income')}
            >
              <option value="expense">A pagar (Saída)</option>
              <option value="income">A receber (Entrada)</option>
            </Select>
            <Select
              label="Categoria"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {currentCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>
        )}

        {activeAction === 'debt' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Credor (opcional)"
              value={creditor}
              onChange={(e) => setCreditor(e.target.value)}
              placeholder="Ex: Nubank"
            />
            <Input
              label="Total de Parcelas"
              type="number"
              min={1}
              value={installments}
              onChange={(e) => setInstallments(e.target.value)}
              error={errors.installments}
            />
            <CurrencyInput
              label="Parcela (opcional)"
              value={monthlyDisplay}
              onChange={(display, numeric) => {
                setMonthlyDisplay(display);
                setMonthlyNumeric(numeric);
              }}
              placeholder="Auto"
            />
          </div>
        )}

        {activeAction === 'goal' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Prazo"
              type="date"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              error={errors.deadline}
            />
            <Input
              label="Categoria"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Ex: Segurança, Viagem, Negócio"
            />
          </div>
        )}

        {!showNotes ? (
          <button
            type="button"
            onClick={() => setShowNotes(true)}
            className="text-[11px] font-semibold text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            + Adicionar observação
          </button>
        ) : (
          <Textarea
            label="Observações (opcional)"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Detalhes adicionais..."
          />
        )}

        <div className="flex justify-end gap-2.5 border-t border-white/[0.06] pt-4">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" loading={submitting}>
            Confirmar registro
          </Button>
        </div>
      </form>
    </Modal>
  );
}
