import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEMO_USERS,
  INITIAL_ACCOUNTS,
  INITIAL_RECERTIFICATION,
  INITIAL_REQUESTS,
  INITIAL_SIMULATED_TIME,
  buildInitialAuditLog,
} from './data/initialData';
import {
  AccessAccount,
  AccessRequest,
  ActiveTab,
  AuditLogEntry,
  CompanyName,
  DemoUser,
  RecertificationItem,
  RoleType,
  SystemName,
} from './types/iam';
import { GENESIS_HASH, createChainedAuditEntry } from './utils/crypto';
import { addTimeToIso, diffDays } from './utils/dateFormat';
import { LoginScreen } from './components/LoginScreen';
import { Sidebar } from './components/Sidebar';
import { TimeSimulationBar } from './components/TimeSimulationBar';
import { DashboardView } from './components/DashboardView';
import { RequestAccessView } from './components/RequestAccessView';
import { ApprovalsView } from './components/ApprovalsView';
import { RecertificationView } from './components/RecertificationView';
import { AuditLogView } from './components/AuditLogView';

const TAB_LABELS: Record<ActiveTab, string> = {
  dashboard: 'Painel de Segurança',
  request: 'Solicitar Acesso',
  approvals: 'Aprovações em Etapas',
  recertification: 'Campanha de Recertificação',
  audit: 'Log de Auditoria SHA-256',
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<DemoUser | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [simulatedNowIso, setSimulatedNowIso] = useState<string>(
    INITIAL_SIMULATED_TIME
  );
  const [accounts, setAccounts] = useState<AccessAccount[]>(INITIAL_ACCOUNTS);
  const [requests, setRequests] = useState<AccessRequest[]>(INITIAL_REQUESTS);
  const [recertItems, setRecertItems] = useState<RecertificationItem[]>(
    INITIAL_RECERTIFICATION
  );
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const auditChainRef = useRef<AuditLogEntry[]>([]);
  const [systemNotice, setSystemNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    buildInitialAuditLog().then((entries) => {
      if (mounted) {
        auditChainRef.current = entries;
        setAuditLog(entries);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const appendAuditEvents = useCallback(
    async (
      events: {
        timestamp: string;
        actorName: string;
        actorRole: RoleType | 'Sistema (Automático)';
        action: string;
        target: string;
        decision: string;
        justification: string;
      }[]
    ) => {
      if (events.length === 0) return;

      const currentChain = [...auditChainRef.current];
      let prevHash =
        currentChain.length > 0
          ? currentChain[currentChain.length - 1].hash
          : GENESIS_HASH;
      let nextSeq = currentChain.length + 1;
      const newEntries: AuditLogEntry[] = [];

      for (const ev of events) {
        const entry = await createChainedAuditEntry({
          seq: nextSeq,
          timestamp: ev.timestamp,
          actorName: ev.actorName,
          actorRole: ev.actorRole,
          action: ev.action,
          target: ev.target,
          decision: ev.decision,
          justification: ev.justification,
          prevHash,
        });
        newEntries.push(entry);
        prevHash = entry.hash;
        nextSeq++;
      }

      const nextChain = [...currentChain, ...newEntries];
      auditChainRef.current = nextChain;
      setAuditLog(nextChain);
    },
    []
  );

  const simulatedDaysOffset = useMemo(
    () => Math.max(0, diffDays(INITIAL_SIMULATED_TIME, simulatedNowIso)),
    [simulatedNowIso]
  );

  const handleAdvanceTime = async (delta: { days?: number; hours?: number }) => {
    const nextIso = addTimeToIso(simulatedNowIso, delta);
    const nextMs = new Date(nextIso).getTime();

    const auditEventsToAdd: {
      timestamp: string;
      actorName: string;
      actorRole: RoleType | 'Sistema (Automático)';
      action: string;
      target: string;
      decision: string;
      justification: string;
    }[] = [];

    const autoRevokedAccountIds = new Set<string>();

    // 1. Verificar recertificação sem resposta no 8º dia (> 7 dias) => Deny by Default
    const updatedRecert = recertItems.map((item) => {
      if (item.decision !== 'Pendente') return item;
      const elapsedDays =
        Math.floor(diffDays(item.campaignStartedAt, nextIso)) + 1;
      if (elapsedDays >= 8) {
        autoRevokedAccountIds.add(item.accountId);
        auditEventsToAdd.push({
          timestamp: nextIso,
          actorName: 'Motor de Recertificação',
          actorRole: 'Sistema (Automático)',
          action: 'Revogação automática (8º dia sem resposta)',
          target: `${item.accountId} · ${item.holderName} (${item.system})`,
          decision: 'Revogado Automaticamente',
          justification:
            'Padrinho não respondeu dentro do prazo de 7 dias — aplicada política Deny by Default no 8º dia.',
        });
        return {
          ...item,
          decision: 'Revogado Automaticamente' as const,
          justification:
            'Sem resposta do Padrinho em 7 dias — revogação automática no 8º dia (Deny by Default).',
          decidedAt: nextIso,
          decidedBy: 'Motor de Recertificação (Deny by Default)',
        };
      }
      return item;
    });

    // 2. Atualizar contas expiradas (incluindo JIT de poucas horas) e revogadas por Deny by Default
    let expiredCount = 0;
    const updatedAccounts = accounts.map((acc) => {
      if (acc.status !== 'Ativo') return acc;

      if (autoRevokedAccountIds.has(acc.id)) {
        return {
          ...acc,
          status: 'Revogado' as const,
          revokedReason: 'Deny by Default (8º dia sem recertificação)',
        };
      }

      if (new Date(acc.expiresAt).getTime() <= nextMs) {
        expiredCount++;
        auditEventsToAdd.push({
          timestamp: nextIso,
          actorName: 'Controle Temporal IAM',
          actorRole: 'Sistema (Automático)',
          action: acc.isJit
            ? 'Expiração automática de sessão JIT'
            : 'Expiração automática de acesso',
          target: `${acc.id} · ${acc.holderName} (${acc.system})`,
          decision: 'Expirado',
          justification: acc.isJit
            ? 'Janela temporária Just-in-Time (poucas horas) encerrada automaticamente.'
            : 'Prazo máximo concedido atingido sem renovação.',
        });
        return {
          ...acc,
          status: 'Expirado' as const,
        };
      }

      return acc;
    });

    setSimulatedNowIso(nextIso);
    setRecertItems(updatedRecert);
    setAccounts(updatedAccounts);
    await appendAuditEvents(auditEventsToAdd);

    if (autoRevokedAccountIds.size > 0 || expiredCount > 0) {
      setSystemNotice(
        `Simulação avançada: ${expiredCount} acesso(s) expirado(s) e ${autoRevokedAccountIds.size} acesso(s) revogado(s) automaticamente (Deny by Default).`
      );
    } else {
      setSystemNotice(null);
    }
  };

  const handleResetSimulation = async () => {
    setSimulatedNowIso(INITIAL_SIMULATED_TIME);
    setAccounts(INITIAL_ACCOUNTS);
    setRequests(INITIAL_REQUESTS);
    setRecertItems(INITIAL_RECERTIFICATION);
    setSystemNotice(null);
    const freshLog = await buildInitialAuditLog();
    auditChainRef.current = freshLog;
    setAuditLog(freshLog);
  };

  const handleRevokeAccount = async (accountId: string, reason: string) => {
    if (!currentUser) return;
    const target = accounts.find((a) => a.id === accountId);
    if (!target) return;

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === accountId
          ? { ...acc, status: 'Revogado', revokedReason: reason }
          : acc
      )
    );

    await appendAuditEvents([
      {
        timestamp: simulatedNowIso,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        action: 'Revogação manual imediata',
        target: `${target.id} · ${target.holderName} (${target.system})`,
        decision: 'Revogado',
        justification: reason,
      },
    ]);
  };

  const handleSubmitRequest = async (payload: {
    requesterName: string;
    requesterEmail: string;
    company: CompanyName;
    system: SystemName;
    rbacProfile: string;
    isPrivileged: boolean;
    isJit: boolean;
    durationDays: number;
    durationHours?: number;
    justification: string;
    sponsorName: string;
    sponsorEmail: string;
    systemOwnerName: string;
  }) => {
    if (!currentUser) return;
    const newId = `REQ-2026-${String(requests.length + 16).padStart(3, '0')}`;
    const newReq: AccessRequest = {
      id: newId,
      requesterName: payload.requesterName,
      requesterEmail: payload.requesterEmail,
      company: payload.company,
      system: payload.system,
      rbacProfile: payload.rbacProfile,
      isPrivileged: payload.isPrivileged,
      isJit: payload.isJit,
      durationDays: payload.durationDays,
      durationHours: payload.durationHours,
      justification: payload.justification,
      sponsorName: payload.sponsorName,
      sponsorEmail: payload.sponsorEmail,
      systemOwnerName: payload.systemOwnerName,
      createdAt: simulatedNowIso,
      currentStage: 'Padrinho',
      stageHistory: [],
    };

    setRequests((prev) => [newReq, ...prev]);

    await appendAuditEvents([
      {
        timestamp: simulatedNowIso,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        action: payload.isJit
          ? 'Solicitação de acesso privilegiado (JIT)'
          : 'Solicitação de acesso padrão',
        target: `${newId} · ${payload.requesterName} (${payload.system})`,
        decision: 'Submetido',
        justification: payload.justification,
      },
    ]);
  };

  const handleDecideStage = async (
    requestId: string,
    decision: 'Aprovado' | 'Rejeitado',
    justification: string
  ) => {
    if (!currentUser) return;
    const req = requests.find((r) => r.id === requestId);
    if (!req) return;
    if (req.currentStage === 'Concluído' || req.currentStage === 'Rejeitado') {
      return;
    }

    const currentStage = req.currentStage;
    let nextStage: AccessRequest['currentStage'] = 'Rejeitado';

    if (decision === 'Aprovado') {
      if (currentStage === 'Padrinho') {
        nextStage = 'Dono do Sistema';
      } else if (currentStage === 'Dono do Sistema') {
        nextStage = req.isPrivileged ? 'Segurança' : 'Concluído';
      } else if (currentStage === 'Segurança') {
        nextStage = 'Concluído';
      }
    }

    const updatedRequest: AccessRequest = {
      ...req,
      currentStage: nextStage,
      stageHistory: [
        ...req.stageHistory,
        {
          stage: currentStage,
          decision,
          actorName: currentUser.name,
          actorEmail: currentUser.email,
          justification,
          timestamp: simulatedNowIso,
        },
      ],
    };

    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? updatedRequest : r))
    );

    const eventsToLog: {
      timestamp: string;
      actorName: string;
      actorRole: RoleType | 'Sistema (Automático)';
      action: string;
      target: string;
      decision: string;
      justification: string;
    }[] = [
      {
        timestamp: simulatedNowIso,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        action: `Decisão na etapa ${currentStage}`,
        target: `${req.id} · ${req.requesterName} (${req.system})`,
        decision,
        justification,
      },
    ];

    if (nextStage === 'Concluído') {
      const newAccId = `ACC-${String(accounts.length + 1).padStart(3, '0')}`;
      const expiresAt = req.isJit
        ? addTimeToIso(simulatedNowIso, { hours: req.durationHours ?? 4 })
        : addTimeToIso(simulatedNowIso, { days: req.durationDays });

      const provisionedAccount: AccessAccount = {
        id: newAccId,
        holderName: req.requesterName,
        holderEmail: req.requesterEmail,
        holderCpfMasked: '***.580.142-**',
        company: req.company,
        system: req.system,
        rbacProfile: req.rbacProfile,
        isPrivileged: req.isPrivileged,
        isJit: req.isJit,
        sponsorName: req.sponsorName,
        sponsorEmail: req.sponsorEmail,
        systemOwnerName: req.systemOwnerName,
        contractStatus: 'Vigente',
        contractEndedAt: null,
        status: 'Ativo',
        grantedAt: simulatedNowIso,
        expiresAt,
        lastLoginAt: simulatedNowIso,
      };

      setAccounts((prev) => [provisionedAccount, ...prev]);

      eventsToLog.push({
        timestamp: simulatedNowIso,
        actorName: 'Provisionamento IAM',
        actorRole: 'Sistema (Automático)',
        action: req.isJit
          ? 'Ativação de conta privilegiada JIT'
          : 'Provisionamento de conta individual',
        target: `${newAccId} · ${req.requesterName} (${req.rbacProfile})`,
        decision: 'Provisionado',
        justification: `Aprovação completa concluída (expira em ${
          req.isJit ? `${req.durationHours}h` : `${req.durationDays} dias`
        }).`,
      });
    }

    await appendAuditEvents(eventsToLog);
  };

  const handleDecideRecertification = async (payload: {
    itemId: string;
    decision: 'Manter' | 'Reduzir' | 'Revogar';
    justification: string;
    reducedToProfile?: string;
    reducedDurationDays?: number;
  }) => {
    if (!currentUser) return;
    const item = recertItems.find((i) => i.id === payload.itemId);
    if (!item) return;

    setRecertItems((prev) =>
      prev.map((i) =>
        i.id === payload.itemId
          ? {
              ...i,
              decision: payload.decision,
              reducedToProfile: payload.reducedToProfile,
              reducedDurationDays: payload.reducedDurationDays,
              justification: payload.justification,
              decidedAt: simulatedNowIso,
              decidedBy: currentUser.name,
            }
          : i
      )
    );

    if (payload.decision === 'Revogar') {
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.id === item.accountId
            ? {
                ...acc,
                status: 'Revogado',
                revokedReason: `Recertificação: ${payload.justification}`,
              }
            : acc
        )
      );
    } else if (payload.decision === 'Reduzir') {
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.id === item.accountId
            ? {
                ...acc,
                rbacProfile: payload.reducedToProfile ?? acc.rbacProfile,
                isPrivileged: false,
                expiresAt: addTimeToIso(simulatedNowIso, {
                  days: payload.reducedDurationDays ?? 15,
                }),
              }
            : acc
        )
      );
    }

    await appendAuditEvents([
      {
        timestamp: simulatedNowIso,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        action: `Recertificação (${payload.decision})`,
        target: `${item.accountId} · ${item.holderName} (${item.system})`,
        decision: payload.decision,
        justification:
          payload.decision === 'Reduzir'
            ? `${payload.justification} [Perfil reduzido para: ${payload.reducedToProfile}; prazo: ${payload.reducedDurationDays} dias]`
            : payload.justification,
      },
    ]);
  };

  if (!currentUser) {
    return (
      <LoginScreen
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setActiveTab('dashboard');
          appendAuditEvents([
            {
              timestamp: simulatedNowIso,
              actorName: user.name,
              actorRole: user.role,
              action: 'Autenticação com senha + MFA TOTP',
              target: user.email,
              decision: 'Autenticado',
              justification: 'Login validado com código TOTP de 6 dígitos.',
            },
          ]);
        }}
      />
    );
  }

  const pendingApprovalsCount = requests.filter(
    (r) => r.currentStage !== 'Concluído' && r.currentStage !== 'Rejeitado'
  ).length;
  const pendingRecertificationCount = recertItems.filter(
    (i) => i.decision === 'Pendente'
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      <Sidebar
        currentUser={currentUser}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        pendingApprovalsCount={pendingApprovalsCount}
        pendingRecertificationCount={pendingRecertificationCount}
        onLogout={() => setCurrentUser(null)}
        onQuickSwitchUser={(user) => setCurrentUser(user)}
        allDemoUsers={DEMO_USERS}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Contract */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-8">
          <div className="text-sm font-medium text-slate-700 truncate">
            <span className="text-slate-400">Hospital Vida Nova</span>
            <span className="mx-2 text-slate-300">/</span>
            <span className="text-slate-900 font-semibold">
              {TAB_LABELS[activeTab]}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0 text-xs text-slate-600">
            <span className="hidden sm:inline whitespace-nowrap">
              Perfil ativo: <strong className="font-semibold text-slate-900">{currentUser.role}</strong>
            </span>
          </div>
        </header>

        <main className="flex-1 p-6 space-y-6 max-w-7xl w-full mx-auto">
          <TimeSimulationBar
            simulatedNowIso={simulatedNowIso}
            simulatedDaysOffset={simulatedDaysOffset}
            onAdvanceTime={handleAdvanceTime}
            onResetSimulation={handleResetSimulation}
          />

          {systemNotice && (
            <div
              role="status"
              className="bg-sky-50 border border-sky-200 rounded-lg px-4 py-2.5 flex items-center justify-between gap-4 text-xs text-sky-950"
            >
              <span>{systemNotice}</span>
              <button
                type="button"
                onClick={() => setSystemNotice(null)}
                className="font-medium text-sky-800 hover:underline cursor-pointer whitespace-nowrap"
              >
                Dispensar
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              accounts={accounts}
              simulatedNowIso={simulatedNowIso}
              currentUser={currentUser}
              onRevokeAccount={handleRevokeAccount}
            />
          )}

          {activeTab === 'request' && (
            <RequestAccessView
              currentUser={currentUser}
              onSubmitRequest={handleSubmitRequest}
              onGoToApprovals={() => setActiveTab('approvals')}
            />
          )}

          {activeTab === 'approvals' && (
            <ApprovalsView
              requests={requests}
              currentUser={currentUser}
              onDecideStage={handleDecideStage}
            />
          )}

          {activeTab === 'recertification' && (
            <RecertificationView
              items={recertItems}
              accounts={accounts}
              simulatedNowIso={simulatedNowIso}
              currentUser={currentUser}
              onDecideRecertification={handleDecideRecertification}
            />
          )}

          {activeTab === 'audit' && <AuditLogView entries={auditLog} />}
        </main>
      </div>
    </div>
  );
}
