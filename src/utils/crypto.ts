import { AuditLogEntry, IntegrityCheckResult, RoleType } from '../types/iam';

export const GENESIS_HASH =
  '0000000000000000000000000000000000000000000000000000000000000000';

export async function sha256Hex(message: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function buildAuditPayload(
  seq: number,
  timestamp: string,
  actorName: string,
  actorRole: RoleType | 'Sistema (Automático)',
  action: string,
  target: string,
  decision: string,
  justification: string,
  prevHash: string
): string {
  return [
    String(seq),
    timestamp,
    actorName,
    actorRole,
    action,
    target,
    decision,
    justification,
    prevHash,
  ].join('|');
}

export async function createChainedAuditEntry(params: {
  seq: number;
  timestamp: string;
  actorName: string;
  actorRole: RoleType | 'Sistema (Automático)';
  action: string;
  target: string;
  decision: string;
  justification: string;
  prevHash: string;
}): Promise<AuditLogEntry> {
  const payload = buildAuditPayload(
    params.seq,
    params.timestamp,
    params.actorName,
    params.actorRole,
    params.action,
    params.target,
    params.decision,
    params.justification,
    params.prevHash
  );
  const hash = await sha256Hex(payload);

  return {
    seq: params.seq,
    timestamp: params.timestamp,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: params.action,
    target: params.target,
    decision: params.decision,
    justification: params.justification,
    prevHash: params.prevHash,
    hash,
  };
}

export async function verifyAuditChainIntegrity(
  entries: AuditLogEntry[]
): Promise<IntegrityCheckResult> {
  const verifiedAt = new Date().toISOString();
  if (entries.length === 0) {
    return {
      valid: true,
      checkedCount: 0,
      brokenSeq: null,
      verifiedAt,
    };
  }

  let expectedPrevHash = GENESIS_HASH;
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (entry.prevHash !== expectedPrevHash) {
      return {
        valid: false,
        checkedCount: i + 1,
        brokenSeq: entry.seq,
        reason: `Encadeamento quebrado no registro #${entry.seq}: prevHash divergente do bloco anterior.`,
        verifiedAt,
      };
    }

    const payload = buildAuditPayload(
      entry.seq,
      entry.timestamp,
      entry.actorName,
      entry.actorRole,
      entry.action,
      entry.target,
      entry.decision,
      entry.justification,
      entry.prevHash
    );
    const recomputed = await sha256Hex(payload);
    if (recomputed !== entry.hash) {
      return {
        valid: false,
        checkedCount: i + 1,
        brokenSeq: entry.seq,
        reason: `Adulteração detectada no registro #${entry.seq}: hash SHA-256 calculado não confere com o registrado.`,
        verifiedAt,
      };
    }

    expectedPrevHash = entry.hash;
  }

  return {
    valid: true,
    checkedCount: entries.length,
    brokenSeq: null,
    verifiedAt,
  };
}

/**
 * Generates a deterministic 6-digit TOTP code using HMAC-SHA1 (RFC 6238 style)
 * over the current 30-second time step and the user's secret key.
 */
export async function generateTotpCode(
  secret: string,
  nowMs: number = Date.now()
): Promise<string> {
  const step = Math.floor(nowMs / 1000 / 30);
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const msgData = new Uint8Array(8);
  let value = step;
  for (let i = 7; i >= 0; i--) {
    msgData[i] = value & 0xff;
    value = Math.floor(value / 256);
  }

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, msgData);
  const bytes = new Uint8Array(signature);
  const offset = bytes[bytes.length - 1] & 0x0f;
  const binary =
    ((bytes[offset] & 0x7f) << 24) |
    ((bytes[offset + 1] & 0xff) << 16) |
    ((bytes[offset + 2] & 0xff) << 8) |
    (bytes[offset + 3] & 0xff);
  const otp = binary % 1_000_000;
  return String(otp).padStart(6, '0');
}

export function getTotpRemainingSeconds(nowMs: number = Date.now()): number {
  const secondsInStep = Math.floor(nowMs / 1000) % 30;
  return 30 - secondsInStep;
}
