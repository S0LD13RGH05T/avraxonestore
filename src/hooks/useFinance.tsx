import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  advanceRecurringDate,
  getTodayIsoDate,
  parseLocalDate,
  stripUndefined,
} from '../lib/utils';
import { useAuth } from './useAuth';
import type {
  Budget,
  BudgetUsage,
  Category,
  Client,
  ClientPayment,
  CreditCard,
  Debt,
  FinancialAccount,
  FinancialCommitment,
  Goal,
  Investment,
  Log,
  RecurringTransaction,
  TrafficCampaign,
  Transaction,
} from '../types/finance';

export type {
  TabType,
  TransactionType,
  TransactionStatus,
  TransactionSource,
  PaymentMethod,
  InstallmentInfo,
  Transaction,
  Debt,
  CreditCard,
  Goal,
  AccountType,
  FinancialAccount,
  ClientPayment,
  ClientStatus,
  Client,
  InvestmentCategory,
  Investment,
  TrafficCampaign,
  FinancialCommitment,
  Budget,
  BudgetUsage,
  Category,
  RecurringTransaction,
  Log,
} from '../types/finance';

function useFinanceState() {
  const { profile, user } = useAuth();
  const [coupleData, setCoupleData] = useState<any>(null);
  const [partner, setPartner] = useState<any>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [creditCards, setCreditCards] = useState<CreditCard[]>([]);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [trafficCampaigns, setTrafficCampaigns] = useState<TrafficCampaign[]>([]);
  const [commitments, setCommitments] = useState<FinancialCommitment[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recurringTransactions, setRecurringTransactions] = useState<RecurringTransaction[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);

  const currentCoupleId = profile?.currentCoupleId;
  const currentUserName = profile?.displayName || user?.displayName || user?.email || 'Usuário';

  useEffect(() => {
    if (!currentCoupleId || !user) {
      setCoupleData(null);
      setPartner(null);
      setTransactions([]);
      setDebts([]);
      setGoals([]);
      setCreditCards([]);
      setAccounts([]);
      setClients([]);
      setInvestments([]);
      setTrafficCampaigns([]);
      setCommitments([]);
      setBudgets([]);
      setCategories([]);
      setRecurringTransactions([]);
      setLogs([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    let coupleLoaded = false;
    let transLoaded = false;
    const markReady = () => {
      if (coupleLoaded && transLoaded) setLoading(false);
    };

    const onSubError = (label: string) => (err: Error) => {
      console.warn(`[Firestore:${label}]`, err.message);
      if (label === 'couple') coupleLoaded = true;
      if (label === 'transactions') transLoaded = true;
      markReady();
    };

    const coupleRef = doc(db, 'couples', currentCoupleId);
    const unsubCouple = onSnapshot(
      coupleRef,
      async (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          setCoupleData({ id: snapshot.id, ...data });

          const partnerId = data.partner1 === user.uid ? data.partner2 : data.partner1;
          if (partnerId) {
            try {
              const partnerSnap = await getDoc(doc(db, 'users', partnerId));
              setPartner(partnerSnap.exists() ? partnerSnap.data() : null);
            } catch {
              setPartner(null);
            }
          } else {
            setPartner(null);
          }
        } else {
          setCoupleData(null);
          setPartner(null);
        }
        coupleLoaded = true;
        markReady();
      },
      onSubError('couple')
    );

    const transQuery = query(
      collection(db, 'couples', currentCoupleId, 'transactions'),
      orderBy('date', 'desc')
    );
    const unsubTrans = onSnapshot(
      transQuery,
      (snapshot) => {
        setTransactions(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Transaction)));
        transLoaded = true;
        markReady();
      },
      onSubError('transactions')
    );

    const unsubDebts = onSnapshot(
      query(collection(db, 'couples', currentCoupleId, 'debts')),
      (snapshot) => setDebts(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Debt))),
      onSubError('debts')
    );

    const unsubGoals = onSnapshot(
      query(collection(db, 'couples', currentCoupleId, 'goals')),
      (snapshot) => setGoals(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Goal))),
      onSubError('goals')
    );

    const unsubCards = onSnapshot(
      query(collection(db, 'couples', currentCoupleId, 'creditCards')),
      (snapshot) =>
        setCreditCards(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as CreditCard))),
      onSubError('creditCards')
    );

    const unsubAccounts = onSnapshot(
      query(collection(db, 'couples', currentCoupleId, 'accounts')),
      (snapshot) =>
        setAccounts(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as FinancialAccount))),
      onSubError('accounts')
    );

    const unsubClients = onSnapshot(
      query(collection(db, 'couples', currentCoupleId, 'clients')),
      (snapshot) => {
        setClients(
          snapshot.docs.map((d) => {
            const data = d.data();
            const total = data.totalAmount ?? data.amount ?? 0;
            const paid = data.paidAmount ?? (data.status === 'PAGO' ? total : 0);
            const remaining = data.remainingAmount ?? Math.max(0, total - paid);
            return {
              id: d.id,
              ...data,
              totalAmount: total,
              paidAmount: paid,
              remainingAmount: remaining,
              payments: data.payments || [],
            } as Client;
          })
        );
      },
      onSubError('clients')
    );

    const unsubInv = onSnapshot(
      query(collection(db, 'couples', currentCoupleId, 'investments')),
      (snapshot) =>
        setInvestments(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Investment))),
      onSubError('investments')
    );

    const unsubTraffic = onSnapshot(
      query(collection(db, 'couples', currentCoupleId, 'traffic')),
      (snapshot) =>
        setTrafficCampaigns(
          snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as TrafficCampaign))
        ),
      onSubError('traffic')
    );

    const unsubComm = onSnapshot(
      query(collection(db, 'couples', currentCoupleId, 'commitments')),
      (snapshot) =>
        setCommitments(
          snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as FinancialCommitment))
        ),
      onSubError('commitments')
    );

    const unsubBudgets = onSnapshot(
      query(collection(db, 'couples', currentCoupleId, 'budgets')),
      (snapshot) => setBudgets(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Budget))),
      onSubError('budgets')
    );

    const unsubCategories = onSnapshot(
      query(collection(db, 'couples', currentCoupleId, 'categories')),
      (snapshot) =>
        setCategories(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Category))),
      onSubError('categories')
    );

    const unsubRecurring = onSnapshot(
      query(collection(db, 'couples', currentCoupleId, 'recurringTransactions')),
      (snapshot) =>
        setRecurringTransactions(
          snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as RecurringTransaction))
        ),
      onSubError('recurringTransactions')
    );

    const logsQuery = query(
      collection(db, 'couples', currentCoupleId, 'logs'),
      orderBy('timestamp', 'desc'),
      limit(60)
    );
    const unsubLogs = onSnapshot(
      logsQuery,
      (snapshot) => setLogs(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Log))),
      onSubError('logs')
    );

    const safetyTimer = window.setTimeout(() => setLoading(false), 3500);

    return () => {
      window.clearTimeout(safetyTimer);
      unsubCouple();
      unsubTrans();
      unsubDebts();
      unsubGoals();
      unsubCards();
      unsubAccounts();
      unsubClients();
      unsubInv();
      unsubTraffic();
      unsubComm();
      unsubBudgets();
      unsubCategories();
      unsubRecurring();
      unsubLogs();
    };
  }, [currentCoupleId, user?.uid]);

  // Budget usage breakdown for active budgets
  const budgetUsage = useMemo<BudgetUsage[]>(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const expenses = transactions.filter(
      (t) => t.type === 'expense' && t.status !== 'cancelled'
    );

    return budgets
      .filter((b) => b.isActive)
      .map((budget) => {
        const spent = expenses
          .filter((t) => {
            if (t.category.toLowerCase() !== budget.category.toLowerCase()) return false;
            const d = parseLocalDate(t.date);
            if (Number.isNaN(d.getTime())) return false;
            if (budget.period === 'weekly') return d >= startOfWeek && d <= now;
            if (budget.period === 'yearly') return d.getFullYear() === currentYear;
            return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
          })
          .reduce((acc, t) => acc + t.amount, 0);

        const percentage =
          budget.limitAmount > 0 ? Math.round((spent / budget.limitAmount) * 100) : 0;
        const threshold = budget.alertThreshold ?? 80;
        const status: BudgetUsage['status'] =
          percentage >= 100 ? 'exceeded' : percentage >= threshold ? 'warning' : 'ok';

        return {
          budget,
          spent,
          remaining: budget.limitAmount - spent,
          percentage,
          status,
        };
      })
      .sort((a, b) => b.percentage - a.percentage);
  }, [budgets, transactions]);

  // Memoized aggregations
  const stats = useMemo(() => {
    const activeTransactions = transactions.filter(
      (t) => t.type !== 'transfer' && t.status !== 'cancelled'
    );

    const settledTransactions = activeTransactions.filter(
      (t) => !t.status || t.status === 'paid'
    );

    const balance = settledTransactions.reduce((acc, t) => {
      if (t.type === 'income') return acc + t.amount;
      if (t.type === 'expense') return acc - t.amount;
      return acc;
    }, 0);

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
    const prevMonth = prevMonthDate.getMonth();
    const prevYear = prevMonthDate.getFullYear();

    const currentMonthTransactions = activeTransactions.filter((t) => {
      const d = parseLocalDate(t.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const previousMonthExpense = activeTransactions
      .filter((t) => {
        if (t.type !== 'expense') return false;
        const d = parseLocalDate(t.date);
        return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
      })
      .reduce((acc, t) => acc + t.amount, 0);

    const totalIncomeMonth = currentMonthTransactions
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);

    const totalExpenseMonth = currentMonthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);

    const totalInvestedMonth = currentMonthTransactions
      .filter((t) => t.type === 'investment')
      .reduce((acc, t) => acc + t.amount, 0);

    const monthResult = totalIncomeMonth - totalExpenseMonth;

    const expenseDeltaPercent =
      previousMonthExpense > 0
        ? Math.round(((totalExpenseMonth - previousMonthExpense) / previousMonthExpense) * 100)
        : 0;

    const totalReceivables = clients
      .filter((c) => c.status !== 'PAGO' && c.status !== 'CANCELADO')
      .reduce((acc, c) => acc + (c.remainingAmount ?? (c.totalAmount || c.amount || 0)), 0);

    const totalActiveDebt = debts
      .filter((d) => d.status === 'active' || d.status === 'delayed')
      .reduce((acc, d) => acc + d.remainingAmount, 0);

    const totalInvestmentsPortfolio = investments.reduce(
      (acc, i) => acc + (i.currentAmount || i.investedAmount),
      0
    );

    const totalAccountsBalance = accounts
      .filter((a) => a.includeInTotal !== false && a.isActive !== false)
      .reduce((acc, a) => acc + (a.balance || 0), 0);

    const totalCreditLimit = creditCards
      .filter((c) => c.isActive !== false)
      .reduce((acc, c) => acc + (c.limit || 0), 0);

    const totalCreditUsed = creditCards
      .filter((c) => c.isActive !== false)
      .reduce((acc, c) => acc + (c.balance || 0), 0);

    const toMonthly = (amount: number, freq: RecurringTransaction['frequency']) =>
      freq === 'weekly' ? amount * 4.33 : freq === 'yearly' ? amount / 12 : amount;

    const monthlyRecurringExpenses = recurringTransactions
      .filter((r) => r.isActive && r.type === 'expense')
      .reduce((acc, r) => acc + toMonthly(r.amount, r.frequency), 0);

    const monthlyRecurringIncome = recurringTransactions
      .filter((r) => r.isActive && r.type === 'income')
      .reduce((acc, r) => acc + toMonthly(r.amount, r.frequency), 0);

    return {
      balance,
      totalIncomeMonth,
      totalExpenseMonth,
      totalInvestedMonth,
      monthResult,
      previousMonthExpense,
      expenseDeltaPercent,
      totalReceivables,
      totalActiveDebt,
      totalInvestmentsPortfolio,
      totalAccountsBalance,
      totalCreditLimit,
      totalCreditUsed,
      monthlyRecurringExpenses,
      monthlyRecurringIncome,
    };
  }, [transactions, clients, debts, investments, accounts, creditCards, recurringTransactions]);

  // Helpers
  const addLog = async (action: string, details: string = '') => {
    if (!currentCoupleId || !user) return;
    try {
      await addDoc(collection(db, 'couples', currentCoupleId, 'logs'), {
        userId: user.uid,
        userName: currentUserName,
        coupleId: currentCoupleId,
        action,
        details,
        timestamp: new Date().toISOString(),
      });
    } catch {
      // Do not fail primary operations if audit logging fails
    }
  };

  const updateAccountBalance = async (accountId: string, deltaAmount: number) => {
    if (!currentCoupleId || !accountId || deltaAmount === 0) return;
    const accRef = doc(db, 'couples', currentCoupleId, 'accounts', accountId);
    const accSnap = await getDoc(accRef);
    if (accSnap.exists()) {
      const currentBal = accSnap.data().balance || 0;
      await updateDoc(accRef, { balance: Math.round((currentBal + deltaAmount) * 100) / 100 });
    }
  };

  const updateCreditCardBalance = async (cardId: string, deltaAmount: number) => {
    if (!currentCoupleId || !cardId || deltaAmount === 0) return;
    const cardRef = doc(db, 'couples', currentCoupleId, 'creditCards', cardId);
    const cardSnap = await getDoc(cardRef);
    if (cardSnap.exists()) {
      const currentBal = cardSnap.data().balance || 0;
      await updateDoc(cardRef, {
        balance: Math.max(0, Math.round((currentBal + deltaAmount) * 100) / 100),
      });
    }
  };

  const updateGoalAmount = async (id: string, newAmount: number) => {
    if (!currentCoupleId) return;
    const goalRef = doc(db, 'couples', currentCoupleId, 'goals', id);
    const goalDoc = await getDoc(goalRef);
    if (!goalDoc.exists()) return;
    const target = goalDoc.data().targetAmount;
    const clamped = Math.max(0, Math.round(newAmount * 100) / 100);
    const status = target <= clamped ? 'completed' : 'in_progress';
    await updateDoc(goalRef, { currentAmount: clamped, status });
    await addLog(`${currentUserName} atualizou meta`);
  };

  // Transactions CRUD
  const addTransaction = async (data: Omit<Transaction, 'id' | 'userId'>) => {
    if (!currentCoupleId || !user) return;
    const nowIso = new Date().toISOString();
    const payload = stripUndefined({
      ...data,
      status: data.status || 'paid',
      userId: user.uid,
      coupleId: currentCoupleId,
      source: data.source || 'MANUAL',
      userName: currentUserName,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    await addDoc(collection(db, 'couples', currentCoupleId, 'transactions'), payload);

    const isSettled = !data.status || data.status === 'paid';
    if (isSettled && data.accountId) {
      const delta =
        data.type === 'income' ? data.amount : data.type === 'expense' ? -data.amount : 0;
      if (delta !== 0) await updateAccountBalance(data.accountId, delta);
    }

    if (isSettled && data.creditCardId && data.type === 'expense') {
      await updateCreditCardBalance(data.creditCardId, data.amount);
    }

    if (data.goalId) {
      const goal = goals.find((g) => g.id === data.goalId);
      if (goal) {
        await updateGoalAmount(
          goal.id,
          goal.currentAmount + (data.type === 'income' ? data.amount : -data.amount)
        );
      }
    }
    await addLog(`${currentUserName} adicionou lançamento (${data.type}): ${data.description}`);
  };

  const updateTransaction = async (id: string, data: Partial<Omit<Transaction, 'id' | 'userId'>>) => {
    if (!currentCoupleId) return;
    const transRef = doc(db, 'couples', currentCoupleId, 'transactions', id);
    await updateDoc(
      transRef,
      stripUndefined({
        ...data,
        updatedAt: new Date().toISOString(),
      })
    );
    await addLog(`${currentUserName} atualizou lançamento`);
  };

  const deleteTransaction = async (id: string) => {
    if (!currentCoupleId) return;
    const trans = transactions.find((t) => t.id === id);
    const wasSettled = !trans?.status || trans.status === 'paid';
    if (trans && wasSettled && trans.accountId) {
      const delta =
        trans.type === 'income' ? -trans.amount : trans.type === 'expense' ? trans.amount : 0;
      if (delta !== 0) await updateAccountBalance(trans.accountId, delta);
    }
    if (trans && wasSettled && trans.creditCardId && trans.type === 'expense') {
      await updateCreditCardBalance(trans.creditCardId, -trans.amount);
    }
    if (trans?.goalId) {
      const goal = goals.find((g) => g.id === trans.goalId);
      if (goal) {
        await updateGoalAmount(
          goal.id,
          goal.currentAmount - (trans.type === 'income' ? trans.amount : -trans.amount)
        );
      }
    }
    await deleteDoc(doc(db, 'couples', currentCoupleId, 'transactions', id));
    await addLog(`${currentUserName} removeu lançamento: ${trans?.description || ''}`);
  };

  // Debts
  const addDebt = async (data: Omit<Debt, 'id'>) => {
    if (!currentCoupleId || !user) return;
    await addDoc(
      collection(db, 'couples', currentCoupleId, 'debts'),
      stripUndefined({ ...data, userId: user.uid, coupleId: currentCoupleId })
    );
    await addLog(`${currentUserName} adicionou dívida: ${data.title}`);
  };

  const deleteDebt = async (id: string) => {
    if (!currentCoupleId) return;
    await deleteDoc(doc(db, 'couples', currentCoupleId, 'debts', id));
    await addLog(`${currentUserName} removeu dívida`);
  };

  const payDebtInstallment = async (debt: Debt, isDelayed: boolean = false, accountId?: string) => {
    if (!currentCoupleId) return;
    const debtRef = doc(db, 'couples', currentCoupleId, 'debts', debt.id);
    const newRemaining = Math.max(0, debt.remainingAmount - debt.monthlyPayment);
    const newPaid = debt.paidInstallments + 1;
    const newStatus = newRemaining === 0 ? 'paid' : isDelayed ? 'delayed' : 'active';

    await updateDoc(debtRef, {
      remainingAmount: newRemaining,
      paidInstallments: newPaid,
      status: newStatus,
    });

    const selectedAcc = accounts.find((a) => a.id === accountId);
    await addTransaction({
      description: `Parcela Dívida: ${debt.title}`,
      amount: debt.monthlyPayment,
      category: 'Dívidas',
      date: getTodayIsoDate(),
      type: 'expense',
      accountId,
      accountName: selectedAcc?.name,
      source: 'DEBT_PAYMENT',
      sourceId: debt.id,
      userName: currentUserName,
    });

    await addLog(`${currentUserName} pagou parcela de ${debt.title}`);
  };

  // Goals
  const addGoal = async (data: Omit<Goal, 'id'>) => {
    if (!currentCoupleId) return;
    await addDoc(
      collection(db, 'couples', currentCoupleId, 'goals'),
      stripUndefined({ ...data, coupleId: currentCoupleId })
    );
    await addLog(`${currentUserName} criou meta: ${data.title}`);
  };

  const deleteGoal = async (id: string) => {
    if (!currentCoupleId) return;
    await deleteDoc(doc(db, 'couples', currentCoupleId, 'goals', id));
    await addLog(`${currentUserName} removeu meta`);
  };

  // Credit Cards
  const addCreditCard = async (data: Omit<CreditCard, 'id'>) => {
    if (!currentCoupleId) return;
    await addDoc(
      collection(db, 'couples', currentCoupleId, 'creditCards'),
      stripUndefined({ isActive: true, ...data, coupleId: currentCoupleId })
    );
    await addLog(`${currentUserName} adicionou cartão: ${data.name}`);
  };

  const deleteCreditCard = async (id: string) => {
    if (!currentCoupleId) return;
    await deleteDoc(doc(db, 'couples', currentCoupleId, 'creditCards', id));
    await addLog(`${currentUserName} removeu cartão`);
  };

  // Accounts
  const addAccount = async (data: Omit<FinancialAccount, 'id'>) => {
    if (!currentCoupleId) return;
    await addDoc(
      collection(db, 'couples', currentCoupleId, 'accounts'),
      stripUndefined({
        includeInTotal: true,
        isActive: true,
        initialBalance: data.balance,
        ...data,
        coupleId: currentCoupleId,
      })
    );
    await addLog(`${currentUserName} adicionou conta: ${data.name}`);
  };

  const deleteAccount = async (id: string) => {
    if (!currentCoupleId) return;
    await deleteDoc(doc(db, 'couples', currentCoupleId, 'accounts', id));
    await addLog(`${currentUserName} removeu conta`);
  };

  // Clients
  const addClient = async (data: {
    name: string;
    phone?: string;
    email?: string;
    service: string;
    totalAmount: number;
    contractDate: string;
    paymentDate: string;
    notes?: string;
  }) => {
    if (!currentCoupleId) return;
    const todayStr = getTodayIsoDate();
    const isOverdue = data.paymentDate < todayStr;
    const initialStatus: Client['status'] = isOverdue ? 'ATRASADO' : 'AGUARDANDO';

    await addDoc(collection(db, 'couples', currentCoupleId, 'clients'), {
      name: data.name,
      phone: data.phone || '',
      email: data.email || '',
      service: data.service,
      totalAmount: data.totalAmount,
      amount: data.totalAmount,
      paidAmount: 0,
      remainingAmount: data.totalAmount,
      contractDate: data.contractDate || todayStr,
      paymentDate: data.paymentDate || todayStr,
      status: initialStatus,
      notes: data.notes || '',
      payments: [],
      coupleId: currentCoupleId,
    });

    await addLog(`${currentUserName} cadastrou cliente ${data.name} (Valor Total: R$ ${data.totalAmount})`);
  };

  const registerClientPayment = async (data: {
    clientId: string;
    amount: number;
    date: string;
    accountId?: string;
    paymentMethod?: string;
    notes?: string;
  }) => {
    if (!currentCoupleId || !user) return;
    const client = clients.find((c) => c.id === data.clientId);
    if (!client) throw new Error('Cliente não encontrado.');

    const paymentAmount = Math.max(0, data.amount);
    if (paymentAmount <= 0) throw new Error('O valor do pagamento deve ser superior a zero.');

    const newPaidAmount = (client.paidAmount || 0) + paymentAmount;
    const newRemainingAmount = Math.max(
      0,
      (client.totalAmount || client.amount || 0) - newPaidAmount
    );

    let newStatus: Client['status'] = 'AGUARDANDO';
    if (newRemainingAmount <= 0) {
      newStatus = 'PAGO';
    } else if (newPaidAmount > 0) {
      newStatus = 'PAGAMENTO PARCIAL';
    } else if (client.paymentDate < getTodayIsoDate()) {
      newStatus = 'ATRASADO';
    }

    const paymentId = `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const selectedAccount = accounts.find((a) => a.id === data.accountId);

    const paymentObj: ClientPayment = {
      id: paymentId,
      amount: paymentAmount,
      date: data.date || getTodayIsoDate(),
      accountId: data.accountId || '',
      accountName: selectedAccount?.name || 'Geral',
      paymentMethod: data.paymentMethod || 'PIX',
      notes: data.notes || '',
      userName: currentUserName,
    };

    const existingTrans = transactions.find((t) => t.sourceId === paymentId);
    if (!existingTrans) {
      await addDoc(collection(db, 'couples', currentCoupleId, 'transactions'), {
        userId: user.uid,
        coupleId: currentCoupleId,
        type: 'income',
        status: 'paid',
        amount: paymentAmount,
        description: `Pagamento ${client.name}`,
        category: 'Clientes / Serviços',
        date: data.date || getTodayIsoDate(),
        accountId: data.accountId || '',
        accountName: selectedAccount?.name || '',
        paymentMethod: data.paymentMethod || 'PIX',
        clientId: client.id,
        clientName: client.name,
        paymentId,
        source: 'CLIENT_PAYMENT',
        sourceId: paymentId,
        userName: currentUserName,
        notes: data.notes || '',
      });

      if (data.accountId) {
        await updateAccountBalance(data.accountId, paymentAmount);
      }
    }

    await updateDoc(doc(db, 'couples', currentCoupleId, 'clients', client.id), {
      paidAmount: newPaidAmount,
      remainingAmount: newRemainingAmount,
      status: newStatus,
      payments: arrayUnion(paymentObj),
    });

    await addLog(
      `${currentUserName} registrou pagamento de R$ ${paymentAmount} para o cliente ${client.name}`
    );
  };

  const revertClientPayment = async (clientId: string, paymentId: string) => {
    if (!currentCoupleId) return;
    const client = clients.find((c) => c.id === clientId);
    if (!client || !client.payments) return;

    const payment = client.payments.find((p) => p.id === paymentId);
    if (!payment) return;

    const updatedPayments = client.payments.filter((p) => p.id !== paymentId);
    const newPaidAmount = Math.max(0, (client.paidAmount || 0) - payment.amount);
    const newRemainingAmount = Math.max(
      0,
      (client.totalAmount || client.amount || 0) - newPaidAmount
    );

    let newStatus: Client['status'] = 'AGUARDANDO';
    if (newRemainingAmount <= 0) newStatus = 'PAGO';
    else if (newPaidAmount > 0) newStatus = 'PAGAMENTO PARCIAL';

    if (payment.accountId) {
      await updateAccountBalance(payment.accountId, -payment.amount);
    }

    const trans = transactions.find((t) => t.paymentId === paymentId || t.sourceId === paymentId);
    if (trans) {
      await deleteDoc(doc(db, 'couples', currentCoupleId, 'transactions', trans.id));
    }

    await updateDoc(doc(db, 'couples', currentCoupleId, 'clients', client.id), {
      paidAmount: newPaidAmount,
      remainingAmount: newRemainingAmount,
      status: newStatus,
      payments: updatedPayments,
    });

    await addLog(`${currentUserName} estornou pagamento de R$ ${payment.amount} de ${client.name}`);
  };

  const updateClientStatus = async (id: string, status: Client['status']) => {
    if (!currentCoupleId) return;
    await updateDoc(doc(db, 'couples', currentCoupleId, 'clients', id), { status });
    await addLog(`${currentUserName} alterou status do cliente para ${status}`);
  };

  const deleteClient = async (id: string) => {
    if (!currentCoupleId) return;
    await deleteDoc(doc(db, 'couples', currentCoupleId, 'clients', id));
    await addLog(`${currentUserName} removeu cliente`);
  };

  // Investments
  const addInvestment = async (data: Omit<Investment, 'id'>) => {
    if (!currentCoupleId) return;
    await addDoc(
      collection(db, 'couples', currentCoupleId, 'investments'),
      stripUndefined({ ...data, coupleId: currentCoupleId })
    );
    await addTransaction({
      description: `Aporte: ${data.asset}`,
      amount: data.investedAmount,
      category: 'Investimentos',
      date: data.date || getTodayIsoDate(),
      type: 'investment',
      source: 'INVESTMENT',
      userName: currentUserName,
    });
    await addLog(`${currentUserName} adicionou investimento em ${data.asset}`);
  };

  const deleteInvestment = async (id: string) => {
    if (!currentCoupleId) return;
    await deleteDoc(doc(db, 'couples', currentCoupleId, 'investments', id));
    await addLog(`${currentUserName} removeu investimento`);
  };

  // Traffic
  const addTrafficCampaign = async (data: {
    name: string;
    investment: number;
    returnAmount: number;
    date: string;
    accountId?: string;
    notes?: string;
  }) => {
    if (!currentCoupleId || !user) return;
    const roas =
      data.investment > 0 ? parseFloat((data.returnAmount / data.investment).toFixed(2)) : 0;
    const selectedAccount = accounts.find((a) => a.id === data.accountId);

    const newDoc = await addDoc(collection(db, 'couples', currentCoupleId, 'traffic'), {
      name: data.name,
      investment: data.investment,
      returnAmount: data.returnAmount,
      roas,
      date: data.date,
      accountId: data.accountId || '',
      accountName: selectedAccount?.name || '',
      notes: data.notes || '',
      coupleId: currentCoupleId,
    });

    await addTransaction({
      description: `Tráfego: ${data.name}`,
      amount: data.investment,
      category: 'Tráfego Pago',
      date: data.date || getTodayIsoDate(),
      type: 'expense',
      accountId: data.accountId,
      accountName: selectedAccount?.name,
      source: 'TRAFFIC_EXPENSE',
      sourceId: newDoc.id,
      userName: currentUserName,
      notes: data.notes || '',
    });

    await addLog(`${currentUserName} registrou campanha de tráfego ${data.name}`);
  };

  const deleteTrafficCampaign = async (id: string) => {
    if (!currentCoupleId) return;
    const trans = transactions.find((t) => t.sourceId === id && t.source === 'TRAFFIC_EXPENSE');
    if (trans) await deleteTransaction(trans.id);
    await deleteDoc(doc(db, 'couples', currentCoupleId, 'traffic', id));
    await addLog(`${currentUserName} removeu campanha de tráfego`);
  };

  // Commitments
  const addCommitment = async (data: Omit<FinancialCommitment, 'id'>) => {
    if (!currentCoupleId) return;
    await addDoc(
      collection(db, 'couples', currentCoupleId, 'commitments'),
      stripUndefined({ ...data, coupleId: currentCoupleId })
    );
    await addLog(`${currentUserName} criou compromisso: ${data.title}`);
  };

  const toggleCommitmentStatus = async (commitment: FinancialCommitment) => {
    if (!currentCoupleId) return;
    const nextStatus = commitment.status === 'completed' ? 'pending' : 'completed';
    await updateDoc(doc(db, 'couples', currentCoupleId, 'commitments', commitment.id), {
      status: nextStatus,
      paidAt: nextStatus === 'completed' ? new Date().toISOString() : null,
    });
    await addLog(`${currentUserName} marcou compromisso "${commitment.title}" como ${nextStatus}`);
  };

  const deleteCommitment = async (id: string) => {
    if (!currentCoupleId) return;
    await deleteDoc(doc(db, 'couples', currentCoupleId, 'commitments', id));
    await addLog(`${currentUserName} removeu compromisso`);
  };

  // Budgets CRUD
  const addBudget = async (data: Omit<Budget, 'id'>) => {
    if (!currentCoupleId) return;
    await addDoc(
      collection(db, 'couples', currentCoupleId, 'budgets'),
      stripUndefined({
        alertThreshold: 80,
        isActive: true,
        ...data,
        coupleId: currentCoupleId,
      })
    );
    await addLog(`${currentUserName} criou orçamento para ${data.category}`);
  };

  const updateBudget = async (id: string, data: Partial<Omit<Budget, 'id'>>) => {
    if (!currentCoupleId) return;
    await updateDoc(doc(db, 'couples', currentCoupleId, 'budgets', id), stripUndefined(data));
    await addLog(`${currentUserName} atualizou orçamento`);
  };

  const deleteBudget = async (id: string) => {
    if (!currentCoupleId) return;
    await deleteDoc(doc(db, 'couples', currentCoupleId, 'budgets', id));
    await addLog(`${currentUserName} removeu orçamento`);
  };

  // Categories CRUD
  const addCategory = async (data: Omit<Category, 'id'>) => {
    if (!currentCoupleId) return;
    await addDoc(
      collection(db, 'couples', currentCoupleId, 'categories'),
      stripUndefined({ ...data, coupleId: currentCoupleId })
    );
    await addLog(`${currentUserName} criou categoria ${data.name}`);
  };

  const deleteCategory = async (id: string) => {
    if (!currentCoupleId) return;
    await deleteDoc(doc(db, 'couples', currentCoupleId, 'categories', id));
    await addLog(`${currentUserName} removeu categoria`);
  };

  // Recurring Transactions CRUD
  const addRecurringTransaction = async (data: Omit<RecurringTransaction, 'id'>) => {
    if (!currentCoupleId) return;
    const selectedAcc = accounts.find((a) => a.id === data.accountId);
    await addDoc(
      collection(db, 'couples', currentCoupleId, 'recurringTransactions'),
      stripUndefined({
        isActive: true,
        accountName: selectedAcc?.name,
        ...data,
        coupleId: currentCoupleId,
      })
    );
    await addLog(`${currentUserName} criou recorrência: ${data.title}`);
  };

  const updateRecurringTransaction = async (
    id: string,
    data: Partial<Omit<RecurringTransaction, 'id'>>
  ) => {
    if (!currentCoupleId) return;
    await updateDoc(
      doc(db, 'couples', currentCoupleId, 'recurringTransactions', id),
      stripUndefined(data)
    );
    await addLog(`${currentUserName} atualizou recorrência`);
  };

  const deleteRecurringTransaction = async (id: string) => {
    if (!currentCoupleId) return;
    await deleteDoc(doc(db, 'couples', currentCoupleId, 'recurringTransactions', id));
    await addLog(`${currentUserName} removeu recorrência`);
  };

  const launchRecurringTransaction = async (item: RecurringTransaction) => {
    if (!currentCoupleId) return;
    const selectedAcc = accounts.find((a) => a.id === item.accountId);
    await addTransaction({
      description: item.title,
      amount: item.amount,
      category: item.category,
      date: getTodayIsoDate(),
      type: item.type,
      status: 'paid',
      accountId: item.accountId,
      accountName: selectedAcc?.name || item.accountName,
      paymentMethod: item.paymentMethod,
      isRecurring: true,
      recurringId: item.id,
      source: 'RECURRING',
      sourceId: item.id,
      notes: item.notes,
    });

    const nextDueDate = advanceRecurringDate(item.nextDueDate, item.frequency, item.dayOfMonth);
    await updateDoc(doc(db, 'couples', currentCoupleId, 'recurringTransactions', item.id), {
      nextDueDate,
      lastLaunchedAt: new Date().toISOString(),
    });
  };

  const toggleWorkspaceType = async (nextType: 'Personal' | 'Business') => {
    if (!currentCoupleId) return;
    await updateDoc(doc(db, 'couples', currentCoupleId), { type: nextType });
    await addLog(
      `${currentUserName} alternou o painel para ${nextType === 'Business' ? 'Profissional' : 'Pessoal'}`
    );
  };

  return {
    coupleData,
    partner,
    transactions,
    debts,
    goals,
    creditCards,
    accounts,
    clients,
    investments,
    trafficCampaigns,
    commitments,
    budgets,
    budgetUsage,
    categories,
    recurringTransactions,
    logs,
    stats,
    loading,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addDebt,
    deleteDebt,
    payDebtInstallment,
    addGoal,
    deleteGoal,
    updateGoalAmount,
    addCreditCard,
    deleteCreditCard,
    addAccount,
    deleteAccount,
    addClient,
    registerClientPayment,
    revertClientPayment,
    updateClientStatus,
    deleteClient,
    addInvestment,
    deleteInvestment,
    addTrafficCampaign,
    deleteTrafficCampaign,
    addCommitment,
    toggleCommitmentStatus,
    deleteCommitment,
    addBudget,
    updateBudget,
    deleteBudget,
    addCategory,
    deleteCategory,
    addRecurringTransaction,
    updateRecurringTransaction,
    deleteRecurringTransaction,
    launchRecurringTransaction,
    toggleWorkspaceType,
    addLog,
  };
}

type FinanceContextValue = ReturnType<typeof useFinanceState>;

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const value = useFinanceState();
  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const context = useContext(FinanceContext);
  if (context === undefined) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return context;
}
