import React, { useState } from 'react';
import { CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { AuditLogEntry, IntegrityCheckResult } from '../types/iam';
import { verifyAuditChainIntegrity } from '../utils/crypto';
import { formatDateTimeBr } from '../utils/dateFormat';

interface AuditLogViewProps {
  entries: AuditLogEntry[];
}

export const AuditLogView: React.FC<AuditLogViewProps> = ({ entries }) => {
  const [verification, setVerification] = useState<IntegrityCheckResult | null>(
    null
  );
  const [verifying, setVerifying] = useState(false);

  const handleVerifyIntegrity = async () => {
    setVerifying(true);
    const result = await verifyAuditChainIntegrity(entries);
    setVerification(result);
    setVerifying(false);
  };

  const orderedEntries = [...entries].reverse();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Log de Auditoria Imutável (Somente Leitura)
          </h1>
          <p className="text-sm text-slate-600">
            Trilha encadeada por hash SHA-256 registrando quem, o quê, quando, justificativa e decisão.
          </p>
        </div>

        <button
          type="button"
          onClick={handleVerifyIntegrity}
          disabled={verifying}
          className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ShieldCheck className="h-4 w-4" />
          {verifying ? 'Verificando cadeia...' : 'Verificar integridade'}
        </button>
      </div>

      {verification && (
        <div
          role="status"
          className={`rounded-lg border p-4 flex items-start gap-3 text-xs ${
            verification.valid
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-red-200 bg-red-50 text-red-950'
          }`}
        >
          {verification.valid ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <div className="font-semibold">
              {verification.valid
                ? `Integridade criptográfica verificada: ${verification.checkedCount} registro(s) íntegro(s) desde o bloco gênese.`
                : `Violação de integridade detectada no registro #${verification.brokenSeq}`}
            </div>
            {verification.reason ? (
              <div>{verification.reason}</div>
            ) : (
              <div className="font-mono text-emerald-900">
                Todos os hashes SHA-256 e ponteiros prevHash conferem matematicamente (Web Crypto API).
              </div>
            )}
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <th className="py-3 px-4 whitespace-nowrap">#</th>
              <th className="py-3 px-4 whitespace-nowrap">Quando</th>
              <th className="py-3 px-4 whitespace-nowrap">Quem (Ator e Perfil)</th>
              <th className="py-3 px-4 whitespace-nowrap">O quê (Ação e Alvo)</th>
              <th className="py-3 px-4 whitespace-nowrap">Decisão</th>
              <th className="py-3 px-4 whitespace-nowrap">Justificativa</th>
              <th className="py-3 px-4 whitespace-nowrap">Cadeia SHA-256</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {orderedEntries.map((entry) => (
              <tr key={entry.seq} className="hover:bg-slate-50/80 transition-colors">
                <td className="py-3 px-4 align-top font-mono font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                  #{entry.seq}
                </td>

                <td className="py-3 px-4 align-top font-mono text-slate-600 tabular-nums whitespace-nowrap">
                  {formatDateTimeBr(entry.timestamp)}
                </td>

                <td className="py-3 px-4 align-top whitespace-nowrap">
                  <div className="font-medium text-slate-900">
                    {entry.actorName}
                  </div>
                  <div className="text-slate-500">{entry.actorRole}</div>
                </td>

                <td className="py-3 px-4 align-top">
                  <div className="font-medium text-slate-900">{entry.action}</div>
                  <div className="text-slate-500">{entry.target}</div>
                </td>

                <td className="py-3 px-4 align-top whitespace-nowrap">
                  <span
                    className={`font-semibold ${
                      entry.decision.includes('Revog') ||
                      entry.decision.includes('Rejeit')
                        ? 'text-red-700'
                        : entry.decision.includes('Expir')
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {entry.decision}
                  </span>
                </td>

                <td className="py-3 px-4 align-top max-w-xs text-slate-700">
                  {entry.justification}
                </td>

                <td className="py-3 px-4 align-top font-mono text-[11px] text-slate-500 whitespace-nowrap">
                  <div>
                    <span className="text-slate-400">prev:</span>{' '}
                    <span title={entry.prevHash}>
                      {entry.prevHash.slice(0, 12)}…
                    </span>
                  </div>
                  <div className="text-slate-800">
                    <span className="text-slate-400">hash:</span>{' '}
                    <span title={entry.hash}>{entry.hash.slice(0, 16)}…</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
