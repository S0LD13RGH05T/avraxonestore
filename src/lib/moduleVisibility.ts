import type { TabType, WorkProfile } from '../types/finance';

export interface ModuleConfig {
  clients: boolean;
  traffic: boolean;
  investments: boolean;
  debts: boolean;
}

/**
 * Determines which optional modules should be visible based on the user's
 * work profile and workspace type, so a CLT user doesn't see business-only
 * tabs like Clients or Paid Traffic by default.
 */
export function getVisibleModules(
  workProfile?: WorkProfile,
  workspaceType?: 'Personal' | 'Business',
  overrides?: Partial<ModuleConfig>
): ModuleConfig {
  const isBusinessWorkspace = workspaceType === 'Business';

  let base: ModuleConfig = {
    clients: isBusinessWorkspace,
    traffic: isBusinessWorkspace,
    investments: true,
    debts: true,
  };

  if (workProfile === 'clt' || workProfile === 'estudante') {
    base = {
      clients: false,
      traffic: false,
      investments: true,
      debts: true,
    };
  } else if (workProfile === 'investidor') {
    base = {
      clients: false,
      traffic: false,
      investments: true,
      debts: true,
    };
  } else if (workProfile === 'autonomo') {
    base = {
      clients: true,
      traffic: false,
      investments: true,
      debts: true,
    };
  } else if (workProfile === 'empresario') {
    base = {
      clients: true,
      traffic: true,
      investments: true,
      debts: true,
    };
  }

  return {
    ...base,
    ...overrides,
  };
}

export function isTabVisible(tab: TabType, modules: ModuleConfig): boolean {
  if (tab === 'clients') return modules.clients;
  if (tab === 'traffic') return modules.traffic;
  if (tab === 'investments') return modules.investments;
  if (tab === 'debts') return modules.debts;
  return true;
}

