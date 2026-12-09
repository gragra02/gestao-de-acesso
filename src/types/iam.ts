export type RoleType =
  | 'Terceiro'
  | 'Padrinho'
  | 'Dono do Sistema'
  | 'Segurança'
  | 'Auditor';

export type CompanyName =
  | 'TechAssist Ltda.'
  | 'MedService Manutenção'
  | 'ProntuSoft Sistemas';

export type SystemName =
  | 'Prontuário Eletrônico'
  | 'Sistema de Equipamentos Médicos'
  | 'VPN/Rede'
  | 'Servidores (administração)';

export interface RbacProfile {
  id: string;
  name: string;
  system: SystemName;
  isPrivileged: boolean;
  maxDays: number;
  jitMaxHours?: number;
  reducedProfileName?: string;
  description: string;
}

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: RoleType;
  departmentOrCompany: string;
  totpSecret: string;
  ownedSystem?: SystemName;
}

export type AccountStatus = 'Ativo' | 'Expirado' | 'Revogado';

export interface AccessAccount {
  id: string;
  holderName: string;
  holderEmail: string;
  holderCpfMasked: string;
  company: CompanyName;
  system: SystemName;
  rbacProfile: string;
  isPrivileged: boolean;
  isJit: boolean;
  sponsorName: string;
  sponsorEmail: string;
  systemOwnerName: string;
  contractStatus: 'Vigente' | 'Encerrado';
  contractEndedAt: string | null;
  status: AccountStatus;
  grantedAt: string;
  expiresAt: string;
  lastLoginAt: string;
  revokedReason?: string;
}

export type ApprovalStage =
  | 'Padrinho'
  | 'Dono do Sistema'
  | 'Segurança'
  | 'Concluído'
  | 'Rejeitado';

export interface StageDecisionRecord {
  stage: 'Padrinho' | 'Dono do Sistema' | 'Segurança';
  decision: 'Aprovado' | 'Rejeitado';
  actorName: string;
  actorEmail: string;
  justification: string;
  timestamp: string;
}

export interface AccessRequest {
  id: string;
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
  createdAt: string;
  currentStage: ApprovalStage;
  stageHistory: StageDecisionRecord[];
}

export type RecertificationDecision =
  | 'Pendente'
  | 'Manter'
  | 'Reduzir'
  | 'Revogar'
  | 'Revogado Automaticamente';

export interface RecertificationItem {
  id: string;
  campaignName: string;
  accountId: string;
  holderName: string;
  holderEmail: string;
  company: CompanyName;
  system: SystemName;
  rbacProfile: string;
  isPrivileged: boolean;
  sponsorName: string;
  sponsorEmail: string;
  campaignStartedAt: string;
  deadlineDays: number;
  decision: RecertificationDecision;
  reducedToProfile?: string;
  reducedDurationDays?: number;
  justification?: string;
  decidedAt?: string;
  decidedBy?: string;
}

export interface AuditLogEntry {
  seq: number;
  timestamp: string;
  actorName: string;
  actorRole: RoleType | 'Sistema (Automático)';
  action: string;
  target: string;
  decision: string;
  justification: string;
  prevHash: string;
  hash: string;
}

export interface IntegrityCheckResult {
  valid: boolean;
  checkedCount: number;
  brokenSeq: number | null;
  reason?: string;
  verifiedAt: string;
}

export type ActiveTab =
  | 'dashboard'
  | 'request'
  | 'approvals'
  | 'recertification'
  | 'audit';
