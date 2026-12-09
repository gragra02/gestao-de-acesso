import {
  AccessAccount,
  AccessRequest,
  AuditLogEntry,
  CompanyName,
  DemoUser,
  RbacProfile,
  RecertificationItem,
  SystemName,
} from '../types/iam';
import { createChainedAuditEntry, GENESIS_HASH } from '../utils/crypto';

export const INITIAL_SIMULATED_TIME = '2026-12-01T14:00:00.000Z';

export const COMPANIES: { name: CompanyName; scope: string }[] = [
  { name: 'TechAssist Ltda.', scope: 'Infraestrutura, Redes e Servidores' },
  { name: 'MedService Manutenção', scope: 'Engenharia Clínica e Equipamentos Médicos' },
  { name: 'ProntuSoft Sistemas', scope: 'Desenvolvimento e Suporte ao Prontuário' },
];

export const SYSTEM_OWNERS: Record<SystemName, { name: string; email: string }> = {
  'Prontuário Eletrônico': {
    name: 'Dra. Camila Vasconcelos',
    email: 'camila.vasconcelos@vidanova.org.br',
  },
  'Sistema de Equipamentos Médicos': {
    name: 'Eng. Marcelo Tavares',
    email: 'marcelo.tavares@vidanova.org.br',
  },
  'VPN/Rede': {
    name: 'Eng. Marcelo Tavares',
    email: 'marcelo.tavares@vidanova.org.br',
  },
  'Servidores (administração)': {
    name: 'Dra. Camila Vasconcelos',
    email: 'camila.vasconcelos@vidanova.org.br',
  },
};

export const RBAC_PROFILES: RbacProfile[] = [
  {
    id: 'rbac-prontuario-leitura',
    name: 'Leitura Clínica Restrita (Anonimizada)',
    system: 'Prontuário Eletrônico',
    isPrivileged: false,
    maxDays: 90,
    description: 'Consulta de logs de integração e dados clínicos anonimizados sem exportação.',
  },
  {
    id: 'rbac-prontuario-suporte',
    name: 'Suporte Técnico N2 (Leitura de Logs)',
    system: 'Prontuário Eletrônico',
    isPrivileged: false,
    maxDays: 90,
    reducedProfileName: 'Leitura Clínica Restrita (Anonimizada)',
    description: 'Diagnóstico de módulos do prontuário eletrônico sem alteração de registros médicos.',
  },
  {
    id: 'rbac-prontuario-hl7',
    name: 'Analista de Integração HL7',
    system: 'Prontuário Eletrônico',
    isPrivileged: false,
    maxDays: 90,
    reducedProfileName: 'Leitura Clínica Restrita (Anonimizada)',
    description: 'Manutenção de barramentos HL7/FHIR entre laboratórios e prontuário.',
  },
  {
    id: 'rbac-equip-operador',
    name: 'Operador de Telemetria',
    system: 'Sistema de Equipamentos Médicos',
    isPrivileged: false,
    maxDays: 90,
    description: 'Leitura de alertas e status de monitores multiparamétricos e tomógrafos.',
  },
  {
    id: 'rbac-equip-calibracao',
    name: 'Técnico de Calibração Biomédica',
    system: 'Sistema de Equipamentos Médicos',
    isPrivileged: false,
    maxDays: 90,
    reducedProfileName: 'Operador de Telemetria',
    description: 'Ajuste de parâmetros de calibração e atualização de firmware homologado.',
  },
  {
    id: 'rbac-vpn-padrao',
    name: 'Acesso VPN Padrão',
    system: 'VPN/Rede',
    isPrivileged: false,
    maxDays: 90,
    description: 'Túnel VPN segmentado exclusivamente para VLAN de manutenção autorizada.',
  },
  {
    id: 'rbac-vpn-segmentada',
    name: 'Acesso VPN Somente Leitura (Diagnóstico)',
    system: 'VPN/Rede',
    isPrivileged: false,
    maxDays: 60,
    description: 'Acesso remoto restrito a endpoints de monitoramento sem SSH direto.',
  },
  {
    id: 'rbac-servidores-jit',
    name: 'Administrador de Servidores (JIT)',
    system: 'Servidores (administração)',
    isPrivileged: true,
    maxDays: 1,
    jitMaxHours: 8,
    description: 'Acesso privilegiado temporário (Just-in-Time) por poucas horas com aprovação obrigatória da Segurança.',
  },
];

export const DEMO_USERS: DemoUser[] = [
  {
    id: 'usr-terceiro',
    name: 'Carlos Eduardo Mendes',
    email: 'carlos.mendes@techassist.com.br',
    password: 'VidaNova@2026',
    role: 'Terceiro',
    departmentOrCompany: 'TechAssist Ltda.',
    totpSecret: 'VIDANOVA-TERCEIRO-CARLOS-01',
  },
  {
    id: 'usr-padrinho-1',
    name: 'Dr. Roberto Almeida',
    email: 'roberto.almeida@vidanova.org.br',
    password: 'VidaNova@2026',
    role: 'Padrinho',
    departmentOrCompany: 'Coordenação de TI Clínica',
    totpSecret: 'VIDANOVA-PADRINHO-ROBERTO-02',
  },
  {
    id: 'usr-padrinho-2',
    name: 'Dra. Helena Ferreira',
    email: 'helena.ferreira@vidanova.org.br',
    password: 'VidaNova@2026',
    role: 'Padrinho',
    departmentOrCompany: 'Gestão Assistencial e Biomédica',
    totpSecret: 'VIDANOVA-PADRINHO-HELENA-03',
  },
  {
    id: 'usr-dono',
    name: 'Dra. Camila Vasconcelos',
    email: 'camila.vasconcelos@vidanova.org.br',
    password: 'VidaNova@2026',
    role: 'Dono do Sistema',
    departmentOrCompany: 'Diretoria de Sistemas Clínicos',
    totpSecret: 'VIDANOVA-DONO-CAMILA-04',
    ownedSystem: 'Prontuário Eletrônico',
  },
  {
    id: 'usr-seguranca',
    name: 'Renato Magalhães',
    email: 'renato.magalhaes@vidanova.org.br',
    password: 'VidaNova@2026',
    role: 'Segurança',
    departmentOrCompany: 'SIEM & Governança de Acessos (CISO)',
    totpSecret: 'VIDANOVA-SEGURANCA-RENATO-05',
  },
  {
    id: 'usr-auditor',
    name: 'Beatriz Cardoso',
    email: 'beatriz.cardoso@vidanova.org.br',
    password: 'VidaNova@2026',
    role: 'Auditor',
    departmentOrCompany: 'Auditoria Interna e LGPD',
    totpSecret: 'VIDANOVA-AUDITOR-BEATRIZ-06',
  },
];

export const INITIAL_ACCOUNTS: AccessAccount[] = [
  {
    id: 'ACC-001',
    holderName: 'Carlos Eduardo Mendes',
    holderEmail: 'carlos.mendes@techassist.com.br',
    holderCpfMasked: '***.412.890-**',
    company: 'TechAssist Ltda.',
    system: 'VPN/Rede',
    rbacProfile: 'Acesso VPN Padrão',
    isPrivileged: false,
    isJit: false,
    sponsorName: 'Dr. Roberto Almeida',
    sponsorEmail: 'roberto.almeida@vidanova.org.br',
    systemOwnerName: 'Eng. Marcelo Tavares',
    contractStatus: 'Vigente',
    contractEndedAt: null,
    status: 'Ativo',
    grantedAt: '2026-10-18T14:00:00.000Z',
    expiresAt: '2027-01-15T14:00:00.000Z', // +45 dias
    lastLoginAt: '2026-11-29T10:15:00.000Z', // -2 dias
  },
  {
    id: 'ACC-002',
    holderName: 'Mariana Costa Lima',
    holderEmail: 'mariana.lima@prontusoft.com.br',
    holderCpfMasked: '***.738.104-**',
    company: 'ProntuSoft Sistemas',
    system: 'Prontuário Eletrônico',
    rbacProfile: 'Suporte Técnico N2 (Leitura de Logs)',
    isPrivileged: false,
    isJit: false,
    sponsorName: 'Dra. Helena Ferreira',
    sponsorEmail: 'helena.ferreira@vidanova.org.br',
    systemOwnerName: 'Dra. Camila Vasconcelos',
    contractStatus: 'Vigente',
    contractEndedAt: null,
    status: 'Ativo',
    grantedAt: '2026-09-16T14:00:00.000Z',
    expiresAt: '2026-12-15T14:00:00.000Z', // +14 dias (faixa 15 dias)
    lastLoginAt: '2026-11-26T16:40:00.000Z', // -5 dias
  },
  {
    id: 'ACC-003',
    holderName: 'Rafael Oliveira Santos',
    holderEmail: 'rafael.santos@medservice.com.br',
    holderCpfMasked: '***.219.553-**',
    company: 'MedService Manutenção',
    system: 'Sistema de Equipamentos Médicos',
    rbacProfile: 'Técnico de Calibração Biomédica',
    isPrivileged: false,
    isJit: false,
    sponsorName: 'Dr. Roberto Almeida',
    sponsorEmail: 'roberto.almeida@vidanova.org.br',
    systemOwnerName: 'Eng. Marcelo Tavares',
    contractStatus: 'Vigente',
    contractEndedAt: null,
    status: 'Ativo',
    grantedAt: '2026-09-08T14:00:00.000Z',
    expiresAt: '2026-12-07T14:00:00.000Z', // +6 dias (faixa 7 dias)
    lastLoginAt: '2026-10-28T11:20:00.000Z', // -34 dias (sem login há 30+ dias)
  },
  {
    id: 'ACC-004',
    holderName: 'Fernanda Alves Rocha',
    holderEmail: 'fernanda.rocha@techassist.com.br',
    holderCpfMasked: '***.894.312-**',
    company: 'TechAssist Ltda.',
    system: 'Servidores (administração)',
    rbacProfile: 'Administrador de Servidores (JIT)',
    isPrivileged: true,
    isJit: true,
    sponsorName: 'Dr. Roberto Almeida',
    sponsorEmail: 'roberto.almeida@vidanova.org.br',
    systemOwnerName: 'Dra. Camila Vasconcelos',
    contractStatus: 'Vigente',
    contractEndedAt: null,
    status: 'Ativo',
    grantedAt: '2026-12-01T12:00:00.000Z',
    expiresAt: '2026-12-01T18:00:00.000Z', // +4 horas (JIT poucas horas / <= 1 dia)
    lastLoginAt: '2026-12-01T13:50:00.000Z', // hoje
  },
  {
    id: 'ACC-005',
    holderName: 'Lucas Pereira Souza',
    holderEmail: 'lucas.souza@medservice.com.br',
    holderCpfMasked: '***.605.771-**',
    company: 'MedService Manutenção',
    system: 'Sistema de Equipamentos Médicos',
    rbacProfile: 'Operador de Telemetria',
    isPrivileged: false,
    isJit: false,
    sponsorName: 'Dra. Helena Ferreira',
    sponsorEmail: 'helena.ferreira@vidanova.org.br',
    systemOwnerName: 'Eng. Marcelo Tavares',
    contractStatus: 'Encerrado', // Conta órfã!
    contractEndedAt: '2026-11-19T23:59:00.000Z',
    status: 'Ativo',
    grantedAt: '2026-09-03T14:00:00.000Z',
    expiresAt: '2026-12-02T14:00:00.000Z', // +1 dia (faixa 1 dia)
    lastLoginAt: '2026-11-13T09:30:00.000Z', // -18 dias
  },
  {
    id: 'ACC-006',
    holderName: 'Juliana Ribeiro Nogueira',
    holderEmail: 'juliana.nogueira@prontusoft.com.br',
    holderCpfMasked: '***.341.928-**',
    company: 'ProntuSoft Sistemas',
    system: 'Prontuário Eletrônico',
    rbacProfile: 'Analista de Integração HL7',
    isPrivileged: false,
    isJit: false,
    sponsorName: 'Dra. Helena Ferreira',
    sponsorEmail: 'helena.ferreira@vidanova.org.br',
    systemOwnerName: 'Dra. Camila Vasconcelos',
    contractStatus: 'Vigente',
    contractEndedAt: null,
    status: 'Ativo',
    grantedAt: '2026-09-30T14:00:00.000Z',
    expiresAt: '2026-12-29T14:00:00.000Z', // +28 dias
    lastLoginAt: '2026-10-20T08:45:00.000Z', // -42 dias (sem login há 30+ dias)
  },
];

export const INITIAL_REQUESTS: AccessRequest[] = [
  {
    id: 'REQ-2026-014',
    requesterName: 'Carlos Eduardo Mendes',
    requesterEmail: 'carlos.mendes@techassist.com.br',
    company: 'TechAssist Ltda.',
    system: 'Servidores (administração)',
    rbacProfile: 'Administrador de Servidores (JIT)',
    isPrivileged: true,
    isJit: true,
    durationDays: 1,
    durationHours: 4,
    justification:
      'Janela de manutenção emergencial no cluster de banco de dados do PACS (chamado #INC-4821), exigindo elevação JIT de 4 horas.',
    sponsorName: 'Dr. Roberto Almeida',
    sponsorEmail: 'roberto.almeida@vidanova.org.br',
    systemOwnerName: 'Dra. Camila Vasconcelos',
    createdAt: '2026-12-01T11:30:00.000Z',
    currentStage: 'Segurança',
    stageHistory: [
      {
        stage: 'Padrinho',
        decision: 'Aprovado',
        actorName: 'Dr. Roberto Almeida',
        actorEmail: 'roberto.almeida@vidanova.org.br',
        justification: 'Chamado #INC-4821 validado com a engenharia clínica.',
        timestamp: '2026-12-01T12:05:00.000Z',
      },
      {
        stage: 'Dono do Sistema',
        decision: 'Aprovado',
        actorName: 'Dra. Camila Vasconcelos',
        actorEmail: 'camila.vasconcelos@vidanova.org.br',
        justification: 'Janela técnica autorizada fora do horário de pico cirúrgico.',
        timestamp: '2026-12-01T12:40:00.000Z',
      },
    ],
  },
  {
    id: 'REQ-2026-015',
    requesterName: 'Mariana Costa Lima',
    requesterEmail: 'mariana.lima@prontusoft.com.br',
    company: 'ProntuSoft Sistemas',
    system: 'Prontuário Eletrônico',
    rbacProfile: 'Analista de Integração HL7',
    isPrivileged: false,
    isJit: false,
    durationDays: 60,
    justification:
      'Implantação da interface HL7 com o novo laboratório de análises clínicas da ala sul, com término previsto em 60 dias.',
    sponsorName: 'Dra. Helena Ferreira',
    sponsorEmail: 'helena.ferreira@vidanova.org.br',
    systemOwnerName: 'Dra. Camila Vasconcelos',
    createdAt: '2026-12-01T13:15:00.000Z',
    currentStage: 'Padrinho',
    stageHistory: [],
  },
];

export const INITIAL_RECERTIFICATION: RecertificationItem[] = [
  {
    id: 'REC-001',
    campaignName: 'Ciclo Q4/2026 – Revisão Trimestral de Terceiros',
    accountId: 'ACC-001',
    holderName: 'Carlos Eduardo Mendes',
    holderEmail: 'carlos.mendes@techassist.com.br',
    company: 'TechAssist Ltda.',
    system: 'VPN/Rede',
    rbacProfile: 'Acesso VPN Padrão',
    isPrivileged: false,
    sponsorName: 'Dr. Roberto Almeida',
    sponsorEmail: 'roberto.almeida@vidanova.org.br',
    campaignStartedAt: '2026-11-30T09:00:00.000Z', // Dia 2 de 7
    deadlineDays: 7,
    decision: 'Pendente',
  },
  {
    id: 'REC-002',
    campaignName: 'Ciclo Q4/2026 – Revisão Trimestral de Terceiros',
    accountId: 'ACC-002',
    holderName: 'Mariana Costa Lima',
    holderEmail: 'mariana.lima@prontusoft.com.br',
    company: 'ProntuSoft Sistemas',
    system: 'Prontuário Eletrônico',
    rbacProfile: 'Suporte Técnico N2 (Leitura de Logs)',
    isPrivileged: false,
    sponsorName: 'Dra. Helena Ferreira',
    sponsorEmail: 'helena.ferreira@vidanova.org.br',
    campaignStartedAt: '2026-11-27T09:00:00.000Z', // Dia 5 de 7
    deadlineDays: 7,
    decision: 'Pendente',
  },
  {
    id: 'REC-003',
    campaignName: 'Ciclo Q4/2026 – Revisão Trimestral de Terceiros',
    accountId: 'ACC-003',
    holderName: 'Rafael Oliveira Santos',
    holderEmail: 'rafael.santos@medservice.com.br',
    company: 'MedService Manutenção',
    system: 'Sistema de Equipamentos Médicos',
    rbacProfile: 'Técnico de Calibração Biomédica',
    isPrivileged: false,
    sponsorName: 'Dr. Roberto Almeida',
    sponsorEmail: 'roberto.almeida@vidanova.org.br',
    campaignStartedAt: '2026-11-26T09:00:00.000Z', // Dia 6 de 7
    deadlineDays: 7,
    decision: 'Pendente',
  },
  {
    id: 'REC-004',
    campaignName: 'Ciclo Q4/2026 – Revisão Trimestral de Terceiros',
    accountId: 'ACC-005',
    holderName: 'Lucas Pereira Souza',
    holderEmail: 'lucas.souza@medservice.com.br',
    company: 'MedService Manutenção',
    system: 'Sistema de Equipamentos Médicos',
    rbacProfile: 'Operador de Telemetria',
    isPrivileged: false,
    sponsorName: 'Dra. Helena Ferreira',
    sponsorEmail: 'helena.ferreira@vidanova.org.br',
    campaignStartedAt: '2026-11-25T09:00:00.000Z', // Dia 7 de 7 (próximo dia => Deny by Default!)
    deadlineDays: 7,
    decision: 'Pendente',
  },
  {
    id: 'REC-005',
    campaignName: 'Ciclo Q4/2026 – Revisão Trimestral de Terceiros',
    accountId: 'ACC-006',
    holderName: 'Juliana Ribeiro Nogueira',
    holderEmail: 'juliana.nogueira@prontusoft.com.br',
    company: 'ProntuSoft Sistemas',
    system: 'Prontuário Eletrônico',
    rbacProfile: 'Analista de Integração HL7',
    isPrivileged: false,
    sponsorName: 'Dra. Helena Ferreira',
    sponsorEmail: 'helena.ferreira@vidanova.org.br',
    campaignStartedAt: '2026-11-28T09:00:00.000Z', // Dia 4 de 7
    deadlineDays: 7,
    decision: 'Pendente',
  },
];

export async function buildInitialAuditLog(): Promise<AuditLogEntry[]> {
  const seedSpecs: Omit<AuditLogEntry, 'seq' | 'prevHash' | 'hash'>[] = [
    {
      timestamp: '2026-11-25T09:00:00.000Z',
      actorName: 'Sistema de Governança',
      actorRole: 'Sistema (Automático)',
      action: 'Abertura de campanha de recertificação',
      target: 'Ciclo Q4/2026 – Revisão Trimestral de Terceiros',
      decision: 'Iniciado',
      justification:
        'Abertura trimestral obrigatória (prazo de 7 dias; revogação automática no 8º dia — Deny by Default).',
    },
    {
      timestamp: '2026-12-01T11:30:00.000Z',
      actorName: 'Carlos Eduardo Mendes',
      actorRole: 'Terceiro',
      action: 'Solicitação de acesso privilegiado (JIT)',
      target: 'REQ-2026-014 · Servidores (administração)',
      decision: 'Submetido',
      justification:
        'Janela de manutenção emergencial no cluster de banco de dados do PACS (chamado #INC-4821), exigindo elevação JIT de 4 horas.',
    },
    {
      timestamp: '2026-12-01T12:00:00.000Z',
      actorName: 'Renato Magalhães',
      actorRole: 'Segurança',
      action: 'Ativação de sessão JIT temporária',
      target: 'ACC-004 · Fernanda Alves Rocha (4 horas)',
      decision: 'Aprovado (JIT)',
      justification:
        'Elevação temporária por 4 horas para patch crítico de kernel em servidor de contingência.',
    },
    {
      timestamp: '2026-12-01T12:05:00.000Z',
      actorName: 'Dr. Roberto Almeida',
      actorRole: 'Padrinho',
      action: 'Aprovação etapa 1 (Padrinho)',
      target: 'REQ-2026-014 · Carlos Eduardo Mendes',
      decision: 'Aprovado',
      justification: 'Chamado #INC-4821 validado com a engenharia clínica.',
    },
    {
      timestamp: '2026-12-01T12:40:00.000Z',
      actorName: 'Dra. Camila Vasconcelos',
      actorRole: 'Dono do Sistema',
      action: 'Aprovação etapa 2 (Dono do Sistema)',
      target: 'REQ-2026-014 · Carlos Eduardo Mendes',
      decision: 'Aprovado',
      justification: 'Janela técnica autorizada fora do horário de pico cirúrgico.',
    },
  ];

  const entries: AuditLogEntry[] = [];
  let prevHash = GENESIS_HASH;
  for (let i = 0; i < seedSpecs.length; i++) {
    const entry = await createChainedAuditEntry({
      seq: i + 1,
      ...seedSpecs[i],
      prevHash,
    });
    entries.push(entry);
    prevHash = entry.hash;
  }
  return entries;
}
