export function formatDateTimeBr(isoString: string): string {
  const date = new Date(isoString);
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = date.getUTCFullYear();
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const min = String(date.getUTCMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

export function formatDateBr(isoString: string): string {
  const date = new Date(isoString);
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = date.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function diffHours(fromIso: string, toIso: string): number {
  const from = new Date(fromIso).getTime();
  const to = new Date(toIso).getTime();
  return (to - from) / (1000 * 60 * 60);
}

export function diffDays(fromIso: string, toIso: string): number {
  const from = new Date(fromIso).getTime();
  const to = new Date(toIso).getTime();
  return (to - from) / (1000 * 60 * 60 * 24);
}

export function formatRemainingAccess(
  expiresAtIso: string,
  simulatedNowIso: string,
  isJit: boolean
): string {
  const hours = diffHours(simulatedNowIso, expiresAtIso);
  if (hours <= 0) {
    return 'Expirado';
  }
  if (isJit || hours < 24) {
    const wholeHours = Math.floor(hours);
    const mins = Math.round((hours - wholeHours) * 60);
    if (wholeHours === 0) {
      return `${mins} min`;
    }
    return mins > 0 ? `${wholeHours}h ${mins}m` : `${wholeHours} horas`;
  }
  const days = Math.ceil(hours / 24);
  return days === 1 ? '1 dia' : `${days} dias`;
}

export function addTimeToIso(
  baseIso: string,
  delta: { days?: number; hours?: number }
): string {
  const ms = new Date(baseIso).getTime();
  const addMs =
    (delta.days ?? 0) * 24 * 60 * 60 * 1000 +
    (delta.hours ?? 0) * 60 * 60 * 1000;
  return new Date(ms + addMs).toISOString();
}
