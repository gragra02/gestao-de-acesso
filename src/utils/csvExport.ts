import { AccessAccount, RecertificationItem } from '../types/iam';

function escapeCsvCell(value: string | number | undefined | null): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (str.includes('"') || str.includes(';') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRecertificationCsv(
  items: RecertificationItem[],
  accounts: AccessAccount[],
  simulatedNowIso: string
): void {
  const headers = [
    'ID Recertificação',
    'Campanha',
    'ID Conta',
    'Titular (Terceiro)',
    'E-mail Individual',
    'Empresa Terceirizada',
    'Sistema Controlado',
    'Perfil RBAC',
    'Acesso Privilegiado',
    'Padrinho Responsável',
    'Início da Campanha',
    'Prazo SLA (Dias)',
    'Decisão',
    'Perfil Reduzido',
    'Novo Prazo (Dias)',
    'Justificativa',
    'Data da Decisão',
    'Decidido Por',
    'Status Atual da Conta',
  ];

  const rows = items.map((item) => {
    const account = accounts.find((acc) => acc.id === item.accountId);
    return [
      item.id,
      item.campaignName,
      item.accountId,
      item.holderName,
      item.holderEmail,
      item.company,
      item.system,
      item.rbacProfile,
      item.isPrivileged ? 'Sim' : 'Não',
      item.sponsorName,
      item.campaignStartedAt.slice(0, 10),
      item.deadlineDays,
      item.decision,
      item.reducedToProfile ?? '',
      item.reducedDurationDays ?? '',
      item.justification ?? '',
      item.decidedAt ? item.decidedAt.slice(0, 16).replace('T', ' ') : '',
      item.decidedBy ?? '',
      account ? account.status : 'Desconhecido',
    ]
      .map(escapeCsvCell)
      .join(';');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(';'), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = simulatedNowIso.slice(0, 10);
  link.href = url;
  link.setAttribute('download', `recertificacao_hospital_vida_nova_${dateStamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
