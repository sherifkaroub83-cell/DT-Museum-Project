const LAST_TICKET_KEY = 'museum_last_ticket_token';

export function getLastTicketToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const token = window.localStorage.getItem(LAST_TICKET_KEY);
    return token && token.length >= 20 ? token : null;
  } catch {
    return null;
  }
}

export function saveLastTicketToken(secretToken: string): void {
  if (typeof window === 'undefined' || !secretToken || secretToken.length < 20) return;
  try {
    window.localStorage.setItem(LAST_TICKET_KEY, secretToken);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
