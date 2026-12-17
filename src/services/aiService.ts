import { getGenerativeModel, Schema } from 'firebase/ai';
import { getFirebaseAI } from '../lib/firebase';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  INCOME_RANGE_LABELS,
  ONBOARDING_INCOME_OPTIONS,
  ONBOARDING_WORK_OPTIONS,
  PRIMARY_FOCUS_LABELS,
  RESERVE_STATUS_LABELS,
  WORK_PROFILE_LABELS,
} from '../constants/financeDefaults';
import { getTodayIsoDate } from '../lib/utils';
import type {
  OnboardingAnswers,
  OnboardingPlan,
  ParsedQuickTransaction,
  PaymentMethod,
  TabType,
} from '../types/finance';

const DEFAULT_MODEL =
  (import.meta.env?.VITE_GEMINI_MODEL as string | undefined)?.trim() || 'gemini-4-hydrogen';

function resolveMonthlyIncome(answers: OnboardingAnswers): number {
  if (answers.exactMonthlyIncome && answers.exactMonthlyIncome > 0) {
    return answers.exactMonthlyIncome;
  }
  const found = ONBOARDING_INCOME_OPTIONS.find((o) => o.value === answers.incomeRange);
  return found?.estimatedMonthlyValue ?? 5000;
}

function roundToFifty(value: number): number {
  if (value <= 100) return Math.max(50, Math.round(value / 10) * 10);
  return Math.round(value / 50) * 50;
}

/**
 * Deterministic fallback planner used when Firebase AI Logic is not yet provisioned or unreachable.
 */
export function buildLocalOnboardingPlan(answers: OnboardingAnswers): OnboardingPlan {
  const income = resolveMonthlyIncome(answers);
  const workOption = ONBOARDING_WORK_OPTIONS.find((w) => w.value === answers.workProfile);
  const isBusiness = answers.workProfile === 'empresario' || answers.workProfile === 'autonomo';
  const recommendedWorkspaceType: 'Personal' | 'Business' =
    answers.primaryFocus === 'escalar_negocio' || isBusiness
      ? 'Business'
      : workOption?.defaultWorkspaceType ?? 'Personal';

  // Adapt split rule to focus and debt status
  let splitRule = {
    essentials: 50,
    lifestyle: 30,
    goalsAndReserve: 20,
    label: 'Regra 50 / 30 / 20 equilibrada',
  };

  if (answers.primaryFocus === 'sair_dividas' || (answers.hasActiveDebts && answers.reserveStatus === 'nenhuma')) {
    splitRule = {
      essentials: 55,
      lifestyle: 15,
      goalsAndReserve: 30,
      label: 'Regra 55 / 15 / 30 (foco em quitação)',
    };
  } else if (answers.primaryFocus === 'escalar_negocio') {
    splitRule = {
      essentials: 45,
      lifestyle: 20,
      goalsAndReserve: 35,
      label: 'Regra 45 / 20 / 35 (caixa e reinvestimento)',
    };
  } else if (answers.primaryFocus === 'investir' || answers.workProfile === 'investidor') {
    splitRule = {
      essentials: 45,
      lifestyle: 25,
      goalsAndReserve: 30,
      label: 'Regra 45 / 25 / 30 (aceleração patrimonial)',
    };
  } else if (answers.workProfile === 'autonomo') {
    splitRule = {
      essentials: 50,
      lifestyle: 20,
      goalsAndReserve: 30,
      label: 'Regra 50 / 20 / 30 (renda variável)',
    };
  }

  const priorityModules: TabType[] = ['home', 'transactions', 'budgets'];
  if (answers.hasActiveDebts || answers.primaryFocus === 'sair_dividas') {
    priorityModules.push('debts');
  }
  if (isBusiness || answers.primaryFocus === 'escalar_negocio') {
    priorityModules.push('clients', 'traffic', 'reports');
  } else if (answers.primaryFocus === 'investir' || answers.workProfile === 'investidor') {
    priorityModules.push('investments', 'goals', 'reports');
  } else {
    priorityModules.push('goals', 'recurring', 'calendar');
  }
  const uniqueModules = Array.from(new Set(priorityModules));

  // Build suggested monthly budgets proportional to income
  const suggestedBudgets = [
    {
      category: 'Moradia',
      limitAmount: roundToFifty(income * (splitRule.essentials / 100) * 0.48),
      reason: 'Aluguel, condomínio, energia e contas fixas da casa.',
    },
    {
      category: 'Alimentação',
      limitAmount: roundToFifty(income * (splitRule.essentials / 100) * 0.28),
      reason: 'Mercado semanal e refeições do dia a dia.',
    },
    {
      category: 'Transporte',
      limitAmount: roundToFifty(income * (splitRule.essentials / 100) * 0.14),
      reason: 'Combustível, aplicativos ou deslocamento diário.',
    },
    {
      category: 'Assinaturas',
      limitAmount: roundToFifty(income * (splitRule.lifestyle / 100) * 0.2),
      reason: 'Ferramentas, streamings e cobranças recorrentes.',
    },
    {
      category: 'Lazer',
      limitAmount: roundToFifty(income * (splitRule.lifestyle / 100) * 0.5),
      reason: 'Folga controlada para aproveitar sem estourar o mês.',
    },
  ];

  if (isBusiness || answers.primaryFocus === 'escalar_negocio') {
    suggestedBudgets.splice(3, 0, {
      category: 'Tráfego Pago',
      limitAmount: roundToFifty(income * 0.12),
      reason: 'Teto mensal de aquisição para proteger seu ROAS e caixa.',
    });
  }

  // Build initial goal
  const reserveMonths = isBusiness ? 6 : 4;
  const essentialMonthly = income * (splitRule.essentials / 100);
  const needsReserve = answers.reserveStatus === 'nenhuma' || answers.reserveStatus === 'menos_3m';

  let suggestedGoal = {
    title: needsReserve ? `Reserva de Emergência (${reserveMonths} meses)` : 'Fundo de Crescimento e Oportunidades',
    category: needsReserve ? 'Segurança' : 'Investimentos',
    targetAmount: roundToFifty(
      needsReserve ? essentialMonthly * reserveMonths : income * 6
    ),
    deadlineMonths: needsReserve ? 12 : 18,
    priority: 'high' as const,
    description: needsReserve
      ? `Proteção para cobrir ${reserveMonths} meses dos seus custos essenciais com tranquilidade.`
      : 'Capital reservado para acelerar aportes e grandes oportunidades.',
  };

  if (answers.primaryFocus === 'sair_dividas' && answers.hasActiveDebts) {
    suggestedGoal = {
      title: 'Fundo de Quitação de Dívidas',
      category: 'Quitação',
      targetAmount: roundToFifty(
        answers.estimatedDebtAmount && answers.estimatedDebtAmount > 0
          ? answers.estimatedDebtAmount
          : income * 2
      ),
      deadlineMonths: 10,
      priority: 'high',
      description: 'Valor dedicado a amortizar primeiro as parcelas com maiores juros.',
    };
  } else if (answers.primaryFocus === 'escalar_negocio') {
    suggestedGoal = {
      title: 'Caixa de Escala e Reinvestimento',
      category: 'Negócio',
      targetAmount: roundToFifty(income * 3),
      deadlineMonths: 6,
      priority: 'high',
      description: 'Reserva operacional para escalar campanhas, equipe e ferramentas sem aperto.',
    };
  } else if (answers.primaryFocus === 'juntar_meta' && !needsReserve) {
    suggestedGoal = {
      title: 'Objetivo Principal do Ano',
      category: 'Metas',
      targetAmount: roundToFifty(income * 4),
      deadlineMonths: 12,
      priority: 'high',
      description: 'Personalize o nome e prazo deste objetivo na aba Objetivos.',
    };
  }

  const actionSteps: string[] = [];
  if (answers.hasActiveDebts) {
    actionSteps.push('Cadastre suas dívidas ativas e parcelas na aba Dívidas para priorizar os maiores juros.');
  } else {
    actionSteps.push('Cadastre suas contas bancárias e cartões de crédito para acompanhar o saldo real em um só lugar.');
  }

  if (isBusiness || answers.primaryFocus === 'escalar_negocio') {
    actionSteps.push('Registre clientes recorrentes e campanhas de tráfego pago para separar receita, recebíveis e ROAS.');
  } else {
    actionSteps.push('Cadastre seus gastos fixos e assinaturas em Recorrências para prever as saídas antes do vencimento.');
  }

  actionSteps.push(
    `Reserve ${splitRule.goalsAndReserve}% da sua entrada mensal (${roundToFifty(income * (splitRule.goalsAndReserve / 100)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}) assim que receber, antes dos gastos variáveis.`
  );

  const workLabel = WORK_PROFILE_LABELS[answers.workProfile];
  const focusLabel = PRIMARY_FOCUS_LABELS[answers.primaryFocus].toLowerCase();

  return {
    source: 'smart_engine',
    headline: `Plano inicial calibrado para ${workLabel}`,
    summary: `Com base na faixa de ${INCOME_RANGE_LABELS[answers.incomeRange]} e foco em ${focusLabel}, estruturamos a divisão ${splitRule.essentials}/${splitRule.lifestyle}/${splitRule.goalsAndReserve} e tetos mensais prontos para ajustar quando quiser.`,
    recommendedWorkspaceType,
    priorityModules: uniqueModules,
    splitRule,
    actionSteps,
    suggestedBudgets,
    suggestedGoal,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Generates a personalized onboarding plan using Firebase AI Logic (Gemini).
 * Falls back cleanly to buildLocalOnboardingPlan if AI Logic is unavailable or unprovisioned.
 */
export async function generateOnboardingPlan(
  answers: OnboardingAnswers
): Promise<OnboardingPlan> {
  const fallback = buildLocalOnboardingPlan(answers);
  const ai = getFirebaseAI();
  if (!ai) return fallback;

  try {
    const responseSchema = Schema.object({
      properties: {
        headline: Schema.string(),
        summary: Schema.string(),
        splitRule: Schema.object({
          properties: {
            essentials: Schema.number(),
            lifestyle: Schema.number(),
            goalsAndReserve: Schema.number(),
            label: Schema.string(),
          },
          required: ['essentials', 'lifestyle', 'goalsAndReserve', 'label'],
        }),
        actionSteps: Schema.array({ items: Schema.string() }),
        suggestedBudgets: Schema.array({
          items: Schema.object({
            properties: {
              category: Schema.string(),
              limitAmount: Schema.number(),
              reason: Schema.string(),
            },
            required: ['category', 'limitAmount', 'reason'],
          }),
        }),
        suggestedGoal: Schema.object({
          properties: {
            title: Schema.string(),
            category: Schema.string(),
            targetAmount: Schema.number(),
            deadlineMonths: Schema.number(),
            priority: Schema.string(),
            description: Schema.string(),
          },
          required: ['title', 'category', 'targetAmount', 'deadlineMonths', 'priority', 'description'],
        }),
      },
      required: ['headline', 'summary', 'splitRule', 'actionSteps', 'suggestedBudgets', 'suggestedGoal'],
    });

    const model = getGenerativeModel(ai, {
      model: DEFAULT_MODEL,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema,
        temperature: 0.4,
        maxOutputTokens: 1024,
      },
    });

    const income = resolveMonthlyIncome(answers);
    const prompt = `Você é um planejador financeiro prático do app Avrax Finance (Brasil, em português BR).
Responda de forma direta, objetiva, sem jargões e sem prometer retornos.
Perfil do usuário:
- Trabalho: ${WORK_PROFILE_LABELS[answers.workProfile]}
- Renda mensal estimada: R$ ${income} (faixa: ${INCOME_RANGE_LABELS[answers.incomeRange]})
- Reserva de emergência atual: ${RESERVE_STATUS_LABELS[answers.reserveStatus]}
- Possui dívidas ativas: ${answers.hasActiveDebts ? `Sim${answers.estimatedDebtAmount ? ` (aprox. R$ ${answers.estimatedDebtAmount})` : ''}` : 'Não'}
- Maior foco hoje: ${PRIMARY_FOCUS_LABELS[answers.primaryFocus]}

Use EXCLUSIVAMENTE categorias desta lista para suggestedBudgets: ${DEFAULT_EXPENSE_CATEGORIES.join(', ')}.
Regras:
- headline: até 8 palavras.
- summary: 2 frases curtas.
- splitRule: 3 inteiros (essentials, lifestyle, goalsAndReserve) cuja soma seja exatamente 100.
- actionSteps: exatamente 3 passos práticos e acionáveis dentro do app (use abas: Dívidas, Contas, Orçamentos, Recorrências, Clientes, Tráfego, Objetivos, Investimentos).
- suggestedBudgets: 5 a 6 categorias realistas em reais, somando no máximo 85% da renda mensal.
- suggestedGoal: priority deve ser "high", "medium" ou "low", deadlineMonths entre 3 e 36.`;

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('AI timeout')), 9000)
    );
    const result = await Promise.race([model.generateContent(prompt), timeoutPromise]);
    const parsed = JSON.parse(result.response.text());

    const splitSum =
      Number(parsed.splitRule?.essentials || 0) +
      Number(parsed.splitRule?.lifestyle || 0) +
      Number(parsed.splitRule?.goalsAndReserve || 0);

    const validBudgets = Array.isArray(parsed.suggestedBudgets)
      ? parsed.suggestedBudgets
          .filter(
            (b: any) =>
              typeof b?.category === 'string' &&
              DEFAULT_EXPENSE_CATEGORIES.includes(b.category) &&
              Number(b?.limitAmount) > 0
          )
          .slice(0, 6)
          .map((b: any) => ({
            category: b.category,
            limitAmount: roundToFifty(Number(b.limitAmount)),
            reason: String(b.reason || '').slice(0, 140),
          }))
      : [];

    const rawPriority = parsed.suggestedGoal?.priority;
    const priority: 'low' | 'medium' | 'high' =
      rawPriority === 'low' || rawPriority === 'medium' || rawPriority === 'high'
        ? rawPriority
        : 'high';

    return {
      ...fallback,
      source: 'ai',
      headline: String(parsed.headline || fallback.headline).slice(0, 90),
      summary: String(parsed.summary || fallback.summary).slice(0, 320),
      splitRule:
        splitSum === 100 &&
        Number(parsed.splitRule?.essentials) >= 0 &&
        Number(parsed.splitRule?.lifestyle) >= 0 &&
        Number(parsed.splitRule?.goalsAndReserve) >= 0
          ? {
              essentials: Math.round(parsed.splitRule.essentials),
              lifestyle: Math.round(parsed.splitRule.lifestyle),
              goalsAndReserve: Math.round(parsed.splitRule.goalsAndReserve),
              label: String(parsed.splitRule.label || fallback.splitRule.label).slice(0, 60),
            }
          : fallback.splitRule,
      actionSteps:
        Array.isArray(parsed.actionSteps) && parsed.actionSteps.length >= 2
          ? parsed.actionSteps.slice(0, 3).map((s: any) => String(s))
          : fallback.actionSteps,
      suggestedBudgets: validBudgets.length >= 3 ? validBudgets : fallback.suggestedBudgets,
      suggestedGoal:
        parsed.suggestedGoal?.title && Number(parsed.suggestedGoal?.targetAmount) > 0
          ? {
              title: String(parsed.suggestedGoal.title).slice(0, 80),
              category: String(parsed.suggestedGoal.category || 'Metas').slice(0, 40),
              targetAmount: roundToFifty(Number(parsed.suggestedGoal.targetAmount)),
              deadlineMonths: Math.min(36, Math.max(1, Math.round(Number(parsed.suggestedGoal.deadlineMonths || 12)))),
              priority,
              description: String(parsed.suggestedGoal.description || '').slice(0, 180),
            }
          : fallback.suggestedGoal,
      createdAt: new Date().toISOString(),
    };
  } catch {
    return fallback;
  }
}

const EXPENSE_KEYWORDS: Array<{ keywords: string[]; category: string }> = [
  { keywords: ['ifood', 'rappi', 'uber eats', 'mercado', 'supermercado', 'padaria', 'almoço', 'almoco', 'jantar', 'café', 'cafe', 'restaurante', 'pizza', 'lanche', 'açaí', 'acai', 'comida'], category: 'Alimentação' },
  { keywords: ['uber', '99', 'gasolina', 'combustivel', 'combustível', 'posto', 'estacionamento', 'pedagio', 'pedágio', 'onibus', 'ônibus', 'metro', 'metrô', 'passagem'], category: 'Transporte' },
  { keywords: ['aluguel', 'condominio', 'condomínio', 'luz', 'energia', 'agua', 'água', 'gas', 'gás', 'internet', 'iptu', 'casa', 'enel', 'vivo', 'claro', 'tim'], category: 'Moradia' },
  { keywords: ['farmacia', 'farmácia', 'remedio', 'remédio', 'medico', 'médico', 'consulta', 'dentista', 'exame', 'plano de saude', 'plano de saúde', 'academia', 'saude', 'saúde'], category: 'Saúde' },
  { keywords: ['curso', 'faculdade', 'escola', 'livro', 'mentoria', 'ingles', 'inglês', 'udemy', 'alura', 'educacao', 'educação'], category: 'Educação' },
  { keywords: ['netflix', 'spotify', 'youtube', 'amazon prime', 'disney', 'icloud', 'chatgpt', 'claude', 'gemini', 'canva', 'figma', 'assinatura', 'mensalidade', 'saas', 'notion'], category: 'Assinaturas' },
  { keywords: ['cinema', 'bar', 'show', 'viagem', 'hotel', 'ingresso', 'jogo', 'steam', 'lazer', 'passeio'], category: 'Lazer' },
  { keywords: ['meta ads', 'facebook ads', 'google ads', 'tiktok ads', 'trafego', 'tráfego', 'anuncio', 'anúncio', 'campanha', 'ads'], category: 'Tráfego Pago' },
  { keywords: ['imposto', 'das', 'mei', 'darf', 'irpf', 'taxa', 'contador', 'contabilidade'], category: 'Impostos' },
  { keywords: ['roupa', 'tenis', 'tênis', 'shopee', 'mercado livre', 'shein', 'amazon', 'compra', 'presente', 'celular'], category: 'Compras' },
];

const INCOME_KEYWORDS: Array<{ keywords: string[]; category: string }> = [
  { keywords: ['salario', 'salário', 'pagamento', 'holerite', 'vale', '13o', 'pro-labore', 'pró-labore'], category: 'Salário' },
  { keywords: ['cliente', 'contrato', 'mensalidade cliente', 'consultoria', 'projeto'], category: 'Clientes / Serviços' },
  { keywords: ['venda', 'vendi', 'vendas', 'pix venda', 'loja', 'pedido', 'comissao', 'comissão'], category: 'Vendas' },
  { keywords: ['freela', 'freelance', 'bico', 'job'], category: 'Freelance' },
  { keywords: ['dividendo', 'rendimento', 'juros', 'cdb', 'fii', 'jcp', 'cashback'], category: 'Rendimentos' },
  { keywords: ['reembolso', 'estorno', 'devolucao', 'devolução'], category: 'Reembolso' },
];

/**
 * Fast local parser for natural-language Brazilian Portuguese entries like "Gastei 45,90 no iFood no crédito".
 */
export function parseQuickEntryLocally(
  rawText: string,
  availableCategories?: { income: string[]; expense: string[] }
): ParsedQuickTransaction {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  // Detect type
  const incomeTriggers = /\b(recebi|ganhei|entrou|vendi|faturei|salario|salário|reembolso|dividendo|rendimento|cliente pagou|me pagou)\b/i;
  const type: 'income' | 'expense' = incomeTriggers.test(lower) ? 'income' : 'expense';

  // Detect amount (supports "R$ 1.250,50", "3.500", "45,90", "45.90", "1200", "2,5k")
  let amount = 0;
  const kMatch = lower.match(/(?:r\$\s*)?(\d+(?:[.,]\d+)?)\s*k\b/);
  const numMatch = lower.match(/(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})|\d+)/);
  if (kMatch) {
    amount = Math.round(parseFloat(kMatch[1].replace(',', '.')) * 1000 * 100) / 100;
  } else if (numMatch) {
    const raw = numMatch[1];
    let normalized = raw;
    if (raw.includes(',')) {
      normalized = raw.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(?:\.\d{3})+$/.test(raw)) {
      normalized = raw.replace(/\./g, '');
    }
    amount = Math.round(parseFloat(normalized) * 100) / 100;
  }

  // Detect payment method
  let paymentMethod: PaymentMethod = 'pix';
  if (/\b(credito|crédito|cartao|cartão|fatura|nubank|inter|itau|itaú|bradesco|xp|parcelado|\d+x)\b/i.test(lower)) {
    paymentMethod = /\b(debito|débito)\b/i.test(lower) ? 'debit_card' : 'credit_card';
  } else if (/\b(debito|débito)\b/i.test(lower)) {
    paymentMethod = 'debit_card';
  } else if (/\b(dinheiro|especie|espécie)\b/i.test(lower)) {
    paymentMethod = 'cash';
  } else if (/\b(boleto)\b/i.test(lower)) {
    paymentMethod = 'boleto';
  } else if (/\b(ted|doc|transferencia|transferência)\b/i.test(lower)) {
    paymentMethod = 'bank_transfer';
  } else if (/\b(pix)\b/i.test(lower)) {
    paymentMethod = 'pix';
  }

  // Detect date (hoje / ontem / anteontem)
  let date = getTodayIsoDate();
  if (/\banteontem\b/i.test(lower)) {
    const d = new Date();
    d.setDate(d.getDate() - 2);
    date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  } else if (/\bontem\b/i.test(lower)) {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // Detect category
  const rules = type === 'income' ? INCOME_KEYWORDS : EXPENSE_KEYWORDS;
  let category = type === 'income' ? 'Outros' : 'Outros';
  for (const rule of rules) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      category = rule.category;
      break;
    }
  }

  const allowed =
    type === 'income'
      ? availableCategories?.income || [...DEFAULT_INCOME_CATEGORIES]
      : availableCategories?.expense || [...DEFAULT_EXPENSE_CATEGORIES];
  if (!allowed.includes(category)) {
    const customMatch = allowed.find((c) => lower.includes(c.toLowerCase()));
    if (customMatch) category = customMatch;
  }

  // Clean description
  let description = text
    .replace(/^(gastei|paguei|comprei|recebi|ganhei|entrou|vendi|faturei)\s+/i, '')
    .replace(/(?:r\$\s*)?(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})|\d+(?:[.,]\d{1,2})?)\s*(?:reais|real|k)?\b/gi, '')
    .replace(/\b(no|na|com|via|pelo|pela|em)\s+(pix|crédito|credito|débito|debito|cartão|cartao|dinheiro|boleto|transferência|transferencia)\b/gi, '')
    .replace(/\b(cartão de crédito|cartao de credito|cartão de débito|cartao de debito|de crédito|de credito|de débito|de debito|pix|boleto|hoje|ontem|anteontem)\b/gi, '')
    .replace(/^(no|na|de|do|da|em|para|pro|pra|com)\s+/i, '')
    .replace(/\s+(no|na|de|do|da|em|para|com)$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!description) {
    description = category !== 'Outros' ? category : type === 'income' ? 'Entrada' : 'Despesa';
  } else {
    description = description.charAt(0).toUpperCase() + description.slice(1);
  }

  return {
    type,
    amount: Number.isFinite(amount) ? amount : 0,
    description: description.slice(0, 80),
    category,
    paymentMethod,
    date,
    confidence: amount > 0 && category !== 'Outros' ? 'high' : amount > 0 ? 'medium' : 'low',
    source: 'smart_engine',
  };
}

/**
 * Parses a natural-language financial entry via Firebase AI Logic (Gemini) with instant local fallback.
 */
export async function parseQuickTransaction(
  rawText: string,
  availableCategories?: { income: string[]; expense: string[] }
): Promise<ParsedQuickTransaction> {
  const local = parseQuickEntryLocally(rawText, availableCategories);
  const ai = getFirebaseAI();
  if (!ai || rawText.trim().length < 3) return local;

  try {
    const responseSchema = Schema.object({
      properties: {
        type: Schema.string(),
        amount: Schema.number(),
        description: Schema.string(),
        category: Schema.string(),
        paymentMethod: Schema.string(),
        date: Schema.string(),
      },
      required: ['type', 'amount', 'description', 'category', 'paymentMethod', 'date'],
    });

    const model = getGenerativeModel(ai, {
      model: DEFAULT_MODEL,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema,
        temperature: 0.1,
        maxOutputTokens: 256,
      },
    });

    const today = getTodayIsoDate();
    const expenseCats = availableCategories?.expense || [...DEFAULT_EXPENSE_CATEGORIES];
    const incomeCats = availableCategories?.income || [...DEFAULT_INCOME_CATEGORIES];

    const prompt = `Extraia os dados de um lançamento financeiro em português do Brasil.
Hoje é ${today}.
Texto: "${rawText.trim()}"

Regras:
- type: "income" ou "expense"
- amount: número positivo em reais (0 se não informado)
- description: título curto e limpo (ex: "iFood", "Mercado Assaí", "Cliente João")
- category: se expense use uma de [${expenseCats.join(', ')}]; se income use uma de [${incomeCats.join(', ')}]
- paymentMethod: um de [pix, credit_card, debit_card, cash, bank_transfer, boleto, other]
- date: formato YYYY-MM-DD (use ${today} se não informado)`;

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('AI timeout')), 5000)
    );
    const result = await Promise.race([model.generateContent(prompt), timeoutPromise]);
    const parsed = JSON.parse(result.response.text());

    const type: 'income' | 'expense' = parsed.type === 'income' ? 'income' : 'expense';
    const validMethods: PaymentMethod[] = [
      'pix',
      'credit_card',
      'debit_card',
      'cash',
      'bank_transfer',
      'boleto',
      'other',
    ];
    const paymentMethod: PaymentMethod = validMethods.includes(parsed.paymentMethod)
      ? parsed.paymentMethod
      : local.paymentMethod;
    const allowedCats = type === 'income' ? incomeCats : expenseCats;
    const category = allowedCats.includes(parsed.category) ? parsed.category : local.category;
    const amount = Number(parsed.amount) > 0 ? Math.round(Number(parsed.amount) * 100) / 100 : local.amount;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(parsed.date)) ? String(parsed.date) : local.date;

    return {
      type,
      amount,
      description: String(parsed.description || local.description).slice(0, 80),
      category,
      paymentMethod,
      date,
      confidence: amount > 0 ? 'high' : 'medium',
      source: 'ai',
    };
  } catch {
    return local;
  }
}
