import { collection, doc, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  DEFAULT_CATEGORY_COLORS,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
} from '../constants/financeDefaults';
import {
  addMonthsIso,
  generateSecureCode,
  generateSecureId,
  stripUndefined,
} from '../lib/utils';
import type { OnboardingAnswers, OnboardingPlan, UserProfile } from '../types/finance';

interface ProvisionWorkspaceParams {
  userId: string;
  userName: string;
  answers: OnboardingAnswers;
  plan: OnboardingPlan;
  applyBudgets: boolean;
  applyGoal: boolean;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
}

/**
 * Creates a brand-new workspace and atomically seeds default categories,
 * optional suggested budgets, optional initial goal, and an audit log.
 */
export async function provisionWorkspaceFromOnboarding({
  userId,
  userName,
  answers,
  plan,
  applyBudgets,
  applyGoal,
  updateProfile,
}: ProvisionWorkspaceParams): Promise<string> {
  const coupleId = generateSecureId('space');
  const inviteCode = generateSecureCode(6);
  const nowIso = new Date().toISOString();
  const workspaceName =
    answers.workspaceName.trim() ||
    (plan.recommendedWorkspaceType === 'Business' ? 'Gestão do Negócio' : 'Finanças Pessoais');

  const batch = writeBatch(db);

  const coupleRef = doc(db, 'couples', coupleId);
  batch.set(coupleRef, {
    partner1: userId,
    partner2: null,
    inviteCode,
    type: plan.recommendedWorkspaceType,
    name: workspaceName,
    createdAt: nowIso,
  });

  // Seed default categories
  for (const name of DEFAULT_EXPENSE_CATEGORIES) {
    const catRef = doc(collection(db, 'couples', coupleId, 'categories'));
    batch.set(catRef, {
      name,
      type: 'expense',
      color: DEFAULT_CATEGORY_COLORS[name] || '#71717a',
      isDefault: true,
      coupleId,
    });
  }

  for (const name of DEFAULT_INCOME_CATEGORIES) {
    const catRef = doc(collection(db, 'couples', coupleId, 'categories'));
    batch.set(catRef, {
      name,
      type: 'income',
      color: DEFAULT_CATEGORY_COLORS[name] || '#10b981',
      isDefault: true,
      coupleId,
    });
  }

  // Seed suggested budgets
  if (applyBudgets && plan.suggestedBudgets.length > 0) {
    for (const item of plan.suggestedBudgets) {
      const budgetRef = doc(collection(db, 'couples', coupleId, 'budgets'));
      batch.set(budgetRef, {
        category: item.category,
        limitAmount: item.limitAmount,
        period: 'monthly',
        alertThreshold: 80,
        isActive: true,
        notes: item.reason,
        coupleId,
      });
    }
  }

  // Seed initial goal
  if (applyGoal && plan.suggestedGoal) {
    const goalRef = doc(collection(db, 'couples', coupleId, 'goals'));
    batch.set(goalRef, {
      title: plan.suggestedGoal.title,
      category: plan.suggestedGoal.category,
      targetAmount: plan.suggestedGoal.targetAmount,
      currentAmount: 0,
      deadline: addMonthsIso(plan.suggestedGoal.deadlineMonths),
      status: 'in_progress',
      priority: plan.suggestedGoal.priority,
      description: plan.suggestedGoal.description,
      coupleId,
    });
  }

  // Initial audit log
  const logRef = doc(collection(db, 'couples', coupleId, 'logs'));
  batch.set(logRef, {
    userId,
    userName,
    coupleId,
    action: `${userName} criou o espaço "${workspaceName}" via onboarding inteligente`,
    details: `${applyBudgets ? `${plan.suggestedBudgets.length} orçamentos` : 'sem orçamentos'}${applyGoal ? ' e 1 meta inicial' : ''}.`,
    timestamp: nowIso,
  });

  await batch.commit();

  const sanitizedAnswers = stripUndefined({ ...answers }) as OnboardingAnswers;
  await updateProfile({
    currentCoupleId: coupleId,
    role: 'partner1',
    onboardingCompleted: true,
    onboardingAnswers: sanitizedAnswers,
    onboardingPlan: plan,
  });

  return coupleId;
}

interface ApplyPlanToExistingParams {
  coupleId: string;
  userId: string;
  userName: string;
  answers: OnboardingAnswers;
  plan: OnboardingPlan;
  applyBudgets: boolean;
  applyGoal: boolean;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
}

/**
 * Updates onboarding profile for an existing user (e.g. retaking quiz from Settings)
 * and optionally adds the suggested budgets/goal into the current workspace.
 */
export async function applyOnboardingToExistingWorkspace({
  coupleId,
  userId,
  userName,
  answers,
  plan,
  applyBudgets,
  applyGoal,
  updateProfile,
}: ApplyPlanToExistingParams): Promise<void> {
  if (applyBudgets || applyGoal) {
    const batch = writeBatch(db);
    if (applyBudgets) {
      for (const item of plan.suggestedBudgets) {
        const budgetRef = doc(collection(db, 'couples', coupleId, 'budgets'));
        batch.set(budgetRef, {
          category: item.category,
          limitAmount: item.limitAmount,
          period: 'monthly',
          alertThreshold: 80,
          isActive: true,
          notes: item.reason,
          coupleId,
        });
      }
    }
    if (applyGoal && plan.suggestedGoal) {
      const goalRef = doc(collection(db, 'couples', coupleId, 'goals'));
      batch.set(goalRef, {
        title: plan.suggestedGoal.title,
        category: plan.suggestedGoal.category,
        targetAmount: plan.suggestedGoal.targetAmount,
        currentAmount: 0,
        deadline: addMonthsIso(plan.suggestedGoal.deadlineMonths),
        status: 'in_progress',
        priority: plan.suggestedGoal.priority,
        description: plan.suggestedGoal.description,
        coupleId,
      });
    }
    const logRef = doc(collection(db, 'couples', coupleId, 'logs'));
    batch.set(logRef, {
      userId,
      userName,
      coupleId,
      action: `${userName} atualizou o perfil financeiro pelo quiz`,
      details: plan.headline,
      timestamp: new Date().toISOString(),
    });
    await batch.commit();
  }

  const sanitizedAnswers = stripUndefined({ ...answers }) as OnboardingAnswers;
  await updateProfile({
    onboardingCompleted: true,
    onboardingAnswers: sanitizedAnswers,
    onboardingPlan: plan,
  });
}

