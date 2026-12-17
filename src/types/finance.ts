export type TabType =
  | 'home'
  | 'transactions'
  | 'budgets'
  | 'recurring'
  | 'goals'
  | 'calendar'
  | 'investments'
  | 'traffic'
  | 'clients'
  | 'debts'
  | 'reports'
  | 'history'
  | 'settings';

export type TransactionType = 'income' | 'expense' | 'investment' | 'transfer';

export type TransactionStatus = 'paid' | 'pending' | 'scheduled' | 'cancelled';

export type TransactionSource =
  | 'MANUAL'
  | 'CLIENT_PAYMENT'
  | 'TRAFFIC_EXPENSE'
  | 'DEBT_PAYMENT'
  | 'INVESTMENT'
  | 'TRANSFER'
  | 'RECURRING';

export type PaymentMethod =
  | 'pix'
  | 'credit_card'
  | 'debit_card'
  | 'cash'
  | 'bank_transfer'
  | 'boleto'
  | 'other';

export interface InstallmentInfo {
  current: number;
  total: number;
  groupId?: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  category: string;
  amount: number;
  description: string;
  date: string;
  status?: TransactionStatus;
  accountId?: string;
  accountName?: string;
  toAccountId?: string;
  toAccountName?: string;
  creditCardId?: string;
  creditCardName?: string;
  paymentMethod?: PaymentMethod | string;
  goalId?: string;
  clientId?: string;
  clientName?: string;
  paymentId?: string;
  source?: TransactionSource;
  sourceId?: string;
  installmentInfo?: InstallmentInfo;
  isRecurring?: boolean;
  recurringId?: string;
  tags?: string[];
  notes?: string;
  userName?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Debt {
  id: string;
  title: string;
  creditor?: string;
  category?: string;
  totalAmount: number;
  remainingAmount: number;
  totalInstallments: number;
  paidInstallments: number;
  status: 'active' | 'paid' | 'delayed';
  monthlyPayment: number;
  startDate?: string;
  dueDate?: string;
  interestRate?: number;
  accountId?: string;
  notes?: string;
}

export interface CreditCard {
  id: string;
  name: string;
  institution: string;
  flag?: string;
  lastFourDigits?: string;
  limit: number;
  balance: number; // utilized limit
  closingDay: number;
  dueDate: number;
  accountId?: string;
  color?: string;
  isActive?: boolean;
}

export interface Goal {
  id: string;
  title: string;
  category: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  status: 'in_progress' | 'completed';
  priority?: 'low' | 'medium' | 'high';
  accountId?: string;
  autoSaveAmount?: number;
  description?: string;
}

export type AccountType = 'bank' | 'wallet' | 'digital' | 'cash' | 'other';

export interface FinancialAccount {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  initialBalance?: number;
  institution?: string;
  color?: string;
  includeInTotal?: boolean;
  isActive?: boolean;
  notes?: string;
}

export interface ClientPayment {
  id: string;
  amount: number;
  date: string;
  accountId?: string;
  accountName?: string;
  paymentMethod?: PaymentMethod | string;
  transactionId?: string;
  notes?: string;
  userName?: string;
}

export type ClientStatus =
  | 'AGUARDANDO'
  | 'PAGAMENTO PARCIAL'
  | 'PAGO'
  | 'ATRASADO'
  | 'CANCELADO'
  | 'ATIVO'
  | 'PENDENTE'
  | 'A RECEBER';

export interface Client {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  service: string;
  amount?: number; // legacy alias for totalAmount
  totalAmount: number; // Contract total amount
  paidAmount: number; // Accumulated payments
  remainingAmount: number; // totalAmount - paidAmount
  contractDate: string;
  paymentDate: string; // Due date
  status: ClientStatus;
  notes?: string;
  payments?: ClientPayment[];
}

export type InvestmentCategory =
  | 'renda_fixa'
  | 'acoes'
  | 'etfs'
  | 'cripto'
  | 'fundos'
  | 'outros';

export interface Investment {
  id: string;
  asset: string;
  category: InvestmentCategory;
  investedAmount: number;
  currentAmount: number;
  quantity?: number;
  price?: number;
  date: string;
  notes?: string;
}

export interface TrafficCampaign {
  id: string;
  name: string;
  investment: number;
  returnAmount: number;
  roas: number;
  date: string;
  accountId?: string;
  accountName?: string;
  notes?: string;
}

export interface FinancialCommitment {
  id: string;
  title: string;
  amount: number;
  type: 'income' | 'expense' | 'investment';
  dueDate: string;
  status: 'pending' | 'completed';
  category?: string;
  accountId?: string;
  recurrence?: 'none' | 'weekly' | 'monthly' | 'yearly';
  paidAt?: string;
  notes?: string;
}

export interface Budget {
  id: string;
  category: string;
  limitAmount: number;
  period: 'monthly' | 'weekly' | 'yearly';
  alertThreshold?: number; // percentage, e.g. 80
  isActive: boolean;
  notes?: string;
}

export interface BudgetUsage {
  budget: Budget;
  spent: number;
  remaining: number;
  percentage: number;
  status: 'ok' | 'warning' | 'exceeded';
}

export interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense' | 'investment';
  color?: string;
  icon?: string;
  isDefault?: boolean;
}

export interface RecurringTransaction {
  id: string;
  title: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  frequency: 'weekly' | 'monthly' | 'yearly';
  dayOfMonth?: number;
  nextDueDate: string;
  accountId?: string;
  accountName?: string;
  paymentMethod?: PaymentMethod | string;
  autoCreate?: boolean;
  isActive: boolean;
  lastLaunchedAt?: string;
  notes?: string;
}

export interface Log {
  id: string;
  userId: string;
  userName?: string;
  action: string;
  details: string;
  timestamp: string;
}

// Onboarding & AI Assistant Types
export type WorkProfile =
  | 'clt'
  | 'autonomo'
  | 'empresario'
  | 'investidor'
  | 'estudante';

export type IncomeRange =
  | 'ate_3k'
  | '3k_7k'
  | '7k_15k'
  | '15k_30k'
  | 'acima_30k';

export type ReserveStatus = 'nenhuma' | 'menos_3m' | '3_a_6m' | 'mais_6m';

export type PrimaryFocus =
  | 'sair_dividas'
  | 'organizar_gastos'
  | 'juntar_meta'
  | 'escalar_negocio'
  | 'investir';

export interface OnboardingAnswers {
  workProfile: WorkProfile;
  incomeRange: IncomeRange;
  exactMonthlyIncome?: number;
  reserveStatus: ReserveStatus;
  hasActiveDebts: boolean;
  estimatedDebtAmount?: number;
  primaryFocus: PrimaryFocus;
  workspaceName: string;
}

export interface OnboardingBudgetSuggestion {
  category: string;
  limitAmount: number;
  reason: string;
}

export interface OnboardingGoalSuggestion {
  title: string;
  category: string;
  targetAmount: number;
  deadlineMonths: number;
  priority: 'low' | 'medium' | 'high';
  description: string;
}

export interface OnboardingPlan {
  source: 'ai' | 'smart_engine';
  headline: string;
  summary: string;
  recommendedWorkspaceType: 'Personal' | 'Business';
  priorityModules: TabType[];
  splitRule: {
    essentials: number;
    lifestyle: number;
    goalsAndReserve: number;
    label: string;
  };
  actionSteps: string[];
  suggestedBudgets: OnboardingBudgetSuggestion[];
  suggestedGoal: OnboardingGoalSuggestion;
  createdAt: string;
}

export interface ParsedQuickTransaction {
  type: 'income' | 'expense';
  amount: number;
  description: string;
  category: string;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  confidence: 'high' | 'medium' | 'low';
  source: 'ai' | 'smart_engine';
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  type: 'Personal' | 'Business';
  role?: 'partner1' | 'partner2';
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  currentCoupleId?: string;
  workspaceIds?: string[];
  balance?: number;
  role?: string;
  themeColor?: string;
  onboardingCompleted?: boolean;
  onboardingAnswers?: OnboardingAnswers;
  onboardingPlan?: OnboardingPlan;
}

export interface FinancialAlert {
  id: string;
  title: string;
  desc: string;
  severity: 'danger' | 'warning' | 'info' | 'success';
  actionTab?: TabType;
  actionLabel?: string;
}
