export const TICKET_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeTicketCode(raw: string): string {
  return raw.replace(/\s+/g, '').toUpperCase();
}

export function computeCheckCharacter(firstFive: string): string {
  if (firstFive.length !== 5) {
    throw new Error('Prefix must be exactly 5 characters');
  }
  let sum = 0;
  for (let i = 0; i < 5; i++) {
    const idx = TICKET_ALPHABET.indexOf(firstFive[i]);
    if (idx === -1) {
      throw new Error(`Invalid character in ticket prefix: ${firstFive[i]}`);
    }
    sum += idx * (i + 2);
  }
  return TICKET_ALPHABET[sum % 32];
}

export function validateTicketCode(raw: string): {
  valid: boolean;
  normalized: string;
} {
  const normalized = normalizeTicketCode(raw);
  if (normalized.length !== 6) {
    return { valid: false, normalized };
  }
  for (let i = 0; i < 6; i++) {
    if (TICKET_ALPHABET.indexOf(normalized[i]) === -1) {
      return { valid: false, normalized };
    }
  }
  const expected = computeCheckCharacter(normalized.slice(0, 5));
  return { valid: normalized[5] === expected, normalized };
}

export function normalizeShopOrderCode(raw: string): string {
  const compact = raw.replace(/\s+/g, '').toUpperCase();
  if (compact.startsWith('S-')) {
    return `S-${compact.slice(2)}`;
  }
  if (compact.startsWith('S') && compact.length === 7) {
    return `S-${compact.slice(1)}`;
  }
  return compact;
}

export function isShopCodePrefix(raw: string): boolean {
  const compact = raw.replace(/\s+/g, '').toUpperCase();
  return compact.startsWith('S-') || (compact.startsWith('S') && compact.length === 7);
}

export function validateShopOrderCode(raw: string): {
  valid: boolean;
  normalized: string;
  coreCode: string;
} {
  const normalized = normalizeShopOrderCode(raw);
  if (!normalized.startsWith('S-')) {
    return { valid: false, normalized, coreCode: '' };
  }
  const core = normalized.slice(2);
  const coreCheck = validateTicketCode(core);
  return {
    valid: coreCheck.valid,
    normalized: `S-${coreCheck.normalized}`,
    coreCode: coreCheck.normalized,
  };
}

