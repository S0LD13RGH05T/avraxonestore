import type {
  Budget,
  Category,
  CreditCard,
  Debt,
  FinancialAccount,
  Goal,
  RecurringTransaction,
  Transaction,
} from '../types/finance';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function normalizeAmount(value: number | string): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0;
    return Math.round(value * 100) / 100;
  }

  const trimmed = value.replace(/[R$\s]/g, '').trim();
  if (!trimmed) return 0;

  let normalized = trimmed;
  if (trimmed.includes(',') && trimmed.includes('.')) {
    // Brazilian format: 1.234,56 -> 1234.56
    if (trimmed.lastIndexOf(',') > trimmed.lastIndexOf('.')) {
      normalized = trimmed.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = trimmed.replace(/,/g, '');
    }
  } else if (trimmed.includes(',')) {
    normalized = trimmed.replace(',', '.');
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return 0;
  return Math.round(parsed * 100) / 100;
}

export function formatCurrencyInput(centsOrRaw: string): { display: string; numeric: number } {
  const digits = centsOrRaw.replace(/\D/g, '');
  if (!digits) return { display: '', numeric: 0 };
  const numeric = parseInt(digits, 10) / 100;
  const display = numeric.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return { display, numeric };
}

export function numberToCurrencyInput(value?: number): string {
  if (value === undefined || !Number.isFinite(value) || value <= 0) return '';
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function isValidIsoDate(value?: string): boolean {
  if (!value) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime());
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function validateTransactionInput(
  input: Partial<Transaction>
): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.type) errors.type = 'Tipo de transação é obrigatório.';
  if (!input.category?.trim()) errors.category = 'Categoria é obrigatória.';
  if (!input.description?.trim()) errors.description = 'Descrição é obrigatória.';
  if (normalizeAmount(input.amount ?? 0) <= 0) {
    errors.amount = 'Valor deve ser maior que zero.';
  }
  if (!isValidIsoDate(input.date)) errors.date = 'Data inválida.';

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateAccountInput(
  input: Partial<FinancialAccount>
): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.name?.trim()) errors.name = 'Nome da conta é obrigatório.';
  if (!input.type) errors.type = 'Tipo da conta é obrigatório.';
  if (input.balance !== undefined && !Number.isFinite(input.balance)) {
    errors.balance = 'Saldo inválido.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateCreditCardInput(
  input: Partial<CreditCard>
): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.name?.trim()) errors.name = 'Nome do cartão é obrigatório.';
  if (normalizeAmount(input.limit ?? 0) <= 0) {
    errors.limit = 'Limite deve ser maior que zero.';
  }
  if ((input.closingDay ?? 0) < 1 || (input.closingDay ?? 0) > 31) {
    errors.closingDay = 'Dia de fechamento inválido (1-31).';
  }
  if ((input.dueDate ?? 0) < 1 || (input.dueDate ?? 0) > 31) {
    errors.dueDate = 'Dia de vencimento inválido (1-31).';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateDebtInput(input: Partial<Debt>): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.title?.trim()) errors.title = 'Título da dívida é obrigatório.';
  if (normalizeAmount(input.totalAmount ?? 0) <= 0) {
    errors.totalAmount = 'Valor total deve ser maior que zero.';
  }
  if ((input.totalInstallments ?? 0) < 1) {
    errors.totalInstallments = 'Número de parcelas deve ser pelo menos 1.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateGoalInput(input: Partial<Goal>): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.title?.trim()) errors.title = 'Título da meta é obrigatório.';
  if (normalizeAmount(input.targetAmount ?? 0) <= 0) {
    errors.targetAmount = 'Valor alvo deve ser maior que zero.';
  }
  if (!isValidIsoDate(input.deadline)) errors.deadline = 'Prazo inválido.';

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateBudgetInput(input: Partial<Budget>): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.category?.trim()) errors.category = 'Categoria é obrigatória.';
  if (normalizeAmount(input.limitAmount ?? 0) <= 0) {
    errors.limitAmount = 'Limite deve ser maior que zero.';
  }
  if (!input.period) errors.period = 'Período é obrigatório.';
  if (
    input.alertThreshold !== undefined &&
    (input.alertThreshold < 10 || input.alertThreshold > 100)
  ) {
    errors.alertThreshold = 'Alerta deve estar entre 10% e 100%.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateCategoryInput(input: Partial<Category>): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.name?.trim()) errors.name = 'Nome da categoria é obrigatório.';
  if (!input.type) errors.type = 'Tipo é obrigatório.';

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateRecurringInput(
  input: Partial<RecurringTransaction>
): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.title?.trim()) errors.title = 'Título é obrigatório.';
  if (!input.type) errors.type = 'Tipo é obrigatório.';
  if (!input.category?.trim()) errors.category = 'Categoria é obrigatória.';
  if (normalizeAmount(input.amount ?? 0) <= 0) {
    errors.amount = 'Valor deve ser maior que zero.';
  }
  if (!isValidIsoDate(input.nextDueDate)) {
    errors.nextDueDate = 'Próxima data de vencimento inválida.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
