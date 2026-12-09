import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  KeyRound,
  Search,
  ShieldAlert,
  UserX,
} from 'lucide-react';
import { AccessAccount, DemoUser } from '../types/iam';
import {
  diffDays,
  diffHours,
  formatDateBr,
  formatDateTimeBr,
  formatRemainingAccess,
} from '../utils/dateFormat';

interface DashboardViewProps {
  accounts: AccessAccount[];
  simulatedNowIso: string;
  currentUser: DemoUser;
  onRevokeAccount: (accountId: string, reason: string) => void;
}

type DashboardFilter =
  | 'all'
  | 'active'
  | 'expiring_15'
  | 'expiring_7'
  | 'expiring_1'
  | 'inactive_30'
  | 'orphan'
  | 'jit';

export const DashboardView: React.FC<DashboardViewProps> = ({
  accounts,
  simulatedNowIso,
  currentUser,
  onRevokeAccount,
}) => {
  const [filter, setFilter] = useState<DashboardFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [revokeTarget, setRevokeTarget] = useState<AccessAccount | null>(null);
  const [revokeReason, setRevokeReason] = useState('');

  const metrics = useMemo(() => {
    const active = accounts.filter((a) => a.status === 'Ativo');
    const exp15 = active.filter((a) => {
      const d = diffDays(simulatedNowIso, a.expiresAt);
      return d > 0 && d <= 15;
    });
    const exp7 = active.filter((a) => {
      const d = diffDays(simulatedNowIso, a.expiresAt);
      return d > 0 && d <= 7;
    });
    const exp1 = active.filter((a) => {
      const h = diffHours(simulatedNowIso, a.expiresAt);
      return h > 0 && h <= 24;
    });
    const inactive30 = active.filter(
      (a) => diffDays(a.lastLoginAt, simulatedNowIso) >= 30
    );
    const orphans = active.filter((a) => a.contractStatus === 'Encerrado');
    const jitActive = active.filter((a) => a.isJit);

    return {
      activeCount: active.length,
      exp15Count: exp15.length,
      exp7Count: exp7.length,
      exp1Count: exp1.length,
      inactive30Count: inactive30.length,
      orphanCount: orphans.length,
      jitCount: jitActive.length,
    };
  }, [accounts, simulatedNowIso]);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts.filter((a) => {
      const matchesSearch =
        !q ||
        a.holderName.toLowerCase().includes(q) ||
        a.holderEmail.toLowerCase().includes(q) ||
        a.company.toLowerCase().includes(q) ||
        a.system.toLowerCase().includes(q) ||
        a.rbacProfile.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      const hoursLeft = diffHours(simulatedNowIso, a.expiresAt);
      const daysLeft = diffDays(simulatedNowIso, a.expiresAt);
      const inactiveDays = diffDays(a.lastLoginAt, simulatedNowIso);

      switch (filter) {
        case 'active':
          return a.status === 'Ativo';
        case 'expiring_15':
          return a.status === 'Ativo' && daysLeft > 0 && daysLeft <= 15;
        case 'expiring_7':
          return a.status === 'Ativo' && daysLeft > 0 && daysLeft <= 7;
        case 'expiring_1':
          return a.status === 'Ativo' && hoursLeft > 0 && hoursLeft <= 24;
        case 'inactive_30':
          return a.status === 'Ativo' && inactiveDays >= 30;
        case 'orphan':
          return a.status === 'Ativo' && a.contractStatus === 'Encerrado';
        case 'jit':
          return a.isJit;
        default:
          return true;
      }
    });
  }, [accounts, filter, searchQuery, simulatedNowIso]);

  const canRevokeDirectly =
    currentUser.role === 'Segurança' ||
    currentUser.role === 'Padrinho' ||
    currentUser.role === 'Dono do Sistema';

  const handleConfirmRevoke = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokeTarget || !revokeReason.trim()) return;
    onRevokeAccount(revokeTarget.id, revokeReason.trim());
    setRevokeTarget(null);
    setRevokeReason('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Painel de Governança e Riscos de Acesso
        </h1>
        <p className="text-sm text-slate-600">
          Monitoramento contínuo de contas individuais terceirizadas, vencimentos, inatividade e contas órfãs.
        </p>
      </div>

      {/* KPIs Executivos */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => setFilter('active')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Acessos Ativos</span>
            <KeyRound className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
            {metrics.activeCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {metrics.jitCount} sessão JIT privilegiada ativa
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter('expiring_15')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Vencendo em 15 / 7 / 1 dias</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2 text-2xl font-semibold text-slate-900 tabular-nums">
            <span>{metrics.exp15Count}</span>
            <span className="text-sm font-normal text-slate-400">/</span>
            <span className="text-amber-700">{metrics.exp7Count}</span>
            <span className="text-sm font-normal text-slate-400">/</span>
            <span className="text-red-700">{metrics.exp1Count}</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            ≤15d · ≤7d · ≤24h (inclui sessões JIT)
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter('inactive_30')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Sem login há 30+ dias</span>
            <UserX className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
            {metrics.inactive30Count}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Candidatas a redução ou revogação
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter('orphan')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Contas Órfãs (Contrato Encerrado)</span>
            <ShieldAlert className="h-4 w-4 text-red-700" />
          </div>
          <div className="mt-2 text-3xl font-semibold text-red-700 tabular-nums">
            {metrics.orphanCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Risco crítico: vínculo encerrado com acesso ativo
          </div>
        </button>
      </div>

      {/* Alerta explícito se houver Contas Órfãs ativas */}
      {metrics.orphanCount > 0 && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs text-red-900">
            <AlertTriangle className="h-4 w-4 text-red-700 shrink-0" />
            <span>
              <strong className="font-semibold">
                {metrics.orphanCount} conta(s) órfã(s) detectada(s):
              </strong>{' '}
              contrato encerrado com acesso ainda ativo. Recomenda-se revogação imediata pela Segurança ou Padrinho.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFilter('orphan')}
            className="text-xs font-semibold text-red-800 underline underline-offset-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            Filtrar contas órfãs
          </button>
        </div>
      )}

      {/* Filtros e Busca */}
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="p-4 border-b border-slate-200 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="tablist"
            aria-label="Filtros de Contas"
          >
            {(
              [
                { id: 'all', label: `Todas (${accounts.length})` },
                { id: 'active', label: `Ativas (${metrics.activeCount})` },
                { id: 'expiring_15', label: `≤15d (${metrics.exp15Count})` },
                { id: 'expiring_7', label: `≤7d (${metrics.exp7Count})` },
                { id: 'expiring_1', label: `≤1d (${metrics.exp1Count})` },
                { id: 'inactive_30', label: `Sem login 30d (${metrics.inactive30Count})` },
                { id: 'orphan', label: `Órfãs (${metrics.orphanCount})` },
                { id: 'jit', label: `JIT (${metrics.jitCount})` },
              ] as { id: DashboardFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full xl:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar terceiro, empresa ou sistema..."
              className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-sky-800 focus:outline-none"
            />
          </div>
        </div>

        {/* Tabela Mestra de Contas */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-3 px-4 whitespace-nowrap">Conta Individual</th>
                <th className="py-3 px-4 whitespace-nowrap">Empresa</th>
                <th className="py-3 px-4 whitespace-nowrap">Sistema e Perfil RBAC</th>
                <th className="py-3 px-4 whitespace-nowrap">Padrinho</th>
                <th className="py-3 px-4 whitespace-nowrap">Contrato</th>
                <th className="py-3 px-4 whitespace-nowrap">Último Login</th>
                <th className="py-3 px-4 whitespace-nowrap">Vencimento</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 px-4 text-center text-slate-500">
                    Nenhuma conta encontrada para o filtro selecionado.
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc) => {
                  const hoursLeft = diffHours(simulatedNowIso, acc.expiresAt);
                  const daysLeft = diffDays(simulatedNowIso, acc.expiresAt);
                  const inactiveDays = Math.floor(
                    diffDays(acc.lastLoginAt, simulatedNowIso)
                  );
                  const isOrphan =
                    acc.status === 'Ativo' && acc.contractStatus === 'Encerrado';
                  const isInactive30 = acc.status === 'Ativo' && inactiveDays >= 30;
                  const isExpiringSoon = acc.status === 'Ativo' && daysLeft <= 7;

                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 align-top">
                        <div className="font-medium text-slate-900">
                          {acc.holderName}
                        </div>
                        <div className="mt-0.5 font-mono text-slate-500">
                          {acc.holderEmail}
                        </div>
                        <div className="mt-0.5 font-mono text-slate-400">
                          {acc.id} · CPF {acc.holderCpfMasked}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top text-slate-700 whitespace-nowrap">
                        {acc.company}
                      </td>

                      <td className="py-3 px-4 align-top">
                        <div className="font-medium text-slate-900">{acc.system}</div>
                        <div className="mt-0.5 text-slate-600">{acc.rbacProfile}</div>
                        {acc.isPrivileged && (
                          <div className="mt-0.5 font-medium text-amber-800">
                            Privilegiado · Sessão JIT
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 align-top text-slate-700 whitespace-nowrap">
                        {acc.sponsorName}
                      </td>

                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        {acc.contractStatus === 'Encerrado' ? (
                          <div>
                            <div className="font-semibold text-red-700">
                              Encerrado
                            </div>
                            {acc.contractEndedAt && (
                              <div className="font-mono text-slate-500 tabular-nums">
                                em {formatDateBr(acc.contractEndedAt)}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-700">Vigente</span>
                        )}
                      </td>

                      <td className="py-3 px-4 align-top whitespace-nowrap tabular-nums">
                        <div
                          className={
                            isInactive30 ? 'font-semibold text-amber-700' : 'text-slate-700'
                          }
                        >
                          {inactiveDays === 0 ? 'Hoje' : `Há ${inactiveDays} dias`}
                        </div>
                        <div className="font-mono text-slate-400">
                          {formatDateBr(acc.lastLoginAt)}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top whitespace-nowrap tabular-nums">
                        {acc.status === 'Ativo' ? (
                          <div>
                            <div
                              className={
                                hoursLeft <= 24
                                  ? 'font-semibold text-red-700'
                                  : isExpiringSoon
                                  ? 'font-semibold text-amber-700'
                                  : 'text-slate-700'
                              }
                            >
                              {formatRemainingAccess(
                                acc.expiresAt,
                                simulatedNowIso,
                                acc.isJit
                              )}
                            </div>
                            <div className="font-mono text-slate-400">
                              {formatDateTimeBr(acc.expiresAt)}
                            </div>
                          </div>
                        ) : (
                          <span className="font-mono text-slate-400">
                            {formatDateTimeBr(acc.expiresAt)}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        {acc.status === 'Ativo' ? (
                          <div className="space-y-0.5">
                            <div className="font-semibold text-emerald-700">Ativo</div>
                            {isOrphan && (
                              <div className="font-semibold text-red-700">
                                Conta Órfã
                              </div>
                            )}
                          </div>
                        ) : acc.status === 'Expirado' ? (
                          <span className="font-semibold text-slate-600">Expirado</span>
                        ) : (
                          <div>
                            <span className="font-semibold text-red-700">Revogado</span>
                            {acc.revokedReason && (
                              <div className="max-w-[180px] truncate text-slate-500" title={acc.revokedReason}>
                                {acc.revokedReason}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                        {acc.status === 'Ativo' && canRevokeDirectly ? (
                          <button
                            type="button"
                            onClick={() => {
                              setRevokeTarget(acc);
                              setRevokeReason(
                                isOrphan
                                  ? 'Revogação imediata de conta órfã (contrato encerrado).'
                                  : isInactive30
                                  ? 'Revogação preventiva por inatividade superior a 30 dias.'
                                  : ''
                              );
                            }}
                            className="rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Revogar
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Revogação Imediata */}
      {revokeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="revoke-dialog-title"
        >
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-6">
            <h2 id="revoke-dialog-title" className="text-base font-semibold text-slate-900">
              Revogar Acesso de Terceiro
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {revokeTarget.holderName} ({revokeTarget.company}) · {revokeTarget.system}
            </p>

            <form onSubmit={handleConfirmRevoke} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="revoke-reason"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Justificativa obrigatória (será gravada no log SHA-256)
                </label>
                <textarea
                  id="revoke-reason"
                  required
                  rows={3}
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  placeholder="Descreva o motivo da revogação..."
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-800 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRevokeTarget(null);
                    setRevokeReason('');
                  }}
                  className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-red-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-800 cursor-pointer"
                >
                  Confirmar Revogação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
