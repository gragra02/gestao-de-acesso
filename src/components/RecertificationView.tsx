import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  ShieldX,
} from 'lucide-react';
import { RBAC_PROFILES } from '../data/initialData';
import {
  AccessAccount,
  DemoUser,
  RecertificationDecision,
  RecertificationItem,
} from '../types/iam';
import { exportRecertificationCsv } from '../utils/csvExport';
import { diffDays, formatDateBr, formatDateTimeBr } from '../utils/dateFormat';

interface RecertificationViewProps {
  items: RecertificationItem[];
  accounts: AccessAccount[];
  simulatedNowIso: string;
  currentUser: DemoUser;
  onDecideRecertification: (payload: {
    itemId: string;
    decision: 'Manter' | 'Reduzir' | 'Revogar';
    justification: string;
    reducedToProfile?: string;
    reducedDurationDays?: number;
  }) => void;
}

export const RecertificationView: React.FC<RecertificationViewProps> = ({
  items,
  accounts,
  simulatedNowIso,
  currentUser,
  onDecideRecertification,
}) => {
  const [scopeFilter, setScopeFilter] = useState<'mine' | 'all'>(
    currentUser.role === 'Padrinho' ? 'mine' : 'all'
  );
  const [activeDecisionModal, setActiveDecisionModal] = useState<{
    item: RecertificationItem;
    decision: 'Manter' | 'Reduzir' | 'Revogar';
  } | null>(null);
  const [justification, setJustification] = useState('');
  const [reducedProfile, setReducedProfile] = useState('');
  const [reducedDays, setReducedDays] = useState(15);
  const [modalError, setModalError] = useState<string | null>(null);

  const visibleItems = useMemo(() => {
    if (currentUser.role === 'Padrinho' && scopeFilter === 'mine') {
      return items.filter((item) => item.sponsorEmail === currentUser.email);
    }
    return items;
  }, [items, currentUser, scopeFilter]);

  const openModal = (
    item: RecertificationItem,
    decision: 'Manter' | 'Reduzir' | 'Revogar'
  ) => {
    const profileObj = RBAC_PROFILES.find((p) => p.name === item.rbacProfile);
    const fallbackReduced =
      profileObj?.reducedProfileName ??
      RBAC_PROFILES.find(
        (p) => p.system === item.system && p.name !== item.rbacProfile
      )?.name ??
      item.rbacProfile;

    setReducedProfile(fallbackReduced);
    setReducedDays(15);
    setJustification('');
    setModalError(null);
    setActiveDecisionModal({ item, decision });
  };

  const handleConfirmDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDecisionModal) return;
    if (justification.trim().length < 5) {
      setModalError('Informe uma justificativa clara para registrar na auditoria.');
      return;
    }

    onDecideRecertification({
      itemId: activeDecisionModal.item.id,
      decision: activeDecisionModal.decision,
      justification: justification.trim(),
      reducedToProfile:
        activeDecisionModal.decision === 'Reduzir' ? reducedProfile : undefined,
      reducedDurationDays:
        activeDecisionModal.decision === 'Reduzir' ? reducedDays : undefined,
    });
    setActiveDecisionModal(null);
  };

  const pendingCount = visibleItems.filter((i) => i.decision === 'Pendente').length;
  const autoRevokedCount = visibleItems.filter(
    (i) => i.decision === 'Revogado Automaticamente'
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Campanha de Recertificação de Acessos
          </h1>
          <p className="text-sm text-slate-600">
            Ciclo Q4/2026 · SLA de 7 dias para decisão do Padrinho. Ausência de resposta acarreta revogação automática no 8º dia (Deny by Default).
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            exportRecertificationCsv(items, accounts, simulatedNowIso)
          }
          className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          Exportar CSV (Evidência)
        </button>
      </div>

      {/* Resumo da campanha + filtro de visão */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6 text-xs">
          <div>
            <span className="text-slate-500">Itens exibidos:</span>{' '}
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {visibleItems.length}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Pendentes de decisão:</span>{' '}
            <span className="font-mono font-semibold text-amber-700 tabular-nums">
              {pendingCount}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Revogados (Deny by Default):</span>{' '}
            <span className="font-mono font-semibold text-red-700 tabular-nums">
              {autoRevokedCount}
            </span>
          </div>
        </div>

        {currentUser.role === 'Padrinho' && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setScopeFilter('mine')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                scopeFilter === 'mine'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sob minha responsabilidade
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                scopeFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Toda a campanha
            </button>
          </div>
        )}
      </div>

      {/* Alerta didático sobre 8º dia */}
      {autoRevokedCount > 0 && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-center gap-2.5 text-xs text-red-900"
        >
          <ShieldX className="h-4 w-4 text-red-700 shrink-0" />
          <span>
            <strong className="font-semibold">Política Deny by Default acionada:</strong>{' '}
            {autoRevokedCount} acesso(s) sem resposta até o 7º dia foram revogados automaticamente no 8º dia e registrados no log de auditoria.
          </span>
        </div>
      )}

      {/* Tabela de Recertificação */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <th className="py-3 px-4 whitespace-nowrap">Terceiro e Empresa</th>
              <th className="py-3 px-4 whitespace-nowrap">Sistema e Perfil Atual</th>
              <th className="py-3 px-4 whitespace-nowrap">Padrinho</th>
              <th className="py-3 px-4 whitespace-nowrap">Prazo (7 dias)</th>
              <th className="py-3 px-4 whitespace-nowrap">Decisão</th>
              <th className="py-3 px-4 whitespace-nowrap">Justificativa</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Ações do Padrinho</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {visibleItems.map((item) => {
              const elapsedDays =
                Math.floor(diffDays(item.campaignStartedAt, simulatedNowIso)) + 1;
              const isPadrinhoOwner =
                currentUser.role === 'Padrinho' &&
                currentUser.email === item.sponsorEmail;
              const isDay7Warning =
                item.decision === 'Pendente' && elapsedDays >= 7;

              const decisionColorMap: Record<RecertificationDecision, string> = {
                Pendente: 'text-amber-700 font-semibold',
                Manter: 'text-emerald-700 font-semibold',
                Reduzir: 'text-sky-800 font-semibold',
                Revogar: 'text-red-700 font-semibold',
                'Revogado Automaticamente': 'text-red-700 font-semibold',
              };

              return (
                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 align-top">
                    <div className="font-medium text-slate-900">
                      {item.holderName}
                    </div>
                    <div className="text-slate-500">{item.company}</div>
                    <div className="font-mono text-slate-400">
                      {item.accountId} · {item.holderEmail}
                    </div>
                  </td>

                  <td className="py-3 px-4 align-top">
                    <div className="font-medium text-slate-900">{item.system}</div>
                    <div className="text-slate-600">{item.rbacProfile}</div>
                    {item.reducedToProfile && (
                      <div className="mt-0.5 text-sky-800 font-medium">
                        Reduzido para: {item.reducedToProfile} ({item.reducedDurationDays}d)
                      </div>
                    )}
                  </td>

                  <td className="py-3 px-4 align-top text-slate-700 whitespace-nowrap">
                    {item.sponsorName}
                  </td>

                  <td className="py-3 px-4 align-top whitespace-nowrap tabular-nums">
                    {item.decision === 'Pendente' ? (
                      <div>
                        <div
                          className={`inline-flex items-center gap-1 ${
                            isDay7Warning
                              ? 'font-semibold text-red-700'
                              : 'text-slate-700'
                          }`}
                        >
                          {isDay7Warning ? (
                            <AlertTriangle className="h-3.5 w-3.5 text-red-700" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                          )}
                          Dia {elapsedDays} de {item.deadlineDays}
                        </div>
                        <div className="font-mono text-slate-400">
                          Início: {formatDateBr(item.campaignStartedAt)}
                        </div>
                      </div>
                    ) : (
                      <span className="font-mono text-slate-500">
                        {item.decidedAt ? formatDateTimeBr(item.decidedAt) : '—'}
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-4 align-top whitespace-nowrap">
                    <span className={decisionColorMap[item.decision]}>
                      {item.decision}
                    </span>
                  </td>

                  <td className="py-3 px-4 align-top max-w-xs">
                    {item.justification ? (
                      <p className="text-slate-700">{item.justification}</p>
                    ) : (
                      <span className="text-slate-400">Aguardando parecer</span>
                    )}
                  </td>

                  <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                    {item.decision === 'Pendente' ? (
                      isPadrinhoOwner ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openModal(item, 'Manter')}
                            className="rounded-md border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                          >
                            Manter
                          </button>
                          <button
                            type="button"
                            onClick={() => openModal(item, 'Reduzir')}
                            className="rounded-md border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-medium text-sky-900 hover:bg-sky-50 cursor-pointer"
                          >
                            Reduzir
                          </button>
                          <button
                            type="button"
                            onClick={() => openModal(item, 'Revogar')}
                            className="rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            Revogar
                          </button>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Lock className="h-3 w-3" />
                          Padrinho: {item.sponsorName.split(' ').slice(0, 2).join(' ')}
                        </span>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <CheckCircle2 className="h-3.5 w-3.5 text-slate-400" />
                        Concluído
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal de Decisão de Recertificação */}
      {activeDecisionModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="recert-dialog-title"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-lg p-6">
            <h2
              id="recert-dialog-title"
              className="text-base font-semibold text-slate-900"
            >
              Recertificação: {activeDecisionModal.decision} Acesso
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {activeDecisionModal.item.holderName} ·{' '}
              {activeDecisionModal.item.system} ({activeDecisionModal.item.rbacProfile})
            </p>

            <form onSubmit={handleConfirmDecision} className="mt-4 space-y-4">
              {activeDecisionModal.decision === 'Reduzir' && (
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-3">
                  <div>
                    <label
                      htmlFor="reduce-profile"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Novo perfil RBAC (menor privilégio)
                    </label>
                    <select
                      id="reduce-profile"
                      value={reducedProfile}
                      onChange={(e) => setReducedProfile(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-800 focus:outline-none"
                    >
                      {RBAC_PROFILES.filter(
                        (p) => p.system === activeDecisionModal.item.system
                      ).map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="reduce-days"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Novo prazo máximo a partir de hoje (dias)
                    </label>
                    <input
                      id="reduce-days"
                      type="number"
                      min={1}
                      max={60}
                      value={reducedDays}
                      onChange={(e) => setReducedDays(Number(e.target.value))}
                      className="w-28 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="recert-justification"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Justificativa obrigatória do Padrinho
                </label>
                <textarea
                  id="recert-justification"
                  required
                  rows={3}
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  placeholder="Informe a necessidade contratual ou motivo da redução/revogação..."
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-800 focus:outline-none"
                />
                {modalError && (
                  <p className="mt-1 text-xs text-red-700">{modalError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveDecisionModal(null)}
                  className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`rounded-md px-3.5 py-2 text-xs font-medium text-white cursor-pointer ${
                    activeDecisionModal.decision === 'Revogar'
                      ? 'bg-red-700 hover:bg-red-800'
                      : 'bg-slate-900 hover:bg-slate-800'
                  }`}
                >
                  Confirmar {activeDecisionModal.decision}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
