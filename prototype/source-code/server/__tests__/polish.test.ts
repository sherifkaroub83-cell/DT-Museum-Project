import fs from 'fs';
import http from 'http';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { buildVisitCalendarFile, cairoWallTimeToUtc } from '../../src/lib/calendarFile.ts';
import { createApiApp } from '../createApp.ts';
import { MuseumService } from '../museumService.ts';
import { isPrivateProjectPath } from '../privatePaths.ts';
import { InMemoryDataStore } from '../store.ts';

const at = (hourUtc: number, minute = 0) => Date.UTC(2026, 11, 29, hourUtc, minute, 0); // Cairo is UTC+2 in winter

function setup(nowMs: number) {
  let now = nowMs;
  const service = new MuseumService(new InMemoryDataStore(), { now: () => now });
  return { service, setNow: (value: number) => (now = value) };
}

const visit = (time: string, date = '2026-12-29') => ({
  date,
  time: time as '10:00',
  visitors: [{ type: 'adult' as const, ageGroup: 'under30' as const }],
  email: 'test@example.com',
  consent: true,
});

describe('Entry times that are over', () => {
  it('sells an entry time during its hour and refuses it afterwards', async () => {
    const { service, setNow } = setup(at(8, 59)); // 10:59 in Cairo
    await expect(service.createBookingHold(visit('10:00'))).resolves.toMatchObject({ totalEgp: 20 });
    setNow(at(9, 0)); // 11:00 in Cairo
    await expect(service.createBookingHold(visit('10:00'))).rejects.toMatchObject({ code: 'TIME_CLOSED' });
    await expect(service.createBookingHold(visit('10:00', '2026-12-30'))).resolves.toBeTruthy();
  });

  it('refuses a late cash sale and marks closed times for the booking page', async () => {
    const { service } = setup(at(17)); // 19:00 in Cairo
    await expect(
      service.recordDoorCashSale({ time: '15:00', visitors: [{ type: 'adult', ageGroup: '30to59' }] }),
    ).rejects.toMatchObject({ code: 'TIME_CLOSED' });
    const { days } = await service.getAvailability();
    expect(days[0].slots.every((s) => s.closed)).toBe(true);
    expect(days[1].slots.some((s) => s.closed)).toBe(false);
    expect((await service.getHomeSummary()).nextFreeEntry).toMatchObject({ dayOffset: 1, time: '10:00' });
  });
});

describe('Files that visitors must never get', () => {
  it.each([
    '/server/huntContent.ts',
    '/server/staffConfig.ts?raw',
    '//server//huntContent.ts',
    '/%73erver/huntContent.ts',
    '/%2573erver/huntContent.ts',
    '/src/../server/huntContent.ts',
    '/api/../server/huntContent.ts',
    '/@fs/app/applet/server/huntContent.ts',
    '/SERVER/huntContent.ts',
    '/server.ts',
    '/assets/aistudio/4_Art_hunt_game.txt',
    '/.env.example',
    '/.aistudio/artifacts/notes.md',
    '/firebase-blueprint.json',
  ])('blocks %s', (url) => expect(isPrivateProjectPath(url)).toBe(true));

  it.each([
    '/',
    '/book',
    '/api/home',
    '/src/main.tsx',
    '/shared/catalog.ts',
    '/artworks/river-1.svg',
    '/assets/index-abc.js',
    '/node_modules/.vite/deps/react-dom_server.js',
  ])('allows %s', (url) => expect(isPrivateProjectPath(url)).toBe(false));

  it('keeps build prompts and game answers out of the public folder', () => {
    const root = path.resolve('public');
    const files = fs.readdirSync(root, { recursive: true }).map(String);
    expect(files.filter((f) => f.includes('aistudio') || f.endsWith('.txt'))).toEqual([]);
  });
});

describe('Request limits', () => {
  it('stops one device from holding places again and again', async () => {
    const { service } = setup(at(8));
    const app = createApiApp({
      service,
      verifyToken: async () => {
        throw new Error('no');
      },
      limitRequests: true,
    });
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const { port } = server.address() as { port: number };
    const statuses: number[] = [];
    for (let i = 0; i < 61; i++) {
      const res = await fetch(`http://127.0.0.1:${port}/api/bookings/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(visit(i % 2 ? '12:00' : '13:00', '2026-12-30')),
      });
      statuses.push(res.status);
    }
    await new Promise((resolve) => server.close(resolve));
    expect(statuses.slice(0, 60).every((s) => s === 201)).toBe(true);
    expect(statuses[60]).toBe(429);
  });
});

describe('Add to calendar', () => {
  it('uses Cairo winter and summer time', () => {
    expect(cairoWallTimeToUtc('2026-12-29', '18:00').toISOString()).toBe('2026-12-29T16:00:00.000Z');
    expect(cairoWallTimeToUtc('2027-07-10', '18:00').toISOString()).toBe('2027-07-10T15:00:00.000Z');
  });
  it('writes a valid event without any private ticket data', () => {
    const file = buildVisitCalendarFile({ date: '2026-12-29', time: '18:00', title: 'Music, art; night', location: 'Art Museum' });
    expect(file).toContain('DTSTART:20261229T160000Z');
    expect(file).toContain('SUMMARY:Music\\, art\\; night');
    expect(file).not.toMatch(/ticket/i);
  });
});
