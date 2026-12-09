import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import {
  COMPANIES,
  DEMO_USERS,
  RBAC_PROFILES,
  SYSTEM_OWNERS,
} from '../data/initialData';
import {
  CompanyName,
  DemoUser,
  SystemName,
} from '../types/iam';

interface RequestAccessViewProps {
  currentUser: DemoUser;
  onSubmitRequest: (payload: {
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
  }) => void;
  onGoToApprovals: () => void;
}

const SHARED_ACCOUNT_PATTERNS = [
  'suporte@',
  'admin@',
  'equipe@',
  'shared@',
  'grupo@',
  'plantao@',
  'ti@',
  'manutencao@',
  'geral@',
];

export const RequestAccessView: React.FC<RequestAccessViewProps> = ({
  currentUser,
  onSubmitRequest,
  onGoToApprovals,
}) => {
  const sponsors = DEMO_USERS.filter((u) => u.role === 'Padrinho');

  const [requesterName, setRequesterName] = useState(
    currentUser.role === 'Terceiro' ? currentUser.name : 'Carlos Eduardo Mendes'
  );
  const [requesterEmail, setRequesterEmail] = useState(
    currentUser.role === 'Terceiro'
      ? currentUser.email
      : 'carlos.mendes@techassist.com.br'
  );
  const [company, setCompany] = useState<CompanyName>('TechAssist Ltda.');
  const [selectedSystem, setSelectedSystem] = useState<SystemName>('Prontuário Eletrônico');
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    'rbac-prontuario-leitura'
  );
  const [durationDays, setDurationDays] = useState<number>(30);
  const [jitHours, setJitHours] = useState<number>(4);
  const [sponsorEmail, setSponsorEmail] = useState<string>(sponsors[0].email);
  const [justification, setJustification] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<boolean>(false);

  const systemProfiles = useMemo(
    () => RBAC_PROFILES.filter((p) => p.system === selectedSystem),
    [selectedSystem]
  );

  const selectedProfile = useMemo(
    () =>
      systemProfiles.find((p) => p.id === selectedProfileId) ?? systemProfiles[0],
    [systemProfiles, selectedProfileId]
  );

  const handleSystemChange = (sys: SystemName) => {
    setSelectedSystem(sys);
    const first = RBAC_PROFILES.find((p) => p.system === sys);
    if (first) {
      setSelectedProfileId(first.id);
      if (durationDays > first.maxDays) {
        setDurationDays(first.maxDays);
      }
    }
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittedId(false);

    const normalizedEmail = requesterEmail.trim().toLowerCase();
    if (!normalizedEmail.includes('@')) {
      setError('Informe um e-mail corporativo individual válido.');
      return;
    }

    if (
      SHARED_ACCOUNT_PATTERNS.some((prefix) => normalizedEmail.startsWith(prefix)) ||
      requesterName.trim().split(/\s+/).length < 2
    ) {
      setError(
        'Política de Contas Individuais: contas compartilhadas ou genéricas (ex.: suporte@, equipe@) são proibidas. Informe nome completo e e-mail nominal individual.'
      );
      return;
    }

    if (!selectedProfile.isPrivileged) {
      if (durationDays < 1 || durationDays > 90) {
        setError('O prazo máximo para acessos padrão é de 90 dias.');
        return;
      }
    } else {
      if (jitHours < 1 || jitHours > (selectedProfile.jitMaxHours ?? 8)) {
        setError(
          `Acessos privilegiados (JIT) são estritamente temporários (1 a ${
            selectedProfile.jitMaxHours ?? 8
          } horas).`
        );
        return;
      }
    }

    if (justification.trim().length < 15) {
      setError(
        'Informe uma justificativa técnica detalhada (mínimo 15 caracteres), indicando chamado ou escopo contratual.'
      );
      return;
    }

    const sponsor = sponsors.find((s) => s.email === sponsorEmail) ?? sponsors[0];
    const owner = SYSTEM_OWNERS[selectedSystem];

    onSubmitRequest({
      requesterName: requesterName.trim(),
      requesterEmail: normalizedEmail,
      company,
      system: selectedSystem,
      rbacProfile: selectedProfile.name,
      isPrivileged: selectedProfile.isPrivileged,
      isJit: selectedProfile.isPrivileged,
      durationDays: selectedProfile.isPrivileged ? 1 : durationDays,
      durationHours: selectedProfile.isPrivileged ? jitHours : undefined,
      justification: justification.trim(),
      sponsorName: sponsor.name,
      sponsorEmail: sponsor.email,
      systemOwnerName: owner.name,
    });

    setJustification('');
    setSubmittedId(true);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Solicitação de Acesso de Terceiro
        </h1>
        <p className="text-sm text-slate-600">
          Contas são estritamente individuais. Acessos padrão têm limite de 90 dias; administração de servidores opera via JIT por poucas horas.
        </p>
      </div>

      {currentUser.role !== 'Terceiro' && (
        <div className="bg-slate-100 border border-slate-200 rounded-lg px-4 py-3 text-xs text-slate-700">
          Você está autenticado como <strong className="font-semibold">{currentUser.role}</strong>. O formulário permanece habilitado para demonstração acadêmica em nome de um terceiro.
        </div>
      )}

      {submittedId && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>
              Solicitação registrada com sucesso e enviada para a Etapa 1 (Aprovação do Padrinho). Evento gravado no log SHA-256.
            </span>
          </div>
          <button
            type="button"
            onClick={onGoToApprovals}
            className="text-xs font-semibold text-emerald-900 underline underline-offset-2 cursor-pointer whitespace-nowrap"
          >
            Ir para fila de Aprovações
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-2.5 text-xs text-red-900"
        >
          <AlertCircle className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-6"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="req-name"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Nome completo do terceiro (Conta Individual)
            </label>
            <input
              id="req-name"
              type="text"
              required
              value={requesterName}
              onChange={(e) => setRequesterName(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-800 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="req-email"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              E-mail corporativo individual
            </label>
            <input
              id="req-email"
              type="email"
              required
              value={requesterEmail}
              onChange={(e) => setRequesterEmail(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-800 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="req-company"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Empresa Terceirizada
            </label>
            <select
              id="req-company"
              value={company}
              onChange={(e) => setCompany(e.target.value as CompanyName)}
              className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-800 focus:outline-none"
            >
              {COMPANIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} — {c.scope}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="req-sponsor"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Padrinho (Sponsor Interno do Hospital)
            </label>
            <select
              id="req-sponsor"
              value={sponsorEmail}
              onChange={(e) => setSponsorEmail(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-800 focus:outline-none"
            >
              {sponsors.map((s) => (
                <option key={s.id} value={s.email}>
                  {s.name} ({s.departmentOrCompany})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="req-system"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Sistema Controlado
            </label>
            <select
              id="req-system"
              value={selectedSystem}
              onChange={(e) => handleSystemChange(e.target.value as SystemName)}
              className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-800 focus:outline-none"
            >
              <option value="Prontuário Eletrônico">Prontuário Eletrônico</option>
              <option value="Sistema de Equipamentos Médicos">
                Sistema de Equipamentos Médicos
              </option>
              <option value="VPN/Rede">VPN/Rede</option>
              <option value="Servidores (administração)">
                Servidores (administração)
              </option>
            </select>
            <p className="mt-1.5 text-xs text-slate-500">
              Dono do Sistema: {SYSTEM_OWNERS[selectedSystem].name}
            </p>
          </div>

          <div>
            <label
              htmlFor="req-rbac"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Perfil RBAC (Princípio do Menor Privilégio)
            </label>
            <select
              id="req-rbac"
              value={selectedProfile.id}
              onChange={(e) => setSelectedProfileId(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-800 focus:outline-none"
            >
              {systemProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-500">
              {selectedProfile.description}
            </p>
          </div>
        </div>

        {/* Regra Temporal: 90 dias vs JIT poucas horas */}
        <div className="border-t border-slate-100 pt-5">
          {selectedProfile.isPrivileged ? (
            <div className="bg-amber-50 border border-amber-200 rounded-md p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-amber-900">
                <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold">
                    Acesso Privilegiado Just-in-Time (JIT):
                  </strong>{' '}
                  concedido apenas por poucas horas (máx. {selectedProfile.jitMaxHours ?? 8}h) e exige aprovação obrigatória da{' '}
                  <strong className="font-semibold">Segurança</strong> após Padrinho e Dono do Sistema.
                </div>
              </div>

              <div className="max-w-xs">
                <label
                  htmlFor="req-jit-hours"
                  className="block text-xs font-medium text-amber-950 mb-1.5"
                >
                  Duração da sessão JIT (horas)
                </label>
                <select
                  id="req-jit-hours"
                  value={jitHours}
                  onChange={(e) => setJitHours(Number(e.target.value))}
                  className="w-full rounded-md border border-amber-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-amber-700 focus:outline-none"
                >
                  <option value={2}>2 horas</option>
                  <option value={4}>4 horas</option>
                  <option value={6}>6 horas</option>
                  <option value={8}>8 horas (máximo JIT)</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-center">
              <div>
                <label
                  htmlFor="req-days"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Prazo solicitado (máximo 90 dias)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="req-days"
                    type="number"
                    min={1}
                    max={90}
                    required
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value))}
                    className="w-28 rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-sky-800 focus:outline-none"
                  />
                  <span className="text-xs text-slate-500">dias corridos</span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                <span>
                  Fluxo de aprovação: Padrinho → Dono do Sistema.
                </span>
              </div>
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="req-justification"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Justificativa de negócio e número do chamado/contrato
          </label>
          <textarea
            id="req-justification"
            rows={3}
            required
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            placeholder="Ex.: Suporte técnico contratual ao módulo de faturamento hospitalar conforme chamado #CHG-1094..."
            className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-800 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end border-t border-slate-100 pt-5">
          <button
            type="submit"
            className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            Enviar Solicitação para Aprovação
          </button>
        </div>
      </form>
    </div>
  );
};
