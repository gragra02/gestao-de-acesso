import React, { useState } from 'react';
import { Check, ChevronRight, Lock, ShieldAlert, X } from 'lucide-react';
import { AccessRequest, DemoUser } from '../types/iam';
import { formatDateTimeBr } from '../utils/dateFormat';

interface ApprovalsViewProps {
  requests: AccessRequest[];
  currentUser: DemoUser;
  onDecideStage: (
    requestId: string,
    decision: 'Aprovado' | 'Rejeitado',
    justification: string
  ) => void;
}

export const ApprovalsView: React.FC<ApprovalsViewProps> = ({
  requests,
  currentUser,
  onDecideStage,
}) => {
  const [justifications, setJustifications] = useState<Record<string, string>>({});
  const [validationError, setValidationError] = useState<Record<string, string>>({});

  const pendingRequests = requests.filter(
    (r) => r.currentStage !== 'Concluído' && r.currentStage !== 'Rejeitado'
  );
  const completedRequests = requests.filter(
    (r) => r.currentStage === 'Concluído' || r.currentStage === 'Rejeitado'
  );

  const canActOnRequest = (req: AccessRequest): { allowed: boolean; hint: string } => {
    if (req.currentStage === 'Padrinho') {
      if (currentUser.role === 'Padrinho') {
        return { allowed: true, hint: 'Etapa sob sua responsabilidade (Padrinho).' };
      }
      return {
        allowed: false,
        hint: `Aguardando perfil Padrinho (${req.sponsorName}). Use a troca rápida na barra lateral para aprovar.`,
      };
    }

    if (req.currentStage === 'Dono do Sistema') {
      if (currentUser.role === 'Dono do Sistema') {
        return {
          allowed: true,
          hint: 'Etapa sob sua responsabilidade (Dono do Sistema).',
        };
      }
      return {
        allowed: false,
        hint: `Aguardando perfil Dono do Sistema (${req.systemOwnerName}). Use a troca rápida para aprovar.`,
      };
    }

    if (req.currentStage === 'Segurança') {
      if (currentUser.role === 'Segurança') {
        return {
          allowed: true,
          hint: 'Aprovação obrigatória da Segurança para acesso privilegiado.',
        };
      }
      return {
        allowed: false,
        hint: 'Aguardando perfil Segurança (obrigatória para acessos privilegiados).',
      };
    }

    return { allowed: false, hint: '' };
  };

  const handleAction = (reqId: string, decision: 'Aprovado' | 'Rejeitado') => {
    const text = (justifications[reqId] ?? '').trim();
    if (text.length < 5) {
      setValidationError((prev) => ({
        ...prev,
        [reqId]: 'Toda decisão (aprovar ou rejeitar) exige justificativa registrada.',
      }));
      return;
    }
    setValidationError((prev) => {
      const copy = { ...prev };
      delete copy[reqId];
      return copy;
    });
    onDecideStage(reqId, decision, text);
    setJustifications((prev) => {
      const copy = { ...prev };
      delete copy[reqId];
      return copy;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Fluxo de Aprovação em Etapas
        </h1>
        <p className="text-sm text-slate-600">
          Padrinho → Dono do Sistema → Segurança (obrigatória para acessos privilegiados). Todas as decisões exigem justificativa.
        </p>
      </div>

      {/* Fila Pendente */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">
          Solicitações Pendentes ({pendingRequests.length})
        </h2>

        {pendingRequests.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
            Não há solicitações pendentes no fluxo de aprovação.
          </div>
        ) : (
          pendingRequests.map((req) => {
            const stages: ('Padrinho' | 'Dono do Sistema' | 'Segurança')[] =
              req.isPrivileged
                ? ['Padrinho', 'Dono do Sistema', 'Segurança']
                : ['Padrinho', 'Dono do Sistema'];
            const permission = canActOnRequest(req);

            return (
              <div
                key={req.id}
                className="bg-white border border-slate-200 rounded-lg p-6 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                      <span>{req.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateTimeBr(req.createdAt)}</span>
                      {req.isPrivileged && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans font-semibold text-amber-800">
                            Privilegiado JIT ({req.durationHours}h)
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-900">
                      {req.requesterName} — {req.system}
                    </h3>
                    <div className="mt-0.5 text-xs text-slate-600">
                      {req.company} · {req.requesterEmail} · Perfil:{' '}
                      <strong className="font-medium text-slate-800">
                        {req.rbacProfile}
                      </strong>{' '}
                      · Prazo:{' '}
                      <span className="font-mono tabular-nums">
                        {req.isJit ? `${req.durationHours} horas (JIT)` : `${req.durationDays} dias`}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-500">Etapa atual</div>
                    <div className="text-sm font-semibold text-sky-900">
                      {req.currentStage}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5">
                  <span className="font-medium text-slate-900">
                    Justificativa do solicitante:
                  </span>{' '}
                  {req.justification}
                </div>

                {/* Linha do tempo das etapas */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {stages.map((stageName, idx) => {
                    const historyItem = req.stageHistory.find(
                      (h) => h.stage === stageName
                    );
                    const isCurrent = req.currentStage === stageName;

                    return (
                      <React.Fragment key={stageName}>
                        <div
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-md border ${
                            historyItem?.decision === 'Aprovado'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                              : isCurrent
                              ? 'border-sky-300 bg-sky-50 text-sky-950 font-semibold'
                              : 'border-slate-200 bg-white text-slate-500'
                          }`}
                        >
                          {historyItem?.decision === 'Aprovado' && (
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                          )}
                          <span>
                            {idx + 1}. {stageName}
                          </span>
                        </div>
                        {idx < stages.length - 1 && (
                          <ChevronRight className="h-4 w-4 text-slate-300" />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>

                {/* Histórico das etapas anteriores */}
                {req.stageHistory.length > 0 && (
                  <div className="space-y-1.5 border-t border-slate-100 pt-3">
                    {req.stageHistory.map((h, i) => (
                      <div key={i} className="text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">
                          {h.stage} ({h.actorName}):
                        </span>{' '}
                        {h.decision} — “{h.justification}”{' '}
                        <span className="font-mono text-slate-400">
                          ({formatDateTimeBr(h.timestamp)})
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Controles de Decisão */}
                {permission.allowed ? (
                  <div className="border-t border-slate-100 pt-4 space-y-3">
                    {req.isPrivileged && req.currentStage === 'Segurança' && (
                      <div className="flex items-center gap-2 text-xs text-amber-900">
                        <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0" />
                        <span>
                          Revisão final de Segurança obrigatória antes da ativação temporária de {req.durationHours} horas.
                        </span>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor={`just-${req.id}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Justificativa da decisão ({req.currentStage})
                      </label>
                      <textarea
                        id={`just-${req.id}`}
                        rows={2}
                        value={justifications[req.id] ?? ''}
                        onChange={(e) =>
                          setJustifications((prev) => ({
                            ...prev,
                            [req.id]: e.target.value,
                          }))
                        }
                        placeholder="Informe o parecer técnico ou de conformidade..."
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-800 focus:outline-none"
                      />
                      {validationError[req.id] && (
                        <p className="mt-1 text-xs text-red-700">
                          {validationError[req.id]}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleAction(req.id, 'Rejeitado')}
                        className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <X className="h-3.5 w-3.5" />
                        Rejeitar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAction(req.id, 'Aprovado')}
                        className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Aprovar Etapa
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="border-t border-slate-100 pt-3 flex items-center gap-2 text-xs text-slate-500">
                    <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{permission.hint}</span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Histórico Concluído / Rejeitado */}
      {completedRequests.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg">
          <div className="px-4 py-3 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Solicitações Finalizadas ({completedRequests.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-200">
            {completedRequests.map((req) => (
              <div
                key={req.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-4 text-xs"
              >
                <div>
                  <span className="font-mono text-slate-500">{req.id}</span>
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span className="font-medium text-slate-900">
                    {req.requesterName}
                  </span>
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span className="text-slate-600">
                    {req.system} ({req.rbacProfile})
                  </span>
                </div>
                <span
                  className={
                    req.currentStage === 'Concluído'
                      ? 'font-semibold text-emerald-700'
                      : 'font-semibold text-red-700'
                  }
                >
                  {req.currentStage === 'Concluído'
                    ? 'Aprovado e Provisionado'
                    : 'Rejeitado'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
