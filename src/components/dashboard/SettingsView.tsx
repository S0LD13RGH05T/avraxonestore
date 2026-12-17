import React from 'react';
import { Check, LogOut, Palette, RefreshCw, Sparkles } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useFinance } from '../../hooks/useFinance';
import { useToast } from '../../hooks/useToast';
import {
  INCOME_RANGE_LABELS,
  PRIMARY_FOCUS_LABELS,
  RESERVE_STATUS_LABELS,
  THEME_ACCENTS,
  WORK_PROFILE_LABELS,
} from '../../constants/financeDefaults';
import { cn } from '../../lib/utils';
import TeamManagement from '../TeamManagement';
import { Badge, Button, Card, CardDescription, CardHeader, CardTitle } from '../ui';

interface SettingsViewProps {
  onRetakeQuiz: () => void;
}

export default function SettingsView({ onRetakeQuiz }: SettingsViewProps) {
  const { profile, updateProfile, logout } = useAuth();
  const finance = useFinance();
  const { toast } = useToast();

  const answers = profile?.onboardingAnswers;
  const plan = profile?.onboardingPlan;
  const activeColor = profile?.themeColor || '#10b981';

  const handleSelectColor = async (color: string, name: string) => {
    try {
      await updateProfile({ themeColor: color });
      toast.success('Cor de destaque atualizada', name);
    } catch {
      toast.error('Erro ao salvar preferência de cor');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-white">
          Configurações
        </h2>
        <p className="text-xs text-zinc-400">
          Perfil financeiro, compartilhamento do espaço, aparência e conta.
        </p>
      </div>

      {/* Onboarding Profile & AI Plan */}
      <Card padding="lg">
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#e5b96f]" />
              Perfil Financeiro & Diagnóstico
            </CardTitle>
            <CardDescription>
              Respostas do seu quiz de onboarding usadas para calibrar orçamentos e prioridades.
            </CardDescription>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={onRetakeQuiz}
            icon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            {answers ? 'Refazer quiz' : 'Fazer quiz agora'}
          </Button>
        </CardHeader>

        {answers ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-white/[0.06] bg-[#0e1117] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Perfil
                </p>
                <p className="mt-1 text-xs font-bold text-white">
                  {WORK_PROFILE_LABELS[answers.workProfile]}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#0e1117] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Faixa de renda
                </p>
                <p className="mt-1 font-mono text-xs font-bold text-white">
                  {INCOME_RANGE_LABELS[answers.incomeRange]}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#0e1117] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Reserva atual
                </p>
                <p className="mt-1 text-xs font-bold text-white">
                  {RESERVE_STATUS_LABELS[answers.reserveStatus]}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#0e1117] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Maior foco
                </p>
                <p className="mt-1 text-xs font-bold text-brand">
                  {PRIMARY_FOCUS_LABELS[answers.primaryFocus]}
                </p>
              </div>
            </div>

            {plan && (
              <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-sm font-bold text-white">{plan.headline}</p>
                  <Badge tone={plan.source === 'ai' ? 'gold' : 'emerald'}>
                    {plan.source === 'ai' ? 'Gemini IA' : 'Plano Inteligente'}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-zinc-400">{plan.summary}</p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-zinc-400">
            Você ainda não preencheu o quiz de perfil financeiro. Clique em “Fazer quiz agora” para gerar sugestões de orçamento e metas sob medida.
          </p>
        )}
      </Card>

      {/* Equipe e Compartilhamento */}
      <TeamManagement />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Accent Color */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-brand" />
            <h3 className="font-display text-base font-bold text-white">Cor de destaque</h3>
          </div>
          <p className="text-xs text-zinc-400">
            Personalize a cor principal dos botões e indicadores do painel.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            {THEME_ACCENTS.map((accent) => {
              const selected = activeColor.toLowerCase() === accent.value.toLowerCase();
              return (
                <button
                  key={accent.value}
                  type="button"
                  onClick={() => handleSelectColor(accent.value, accent.name)}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all',
                    selected
                      ? 'border-white/30 bg-white/10 text-white'
                      : 'border-white/[0.08] bg-[#0e1117] text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  <span
                    className="flex h-4 w-4 items-center justify-center rounded-full"
                    style={{ backgroundColor: accent.value }}
                  >
                    {selected && <Check className="h-2.5 w-2.5 text-black stroke-[3]" />}
                  </span>
                  {accent.name}
                </button>
              );
            })}
          </div>
        </Card>

        {/* Account / Space Info */}
        <Card padding="lg" className="flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <h3 className="font-display text-base font-bold text-white">Dados da conta</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Espaço ativo
                </p>
                <p className="mt-0.5 text-sm font-bold text-brand">
                  {finance.coupleData?.name || 'Espaço Principal'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  E-mail
                </p>
                <p className="mt-0.5 truncate text-sm text-zinc-200">{profile?.email}</p>
              </div>
            </div>
          </div>
          <div className="border-t border-white/[0.06] pt-4">
            <Button
              variant="danger"
              onClick={() => logout()}
              icon={<LogOut className="h-4 w-4" />}
            >
              Encerrar sessão
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

