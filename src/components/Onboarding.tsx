import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  collection,
  getDocs,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  GraduationCap,
  KeyRound,
  Laptop,
  Loader2,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import {
  ONBOARDING_FOCUS_OPTIONS,
  ONBOARDING_INCOME_OPTIONS,
  ONBOARDING_RESERVE_OPTIONS,
  ONBOARDING_WORK_OPTIONS,
} from '../constants/financeDefaults';
import {
  generateOnboardingPlan,
} from '../services/aiService';
import {
  applyOnboardingToExistingWorkspace,
  provisionWorkspaceFromOnboarding,
} from '../services/onboardingService';
import { cn, formatCurrency } from '../lib/utils';
import { numberToCurrencyInput } from '../lib/financeValidation';
import type {
  IncomeRange,
  OnboardingAnswers,
  OnboardingPlan,
  PrimaryFocus,
  ReserveStatus,
  WorkProfile,
} from '../types/finance';
import { Badge, Button, CurrencyInput, Input } from './ui';

interface OnboardingProps {
  onOpenCodeModal?: () => void;
  mode?: 'create' | 'retake';
  existingCoupleId?: string;
  onCancelRetake?: () => void;
}

const WORK_ICONS: Record<WorkProfile, React.ComponentType<{ className?: string }>> = {
  clt: Briefcase,
  autonomo: Laptop,
  empresario: Building2,
  investidor: TrendingUp,
  estudante: GraduationCap,
};

const TOTAL_STEPS = 5;

export default function Onboarding({
  onOpenCodeModal,
  mode = 'create',
  existingCoupleId,
  onCancelRetake,
}: OnboardingProps) {
  const { user, profile, updateProfile, logout } = useAuth();
  const { toast } = useToast();

  const existing = profile?.onboardingAnswers;
  const [step, setStep] = useState<number>(1);
  const [showJoinByCode, setShowJoinByCode] = useState(false);
  const [inviteCode, setInviteCode] = useState('');

  const [workProfile, setWorkProfile] = useState<WorkProfile>(existing?.workProfile || 'clt');
  const [incomeRange, setIncomeRange] = useState<IncomeRange>(existing?.incomeRange || '3k_7k');
  const [exactIncomeDisplay, setExactIncomeDisplay] = useState<string>(
    numberToCurrencyInput(existing?.exactMonthlyIncome)
  );
  const [exactIncomeNumeric, setExactIncomeNumeric] = useState<number>(
    existing?.exactMonthlyIncome || 0
  );
  const [reserveStatus, setReserveStatus] = useState<ReserveStatus>(
    existing?.reserveStatus || 'menos_3m'
  );
  const [hasActiveDebts, setHasActiveDebts] = useState<boolean>(existing?.hasActiveDebts ?? false);
  const [debtDisplay, setDebtDisplay] = useState<string>(
    numberToCurrencyInput(existing?.estimatedDebtAmount)
  );
  const [debtNumeric, setDebtNumeric] = useState<number>(existing?.estimatedDebtAmount || 0);
  const [primaryFocus, setPrimaryFocus] = useState<PrimaryFocus>(
    existing?.primaryFocus || 'organizar_gastos'
  );
  const [workspaceName, setWorkspaceName] = useState<string>(
    existing?.workspaceName ||
      ONBOARDING_WORK_OPTIONS.find((w) => w.value === (existing?.workProfile || 'clt'))
        ?.defaultWorkspaceName ||
      'Finanças Pessoais'
  );
  const [workspaceNameTouched, setWorkspaceNameTouched] = useState(Boolean(existing?.workspaceName));

  const [plan, setPlan] = useState<OnboardingPlan | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [applyBudgets, setApplyBudgets] = useState(true);
  const [applyGoal, setApplyGoal] = useState(true);
  const [error, setError] = useState('');

  const handleSelectWork = (value: WorkProfile) => {
    setWorkProfile(value);
    if (!workspaceNameTouched) {
      const found = ONBOARDING_WORK_OPTIONS.find((w) => w.value === value);
      if (found) setWorkspaceName(found.defaultWorkspaceName);
    }
  };

  const buildAnswers = (): OnboardingAnswers => ({
    workProfile,
    incomeRange,
    exactMonthlyIncome: exactIncomeNumeric > 0 ? exactIncomeNumeric : undefined,
    reserveStatus,
    hasActiveDebts,
    estimatedDebtAmount: hasActiveDebts && debtNumeric > 0 ? debtNumeric : undefined,
    primaryFocus,
    workspaceName: workspaceName.trim() || 'Finanças Pessoais',
  });

  const goToDiagnosis = async () => {
    setStep(5);
    setAnalyzing(true);
    setError('');
    try {
      const answers = buildAnswers();
      const generated = await generateOnboardingPlan(answers);
      setPlan(generated);
    } catch {
      setError('Não foi possível gerar o diagnóstico agora. Tente novamente.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFinish = async () => {
    if (!user || !plan) return;
    setSaving(true);
    setError('');
    try {
      const answers = buildAnswers();
      const userName = profile?.displayName || user.displayName || user.email || 'Usuário';

      if (mode === 'retake' && existingCoupleId) {
        await applyOnboardingToExistingWorkspace({
          coupleId: existingCoupleId,
          userId: user.uid,
          userName,
          answers,
          plan,
          applyBudgets,
          applyGoal,
          updateProfile,
        });
        toast.success('Perfil financeiro atualizado', 'Seu plano inicial foi salvo.');
        onCancelRetake?.();
      } else {
        await provisionWorkspaceFromOnboarding({
          userId: user.uid,
          userName,
          answers,
          plan,
          applyBudgets,
          applyGoal,
          updateProfile,
        });
        toast.success('Espaço configurado com sucesso', 'Tudo pronto para começar.');
      }
    } catch (err: any) {
      console.error('Onboarding provisioning error:', err);
      setError(
        err?.code === 'permission-denied'
          ? 'Permissão negada no Firestore. Verifique se as novas regras foram publicadas.'
          : 'Erro ao salvar sua configuração. Tente novamente.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleJoinByCode = async () => {
    if (!user || !inviteCode.trim()) return;
    setSaving(true);
    setError('');
    try {
      const cleaned = inviteCode.trim().toUpperCase();
      if (onOpenCodeModal && cleaned.length === 4) {
        onOpenCodeModal();
        setSaving(false);
        return;
      }

      const q = query(collection(db, 'couples'), where('inviteCode', '==', cleaned));
      const snap = await getDocs(q);

      if (snap.empty) {
        setError('Código de convite não encontrado.');
        return;
      }

      const coupleDoc = snap.docs[0];
      const coupleData = coupleDoc.data();
      if (coupleData.partner1 === user.uid) {
        await updateProfile({ currentCoupleId: coupleDoc.id, role: 'partner1' });
        toast.info('Você já é o proprietário deste espaço.');
        return;
      }
      if (coupleData.partner2 && coupleData.partner2 !== user.uid) {
        setError('Este espaço já possui dois participantes.');
        return;
      }

      await updateDoc(coupleDoc.ref, {
        partner2: user.uid,
        partner2Name: profile?.displayName || user.displayName || 'Sócio',
      });

      await updateProfile({ currentCoupleId: coupleDoc.id, role: 'partner2' });
      toast.success('Conectado ao espaço compartilhado!');
    } catch {
      setError('Erro ao entrar no espaço. Verifique o código e tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const firstName = (profile?.displayName || user?.displayName || '').split(' ')[0];
  const progressPercent = (step / TOTAL_STEPS) * 100;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#060709] bg-radial-emerald text-zinc-100">
      <div className="pointer-events-none fixed inset-0 bg-grid-obsidian opacity-60 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_80%)]" />

      {/* Top Bar */}
      <header className="relative z-10 mx-auto flex max-w-4xl items-center justify-between px-5 py-6">
        <button
          type="button"
          onClick={() => {
            if (mode === 'retake' && onCancelRetake) onCancelRetake();
            else if (showJoinByCode) setShowJoinByCode(false);
            else if (step > 1) setStep((s) => s - 1);
            else logout();
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.03] px-3.5 py-2 text-xs font-semibold text-zinc-300 transition-colors hover:border-white/15 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {mode === 'retake' && step === 1
            ? 'Voltar'
            : showJoinByCode || step > 1
              ? 'Anterior'
              : 'Sair'}
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-xs font-black">
            A
          </div>
          <span className="font-display text-sm font-bold tracking-tight text-white">
            Avrax Finance
          </span>
        </div>

        {mode === 'create' && !showJoinByCode ? (
          <button
            type="button"
            onClick={() => {
              if (onOpenCodeModal) onOpenCodeModal();
              else setShowJoinByCode(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-zinc-300 transition-colors hover:border-white/15 hover:text-brand"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Tenho convite</span>
          </button>
        ) : (
          <div className="w-20" />
        )}
      </header>

      {/* Progress Bar */}
      {!showJoinByCode && (
        <div className="relative z-10 mx-auto max-w-2xl px-5">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-zinc-400">
            <span>
              Etapa {step} de {TOTAL_STEPS}
            </span>
            <span className="font-mono text-brand">{Math.round(progressPercent)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <motion.div
              className="h-full rounded-full bg-brand"
              initial={false}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="relative z-10 mx-auto flex max-w-2xl flex-col px-5 pb-16 pt-8">
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs font-medium text-rose-200"
          >
            <AlertCircle className="h-4 w-4 flex-shrink-0 text-rose-400" />
            {error}
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {showJoinByCode ? (
            <motion.div
              key="join"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="surface-card rounded-3xl p-7 text-center space-y-6"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-brand bg-brand-soft text-brand">
                <KeyRound className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold text-white">
                  Entrar em um espaço existente
                </h1>
                <p className="mt-1.5 text-sm text-zinc-400">
                  Informe o código recebido do proprietário do workspace.
                </p>
              </div>
              <input
                type="text"
                maxLength={6}
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="EX: 4729 ou AB12CD"
                className="w-full rounded-2xl border border-white/10 bg-[#0e1117] px-4 py-3.5 text-center font-mono text-xl font-bold tracking-[0.25em] text-white placeholder-zinc-600 focus:border-emerald-400/60 focus:outline-none"
              />
              <div className="flex gap-3">
                <Button variant="secondary" className="flex-1" onClick={() => setShowJoinByCode(false)}>
                  Voltar ao quiz
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleJoinByCode}
                  loading={saving}
                  disabled={!inviteCode.trim()}
                >
                  Acessar espaço
                </Button>
              </div>
            </motion.div>
          ) : step === 1 ? (
            <motion.section
              key="step1"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              <div className="space-y-2">
                <Badge tone="emerald">Personalização rápida</Badge>
                <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  {firstName ? `Olá, ${firstName}. ` : ''}Qual é o seu perfil de trabalho hoje?
                </h1>
                <p className="text-sm text-zinc-400">
                  Usamos isso para organizar os módulos, categorias e recomendações iniciais do seu Avrax.
                </p>
              </div>

              <div className="grid gap-3">
                {ONBOARDING_WORK_OPTIONS.map((option) => {
                  const Icon = WORK_ICONS[option.value];
                  const selected = workProfile === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handleSelectWork(option.value)}
                      className={cn(
                        'flex items-start gap-4 rounded-2xl border p-4 text-left transition-all',
                        selected
                          ? 'border-brand bg-brand-soft shadow-lg shadow-emerald-500/5'
                          : 'border-white/[0.08] bg-[#0b0d11] hover:border-white/15 hover:bg-[#0f1218]'
                      )}
                    >
                      <div
                        className={cn(
                          'mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border',
                          selected
                            ? 'border-brand bg-brand text-[#04110c]'
                            : 'border-white/10 bg-white/[0.03] text-zinc-400'
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-white">
                            {option.label}
                          </span>
                          <Badge tone={selected ? 'emerald' : 'neutral'}>{option.badge}</Badge>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                          {option.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                {mode === 'create' ? (
                  <button
                    type="button"
                    onClick={() => setShowJoinByCode(true)}
                    className="text-xs font-medium text-zinc-400 underline-offset-4 hover:text-zinc-200 hover:underline"
                  >
                    Entrar com código de 6 dígitos
                  </button>
                ) : (
                  <span />
                )}
                <Button size="lg" onClick={() => setStep(2)}>
                  Continuar <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </motion.section>
          ) : step === 2 ? (
            <motion.section
              key="step2"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              <div className="space-y-2">
                <Badge tone="emerald">Renda e faturamento</Badge>
                <h1 className="font-display text-3xl font-bold tracking-tight text-white">
                  Qual sua renda mensal aproximada?
                </h1>
                <p className="text-sm text-zinc-400">
                  {workProfile === 'empresario' || workProfile === 'autonomo'
                    ? 'Considere a média mensal de retirada ou faturamento líquido que entra no seu caixa.'
                    : 'Serve apenas para sugerir tetos de orçamento proporcionais à sua realidade.'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {ONBOARDING_INCOME_OPTIONS.map((option) => {
                  const selected = incomeRange === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setIncomeRange(option.value)}
                      className={cn(
                        'rounded-2xl border p-4 text-left transition-all',
                        selected
                          ? 'border-brand bg-brand-soft'
                          : 'border-white/[0.08] bg-[#0b0d11] hover:border-white/15'
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm font-bold text-white">
                          {option.label}
                        </span>
                        {selected && <Check className="h-4 w-4 text-brand" />}
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-400">{option.hint}</p>
                    </button>
                  );
                })}
              </div>

              <div className="surface-elevated rounded-2xl p-4">
                <CurrencyInput
                  label="Valor exato (opcional)"
                  hint="Se preencher, os tetos sugeridos serão calculados com mais precisão."
                  value={exactIncomeDisplay}
                  onChange={(display, numeric) => {
                    setExactIncomeDisplay(display);
                    setExactIncomeNumeric(numeric);
                  }}
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button size="lg" onClick={() => setStep(3)}>
                  Continuar <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </motion.section>
          ) : step === 3 ? (
            <motion.section
              key="step3"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              <div className="space-y-2">
                <Badge tone="emerald">Saúde financeira</Badge>
                <h1 className="font-display text-3xl font-bold tracking-tight text-white">
                  Como está sua reserva e dívidas?
                </h1>
                <p className="text-sm text-zinc-400">
                  Isso define se priorizamos quitação, segurança ou aceleração de patrimônio.
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Reserva de emergência atual
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {ONBOARDING_RESERVE_OPTIONS.map((option) => {
                    const selected = reserveStatus === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setReserveStatus(option.value)}
                        className={cn(
                          'rounded-2xl border p-4 text-left transition-all',
                          selected
                            ? 'border-brand bg-brand-soft'
                            : 'border-white/[0.08] bg-[#0b0d11] hover:border-white/15'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">{option.label}</span>
                          {selected && <ShieldCheck className="h-4 w-4 text-brand" />}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                          {option.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="surface-elevated space-y-4 rounded-2xl p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Possui dívidas ou parcelamentos pesados ativos?
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: false, label: 'Não, estou sem dívidas' },
                    { value: true, label: 'Sim, quero organizar' },
                  ].map((item) => {
                    const selected = hasActiveDebts === item.value;
                    return (
                      <button
                        key={String(item.value)}
                        type="button"
                        onClick={() => setHasActiveDebts(item.value)}
                        className={cn(
                          'rounded-xl border px-4 py-3 text-xs font-semibold transition-all',
                          selected
                            ? 'border-brand bg-brand-soft text-white'
                            : 'border-white/10 bg-[#0b0d11] text-zinc-400 hover:text-zinc-200'
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {hasActiveDebts && (
                  <CurrencyInput
                    label="Valor total aproximado em aberto (opcional)"
                    value={debtDisplay}
                    onChange={(display, numeric) => {
                      setDebtDisplay(display);
                      setDebtNumeric(numeric);
                    }}
                  />
                )}
              </div>

              <div className="flex justify-end pt-2">
                <Button size="lg" onClick={() => setStep(4)}>
                  Continuar <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </motion.section>
          ) : step === 4 ? (
            <motion.section
              key="step4"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              <div className="space-y-2">
                <Badge tone="emerald">Objetivo principal</Badge>
                <h1 className="font-display text-3xl font-bold tracking-tight text-white">
                  Qual é o seu maior foco hoje?
                </h1>
                <p className="text-sm text-zinc-400">
                  Escolha a prioridade número um para os próximos meses. Você pode mudar depois nas configurações.
                </p>
              </div>

              <div className="grid gap-2.5">
                {ONBOARDING_FOCUS_OPTIONS.map((option) => {
                  const selected = primaryFocus === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setPrimaryFocus(option.value)}
                      className={cn(
                        'flex items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-all',
                        selected
                          ? 'border-brand bg-brand-soft'
                          : 'border-white/[0.08] bg-[#0b0d11] hover:border-white/15'
                      )}
                    >
                      <div>
                        <p className="text-sm font-bold text-white">{option.label}</p>
                        <p className="mt-0.5 text-xs text-zinc-400">{option.description}</p>
                      </div>
                      <div
                        className={cn(
                          'flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border',
                          selected
                            ? 'border-brand bg-brand text-[#04110c]'
                            : 'border-white/15'
                        )}
                      >
                        {selected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {mode === 'create' && (
                <div className="surface-elevated rounded-2xl p-4">
                  <Input
                    label="Nome do seu espaço financeiro"
                    value={workspaceName}
                    onChange={(e) => {
                      setWorkspaceName(e.target.value);
                      setWorkspaceNameTouched(true);
                    }}
                    placeholder="Ex: Finanças Pessoais ou Agência Avrax"
                    icon={<Wallet className="h-4 w-4" />}
                  />
                </div>
              )}

              <div className="flex justify-end pt-2">
                <Button size="lg" onClick={goToDiagnosis} icon={<Sparkles className="h-4 w-4" />}>
                  Gerar meu plano inicial
                </Button>
              </div>
            </motion.section>
          ) : (
            <motion.section
              key="step5"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.24 }}
              className="space-y-6"
            >
              {analyzing || !plan ? (
                <div className="surface-card flex flex-col items-center justify-center rounded-3xl px-6 py-20 text-center space-y-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-brand bg-brand-soft text-brand">
                    <Loader2 className="h-7 w-7 animate-spin" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    Calibrando seu painel financeiro...
                  </h2>
                  <p className="max-w-sm text-xs leading-relaxed text-zinc-400">
                    Definindo divisão de orçamento, tetos por categoria e sua meta prioritária com base nas suas respostas.
                  </p>
                </div>
              ) : (
                <>
                  <div className="surface-card rounded-3xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={plan.source === 'ai' ? 'gold' : 'emerald'}>
                        <Sparkles className="h-3 w-3" />
                        {plan.source === 'ai' ? 'Diagnóstico via Gemini IA' : 'Plano Inteligente'}
                      </Badge>
                      <Badge tone="neutral">
                        Modo {plan.recommendedWorkspaceType === 'Business' ? 'Negócio' : 'Pessoal'}
                      </Badge>
                    </div>

                    <div>
                      <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                        {plan.headline}
                      </h1>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-300">{plan.summary}</p>
                    </div>

                    {/* Budget Split Visual Bar */}
                    <div className="space-y-2.5 rounded-2xl border border-white/[0.06] bg-[#0e1117] p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-zinc-200">{plan.splitRule.label}</span>
                        <span className="font-mono text-[11px] text-zinc-400">100%</span>
                      </div>
                      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/5 gap-0.5">
                        <div
                          className="h-full bg-sky-400"
                          style={{ width: `${plan.splitRule.essentials}%` }}
                        />
                        <div
                          className="h-full bg-[#e5b96f]"
                          style={{ width: `${plan.splitRule.lifestyle}%` }}
                        />
                        <div
                          className="h-full bg-emerald-400"
                          style={{ width: `${plan.splitRule.goalsAndReserve}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                        <div>
                          <span className="inline-block h-2 w-2 rounded-full bg-sky-400 mr-1.5" />
                          <span className="text-zinc-400">Essenciais </span>
                          <span className="font-mono font-bold text-white">
                            {plan.splitRule.essentials}%
                          </span>
                        </div>
                        <div>
                          <span className="inline-block h-2 w-2 rounded-full bg-[#e5b96f] mr-1.5" />
                          <span className="text-zinc-400">Estilo </span>
                          <span className="font-mono font-bold text-white">
                            {plan.splitRule.lifestyle}%
                          </span>
                        </div>
                        <div>
                          <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 mr-1.5" />
                          <span className="text-zinc-400">Metas </span>
                          <span className="font-mono font-bold text-white">
                            {plan.splitRule.goalsAndReserve}%
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 3 Action Steps */}
                    <div className="space-y-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        Seus 3 primeiros passos
                      </p>
                      <ol className="space-y-2">
                        {plan.actionSteps.map((stepText, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] p-3 text-xs leading-relaxed text-zinc-200"
                          >
                            <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md bg-brand-soft font-mono text-[10px] font-bold text-brand">
                              {idx + 1}
                            </span>
                            {stepText}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  {/* Toggleable Auto-Configuration Cards */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label
                      className={cn(
                        'cursor-pointer rounded-2xl border p-4 transition-all space-y-3',
                        applyBudgets
                          ? 'border-brand bg-brand-soft'
                          : 'border-white/[0.08] bg-[#0b0d11]'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-white">
                            Aplicar {plan.suggestedBudgets.length} orçamentos mensais
                          </p>
                          <p className="text-[11px] text-zinc-400">Editáveis a qualquer momento</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={applyBudgets}
                          onChange={(e) => setApplyBudgets(e.target.checked)}
                          className="mt-0.5 h-4 w-4 accent-emerald-400"
                        />
                      </div>
                      <div className="space-y-1.5 border-t border-white/[0.06] pt-2.5">
                        {plan.suggestedBudgets.map((b) => (
                          <div key={b.category} className="flex items-center justify-between text-[11px]">
                            <span className="text-zinc-300">{b.category}</span>
                            <span className="font-mono font-semibold tabular-nums text-white">
                              {formatCurrency(b.limitAmount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </label>

                    <label
                      className={cn(
                        'cursor-pointer rounded-2xl border p-4 transition-all flex flex-col justify-between space-y-3',
                        applyGoal
                          ? 'border-brand bg-brand-soft'
                          : 'border-white/[0.08] bg-[#0b0d11]'
                      )}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-white">Criar meta prioritária</p>
                            <p className="text-[11px] text-zinc-400">
                              Prazo sugerido: {plan.suggestedGoal.deadlineMonths} meses
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={applyGoal}
                            onChange={(e) => setApplyGoal(e.target.checked)}
                            className="mt-0.5 h-4 w-4 accent-emerald-400"
                          />
                        </div>
                        <div className="rounded-xl border border-white/[0.06] bg-[#0e1117] p-3 space-y-1">
                          <div className="flex items-center gap-1.5 text-brand">
                            <Target className="h-3.5 w-3.5" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">
                              {plan.suggestedGoal.category}
                            </span>
                          </div>
                          <p className="font-display text-sm font-bold text-white">
                            {plan.suggestedGoal.title}
                          </p>
                          <p className="font-mono text-lg font-bold tabular-nums text-emerald-400">
                            {formatCurrency(plan.suggestedGoal.targetAmount)}
                          </p>
                          <p className="text-[11px] leading-relaxed text-zinc-400">
                            {plan.suggestedGoal.description}
                          </p>
                        </div>
                      </div>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <Button variant="secondary" onClick={goToDiagnosis} disabled={saving}>
                      Recalcular plano
                    </Button>
                    <Button size="lg" onClick={handleFinish} loading={saving}>
                      {mode === 'retake' ? 'Salvar atualização' : 'Aplicar e entrar no Avrax'}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
