import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  KeyRound,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Badge, Button } from './ui';

interface LandingPageProps {
  onOpenCodeModal?: () => void;
}

export default function LandingPage({ onOpenCodeModal }: LandingPageProps) {
  const { signIn } = useAuth();
  const { toast } = useToast();
  const [signingIn, setSigningIn] = useState(false);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signIn();
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        toast.error('Erro ao autenticar', 'Não foi possível entrar com sua conta Google.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#060709] bg-radial-emerald text-zinc-100">
      <div className="pointer-events-none absolute inset-0 bg-grid-obsidian opacity-70 [mask-image:radial-gradient(ellipse_at_top,black_25%,transparent_75%)]" />

      {/* Top Navigation */}
      <nav className="relative z-20 border-b border-white/[0.06] bg-[#060709]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand font-display text-base font-extrabold shadow-brand">
              A
            </div>
            <div>
              <span className="block font-display text-base font-bold leading-none tracking-tight text-white">
                Avrax Finance
              </span>
              <span className="text-[10px] font-medium text-zinc-500">
                Comando Pessoal & Negócios
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {onOpenCodeModal && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onOpenCodeModal}
                icon={<KeyRound className="h-3.5 w-3.5 text-[#e5b96f]" />}
                className="hidden sm:inline-flex"
              >
                Possui convite?
              </Button>
            )}
            <Button size="sm" onClick={handleSignIn} loading={signingIn}>
              Acessar sistema
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-20 pt-16 lg:pt-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6 lg:col-span-6"
          >
            <Badge tone="gold">
              <Sparkles className="h-3 w-3" />
              Onboarding Inteligente + Tempo Real
            </Badge>

            <h1 className="font-display text-4xl font-extrabold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
              Clareza absoluta sobre o seu dinheiro e o seu negócio.
            </h1>

            <p className="max-w-lg text-base leading-relaxed text-zinc-400">
              Responda 4 perguntas ao entrar e receba um plano de orçamento e metas calibrado para sua rotina — com lançamentos rápidos por texto, recorrências, cartões, clientes e tráfego pago sincronizados.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button size="lg" onClick={handleSignIn} loading={signingIn}>
                Entrar com Google
                <ArrowRight className="h-4 w-4" />
              </Button>
              {onOpenCodeModal && (
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={onOpenCodeModal}
                  icon={<KeyRound className="h-4 w-4 text-[#e5b96f]" />}
                >
                  Inserir código
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-4 text-xs text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Firebase Auth & Firestore
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-emerald-400" />
                Workspaces compartilhados
              </span>
            </div>
          </motion.div>

          {/* Executive Preview Mock */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="surface-card relative rounded-3xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">
                    Painel Executivo
                  </p>
                  <p className="mt-0.5 font-display text-sm font-bold text-white">
                    Gestão do Negócio • Exemplo
                  </p>
                </div>
                <Badge tone="emerald">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Sincronizado
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="rounded-2xl border border-white/[0.06] bg-[#0e1117] p-4">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Saldo Consolidado
                  </span>
                  <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-white">
                    R$ 28.450,00
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.06] bg-[#0e1117] p-4">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Resultado do Mês
                  </span>
                  <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-400">
                    +R$ 8.920,00
                  </p>
                </div>
              </div>

              {/* AI Quick Entry preview */}
              <div className="rounded-2xl border border-[#e5b96f]/25 bg-[#e5b96f]/[0.05] p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#f0ce91]">
                  <Sparkles className="h-3 w-3" />
                  Lançamento rápido por texto
                </div>
                <p className="text-xs text-zinc-200">
                  “Gastei 45,90 no iFood no crédito ontem”
                </p>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <Badge tone="rose">-R$ 45,90</Badge>
                  <Badge tone="neutral">Alimentação</Badge>
                  <Badge tone="neutral">Crédito</Badge>
                </div>
              </div>

              {/* Mini budget bars */}
              <div className="space-y-2.5">
                {[
                  { label: 'Alimentação', pct: 64, spent: 'R$ 960 / R$ 1.500', bar: 'bg-emerald-400' },
                  { label: 'Tráfego Pago', pct: 86, spent: 'R$ 2.150 / R$ 2.500', bar: 'bg-amber-400' },
                ].map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-semibold text-zinc-300">{row.label}</span>
                      <span className="font-mono text-zinc-400">{row.spent}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                      <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${row.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* 3 Core Pillars */}
        <div className="mt-20 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: Sparkles,
              title: 'Quiz de diagnóstico ao entrar',
              desc: 'Configure categorias, tetos mensais e sua primeira meta automaticamente a partir da sua renda e objetivo.',
            },
            {
              icon: Layers,
              title: 'Dia a dia e planejamento',
              desc: 'Extrato filtrável, orçamentos com alerta de limite, contas, cartões de crédito e assinaturas recorrentes.',
            },
            {
              icon: BarChart3,
              title: 'Feito para escalar',
              desc: 'Módulos integrados de clientes com recebimentos parciais, tráfego pago com ROAS e convite seguro para sócios.',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="surface-card rounded-2xl p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand bg-brand-soft text-brand">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-base font-bold text-white">{pillar.title}</h3>
                <p className="text-xs leading-relaxed text-zinc-400">{pillar.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
