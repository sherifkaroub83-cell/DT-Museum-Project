import type { StaffRole } from '../shared/types.ts';

/**
 * Single server-side staff access configuration.
 * Managers also have access to gate and desk pages.
 * Edit defaults here or set STAFF_MANAGER_EMAILS / STAFF_GATE_DESK_EMAILS in environment variables.
 * Never import this file into browser code.
 */
const DEFAULT_MANAGER_EMAILS = ['your.name@example.com'];
const DEFAULT_GATE_DESK_EMAILS: string[] = [];

function parseEmailList(envValue: string | undefined, fallback: string[]): string[] {
  if (envValue === undefined) {
    return fallback.map((e) => e.trim().toLowerCase()).filter(Boolean);
  }
  return envValue
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export interface StaffAccessConfig {
  managers: string[];
  gateAndDeskStaff: string[];
}

export function getStaffAccessConfig(): StaffAccessConfig {
  return {
    managers: parseEmailList(process.env.STAFF_MANAGER_EMAILS, DEFAULT_MANAGER_EMAILS),
    gateAndDeskStaff: parseEmailList(
      process.env.STAFF_GATE_DESK_EMAILS,
      DEFAULT_GATE_DESK_EMAILS,
    ),
  };
}

export function resolveStaffRole(
  email: string | undefined | null,
  config: StaffAccessConfig = getStaffAccessConfig(),
): StaffRole | null {
  if (!email) return null;
  const normalized = email.trim().toLowerCase();
  if (config.managers.includes(normalized)) {
    return 'manager';
  }
  if (config.gateAndDeskStaff.includes(normalized)) {
    return 'staff';
  }
  return null;
}
