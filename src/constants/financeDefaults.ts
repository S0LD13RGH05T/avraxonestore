import type {
  AccountType,
  IncomeRange,
  InvestmentCategory,
  PaymentMethod,
  PrimaryFocus,
  ReserveStatus,
  WorkProfile,
} from '../types/finance';

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Alimentação',
  'Moradia',
  'Transporte',
  'Saúde',
  'Educação',
  'Lazer',
  'Assinaturas',
  'Compras',
  'Serviços',
  'Impostos',
  'Tráfego Pago',
  'Dívidas',
  'Outros',
] as const;

export const DEFAULT_INCOME_CATEGORIES = [
  'Salário',
  'Vendas',
  'Serviços',
  'Clientes / Serviços',
  'Freelance',
  'Rendimentos',
  'Reembolso',
  'Outros',
] as const;

export const DEFAULT_CATEGORY_COLORS: Record<string, string> = {
  Alimentação: '#f59e0b',
  Moradia: '#38bdf8',
  Transporte: '#60a5fa',
  Saúde: '#fb7185',
  Educação: '#2dd4bf',
  Lazer: '#f472b6',
  Assinaturas: '#818cf8',
  Compras: '#fb923c',
  Serviços: '#94a3b8',
  Impostos: '#f87171',
  'Tráfego Pago': '#eab308',
  Dívidas: '#ef4444',
  Salário: '#10b981',
  Vendas: '#34d399',
  'Clientes / Serviços': '#22c55e',
  Freelance: '#14b8a6',
  Rendimentos: '#06b6d4',
  Reembolso: '#a3e635',
  Investimentos: '#38bdf8',
  Outros: '#71717a',
};

export const DEFAULT_INVESTMENT_CATEGORIES: { value: InvestmentCategory; label: string }[] = [
  { value: 'renda_fixa', label: 'Renda Fixa' },
  { value: 'acoes', label: 'Ações' },
  { value: 'etfs', label: 'ETFs' },
  { value: 'cripto', label: 'Criptomoedas' },
  { value: 'fundos', label: 'Fundos' },
  { value: 'outros', label: 'Outros' },
];

export const PAYMENT_METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: 'pix', label: 'PIX' },
  { value: 'credit_card', label: 'Cartão de Crédito' },
  { value: 'debit_card', label: 'Cartão de Débito' },
  { value: 'cash', label: 'Dinheiro' },
  { value: 'bank_transfer', label: 'Transferência Bancária' },
  { value: 'boleto', label: 'Boleto' },
  { value: 'other', label: 'Outro' },
];

export const PAYMENT_METHOD_LABELS: Record<string, string> = Object.fromEntries(
  PAYMENT_METHOD_OPTIONS.map((o) => [o.value, o.label])
);

export const ACCOUNT_TYPE_OPTIONS: { value: AccountType; label: string }[] = [
  { value: 'bank', label: 'Conta Bancária' },
  { value: 'digital', label: 'Conta Digital' },
  { value: 'wallet', label: 'Carteira' },
  { value: 'cash', label: 'Dinheiro em Espécie' },
  { value: 'other', label: 'Outro' },
];

export const FREQUENCY_LABELS: Record<'weekly' | 'monthly' | 'yearly', string> = {
  weekly: 'Semanal',
  monthly: 'Mensal',
  yearly: 'Anual',
};

export const BUDGET_PERIOD_LABELS: Record<'weekly' | 'monthly' | 'yearly', string> = {
  weekly: 'Semanal',
  monthly: 'Mensal',
  yearly: 'Anual',
};

export const ONBOARDING_WORK_OPTIONS: Array<{
  value: WorkProfile;
  label: string;
  subtitle: string;
  badge: string;
  defaultWorkspaceType: 'Personal' | 'Business';
  defaultWorkspaceName: string;
}> = [
  {
    value: 'clt',
    label: 'CLT / Assalariado',
    subtitle: 'Renda fixa mensal. Foco em orçamento, cartões, reserva e metas.',
    badge: 'Pessoal',
    defaultWorkspaceType: 'Personal',
    defaultWorkspaceName: 'Finanças Pessoais',
  },
  {
    value: 'autonomo',
    label: 'Autônomo / Freelancer',
    subtitle: 'Renda variável por projeto. Foco em caixa previsível, clientes e reserva reforçada.',
    badge: 'Híbrido',
    defaultWorkspaceType: 'Business',
    defaultWorkspaceName: 'Meu Estúdio Financeiro',
  },
  {
    value: 'empresario',
    label: 'Empresário / Negócio Digital',
    subtitle: 'Operação com vendas e equipe. Destaque para Clientes, Tráfego Pago e relatórios.',
    badge: 'Negócio',
    defaultWorkspaceType: 'Business',
    defaultWorkspaceName: 'Gestão do Negócio',
  },
  {
    value: 'investidor',
    label: 'Investidor / Patrimônio',
    subtitle: 'Acompanhamento de aportes, diversificação de carteira e fluxo líquido.',
    badge: 'Patrimônio',
    defaultWorkspaceType: 'Personal',
    defaultWorkspaceName: 'Gestão Patrimonial',
  },
  {
    value: 'estudante',
    label: 'Estudante / Início de Carreira',
    subtitle: 'Controle enxuto para construir bons hábitos desde o primeiro ganho.',
    badge: 'Essencial',
    defaultWorkspaceType: 'Personal',
    defaultWorkspaceName: 'Meu Controle Financeiro',
  },
];

export const ONBOARDING_INCOME_OPTIONS: Array<{
  value: IncomeRange;
  label: string;
  hint: string;
  estimatedMonthlyValue: number;
}> = [
  { value: 'ate_3k', label: 'Até R$ 3.000', hint: 'Foco em essenciais e margem', estimatedMonthlyValue: 2500 },
  { value: '3k_7k', label: 'R$ 3.000 a R$ 7.000', hint: 'Equilíbrio entre vida e reserva', estimatedMonthlyValue: 5000 },
  { value: '7k_15k', label: 'R$ 7.000 a R$ 15.000', hint: 'Potencial forte de acumulação', estimatedMonthlyValue: 10000 },
  { value: '15k_30k', label: 'R$ 15.000 a R$ 30.000', hint: 'Otimização fiscal e escala', estimatedMonthlyValue: 22000 },
  { value: 'acima_30k', label: 'Acima de R$ 30.000', hint: 'Gestão avançada de caixa e ativos', estimatedMonthlyValue: 40000 },
];

export const ONBOARDING_RESERVE_OPTIONS: Array<{
  value: ReserveStatus;
  label: string;
  description: string;
}> = [
  { value: 'nenhuma', label: 'Ainda não tenho', description: 'Vamos priorizar criar seu primeiro colchão de segurança.' },
  { value: 'menos_3m', label: 'Menos de 3 meses', description: 'Bom começo — vale reforçar antes de assumir riscos altos.' },
  { value: '3_a_6m', label: 'Entre 3 e 6 meses', description: 'Base saudável para a maioria dos perfis.' },
  { value: 'mais_6m', label: 'Mais de 6 meses', description: 'Excelente folga para focar em crescimento e investimentos.' },
];

export const ONBOARDING_FOCUS_OPTIONS: Array<{
  value: PrimaryFocus;
  label: string;
  description: string;
}> = [
  { value: 'sair_dividas', label: 'Sair das dívidas', description: 'Mapear parcelas, estancar juros e recuperar o fôlego.' },
  { value: 'organizar_gastos', label: 'Organizar gastos do dia a dia', description: 'Enxergar para onde vai cada real com tetos por categoria.' },
  { value: 'juntar_meta', label: 'Juntar para um objetivo', description: 'Viagem, imóvel, reserva ou projeto com prazo definido.' },
  { value: 'escalar_negocio', label: 'Escalar meu negócio e clientes', description: 'Controlar recebíveis, ROAS de tráfego e reinvestimento.' },
  { value: 'investir', label: 'Começar a investir melhor', description: 'Transformar sobra mensal em patrimônio consistente.' },
];

export const THEME_ACCENTS = [
  { name: 'Esmeralda', value: '#10b981' },
  { name: 'Ouro', value: '#e5b96f' },
  { name: 'Turquesa', value: '#14b8a6' },
  { name: 'Celeste', value: '#38bdf8' },
  { name: 'Âmbar', value: '#f59e0b' },
] as const;

export const WORK_PROFILE_LABELS: Record<WorkProfile, string> = Object.fromEntries(
  ONBOARDING_WORK_OPTIONS.map((o) => [o.value, o.label])
) as Record<WorkProfile, string>;

export const INCOME_RANGE_LABELS: Record<IncomeRange, string> = Object.fromEntries(
  ONBOARDING_INCOME_OPTIONS.map((o) => [o.value, o.label])
) as Record<IncomeRange, string>;

export const PRIMARY_FOCUS_LABELS: Record<PrimaryFocus, string> = Object.fromEntries(
  ONBOARDING_FOCUS_OPTIONS.map((o) => [o.value, o.label])
) as Record<PrimaryFocus, string>;

export const RESERVE_STATUS_LABELS: Record<ReserveStatus, string> = Object.fromEntries(
  ONBOARDING_RESERVE_OPTIONS.map((o) => [o.value, o.label])
) as Record<ReserveStatus, string>;
