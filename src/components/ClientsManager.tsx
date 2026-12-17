import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  DollarSign,
  History,
  Kanban,
  List,
  Mail,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useFinance, type Client } from '../hooks/useFinance';
import { useToast } from '../hooks/useToast';
import { cn, formatCurrency, formatDate } from '../lib/utils';
import QuickActionModal from './QuickActionModal';
import RegisterPaymentModal from './RegisterPaymentModal';
import { Badge, Button, Card, ConfirmDialog, EmptyState } from './ui';

type ViewMode = 'kanban' | 'list';

interface KanbanColumn {
  id: string;
  title: string;
  targetStatus: Client['status'];
  statuses: Client['status'][];
  accent: string;
}

const KANBAN_COLUMNS: KanbanColumn[] = [
  {
    id: 'waiting',
    title: 'Orçamento / Aguardando',
    targetStatus: 'AGUARDANDO',
    statuses: ['AGUARDANDO', 'PENDENTE', 'A RECEBER'],
    accent: 'border-amber-500/30 text-amber-300',
  },
  {
    id: 'active',
    title: 'Em Andamento',
    targetStatus: 'ATIVO',
    statuses: ['ATIVO'],
    accent: 'border-sky-500/30 text-sky-300',
  },
  {
    id: 'partial',
    title: 'Parcial / Atrasado',
    targetStatus: 'PAGAMENTO PARCIAL',
    statuses: ['PAGAMENTO PARCIAL', 'ATRASADO'],
    accent: 'border-rose-500/30 text-rose-300',
  },
  {
    id: 'paid',
    title: 'Pago / Concluído',
    targetStatus: 'PAGO',
    statuses: ['PAGO'],
    accent: 'border-emerald-500/30 text-emerald-300',
  },
];

export default function ClientsManager() {
  const finance = useFinance();
  const { toast } = useToast();

  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  const [selectedClientForPayment, setSelectedClientForPayment] = useState<Client | null>(null);
  const [expandedHistoryClientId, setExpandedHistoryClientId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredClients = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return finance.clients.filter((c) => {
      const matchesSearch =
        !term ||
        c.name.toLowerCase().includes(term) ||
        c.service.toLowerCase().includes(term);
      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [finance.clients, searchTerm, statusFilter]);

  const totalReceivables = finance.clients
    .filter((c) => c.status !== 'PAGO' && c.status !== 'CANCELADO')
    .reduce((acc, c) => acc + (c.remainingAmount ?? (c.totalAmount || c.amount || 0)), 0);

  const totalPaidReceivables = finance.clients.reduce((acc, c) => acc + (c.paidAmount || 0), 0);

  const handleMoveStatus = async (client: Client, nextStatus: Client['status']) => {
    if (client.status === nextStatus) return;
    try {
      await finance.updateClientStatus(client.id, nextStatus);
      toast.success('Status atualizado', `${client.name} → ${nextStatus}`);
    } catch {
      toast.error('Erro ao atualizar status');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await finance.deleteClient(deleteTarget.id);
      toast.success('Cliente removido', deleteTarget.name);
      setDeleteTarget(null);
    } catch {
      toast.error('Erro ao remover cliente');
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (status: Client['status']) => {
    switch (status) {
      case 'PAGO':
        return (
          <Badge tone="emerald">
            <CheckCircle2 className="h-3 w-3" /> PAGO
          </Badge>
        );
      case 'PAGAMENTO PARCIAL':
        return (
          <Badge tone="sky">
            <Clock className="h-3 w-3" /> PARCIAL
          </Badge>
        );
      case 'ATRASADO':
        return (
          <Badge tone="rose">
            <AlertTriangle className="h-3 w-3" /> ATRASADO
          </Badge>
        );
      case 'ATIVO':
        return (
          <Badge tone="sky">
            <Briefcase className="h-3 w-3" /> ATIVO
          </Badge>
        );
      case 'AGUARDANDO':
      case 'A RECEBER':
      case 'PENDENTE':
        return (
          <Badge tone="amber">
            <Clock className="h-3 w-3" /> AGUARDANDO
          </Badge>
        );
      default:
        return <Badge tone="neutral">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-white">
            Clientes e Recebíveis
          </h2>
          <p className="text-xs text-zinc-400">
            Organize entregas no Kanban, registre pagamentos parciais e acompanhe o caixa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-white/[0.08] bg-[#0e1117] p-1">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                viewMode === 'kanban'
                  ? 'bg-brand text-[#04110c]'
                  : 'text-zinc-400 hover:text-white'
              )}
            >
              <Kanban className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                viewMode === 'list'
                  ? 'bg-brand text-[#04110c]'
                  : 'text-zinc-400 hover:text-white'
              )}
            >
              <List className="h-3.5 w-3.5" />
              Lista
            </button>
          </div>

          <Button onClick={() => setShowAddModal(true)} icon={<Plus className="h-4 w-4" />}>
            Novo cliente
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            A Receber (Pendente)
          </span>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-amber-400">
            {formatCurrency(totalReceivables)}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">Saldo em aberto de contratos</p>
        </Card>
        <Card>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Total Recebido
          </span>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-400">
            {formatCurrency(totalPaidReceivables)}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">Já integrado ao caixa</p>
        </Card>
        <Card>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Clientes Ativos
          </span>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-white">
            {finance.clients.length}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">Base cadastrada</p>
        </Card>
      </div>

      {/* Search & Filter */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar cliente ou serviço..."
            className="w-full rounded-xl border border-white/10 bg-[#0e1117] py-2 pl-9 pr-3 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-400/60 focus:outline-none"
          />
        </div>
        {viewMode === 'list' && (
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'AGUARDANDO', 'ATIVO', 'PAGAMENTO PARCIAL', 'PAGO', 'ATRASADO'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                    statusFilter === st
                      ? 'border-brand bg-brand-soft text-brand'
                      : 'border-white/[0.08] bg-[#0e1117] text-zinc-400 hover:text-zinc-200'
                  )}
                >
                  {st === 'ALL' ? 'Todos' : st}
                </button>
              )
            )}
          </div>
        )}
      </Card>

      {/* Empty State */}
      {filteredClients.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Nenhum cliente encontrado"
          description="Cadastre seus clientes e contratos para acompanhar entregas no Kanban e recebimentos no caixa."
          action={
            <Button onClick={() => setShowAddModal(true)} icon={<Plus className="h-4 w-4" />}>
              Cadastrar primeiro cliente
            </Button>
          }
        />
      ) : viewMode === 'kanban' ? (
        /* Mobile-first Snap-Scroll Kanban */
        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-3 lg:grid lg:grid-cols-4 lg:overflow-visible">
          {KANBAN_COLUMNS.map((col) => {
            const colClients = filteredClients.filter((c) => col.statuses.includes(c.status));
            const colTotal = colClients.reduce(
              (acc, c) => acc + (c.remainingAmount ?? (c.totalAmount || c.amount || 0)),
              0
            );

            return (
              <div
                key={col.id}
                className="min-w-[82vw] snap-center sm:min-w-[320px] lg:min-w-0 flex flex-col rounded-3xl border border-white/[0.07] bg-[#0a0c10] p-3.5 space-y-3"
              >
                <div className={cn('flex items-center justify-between border-b pb-2.5', col.accent)}>
                  <div>
                    <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white">
                      {col.title}
                    </h3>
                    <span className="font-mono text-[10px] text-zinc-400">
                      {formatCurrency(colTotal)}
                    </span>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] font-bold text-zinc-200">
                    {colClients.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {colClients.map((client) => {
                    const total = client.totalAmount ?? client.amount ?? 0;
                    const paid = client.paidAmount ?? 0;
                    const remaining = client.remainingAmount ?? Math.max(0, total - paid);
                    const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;

                    return (
                      <div
                        key={client.id}
                        className="rounded-2xl border border-white/[0.07] bg-[#10131a] p-3.5 space-y-3 transition-colors hover:border-white/15"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-bold text-white">
                              {client.name}
                            </p>
                            <p className="truncate text-[11px] text-zinc-400">{client.service}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(client)}
                            className="rounded-lg p-1 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400"
                            aria-label={`Remover ${client.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
                            <span className="font-bold text-white">{formatCurrency(total)}</span>
                            {remaining > 0 && (
                              <span className="text-[10px] text-amber-400">
                                Falta {formatCurrency(remaining)}
                              </span>
                            )}
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                            <div
                              className="h-full rounded-full bg-emerald-400 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <select
                            value={client.status}
                            onChange={(e) =>
                              handleMoveStatus(client, e.target.value as Client['status'])
                            }
                            aria-label="Mover etapa"
                            className="max-w-[130px] rounded-lg border border-white/10 bg-[#0b0d11] px-2 py-1 text-[10px] font-semibold text-zinc-300 focus:border-emerald-400/60 focus:outline-none"
                          >
                            <option value="AGUARDANDO">Orçamento</option>
                            <option value="ATIVO">Em Andamento</option>
                            <option value="PAGAMENTO PARCIAL">Parcial</option>
                            <option value="ATRASADO">Atrasado</option>
                            <option value="PAGO">Pago</option>
                          </select>

                          {client.status !== 'PAGO' && (
                            <Button
                              size="sm"
                              onClick={() => setSelectedClientForPayment(client)}
                              className="h-7 px-2.5 text-[11px]"
                            >
                              Receber
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {colClients.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-white/[0.06] py-8 text-center text-[11px] text-zinc-500">
                      Nenhum cliente nesta etapa
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Detailed List View */
        <div className="space-y-4">
          {filteredClients.map((client) => {
            const total = client.totalAmount ?? client.amount ?? 0;
            const paid = client.paidAmount ?? 0;
            const remaining = client.remainingAmount ?? Math.max(0, total - paid);
            const progressPct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
            const isExpanded = expandedHistoryClientId === client.id;

            return (
              <Card key={client.id} padding="lg" className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h4 className="font-display text-lg font-bold text-white">{client.name}</h4>
                      {getStatusBadge(client.status)}
                    </div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-brand">
                      <Briefcase className="h-3.5 w-3.5" /> {client.service}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-zinc-400">
                      {client.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {client.phone}
                        </span>
                      )}
                      {client.email && (
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3" /> {client.email}
                        </span>
                      )}
                      {client.paymentDate && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" /> Venc: {formatDate(client.paymentDate)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {client.status !== 'PAGO' && (
                      <Button
                        size="sm"
                        onClick={() => setSelectedClientForPayment(client)}
                        icon={<DollarSign className="h-3.5 w-3.5" />}
                      >
                        Registrar pagamento
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(client)}
                      className="rounded-xl p-2 text-zinc-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                      aria-label={`Remover ${client.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-white/[0.06] pt-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-white/[0.06] bg-[#0e1117] p-3">
                    <span className="text-[10px] font-bold uppercase text-zinc-500">
                      Valor do Contrato
                    </span>
                    <p className="mt-0.5 font-mono text-base font-bold text-white">
                      {formatCurrency(total)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-[#0e1117] p-3">
                    <span className="text-[10px] font-bold uppercase text-zinc-500">Já Pago</span>
                    <p className="mt-0.5 font-mono text-base font-bold text-emerald-400">
                      {formatCurrency(paid)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-[#0e1117] p-3">
                    <span className="text-[10px] font-bold uppercase text-zinc-500">
                      Saldo Restante
                    </span>
                    <p
                      className={cn(
                        'mt-0.5 font-mono text-base font-bold',
                        remaining > 0 ? 'text-amber-400' : 'text-zinc-500'
                      )}
                    >
                      {formatCurrency(remaining)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-semibold text-zinc-400">
                    <span>Progresso de recebimento</span>
                    <span className="font-mono text-brand">{progressPct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {client.payments && client.payments.length > 0 && (
                  <div className="border-t border-white/[0.06] pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedHistoryClientId(isExpanded ? null : client.id)
                      }
                      className="flex w-full items-center justify-between text-xs font-semibold text-zinc-400 hover:text-white"
                    >
                      <span className="flex items-center gap-1.5">
                        <History className="h-3.5 w-3.5 text-brand" />
                        Histórico de pagamentos ({client.payments.length})
                      </span>
                      <ChevronDown
                        className={cn('h-4 w-4 transition-transform', isExpanded && 'rotate-180')}
                      />
                    </button>

                    {isExpanded && (
                      <div className="mt-3 space-y-2">
                        {client.payments.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0e1117] px-3 py-2 text-xs"
                          >
                            <div>
                              <p className="font-mono font-bold text-emerald-400">
                                +{formatCurrency(p.amount)}
                              </p>
                              <p className="text-[10px] text-zinc-500">
                                {formatDate(p.date)} • {p.accountName || 'Geral'} •{' '}
                                {p.paymentMethod || 'PIX'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await finance.revertClientPayment(client.id, p.id);
                                toast.info('Pagamento estornado', client.name);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold text-zinc-400 hover:bg-rose-500/10 hover:text-rose-400"
                            >
                              <RotateCcw className="h-3 w-3" /> Estornar
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <QuickActionModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        defaultAction="client"
      />

      <RegisterPaymentModal
        isOpen={Boolean(selectedClientForPayment)}
        onClose={() => setSelectedClientForPayment(null)}
        client={selectedClientForPayment}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Remover cliente?"
        description={`"${deleteTarget?.name}" será removido da sua lista. Lançamentos já registrados no extrato permanecem intactos.`}
      />
    </div>
  );
}
