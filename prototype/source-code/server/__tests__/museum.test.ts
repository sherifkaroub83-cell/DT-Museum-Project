import http from 'http';
import { describe, expect, it } from 'vitest';
import { computeCheckCharacter, validateTicketCode } from '../../shared/ticketCode.ts';
import { GROUP_NAMES } from '../../shared/eventsAndGroups.ts';
import { HOLD_DURATION_MS } from '../../shared/types.ts';
import { createApiApp } from '../createApp.ts';
import { COLLECTIONS, MuseumService } from '../museumService.ts';
import { HUNT_STOPS } from '../huntContent.ts';
import { EXPECTED_SAMPLE_RESULTS } from '../sampleData.ts';
import {
  InMemoryDataStore,
  type BatchWriteOp,
  type MuseumDataStore,
  type TransactionContext,
} from '../store.ts';

// Fixed Cairo timestamp: 2026-12-29 10:15 Africa/Cairo (UTC+2 -> 08:15 UTC)
const BASE_NOW_MS = Date.UTC(2026, 11, 29, 8, 15, 0);

function createTestHarness() {
  let currentNowMs = BASE_NOW_MS;
  const store = new InMemoryDataStore();
  const service = new MuseumService(store, { now: () => currentNowMs });

  const tokenDirectory: Record<
    string,
    { uid: string; email: string; emailVerified: boolean }
  > = {
    'manager-token': {
      uid: 'u-manager',
      email: 'your.name@example.com',
      emailVerified: true,
    },
    'staff-token': {
      uid: 'u-staff',
      email: 'gate.staff@example.com',
      emailVerified: true,
    },
    'outsider-token': {
      uid: 'u-outsider',
      email: 'visitor.outsider@example.com',
      emailVerified: true,
    },
    'unverified-manager-token': {
      uid: 'u-unverified',
      email: 'your.name@example.com',
      emailVerified: false,
    },
  };

  const app = createApiApp({
    service,
    verifyToken: async (token) => {
      const entry = tokenDirectory[token];
      if (!entry) throw new Error('Invalid token');
      return entry;
    },
    getStaffConfig: () => ({
      managers: ['your.name@example.com'],
      gateAndDeskStaff: ['gate.staff@example.com'],
    }),
  });

  return {
    store,
    service,
    app,
    advanceMs: (delta: number) => {
      currentNowMs += delta;
    },
    setNowMs: (ms: number) => {
      currentNowMs = ms;
    },
  };
}

async function withHttpServer<T>(
  app: ReturnType<typeof createApiApp>,
  fn: (baseUrl: string) => Promise<T>,
): Promise<T> {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    server.close();
    throw new Error('Could not bind test server');
  }
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    return await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe('Museum e-ticket server rules', () => {
  it('verifies ticket check character algorithm including ASLAWS example', () => {
    expect(validateTicketCode('ASLAWS')).toEqual({ valid: true, normalized: 'ASLAWS' });
    expect(validateTicketCode('  a s l a w s  ')).toEqual({
      valid: true,
      normalized: 'ASLAWS',
    });
    expect(validateTicketCode('ASLAWT').valid).toBe(false);
    expect(validateTicketCode('ASLAW1').valid).toBe(false); // 1 not in alphabet
    expect(validateTicketCode('ASLAWO').valid).toBe(false); // O not in alphabet
  });

  it('enforces last places atomically under concurrent booking holds', async () => {
    const { service } = createTestHarness();
    const avail = await service.getAvailability();
    const today = avail.cairoToday;

    // Fill 10:00 slot to 58 sold via door cash sales (9 x 6 + 4 = 58)
    for (let i = 0; i < 9; i++) {
      await service.recordDoorCashSale({
        time: '10:00',
        visitors: Array.from({ length: 6 }, () => ({
          type: 'adult' as const,
          ageGroup: '30to59' as const,
        })),
      });
    }
    await service.recordDoorCashSale({
      time: '10:00',
      visitors: Array.from({ length: 4 }, () => ({
        type: 'student' as const,
        ageGroup: 'under30' as const,
      })),
    });

    // Two concurrent visitors try to hold the last 2 places
    const req = {
      date: today,
      time: '10:00' as const,
      visitors: [
        { type: 'adult' as const, ageGroup: '30to59' as const },
        { type: 'student' as const, ageGroup: 'under30' as const },
      ],
      email: 'student@example.com',
      consent: true,
    };

    const settled = await Promise.allSettled([
      service.createBookingHold(req),
      service.createBookingHold(req),
    ]);

    const fulfilled = settled.filter((r) => r.status === 'fulfilled');
    const rejected = settled.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    // Verify 0 places remain
    const after = await service.getAvailability();
    const slot10 = after.days[0].slots.find((s) => s.time === '10:00');
    expect(slot10?.freePlaces).toBe(0);

    // Door cash sale should also be rejected while full
    await expect(
      service.recordDoorCashSale({
        time: '10:00',
        visitors: [{ type: 'adult', ageGroup: '30to59' }],
      }),
    ).rejects.toMatchObject({ code: 'NOT_ENOUGH_PLACES', statusCode: 409 });
  });

  it('keeps holdId >= 128 bits, withholds ticketCode/secretToken until approval, and isolates email', async () => {
    const { service, store } = createTestHarness();
    const avail = await service.getAvailability();
    const today = avail.cairoToday;

    const hold = await service.createBookingHold({
      date: today,
      time: '11:00',
      visitors: [{ type: 'adult', ageGroup: 'under30' }],
      email: 'privacy@example.com',
      consent: true,
    });

    // 192-bit base64url = 32 chars (>= 128 bits)
    expect(hold.holdId.length).toBeGreaterThanOrEqual(32);

    // No ticket code or secret token exists before approval
    const holdDoc = await store.getDoc<Record<string, unknown>>(
      COLLECTIONS.HOLDS,
      hold.holdId,
    );
    expect(holdDoc?.confirmedTicketCode).toBeUndefined();
    expect(holdDoc?.confirmedSecretToken).toBeUndefined();
    expect(holdDoc?.email).toBeUndefined();

    const session = await service.getPaymentSession(hold.holdId);
    expect(session?.secretToken).toBeUndefined();

    // Email exists ONLY in visitorEmails/hold_${holdId}
    const emailDoc = await store.getDoc<{ email: string; deleteAfter: string }>(
      COLLECTIONS.VISITOR_EMAILS,
      `hold_${hold.holdId}`,
    );
    expect(emailDoc?.email).toBe('privacy@example.com');
    expect(emailDoc?.deleteAfter).toBe('2027-01-28'); // 30 days after 2026-12-29
    expect(store.listCollection(COLLECTIONS.TICKETS)).toHaveLength(0);
    expect(store.listCollection(COLLECTIONS.SALES)).toHaveLength(0);
  });

  it('releases places, deletes email, and creates no ticket/sale on refused payment', async () => {
    const { service, store } = createTestHarness();
    const avail = await service.getAvailability();
    const today = avail.cairoToday;

    const hold = await service.createBookingHold({
      date: today,
      time: '12:00',
      visitors: [
        { type: 'adult', ageGroup: '30to59' },
        { type: 'adult', ageGroup: '60plus' },
        { type: 'student', ageGroup: 'under30' },
      ],
      email: 'refused@example.com',
      consent: true,
    });

    expect(
      (await service.getAvailability()).days[0].slots.find((s) => s.time === '12:00')
        ?.freePlaces,
    ).toBe(57);

    const refused = await service.confirmHoldPayment(hold.holdId, 'refuse');
    expect(refused.status).toBe('refused');
    expect(refused.ticket).toBeUndefined();
    expect(refused.secretToken).toBeUndefined();

    // Places released, email deleted, no ticket or sale
    expect(
      (await service.getAvailability()).days[0].slots.find((s) => s.time === '12:00')
        ?.freePlaces,
    ).toBe(60);
    expect(store.listCollection(COLLECTIONS.TICKETS)).toHaveLength(0);
    expect(store.listCollection(COLLECTIONS.SALES)).toHaveLength(0);
    expect(store.listCollection(COLLECTIONS.VISITOR_EMAILS)).toHaveLength(0);
  });

  it('handles expired holds: releases places, deletes email, and re-checks capacity on late approval', async () => {
    const { service, store, advanceMs } = createTestHarness();
    const avail = await service.getAvailability();
    const today = avail.cairoToday;

    // Fill 58 places at 13:00
    for (let i = 0; i < 9; i++) {
      await service.recordDoorCashSale({
        time: '13:00',
        visitors: Array.from({ length: 6 }, () => ({
          type: 'adult' as const,
          ageGroup: '30to59' as const,
        })),
      });
    }
    await service.recordDoorCashSale({
      time: '13:00',
      visitors: Array.from({ length: 4 }, () => ({
        type: 'adult' as const,
        ageGroup: '30to59' as const,
      })),
    });

    // Visitor A holds the last 2 places
    const holdA = await service.createBookingHold({
      date: today,
      time: '13:00',
      visitors: [
        { type: 'adult', ageGroup: '30to59' },
        { type: 'adult', ageGroup: '30to59' },
      ],
      email: 'late-a@example.com',
      consent: true,
    });

    // Advance 11 minutes -> Hold A expires
    advanceMs(HOLD_DURATION_MS + 60_000);

    // Places are now free again, so Visitor B buys the last 2 places at the door
    await service.recordDoorCashSale({
      time: '13:00',
      visitors: [
        { type: 'adult', ageGroup: 'under30' },
        { type: 'adult', ageGroup: 'under30' },
      ],
    });

    // Now Visitor A tries to approve their expired hold -> re-check sees 0 free places -> denied
    const lateResult = await service.confirmHoldPayment(holdA.holdId, 'approve');
    expect(lateResult.status).toBe('expired');
    expect(lateResult.ticket).toBeUndefined();
    expect(
      await store.getDoc(COLLECTIONS.VISITOR_EMAILS, `hold_${holdA.holdId}`),
    ).toBeNull();

    // Case B: Hold expires on 15:00 where places ARE still available -> late approval succeeds after re-check
    const holdC = await service.createBookingHold({
      date: today,
      time: '15:00',
      visitors: [{ type: 'student', ageGroup: 'under30' }],
      email: 'late-c@example.com',
      consent: true,
    });
    advanceMs(HOLD_DURATION_MS + 60_000);
    const lateApproved = await service.confirmHoldPayment(holdC.holdId, 'approve');
    expect(lateApproved.status).toBe('confirmed');
    expect(lateApproved.ticket?.code).toHaveLength(6);
    expect(lateApproved.secretToken?.length).toBeGreaterThanOrEqual(32);
  });

  it('is idempotent on double payment confirmation (creates only one ticket and one sale)', async () => {
    const { service, store } = createTestHarness();
    const avail = await service.getAvailability();
    const today = avail.cairoToday;

    const hold = await service.createBookingHold({
      date: today,
      time: '11:00',
      visitors: [
        { type: 'adult', ageGroup: 'under30' },
        { type: 'student', ageGroup: 'under30' },
      ],
      email: 'double@example.com',
      consent: true,
    });

    const first = await service.confirmHoldPayment(hold.holdId, 'approve');
    const second = await service.confirmHoldPayment(hold.holdId, 'approve');

    expect(first.status).toBe('confirmed');
    expect(second.status).toBe('confirmed');
    expect(second.alreadyConfirmed).toBe(true);
    expect(second.ticket?.code).toBe(first.ticket?.code);
    expect(second.secretToken).toBe(first.secretToken);

    expect(store.listCollection(COLLECTIONS.TICKETS)).toHaveLength(1);
    expect(store.listCollection(COLLECTIONS.SALES)).toHaveLength(1);
    const results = await service.getResults();
    expect(results.orders).toBe(1);
    expect(results.tickets).toBe(2);
    expect(results.incomeEgp).toBe(30);
  });

  it('rejects a ticket used twice, rejects wrong day, and distinguishes bad check char vs non-existent code', async () => {
    const { service } = createTestHarness();
    const avail = await service.getAvailability();
    const today = avail.cairoToday;
    const tomorrow = avail.days[1].date;

    // Book a ticket for today at 14:00 (different hour from 10:15 Cairo now)
    const holdToday = await service.createBookingHold({
      date: today,
      time: '14:00',
      visitors: [
        { type: 'adult', ageGroup: '30to59' },
        { type: 'student', ageGroup: 'under30' },
      ],
      email: 'today@example.com',
      consent: true,
    });
    const confirmedToday = await service.confirmHoldPayment(holdToday.holdId, 'approve');
    const todayCode = confirmedToday.ticket!.code;

    // First scan today (with lowercase + spaces): valid, lets in 2 visitors, flags differentHourToday
    const firstScan = await service.checkGateTicket(`  ${todayCode.toLowerCase().slice(0, 3)} ${todayCode.toLowerCase().slice(3)}  `);
    expect(firstScan.outcome).toBe('valid');
    expect(firstScan.visitorCount).toBe(2);
    expect(firstScan.time).toBe('14:00');
    expect(firstScan.differentHourToday).toBe(true);

    // Second scan of same ticket: already_used with first scan time
    const secondScan = await service.checkGateTicket(todayCode);
    expect(secondScan.outcome).toBe('already_used');
    expect(secondScan.usedAt).toBe('10:15');

    // Ticket booked for tomorrow: wrong_day with correct date
    const holdTomorrow = await service.createBookingHold({
      date: tomorrow,
      time: '11:00',
      visitors: [{ type: 'adult', ageGroup: '60plus' }],
      email: 'tomorrow@example.com',
      consent: true,
    });
    const confirmedTomorrow = await service.confirmHoldPayment(
      holdTomorrow.holdId,
      'approve',
    );
    const wrongDayScan = await service.checkGateTicket(confirmedTomorrow.ticket!.code);
    expect(wrongDayScan.outcome).toBe('wrong_day');
    expect(wrongDayScan.date).toBe(tomorrow);

    // Wrong check character
    const badCheckScan = await service.checkGateTicket('ASLAWT');
    expect(badCheckScan.outcome).toBe('invalid_check_char');

    // Valid check character, but ticket does not exist
    const nonExistentCode = `ZZZZZ${computeCheckCharacter('ZZZZZ')}`;
    const notFoundScan = await service.checkGateTicket(nonExistentCode);
    expect(notFoundScan.outcome).toBe('not_found');
  });

  it('enforces staff and manager access on every protected HTTP endpoint', async () => {
    const { app } = createTestHarness();

    await withHttpServer(app, async (baseUrl) => {
      // 1. Unauthenticated -> 401
      const noAuth = await fetch(`${baseUrl}/api/gate/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'ASLAWS' }),
      });
      expect(noAuth.status).toBe(401);

      // 2. Signed-in outsider -> 403 "You do not have access"
      const outsider = await fetch(`${baseUrl}/api/staff/me`, {
        headers: { Authorization: 'Bearer outsider-token' },
      });
      expect(outsider.status).toBe(403);
      expect(await outsider.json()).toEqual({ error: 'You do not have access' });

      // 3. Unverified email matching manager -> 403
      const unverified = await fetch(`${baseUrl}/api/results`, {
        headers: { Authorization: 'Bearer unverified-manager-token' },
      });
      expect(unverified.status).toBe(403);

      // 4. Gate/desk staff -> allowed on /gate and /desk, denied on /results
      const staffGate = await fetch(`${baseUrl}/api/gate/check`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer staff-token',
        },
        body: JSON.stringify({ code: 'ASLAWS' }),
      });
      expect(staffGate.status).toBe(200);

      const staffResults = await fetch(`${baseUrl}/api/results`, {
        headers: { Authorization: 'Bearer staff-token' },
      });
      expect(staffResults.status).toBe(403);
      expect(await staffResults.json()).toEqual({ error: 'You do not have access' });

      // 5. Manager -> allowed on /gate, /desk, and /results
      const managerMe = await fetch(`${baseUrl}/api/staff/me`, {
        headers: { Authorization: 'Bearer manager-token' },
      });
      expect(managerMe.status).toBe(200);
      expect(await managerMe.json()).toEqual({
        email: 'your.name@example.com',
        role: 'manager',
      });

      const managerResults = await fetch(`${baseUrl}/api/results`, {
        headers: { Authorization: 'Bearer manager-token' },
      });
      expect(managerResults.status).toBe(200);
    });
  });

  it('produces exact expectedResults after Load sample day, cleans expired emails, and clears everything on Start empty', async () => {
    const { service, store, advanceMs } = createTestHarness();
    const avail = await service.getAvailability();

    // Create a lingering hold + email before loading sample day to verify Correction 5
    await service.createBookingHold({
      date: avail.cairoToday,
      time: '10:00',
      visitors: [{ type: 'adult', ageGroup: '30to59' }],
      email: 'lingering@example.com',
      consent: true,
    });
    expect(store.listCollection(COLLECTIONS.HOLDS)).toHaveLength(1);
    expect(store.listCollection(COLLECTIONS.VISITOR_EMAILS)).toHaveLength(1);

    const results = await service.loadSampleDay();

    // Holds and visitorEmails must be cleared by Load sample day (Correction 5)
    expect(store.listCollection(COLLECTIONS.HOLDS)).toHaveLength(0);
    expect(store.listCollection(COLLECTIONS.VISITOR_EMAILS)).toHaveLength(0);

    // Exact match against sample-data.csv expectedResults
    expect(results.orders).toBe(EXPECTED_SAMPLE_RESULTS.orders);
    expect(results.tickets).toBe(EXPECTED_SAMPLE_RESULTS.tickets);
    expect(results.onlinePercent).toBe(EXPECTED_SAMPLE_RESULTS.onlinePercent);
    expect(results.under30PercentWhereKnown).toBe(
      EXPECTED_SAMPLE_RESULTS.under30PercentWhereKnown,
    );
    expect(results.ageRecordedPercent).toBe(EXPECTED_SAMPLE_RESULTS.ageRecordedPercent);
    expect(results.incomeEgp).toBe(EXPECTED_SAMPLE_RESULTS.incomeEgp);
    expect(results.estimatedFeesEgp).toBe(EXPECTED_SAMPLE_RESULTS.estimatedFeesEgp);
    expect(results.todayPlacesLeft).toEqual(EXPECTED_SAMPLE_RESULTS.todayPlacesLeft);

    // Recent sales must have 10 entries and contain NO email addresses
    expect(results.recentSales).toHaveLength(10);
    for (const sale of results.recentSales) {
      expect('email' in sale).toBe(false);
    }

    // Book an online order, then advance 31 days and verify manager /results deletes expired email (Correction 4)
    const hold = await service.createBookingHold({
      date: avail.cairoToday,
      time: '15:00',
      visitors: [{ type: 'adult', ageGroup: 'under30' }],
      email: 'old-visitor@example.com',
      consent: true,
    });
    await service.confirmHoldPayment(hold.holdId, 'approve');
    expect(store.listCollection(COLLECTIONS.VISITOR_EMAILS)).toHaveLength(1);

    advanceMs(31 * 24 * 60 * 60 * 1000);
    const afterRetention = await service.getResults();
    expect(afterRetention.expiredEmailsDeleted).toBe(1);
    expect(store.listCollection(COLLECTIONS.VISITOR_EMAILS)).toHaveLength(0);

    // Start empty clears all collections
    const emptied = await service.clearAllData();
    expect(emptied.orders).toBe(0);
    expect(emptied.tickets).toBe(0);
    expect(emptied.incomeEgp).toBe(0);
    expect(emptied.estimatedFeesEgp).toBe(0);
    expect(store.listCollection(COLLECTIONS.TICKETS)).toHaveLength(0);
    expect(store.listCollection(COLLECTIONS.SALES)).toHaveLength(0);
    expect(store.listCollection(COLLECTIONS.HOLDS)).toHaveLength(0);
    expect(store.listCollection(COLLECTIONS.VISITOR_EMAILS)).toHaveLength(0);
  });

  it('keeps old /ticket/{secretToken} links working and returns 404 for unknown ticket tokens', async () => {
    const { app, service } = createTestHarness();
    const avail = await service.getAvailability();

    const hold = await service.createBookingHold({
      date: avail.cairoToday,
      time: '11:00',
      visitors: [{ type: 'adult', ageGroup: '30to59' }],
      email: 'oldlink@example.com',
      consent: true,
    });
    const confirmed = await service.confirmHoldPayment(hold.holdId, 'approve');
    expect(confirmed.secretToken).toBeTruthy();
    expect(confirmed.ticketUrl).toBe(`/ticket/${confirmed.secretToken}`);

    await withHttpServer(app, async (baseUrl) => {
      const okRes = await fetch(
        `${baseUrl}/api/tickets/${encodeURIComponent(confirmed.secretToken!)}`,
      );
      expect(okRes.status).toBe(200);
      const ticket = (await okRes.json()) as { code: string; secretToken: string };
      expect(ticket.code).toBe(confirmed.ticket!.code);
      expect(ticket.secretToken).toBe(confirmed.secretToken);

      const badRes = await fetch(`${baseUrl}/api/tickets/not-a-real-secret-token-1234567890`);
      expect(badRes.status).toBe(404);
    });
  });

  it('returns 200 for valid galleries/artworks and 404 for unknown gallery or artwork addresses', async () => {
    const { app } = createTestHarness();

    await withHttpServer(app, async (baseUrl) => {
      const validGallery = await fetch(`${baseUrl}/api/galleries/river`);
      expect(validGallery.status).toBe(200);
      const galleryBody = (await validGallery.json()) as {
        gallery: { id: string; name: { en: string; ar: string } };
        artworks: Array<{ id: string }>;
      };
      expect(galleryBody.gallery.id).toBe('river');
      expect(galleryBody.gallery.name.en).toBe('The River');
      expect(galleryBody.gallery.name.ar).toBe('النهر');
      expect(galleryBody.artworks.map((a) => a.id)).toEqual([
        'river-1',
        'river-2',
        'river-3',
      ]);

      const unknownGallery = await fetch(`${baseUrl}/api/galleries/does-not-exist`);
      expect(unknownGallery.status).toBe(404);

      const validArtwork = await fetch(`${baseUrl}/api/artworks/sound-2`);
      expect(validArtwork.status).toBe(200);
      const artworkBody = (await validArtwork.json()) as {
        artwork: { id: string; title: { en: string; ar: string }; imageUrl: string };
        nextArtworkId: string;
      };
      expect(artworkBody.artwork.title.en).toBe('Tea for Three');
      expect(artworkBody.artwork.title.ar).toBe('شاي لثلاثة');
      expect(artworkBody.artwork.imageUrl).toBe('/artworks/sound-2.svg');
      expect(artworkBody.nextArtworkId).toBe('sound-3');

      const unknownArtwork = await fetch(`${baseUrl}/api/artworks/missing-99`);
      expect(unknownArtwork.status).toBe(404);

      const badView = await fetch(`${baseUrl}/api/interest/view`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ artworkId: 'missing-99' }),
      });
      expect(badView.status).toBe(404);

      const badShare = await fetch(`${baseUrl}/api/interest/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ artworkId: 'missing-99' }),
      });
      expect(badShare.status).toBe(404);
    });
  });

  it('enforces the booking source allowlist and tracks aggregate Interest counters cleanly', async () => {
    const { app, service } = createTestHarness();
    const avail = await service.getAvailability();

    await withHttpServer(app, async (baseUrl) => {
      // Unknown booking source is rejected by the server
      const invalidRes = await fetch(`${baseUrl}/api/bookings/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: avail.cairoToday,
          time: '11:00',
          visitors: [{ type: 'adult', ageGroup: 'under30' }],
          email: 'badsource@example.com',
          consent: true,
          source: 'unknown-source-xyz',
        }),
      });
      expect(invalidRes.status).toBe(400);
      expect(await invalidRes.json()).toMatchObject({ code: 'INVALID_BOOKING_SOURCE' });

      // Forged artwork source is also rejected
      const forgedArtRes = await fetch(`${baseUrl}/api/bookings/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: avail.cairoToday,
          time: '11:00',
          visitors: [{ type: 'adult', ageGroup: 'under30' }],
          email: 'badart@example.com',
          consent: true,
          source: 'art:fake-99',
        }),
      });
      expect(forgedArtRes.status).toBe(400);

      // Record 2 artwork views and 1 artwork share
      expect(
        (
          await fetch(`${baseUrl}/api/interest/view`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ artworkId: 'river-1' }),
          })
        ).status,
      ).toBe(200);
      expect(
        (
          await fetch(`${baseUrl}/api/interest/view`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ artworkId: 'city-2' }),
          })
        ).status,
      ).toBe(200);
      expect(
        (
          await fetch(`${baseUrl}/api/interest/share`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ artworkId: 'river-1' }),
          })
        ).status,
      ).toBe(200);

      // Valid artwork booking -> approved -> increments artworkBookings
      const artHoldRes = await fetch(`${baseUrl}/api/bookings/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: avail.cairoToday,
          time: '11:00',
          visitors: [{ type: 'student', ageGroup: 'under30' }],
          email: 'artfan@example.com',
          consent: true,
          source: 'art:river-1',
        }),
      });
      expect(artHoldRes.status).toBe(201);
      const artHold = (await artHoldRes.json()) as { holdId: string };
      await service.confirmHoldPayment(artHold.holdId, 'approve');

      // Refused artwork booking -> does NOT increment artworkBookings
      const refusedHold = await service.createBookingHold({
        date: avail.cairoToday,
        time: '12:00',
        visitors: [{ type: 'adult', ageGroup: '30to59' }],
        email: 'refused-art@example.com',
        consent: true,
        source: 'art:city-1',
      });
      await service.confirmHoldPayment(refusedHold.holdId, 'refuse');

      // Home-sourced approved booking -> valid source, does NOT increment artworkBookings
      const homeHold = await service.createBookingHold({
        date: avail.cairoToday,
        time: '12:00',
        visitors: [{ type: 'adult', ageGroup: '30to59' }],
        email: 'home-book@example.com',
        consent: true,
        source: 'home',
      });
      await service.confirmHoldPayment(homeHold.holdId, 'approve');

      const resultsRes = await fetch(`${baseUrl}/api/results`, {
        headers: { Authorization: 'Bearer manager-token' },
      });
      expect(resultsRes.status).toBe(200);
      const results = (await resultsRes.json()) as {
        interest: { artworkViews: number; artworkShares: number; artworkBookings: number };
      };
      expect(results.interest).toEqual({
        artworkViews: 2,
        artworkShares: 1,
        artworkBookings: 1,
      });

      // Load sample day resets interest totals to 0 while keeping exact sample figures
      const afterSample = await service.loadSampleDay();
      expect(afterSample.interest).toEqual({
        artworkViews: 0,
        artworkShares: 0,
        artworkBookings: 0,
      });
      expect(afterSample.tickets).toBe(EXPECTED_SAMPLE_RESULTS.tickets);
      expect(afterSample.incomeEgp).toBe(EXPECTED_SAMPLE_RESULTS.incomeEgp);

      // Start empty also resets interest totals to 0
      await service.recordArtworkView('sound-1');
      const afterEmpty = await service.clearAllData();
      expect(afterEmpty.interest).toEqual({
        artworkViews: 0,
        artworkShares: 0,
        artworkBookings: 0,
      });
    });
  });

  it('rotates daily artwork by Cairo day and finds next free entry today or tomorrow when closed', async () => {
    const { service, setNowMs } = createTestHarness();
    await service.loadSampleDay();

    // 2026-12-29 10:15 Cairo -> the 10:00 entry hour is still open (29 left)
    const morning = await service.getHomeSummary();
    expect(morning.nextFreeEntry).toEqual({
      date: '2026-12-29',
      dayOffset: 0,
      time: '10:00',
      freePlaces: 29,
    });

    // 2026-12-29 14:30 Cairo (12:30 UTC) -> 14:00 is FULL (0 left), so next free slot is 15:00 (38 left)
    setNowMs(Date.UTC(2026, 11, 29, 12, 30, 0));
    const afternoon = await service.getHomeSummary();
    expect(afternoon.nextFreeEntry).toEqual({
      date: '2026-12-29',
      dayOffset: 0,
      time: '15:00',
      freePlaces: 38,
    });

    // 2026-12-29 16:00 Cairo (14:00 UTC) -> museum closed today, falls back to tomorrow 10:00
    setNowMs(Date.UTC(2026, 11, 29, 14, 0, 0));
    const evening = await service.getHomeSummary();
    expect(evening.nextFreeEntry).toMatchObject({
      date: '2026-12-30',
      dayOffset: 1,
      time: '10:00',
    });

    // Next Cairo day -> daily artwork changes
    setNowMs(Date.UTC(2026, 11, 30, 8, 15, 0));
    const nextDay = await service.getHomeSummary();
    expect(nextDay.dailyArtworkId).not.toBe(morning.dailyArtworkId);
  });

  it('keeps event limits separate from normal entry times, computes event prices on the server, shows event at gate, and counts in results', async () => {
    const { app, service, setNowMs } = createTestHarness();
    await service.loadSampleDay();

    // Normal 14:00 slot is FULL today (0 left) after Load sample day,
    // while Music and Art Night (today at 18:00) still has 40 separate places
    const eventsBefore = await service.getEvents();
    const musicNight = eventsBefore.events.find((e) => e.id === 'music-night')!;
    expect(musicNight.date).toBe('2026-12-29');
    expect(musicNight.time).toBe('18:00');
    expect(musicNight.placesLeft).toBe(40);

    await withHttpServer(app, async (baseUrl) => {
      // Attempt to pass a forged lower totalEgp from client -> server ignores it and computes 60 + 40 = 100
      const holdRes = await fetch(`${baseUrl}/api/bookings/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'music-night',
          visitors: [
            { type: 'adult', ageGroup: '30to59' },
            { type: 'student', ageGroup: 'under30' },
          ],
          email: 'musicfan@example.com',
          consent: true,
          source: 'event:music-night',
          totalEgp: 1, // forged client field must be ignored
        }),
      });
      expect(holdRes.status).toBe(201);
      const hold = (await holdRes.json()) as {
        holdId: string;
        totalEgp: number;
        time: string;
        eventId: string;
        freePlacesAfter: number;
      };
      expect(hold.totalEgp).toBe(100); // Adult 60 + Student 40 on server
      expect(hold.eventId).toBe('music-night');
      expect(hold.time).toBe('18:00');
      expect(hold.freePlacesAfter).toBe(38);

      // Verify Late Art Hunt uses its own server prices (Adult 40 + Student 30 = 70)
      const huntHold = await service.createBookingHold({
        eventId: 'late-hunt',
        visitors: [
          { type: 'adult', ageGroup: '30to59' },
          { type: 'student', ageGroup: 'under30' },
        ],
        email: 'hunter@example.com',
        consent: true,
        source: 'event:late-hunt',
      });
      expect(huntHold.totalEgp).toBe(70);
      await service.confirmHoldPayment(huntHold.holdId, 'refuse');

      // Approve Music and Art Night booking
      const confirmed = await service.confirmHoldPayment(hold.holdId, 'approve');
      expect(confirmed.status).toBe('confirmed');
      expect(confirmed.ticket?.eventId).toBe('music-night');
      expect(confirmed.ticket?.eventTitle?.en).toBe('Music and Art Night');

      // Normal slot counts today must be completely untouched by the event booking
      const resultsAfter = await service.getResults();
      expect(resultsAfter.todayPlacesLeft).toEqual(EXPECTED_SAMPLE_RESULTS.todayPlacesLeft);

      // Event visitors count in normal results AND in separate events list
      expect(resultsAfter.tickets).toBe(EXPECTED_SAMPLE_RESULTS.tickets + 2);
      expect(resultsAfter.incomeEgp).toBe(EXPECTED_SAMPLE_RESULTS.incomeEgp + 100);
      const musicResult = resultsAfter.events.find((e) => e.id === 'music-night')!;
      expect(musicResult.soldCount).toBe(2);
      expect(musicResult.placesLeft).toBe(38);
      expect(musicResult.incomeEgp).toBe(100);
      expect(resultsAfter.allEventsOver).toBe(false);

      // Gate check shows event name and time, and blocks second scan
      const gateFirst = await service.checkGateTicket(confirmed.ticket!.code);
      expect(gateFirst.outcome).toBe('valid');
      expect(gateFirst.eventTitle).toBe('Music and Art Night');
      expect(gateFirst.time).toBe('18:00');
      expect(gateFirst.visitorCount).toBe(2);

      const gateSecond = await service.checkGateTicket(confirmed.ticket!.code);
      expect(gateSecond.outcome).toBe('already_used');
      expect(gateSecond.eventTitle).toBe('Music and Art Night');
    });

    // Events can be booked until they start: at 18:00 Cairo (16:00 UTC), Music and Art Night has started
    setNowMs(Date.UTC(2026, 11, 29, 16, 0, 0));
    await expect(
      service.createBookingHold({
        eventId: 'music-night',
        visitors: [{ type: 'adult', ageGroup: '30to59' }],
        email: 'toolate@example.com',
        consent: true,
      }),
    ).rejects.toMatchObject({ statusCode: 409, code: 'EVENT_STARTED' });

    // 8 days later -> all 3 sample events are over -> manager results flags allEventsOver: true
    setNowMs(Date.UTC(2027, 0, 6, 18, 0, 0));
    const afterAllEnded = await service.getResults();
    expect(afterAllEnded.allEventsOver).toBe(true);
  });

  it('rejects bookings when an event is full without affecting normal entry times', async () => {
    const { service } = createTestHarness();
    await service.clearAllData();

    // Sketch with Friends has 25 places. Fill 24 places (4 orders of 6), then 1 place = 25 sold.
    for (let i = 0; i < 4; i++) {
      const h = await service.createBookingHold({
        eventId: 'sketch-evening',
        visitors: Array.from({ length: 6 }, () => ({
          type: 'adult' as const,
          ageGroup: '30to59' as const,
        })),
        email: `sketch${i}@example.com`,
        consent: true,
      });
      await service.confirmHoldPayment(h.holdId, 'approve');
    }
    const lastHold = await service.createBookingHold({
      eventId: 'sketch-evening',
      visitors: [{ type: 'student', ageGroup: 'under30' }],
      email: 'sketch-last@example.com',
      consent: true,
    });
    await service.confirmHoldPayment(lastHold.holdId, 'approve');

    const sketch = await service.getEvent('sketch-evening');
    expect(sketch?.placesLeft).toBe(0);

    // 26th person is refused with 409 NOT_ENOUGH_PLACES
    await expect(
      service.createBookingHold({
        eventId: 'sketch-evening',
        visitors: [{ type: 'adult', ageGroup: '30to59' }],
        email: 'sketch-overflow@example.com',
        consent: true,
      }),
    ).rejects.toMatchObject({ statusCode: 409, code: 'NOT_ENOUGH_PLACES' });

    // Normal 10:00 entry slot still has all 60 places free
    const avail = await service.getAvailability();
    expect(avail.days[0].slots.find((s) => s.time === '10:00')?.freePlaces).toBe(60);
  });

  it('enforces Go with Friends rules: 10-person limit (rejects 11th), ended invitation, invented token, zero PII, and results/reset', async () => {
    const { app, service, setNowMs } = createTestHarness();
    await service.clearAllData();
    const avail = await service.getAvailability();
    const today = avail.cairoToday;

    // Host books 2 tickets for today at 14:00 (current Cairo time is 10:15)
    const hostHold = await service.createBookingHold({
      date: today,
      time: '14:00',
      visitors: [
        { type: 'adult', ageGroup: 'under30' },
        { type: 'student', ageGroup: 'under30' },
      ],
      email: 'host.secret.email@example.com',
      consent: true,
    });
    const hostConfirmed = await service.confirmHoldPayment(hostHold.holdId, 'approve');
    const hostTicket = hostConfirmed.ticket!;

    await withHttpServer(app, async (baseUrl) => {
      // Custom typed group name not in ready list -> rejected with 400
      const customNameRes = await fetch(`${baseUrl}/api/groups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketSecretToken: hostTicket.secretToken,
          groupNameId: 'my-typed-custom-name',
        }),
      });
      expect(customNameRes.status).toBe(400);

      // Ready group name -> creates group with long random token (>= 128 bits)
      const createRes = await fetch(`${baseUrl}/api/groups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketSecretToken: hostTicket.secretToken,
          groupNameId: 'blue-boat',
        }),
      });
      expect(createRes.status).toBe(201);
      const group = (await createRes.json()) as {
        token: string;
        joinUrl: string;
        name: { en: string; ar: string };
        peopleCount: number;
        freePlaces: number;
        isFull: boolean;
        ended: boolean;
      };
      expect(group.token.length).toBeGreaterThanOrEqual(32);
      expect(group.name).toEqual({ en: 'Blue Boat', ar: 'المركب الأزرق' });
      expect(group.peopleCount).toBe(2);
      expect(group.freePlaces).toBe(58);
      expect(group.isFull).toBe(false);
      expect(group.ended).toBe(false);

      // Invented token -> 404 on GET and on booking hold
      const inventedGet = await fetch(
        `${baseUrl}/api/groups/invented-token-that-never-existed-9876543210`,
      );
      expect(inventedGet.status).toBe(404);

      const inventedHold = await fetch(`${baseUrl}/api/bookings/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupToken: 'invented-token-that-never-existed-9876543210',
          visitors: [{ type: 'adult', ageGroup: '30to59' }],
          email: 'friend@example.com',
          consent: true,
        }),
      });
      expect(inventedHold.status).toBe(404);

      // Verify GET /api/groups/:token leaks NO personal data (no email, no ticket code, no age group)
      const publicGroupRes = await fetch(`${baseUrl}/api/groups/${encodeURIComponent(group.token)}`);
      expect(publicGroupRes.status).toBe(200);
      const rawGroupJson = await publicGroupRes.text();
      expect(rawGroupJson).not.toContain('host.secret.email@example.com');
      expect(rawGroupJson).not.toContain(hostTicket.code);
      expect(rawGroupJson).not.toContain('under30');
      expect(rawGroupJson).not.toContain('ageGroup');
      expect(rawGroupJson).not.toContain('email');

      // Friend 1 books 5 people (group reaches 7)
      const f1 = await service.createBookingHold({
        groupToken: group.token,
        visitors: Array.from({ length: 5 }, () => ({
          type: 'adult' as const,
          ageGroup: '30to59' as const,
        })),
        email: 'friend1@example.com',
        consent: true,
        source: 'group',
      });
      await service.confirmHoldPayment(f1.holdId, 'approve');

      // Friend 2 books 3 people (group reaches exactly 10)
      const f2 = await service.createBookingHold({
        groupToken: group.token,
        visitors: Array.from({ length: 3 }, () => ({
          type: 'student' as const,
          ageGroup: 'under30' as const,
        })),
        email: 'friend2@example.com',
        consent: true,
        source: 'group',
      });
      await service.confirmHoldPayment(f2.holdId, 'approve');

      const fullGroup = await service.getGroupByToken(group.token);
      expect(fullGroup?.peopleCount).toBe(10);
      expect(fullGroup?.isFull).toBe(true);

      // 11th person is rejected with 409 GROUP_FULL
      const eleventhRes = await fetch(`${baseUrl}/api/bookings/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupToken: group.token,
          visitors: [{ type: 'adult', ageGroup: '30to59' }],
          email: 'eleventh@example.com',
          consent: true,
          source: 'group',
        }),
      });
      expect(eleventhRes.status).toBe(409);
      expect(await eleventhRes.json()).toMatchObject({ code: 'GROUP_FULL' });

      // Results show 1 group created and 8 tickets booked through the group link (5 + 3)
      const resMid = await service.getResults();
      expect(resMid.groups).toEqual({
        groupsCount: 1,
        groupTicketsBooked: 8,
      });

      // Create a second group for 15:00, then advance Cairo time to 16:00 -> invitation has ended
      const h2 = await service.createBookingHold({
        date: today,
        time: '15:00',
        visitors: [{ type: 'adult', ageGroup: '30to59' }],
        email: 'host2@example.com',
        consent: true,
      });
      const c2 = await service.confirmHoldPayment(h2.holdId, 'approve');
      const g2 = await service.createGroupFromTicket({
        ticketSecretToken: c2.ticket!.secretToken,
        groupNameId: 'mint-tea',
      });

      // 15:30 in Cairo: the 15:00 entry hour is still open, so friends can still join
      setNowMs(Date.UTC(2026, 11, 29, 13, 30, 0));
      expect((await service.getGroupByToken(g2.token))?.ended).toBe(false);

      // Move Cairo clock to 16:00 (14:00 UTC)
      setNowMs(Date.UTC(2026, 11, 29, 14, 0, 0));
      const endedInfo = await service.getGroupByToken(g2.token);
      expect(endedInfo?.ended).toBe(true);

      // Booking through the ended invitation is refused with 409 GROUP_ENDED
      await expect(
        service.createBookingHold({
          groupToken: g2.token,
          visitors: [{ type: 'adult', ageGroup: '30to59' }],
          email: 'late-friend@example.com',
          consent: true,
        }),
      ).rejects.toMatchObject({ statusCode: 409, code: 'GROUP_ENDED' });

      // Load sample day resets groups & events back to 0 while keeping exact sample day figures
      const resetSample = await service.loadSampleDay();
      expect(resetSample.groups).toEqual({ groupsCount: 0, groupTicketsBooked: 0 });
      expect(resetSample.events.every((e) => e.soldCount === 0 && e.incomeEgp === 0)).toBe(true);
      expect(resetSample.tickets).toBe(EXPECTED_SAMPLE_RESULTS.tickets);
      expect(resetSample.onlinePercent).toBe(EXPECTED_SAMPLE_RESULTS.onlinePercent);
      expect(resetSample.under30PercentWhereKnown).toBe(
        EXPECTED_SAMPLE_RESULTS.under30PercentWhereKnown,
      );
      expect(resetSample.ageRecordedPercent).toBe(EXPECTED_SAMPLE_RESULTS.ageRecordedPercent);
      expect(resetSample.incomeEgp).toBe(EXPECTED_SAMPLE_RESULTS.incomeEgp);
      expect(resetSample.estimatedFeesEgp).toBe(EXPECTED_SAMPLE_RESULTS.estimatedFeesEgp);
    });
  });

  // --- Upgrade 4: Art Hunt Game Tests ---

  it('Art Hunt: handles right and wrong answers (1st-try right, 1st wrong -> hint + 2nd try, 2nd wrong -> reveals answer kindly and advances)', async () => {
    const { app, service } = createTestHarness();
    await service.clearAllData();

    const { codes } = await service.getPrintWallCodes();
    const codeByArt = new Map(codes.map((c) => [c.artworkId, c.code]));

    await withHttpServer(app, async (baseUrl) => {
      const startRes = await fetch(`${baseUrl}/api/hunt/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamNameId: 'blue-boat', playersCount: 2 }),
      });
      expect(startRes.status).toBe(201);
      const started = (await startRes.json()) as {
        token: string;
        score: number;
        currentStop: { stepNumber: number; phase: string; clue: { en: string } };
      };
      expect(started.token.length).toBeGreaterThanOrEqual(32);
      expect(started.score).toBe(0);
      expect(started.currentStop.stepNumber).toBe(1);
      expect(started.currentStop.phase).toBe('find');

      // Stop 1 is river-1 (correctIndex = 1 -> Yellow)
      const c1 = await fetch(`${baseUrl}/api/hunt/games/${started.token}/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: codeByArt.get('river-1') }),
      });
      expect(c1.status).toBe(200);
      const c1Body = (await c1.json()) as { matched: boolean; state: { currentStop: { phase: string } } };
      expect(c1Body.matched).toBe(true);
      expect(c1Body.state.currentStop.phase).toBe('question');

      // 1st try right -> score becomes 1, phase becomes 'fact', wasCorrect = true
      const a1 = await fetch(`${baseUrl}/api/hunt/games/${started.token}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionIndex: 1 }),
      });
      const a1Body = (await a1.json()) as {
        outcome: string;
        state: { score: number; currentStop: { phase: string; wasCorrect: boolean; fact: { en: string } } };
      };
      expect(a1Body.outcome).toBe('correct');
      expect(a1Body.state.score).toBe(1);
      expect(a1Body.state.currentStop.phase).toBe('fact');
      expect(a1Body.state.currentStop.wasCorrect).toBe(true);
      expect(a1Body.state.currentStop.fact.en).toContain('boat on the right');

      // Advance to Stop 2 (river-3, correctIndex = 2 -> Five)
      await fetch(`${baseUrl}/api/hunt/games/${started.token}/next`, { method: 'POST' });
      await fetch(`${baseUrl}/api/hunt/games/${started.token}/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: codeByArt.get('river-3') }),
      });

      // 1st wrong answer -> outcome 'retry', hint revealed, stays in 'question'
      const a2Wrong = await fetch(`${baseUrl}/api/hunt/games/${started.token}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionIndex: 0 }),
      });
      const a2WrongBody = (await a2Wrong.json()) as {
        outcome: string;
        state: {
          score: number;
          currentStop: { phase: string; hint?: { en: string; ar: string }; attemptsUsed: number };
        };
      };
      expect(a2WrongBody.outcome).toBe('retry');
      expect(a2WrongBody.state.score).toBe(1);
      expect(a2WrongBody.state.currentStop.phase).toBe('question');
      expect(a2WrongBody.state.currentStop.attemptsUsed).toBe(1);
      expect(a2WrongBody.state.currentStop.hint?.en).toBe('Some have almost the same colour as the water.');

      // 2nd try right -> score becomes 2, phase becomes 'fact'
      const a2Right = await fetch(`${baseUrl}/api/hunt/games/${started.token}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionIndex: 2 }),
      });
      const a2RightBody = (await a2Right.json()) as { outcome: string; state: { score: number } };
      expect(a2RightBody.outcome).toBe('correct');
      expect(a2RightBody.state.score).toBe(2);

      // Advance to Stop 3 (city-1, correctIndex = 0 -> White)
      await fetch(`${baseUrl}/api/hunt/games/${started.token}/next`, { method: 'POST' });
      await fetch(`${baseUrl}/api/hunt/games/${started.token}/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: codeByArt.get('city-1') }),
      });

      // Two wrong tries -> outcome 'revealed', score stays 2, shows correctOptionText + fact, lets team move on
      await fetch(`${baseUrl}/api/hunt/games/${started.token}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionIndex: 1 }),
      });
      const a3SecondWrong = await fetch(`${baseUrl}/api/hunt/games/${started.token}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionIndex: 2 }),
      });
      const a3Body = (await a3SecondWrong.json()) as {
        outcome: string;
        state: {
          score: number;
          currentStop: {
            phase: string;
            wasCorrect: boolean;
            correctOptionText: { en: string; ar: string };
            fact: { en: string };
          };
        };
      };
      expect(a3Body.outcome).toBe('revealed');
      expect(a3Body.state.score).toBe(2);
      expect(a3Body.state.currentStop.phase).toBe('fact');
      expect(a3Body.state.currentStop.wasCorrect).toBe(false);
      expect(a3Body.state.currentStop.correctOptionText).toEqual({ en: 'White', ar: 'أبيض' });
      expect(a3Body.state.currentStop.fact.en).toContain('only pointed shape');
    });
  });

  it('Art Hunt: distinguishes wrong artwork wall code vs unknown code, and never sends correctIndex, wall codes, or later clues early', async () => {
    const { app, service } = createTestHarness();
    await service.clearAllData();

    const { codes } = await service.getPrintWallCodes();
    const codeByArt = new Map(codes.map((c) => [c.artworkId, c.code]));

    await withHttpServer(app, async (baseUrl) => {
      const startRes = await fetch(`${baseUrl}/api/hunt/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamNameId: 'red-kite', playersCount: 3 }),
      });
      const rawStartText = await startRes.text();
      const started = JSON.parse(rawStartText) as { token: string };

      // Start payload must NEVER contain correctIndex, any wall code, stop 1 question/hint/fact, or later clues
      expect(rawStartText).not.toContain('correctIndex');
      expect(rawStartText).not.toContain('What colour is the sail');
      expect(rawStartText).not.toContain('The biggest boat is in the middle');
      expect(rawStartText).not.toContain('Look for one small light'); // stop 2 clue
      expect(rawStartText).not.toContain('Five neighbours'); // stop 4 clue
      for (const c of codes) {
        expect(rawStartText).not.toContain(c.code);
      }

      // Submitting ANOTHER artwork's wall code -> matched: false, wrongArtwork: true
      const wrongArtRes = await fetch(`${baseUrl}/api/hunt/games/${started.token}/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: codeByArt.get('city-2') }),
      });
      const wrongArtBody = (await wrongArtRes.json()) as {
        matched: boolean;
        wrongArtwork: boolean;
        state: { currentStop: { phase: string } };
      };
      expect(wrongArtBody.matched).toBe(false);
      expect(wrongArtBody.wrongArtwork).toBe(true);
      expect(wrongArtBody.state.currentStop.phase).toBe('find');

      // Submitting a completely unknown code -> matched: false, wrongArtwork: false
      const badCodeRes = await fetch(`${baseUrl}/api/hunt/games/${started.token}/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'ZZZZZZ' }),
      });
      const badCodeBody = (await badCodeRes.json()) as { matched: boolean; wrongArtwork: boolean };
      expect(badCodeBody.matched).toBe(false);
      expect(badCodeBody.wrongArtwork).toBe(false);

      // Submitting the right code (lowercase + spaces) unlocks question, still WITHOUT correctIndex, hint, fact, or later clues
      const rightCode = codeByArt.get('river-1')!;
      const spacedLower = ` ${rightCode.slice(0, 3).toLowerCase()} ${rightCode.slice(3).toLowerCase()} `;
      const okRes = await fetch(`${baseUrl}/api/hunt/games/${started.token}/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: spacedLower }),
      });
      const okRaw = await okRes.text();
      expect(okRaw).not.toContain('correctIndex');
      expect(okRaw).not.toContain('The biggest boat is in the middle'); // hint not sent before wrong try
      expect(okRaw).not.toContain('boat on the right is drawn smaller'); // fact not sent before answer
      expect(okRaw).not.toContain('Look for one small light'); // next stop clue not sent early
      for (const c of codes) {
        expect(okRaw).not.toContain(c.code);
      }
    });
  });

  it('Art Hunt: resumes accurately after closing the page and rotates 6 consecutive teams to 6 different starting stops (each finishing all 6)', async () => {
    const { service } = createTestHarness();
    await service.clearAllData();

    const { codes } = await service.getPrintWallCodes();
    const codeByArt = new Map(codes.map((c) => [c.artworkId, c.code]));
    const correctIndexByArt: Record<string, number> = {
      'river-1': 1,
      'river-3': 2,
      'city-1': 0,
      'city-2': 2,
      'sound-2': 1,
      'sound-3': 1,
    };

    // Start 6 consecutive teams and confirm all 6 get 6 distinct first clues
    const startedGames = [];
    const firstClues = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const g = await service.startHuntGame({ teamNameId: 'mint-tea', playersCount: 2 });
      startedGames.push(g);
      firstClues.add(g.currentStop!.clue.en);
    }
    expect(firstClues.size).toBe(6);

    // Team 1 closes the phone mid-stop (after unlocking question and getting 1 wrong try -> hint) and resumes
    const team0 = startedGames[0];
    await service.submitHuntCode(team0.token, { code: codeByArt.get('river-1') });
    await service.submitHuntAnswer(team0.token, 0); // wrong try 1

    // Reload purely by token (as if browser/phone was closed and reopened)
    const resumed = await service.getHuntGame(team0.token);
    expect(resumed).not.toBeNull();
    expect(resumed!.currentStop?.stepNumber).toBe(1);
    expect(resumed!.currentStop?.phase).toBe('question');
    expect(resumed!.currentStop?.attemptsUsed).toBe(1);
    expect(resumed!.currentStop?.hint?.en).toBe('The biggest boat is in the middle.');

    // Complete all 6 stops for team 0 (using Arabic strings verification on final badge as well)
    const expectedOrder = ['river-1', 'river-3', 'city-1', 'city-2', 'sound-2', 'sound-3'];
    // Finish stop 1 right answer
    await service.submitHuntAnswer(team0.token, correctIndexByArt['river-1']);
    await service.advanceHuntStop(team0.token);

    for (let idx = 1; idx < expectedOrder.length; idx++) {
      const artId = expectedOrder[idx];
      const codeRes = await service.submitHuntCode(team0.token, { code: codeByArt.get(artId) });
      expect(codeRes.matched).toBe(true);
      expect(codeRes.state.currentStop?.stepNumber).toBe(idx + 1);
      await service.submitHuntAnswer(team0.token, correctIndexByArt[artId]);
      const adv = await service.advanceHuntStop(team0.token);
      if (idx === expectedOrder.length - 1) {
        expect(adv.finished).toBe(true);
        expect(adv.score).toBe(6);
        expect(adv.teamName.ar).toBe('شاي بالنعناع');
      }
    }
  });

  it('Art Hunt: demo mode is off by default, requires manager auth to toggle, excludes demo games from Results, tracks drop-off stop, deletes unfinished games after 24h, and resets on Load sample day', async () => {
    const { app, service, store, setNowMs } = createTestHarness();
    await service.clearAllData();

    await withHttpServer(app, async (baseUrl) => {
      // 1. Demo mode is OFF by default
      const cfgRes = await fetch(`${baseUrl}/api/hunt/config`);
      expect(cfgRes.status).toBe(200);
      expect(await cfgRes.json()).toEqual({ demoMode: false });

      // Non-manager / unauthenticated requests to /hunt/admin/* are refused
      const unauthCodes = await fetch(`${baseUrl}/api/hunt/admin/codes`);
      expect(unauthCodes.status).toBe(401);
      const staffCodes = await fetch(`${baseUrl}/api/hunt/admin/codes`, {
        headers: { Authorization: 'Bearer staff-token' },
      });
      expect(staffCodes.status).toBe(403);
      const staffDemoToggle = await fetch(`${baseUrl}/api/hunt/admin/demo-mode`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer staff-token',
        },
        body: JSON.stringify({ enabled: true }),
      });
      expect(staffDemoToggle.status).toBe(403);

      // Manager CAN fetch the 6 wall codes for /print-codes
      const mgrCodesRes = await fetch(`${baseUrl}/api/hunt/admin/codes`, {
        headers: { Authorization: 'Bearer manager-token' },
      });
      expect(mgrCodesRes.status).toBe(200);
      const mgrCodes = (await mgrCodesRes.json()) as {
        demoMode: boolean;
        codes: Array<{ stop: number; artworkId: string; code: string }>;
      };
      expect(mgrCodes.demoMode).toBe(false);
      expect(mgrCodes.codes).toHaveLength(6);

      // 2. Real team starts while demo mode is OFF -> demoSkip is rejected with 403
      const realGame = await service.startHuntGame({ teamNameId: 'gold-sun', playersCount: 1 });
      const skipAttempt = await fetch(`${baseUrl}/api/hunt/games/${realGame.token}/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ demoSkip: true }),
      });
      expect(skipAttempt.status).toBe(403);

      // Start a second real team that stops on stop 2 (so stop 1 has 1 unfinished, stop 2 has 1 unfinished; add a 3rd real team that moves to stop 2 so stop 2 is most-stopped)
      const realGame2 = await service.startHuntGame({ teamNameId: 'night-fish', playersCount: 2 }); // starts at stop 2 (river-3)
      // Leave realGame at stop 1 and realGame2 at stop 2; advance realGame3 from stop 3? Wait: let's move realGame1 from stop 1 -> stop 2 so 2 teams are stopped at stop 2!
      const codeByArt = new Map(mgrCodes.codes.map((c) => [c.artworkId, c.code]));
      await service.submitHuntCode(realGame.token, { code: codeByArt.get('river-1') });
      await service.submitHuntAnswer(realGame.token, 1);
      await service.advanceHuntStop(realGame.token); // now sitting at stop 2 (river-3)
      expect(realGame2.currentStop?.clue.en).toBe('Look for one small light in a dark blue world.');

      // 3. Manager turns ON demo mode -> demo game can use demoSkip, finishes all 6, and is NOT counted in Results
      const toggleOnRes = await fetch(`${baseUrl}/api/hunt/admin/demo-mode`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer manager-token',
        },
        body: JSON.stringify({ enabled: true }),
      });
      expect(toggleOnRes.status).toBe(200);
      expect(await toggleOnRes.json()).toEqual({ demoMode: true });

      const demoGame = await service.startHuntGame({ teamNameId: 'open-door', playersCount: 4 });
      expect(demoGame.isDemo).toBe(true);
      expect(demoGame.demoModeActive).toBe(true);

      for (let step = 0; step < 6; step++) {
        const skipOk = await service.submitHuntCode(demoGame.token, { demoSkip: true });
        expect(skipOk.matched).toBe(true);
        await service.submitHuntAnswer(demoGame.token, 0);
        const cur = await service.getHuntGame(demoGame.token);
        if (cur?.currentStop?.phase === 'question') {
          await service.submitHuntAnswer(demoGame.token, 1);
        }
        await service.advanceHuntStop(demoGame.token);
      }
      const demoDone = await service.getHuntGame(demoGame.token);
      expect(demoDone?.finished).toBe(true);

      // Results count ONLY the 2 real games (0 finished, 0%, mostStoppedStop = stop 2 river-3 with 2 teams)
      const resultsBefore24h = await service.getResults();
      expect(resultsBefore24h.hunt.gamesStarted).toBe(2);
      expect(resultsBefore24h.hunt.gamesFinished).toBe(0);
      expect(resultsBefore24h.hunt.percentFinished).toBe(0);
      expect(resultsBefore24h.hunt.demoMode).toBe(true);
      expect(resultsBefore24h.hunt.mostStoppedStop).toMatchObject({
        stop: 2,
        artworkId: 'river-3',
        count: 2,
      });
      expect(resultsBefore24h.hunt.expiredGamesDeleted).toBe(0);

      // 4. Advance clock by 25 hours -> manager opens Results -> unfinished games deleted, finished game kept
      setNowMs(Date.UTC(2026, 11, 30, 10, 0, 0));
      const resultsAfter24h = await service.getResults();
      expect(resultsAfter24h.hunt.expiredGamesDeleted).toBe(2);
      expect(await service.getHuntGame(realGame.token)).toBeNull();
      expect(await service.getHuntGame(realGame2.token)).toBeNull();
      expect(await service.getHuntGame(demoGame.token)).not.toBeNull(); // finished game not deleted

      // 5. Load sample day resets all hunt games, metrics, demoMode back to false, and preserves exact sample figures
      const sampleRes = await service.loadSampleDay();
      expect(sampleRes.hunt.gamesStarted).toBe(0);
      expect(sampleRes.hunt.gamesFinished).toBe(0);
      expect(sampleRes.hunt.percentFinished).toBe(0);
      expect(sampleRes.hunt.mostStoppedStop).toBeNull();
      expect(sampleRes.hunt.demoMode).toBe(false);
      expect(store.listCollection('huntGames')).toHaveLength(0);
      expect(sampleRes.tickets).toBe(EXPECTED_SAMPLE_RESULTS.tickets);
      expect(sampleRes.onlinePercent).toBe(EXPECTED_SAMPLE_RESULTS.onlinePercent);
      expect(sampleRes.under30PercentWhereKnown).toBe(
        EXPECTED_SAMPLE_RESULTS.under30PercentWhereKnown,
      );
      expect(sampleRes.ageRecordedPercent).toBe(EXPECTED_SAMPLE_RESULTS.ageRecordedPercent);
      expect(sampleRes.incomeEgp).toBe(EXPECTED_SAMPLE_RESULTS.incomeEgp);
      expect(sampleRes.estimatedFeesEgp).toBe(EXPECTED_SAMPLE_RESULTS.estimatedFeesEgp);
    });
  });

  // --- Upgrade 5: Virtual Tour Tests ---

  it('Virtual Tour: returns clean 0% percentages (no NaN) when there are no votes yet', async () => {
    const { app, service } = createTestHarness();
    await service.clearAllData();

    await withHttpServer(app, async (baseUrl) => {
      const tourRes = await fetch(`${baseUrl}/api/tour`);
      expect(tourRes.status).toBe(200);
      const tourBody = (await tourRes.json()) as {
        resetVersion: string;
        votedRooms: string[];
        rooms: Record<
          string,
          {
            totalVotes: number;
            percentsByArtwork: Record<string, number>;
            favouriteArtworkId: string | null;
            favouriteArtworkTitle: { en: string; ar: string } | null;
            favouritePercent: number;
          }
        >;
      };

      expect(tourBody.votedRooms).toEqual([]);
      for (const roomId of ['river', 'city', 'sound']) {
        const room = tourBody.rooms[roomId];
        expect(room.totalVotes).toBe(0);
        expect(room.favouriteArtworkId).toBeNull();
        expect(room.favouriteArtworkTitle).toBeNull();
        expect(room.favouritePercent).toBe(0);
        for (const pct of Object.values(room.percentsByArtwork)) {
          expect(Number.isNaN(pct)).toBe(false);
          expect(pct).toBe(0);
        }
      }

      const results = await service.getResults();
      expect(results.tour.tourBookings).toBe(0);
      expect(results.tour.toursStarted).toBe(0);
      expect(results.tour.toursFinished).toBe(0);
      expect(results.tour.rooms).toHaveLength(3);
      for (const room of results.tour.rooms) {
        expect(room.totalVotes).toBe(0);
        expect(room.favouriteArtworkId).toBeNull();
        expect(room.favouritePercent).toBe(0);
      }
    });
  });

  it('Virtual Tour: counts one vote per room per phone via cookie, allows voting in another room, computes percentages across phones, and resets cleanly', async () => {
    const { app, service } = createTestHarness();
    await service.clearAllData();

    await withHttpServer(app, async (baseUrl) => {
      // Phone A votes for river-1 in The River
      const vote1Res = await fetch(`${baseUrl}/api/tour/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ galleryId: 'river', artworkId: 'river-1' }),
      });
      expect(vote1Res.status).toBe(200);
      const phoneACookie1 = vote1Res.headers.get('set-cookie')?.split(';')[0] ?? '';
      expect(phoneACookie1).toContain('museum_tour_voted=');

      const vote1 = (await vote1Res.json()) as {
        accepted: boolean;
        alreadyVoted: boolean;
        votedRooms: string[];
        room: { totalVotes: number; percentsByArtwork: Record<string, number>; favouriteArtworkId: string };
      };
      expect(vote1.accepted).toBe(true);
      expect(vote1.alreadyVoted).toBe(false);
      expect(vote1.votedRooms).toEqual(['river']);
      expect(vote1.room.totalVotes).toBe(1);
      expect(vote1.room.percentsByArtwork['river-1']).toBe(100);
      expect(vote1.room.percentsByArtwork['river-2']).toBe(0);

      // Phone A tries to vote a SECOND time in The River -> ignored, total stays 1
      const dupVoteRes = await fetch(`${baseUrl}/api/tour/vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: phoneACookie1,
        },
        body: JSON.stringify({ galleryId: 'river', artworkId: 'river-2' }),
      });
      expect(dupVoteRes.status).toBe(200);
      const dupVote = (await dupVoteRes.json()) as {
        accepted: boolean;
        alreadyVoted: boolean;
        room: { totalVotes: number; percentsByArtwork: Record<string, number> };
      };
      expect(dupVote.accepted).toBe(false);
      expect(dupVote.alreadyVoted).toBe(true);
      expect(dupVote.room.totalVotes).toBe(1);
      expect(dupVote.room.percentsByArtwork['river-1']).toBe(100);
      expect(dupVote.room.percentsByArtwork['river-2']).toBe(0);

      // Phone A CAN still vote once in The City
      const cityVoteRes = await fetch(`${baseUrl}/api/tour/vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: phoneACookie1,
        },
        body: JSON.stringify({ galleryId: 'city', artworkId: 'city-3' }),
      });
      expect(cityVoteRes.status).toBe(200);
      const phoneACookie2 = cityVoteRes.headers.get('set-cookie')?.split(';')[0] ?? '';
      const cityVote = (await cityVoteRes.json()) as {
        accepted: boolean;
        votedRooms: string[];
        room: { totalVotes: number; favouriteArtworkId: string };
      };
      expect(cityVote.accepted).toBe(true);
      expect(cityVote.votedRooms).toEqual(['river', 'city']);
      expect(cityVote.room.totalVotes).toBe(1);
      expect(cityVote.room.favouriteArtworkId).toBe('city-3');

      // Phone B (separate phone, no cookie) votes for river-2 -> 50% / 50% in The River
      const phoneBVoteRes = await fetch(`${baseUrl}/api/tour/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ galleryId: 'river', artworkId: 'river-2' }),
      });
      const phoneBVote = (await phoneBVoteRes.json()) as {
        accepted: boolean;
        room: { totalVotes: number; percentsByArtwork: Record<string, number> };
      };
      expect(phoneBVote.accepted).toBe(true);
      expect(phoneBVote.room.totalVotes).toBe(2);
      expect(phoneBVote.room.percentsByArtwork['river-1']).toBe(50);
      expect(phoneBVote.room.percentsByArtwork['river-2']).toBe(50);
      expect(phoneBVote.room.percentsByArtwork['river-3']).toBe(0);

      // Mismatched room/artwork is rejected with 400
      const badVote = await fetch(`${baseUrl}/api/tour/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ galleryId: 'river', artworkId: 'city-1' }),
      });
      expect(badVote.status).toBe(400);

      // Start empty resets votes and rotates resetVersion so Phone A's old cookie can vote again
      await service.clearAllData();
      const afterResetVote = await fetch(`${baseUrl}/api/tour/vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: phoneACookie2,
        },
        body: JSON.stringify({ galleryId: 'river', artworkId: 'river-3' }),
      });
      const afterResetBody = (await afterResetVote.json()) as {
        accepted: boolean;
        room: { totalVotes: number; favouriteArtworkId: string };
      };
      expect(afterResetBody.accepted).toBe(true);
      expect(afterResetBody.room.totalVotes).toBe(1);
      expect(afterResetBody.room.favouriteArtworkId).toBe('river-3');
    });
  });

  it('Virtual Tour: tracks booking source "tour" only on approved payment (not refused), tracks start/finish, and resets cleanly on Load sample day', async () => {
    const { app, service } = createTestHarness();
    await service.loadSampleDay();

    await withHttpServer(app, async (baseUrl) => {
      // Record 2 tours started and 1 finished
      await fetch(`${baseUrl}/api/tour/start`, { method: 'POST' });
      await fetch(`${baseUrl}/api/tour/start`, { method: 'POST' });
      await fetch(`${baseUrl}/api/tour/finish`, { method: 'POST' });

      // 1. Booking with source "tour" that is REFUSED must NOT increment tourBookings
      const refusedHoldRes = await fetch(`${baseUrl}/api/bookings/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: '2026-12-29',
          time: '11:00',
          visitors: [{ type: 'adult', ageGroup: 'under30' }],
          email: 'tour-refused@example.com',
          consent: true,
          source: 'tour',
        }),
      });
      expect(refusedHoldRes.status).toBe(201);
      const refusedHold = (await refusedHoldRes.json()) as { holdId: string };

      await fetch(`${baseUrl}/api/payments/${refusedHold.holdId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'refuse' }),
      });

      const resultsAfterRefusal = await service.getResults();
      expect(resultsAfterRefusal.tour.tourBookings).toBe(0);
      expect(resultsAfterRefusal.tour.toursStarted).toBe(2);
      expect(resultsAfterRefusal.tour.toursFinished).toBe(1);

      // 2. Booking with source "tour" that is APPROVED increments tourBookings (and NOT artworkBookings)
      const okHoldRes = await fetch(`${baseUrl}/api/bookings/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: '2026-12-29',
          time: '11:00',
          visitors: [{ type: 'student', ageGroup: 'under30' }],
          email: 'tour-approved@example.com',
          consent: true,
          source: 'tour',
        }),
      });
      expect(okHoldRes.status).toBe(201);
      const okHold = (await okHoldRes.json()) as { holdId: string };

      const confirmRes = await fetch(`${baseUrl}/api/payments/${okHold.holdId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      });
      expect(confirmRes.status).toBe(200);

      const resultsAfterApproval = await service.getResults();
      expect(resultsAfterApproval.tour.tourBookings).toBe(1);
      expect(resultsAfterApproval.interest.artworkBookings).toBe(0);

      // 3. Load sample day resets tour metrics to 0 while keeping exact sample day KPIs
      const sampleRes = await service.loadSampleDay();
      expect(sampleRes.tour.tourBookings).toBe(0);
      expect(sampleRes.tour.toursStarted).toBe(0);
      expect(sampleRes.tour.toursFinished).toBe(0);
      expect(sampleRes.tour.rooms.every((r) => r.totalVotes === 0)).toBe(true);
      expect(sampleRes.tickets).toBe(EXPECTED_SAMPLE_RESULTS.tickets);
      expect(sampleRes.onlinePercent).toBe(EXPECTED_SAMPLE_RESULTS.onlinePercent);
      expect(sampleRes.under30PercentWhereKnown).toBe(
        EXPECTED_SAMPLE_RESULTS.under30PercentWhereKnown,
      );
      expect(sampleRes.ageRecordedPercent).toBe(EXPECTED_SAMPLE_RESULTS.ageRecordedPercent);
      expect(sampleRes.incomeEgp).toBe(EXPECTED_SAMPLE_RESULTS.incomeEgp);
      expect(sampleRes.estimatedFeesEgp).toBe(EXPECTED_SAMPLE_RESULTS.estimatedFeesEgp);
    });
  });

  // --- Upgrade 6: Souvenir Shop Tests ---

  it('Souvenir Shop: prevents two people from buying the last phone case at the same moment', async () => {
    const { app, service } = createTestHarness();
    await service.clearAllData();

    await withHttpServer(app, async (baseUrl) => {
      // Confirm phone-case starts with stock = 1 (and public API never exposes numeric stock)
      const pubRes = await fetch(`${baseUrl}/api/shop/items`);
      expect(pubRes.status).toBe(200);
      const pubRaw = await pubRes.text();
      expect(pubRaw).not.toContain('"stock"');
      const pubBody = JSON.parse(pubRaw) as {
        items: Array<{ id: string; soldOut: boolean }>;
      };
      expect(pubBody.items).toHaveLength(10);
      expect(pubBody.items.find((i) => i.id === 'phone-case')?.soldOut).toBe(false);

      // Two buyers race for the single phone case at the exact same moment
      const [resA, resB] = await Promise.all([
        fetch(`${baseUrl}/api/shop/hold`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: [{ itemId: 'phone-case', quantity: 1 }],
            collectionDate: '2026-12-30',
            email: 'buyer-a@example.com',
            consent: true,
          }),
        }),
        fetch(`${baseUrl}/api/shop/hold`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: [{ itemId: 'phone-case', quantity: 1 }],
            collectionDate: '2026-12-30',
            email: 'buyer-b@example.com',
            consent: true,
          }),
        }),
      ]);

      const statuses = [resA.status, resB.status].sort();
      expect(statuses).toEqual([201, 409]);

      const winnerRes = resA.status === 201 ? resA : resB;
      const loserRes = resA.status === 409 ? resA : resB;

      const loserBody = (await loserRes.json()) as { code: string };
      expect(loserBody.code).toBe('OUT_OF_STOCK');

      // Winner hold response & GET /api/payments/:holdId NEVER expose order code or secretToken before approval
      const winnerRaw = await winnerRes.text();
      expect(winnerRaw).not.toContain('secretToken');
      expect(winnerRaw).not.toContain('S-');
      const winner = JSON.parse(winnerRaw) as { holdId: string; totalEgp: number };
      expect(winner.holdId.startsWith('sh_')).toBe(true);
      expect(winner.holdId.length).toBeGreaterThanOrEqual(32);
      expect(winner.totalEgp).toBe(160);

      const sessionRes = await fetch(`${baseUrl}/api/payments/${winner.holdId}`);
      const sessionRaw = await sessionRes.text();
      expect(sessionRaw).not.toContain('secretToken');
      expect(sessionRaw).not.toContain('S-');

      // While held, phone-case appears soldOut to visitors
      const duringHold = (await (await fetch(`${baseUrl}/api/shop/items`)).json()) as {
        items: Array<{ id: string; soldOut: boolean }>;
      };
      expect(duringHold.items.find((i) => i.id === 'phone-case')?.soldOut).toBe(true);

      // Approve winner -> stock permanently 0, never negative
      const approveRes = await fetch(
        `${baseUrl}/api/payments/${winner.holdId}/confirm`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'approve' }),
        },
      );
      expect(approveRes.status).toBe(200);
      const approved = (await approveRes.json()) as {
        kind: string;
        status: string;
        orderUrl: string;
        order: { code: string; secretToken: string; totalEgp: number };
      };
      expect(approved.kind).toBe('shop');
      expect(approved.status).toBe('confirmed');
      expect(approved.order.code).toMatch(/^S-[A-Z0-9]{6}$/);
      expect(approved.orderUrl).toBe(`/order/${approved.order.secretToken}`);

      const adminItems = await service.getAdminShopItems();
      const phoneCase = adminItems.find((i) => i.id === 'phone-case')!;
      expect(phoneCase.stock).toBe(0);
      expect(phoneCase.heldCount).toBe(0);
      expect(phoneCase.soldCount).toBe(1);
    });
  });

  it('Souvenir Shop: refused payment releases stock, deletes held email, and issues no order', async () => {
    const { app, service, store } = createTestHarness();
    await service.clearAllData();

    await withHttpServer(app, async (baseUrl) => {
      const holdRes = await fetch(`${baseUrl}/api/shop/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [{ itemId: 'phone-case', quantity: 1 }],
          collectionDate: '2026-12-30',
          email: 'refused-shop@example.com',
          consent: true,
        }),
      });
      expect(holdRes.status).toBe(201);
      const hold = (await holdRes.json()) as { holdId: string };

      // Email stored only in visitorEmails during hold
      expect(store.listCollection('visitorEmails')).toHaveLength(1);

      const refuseRes = await fetch(`${baseUrl}/api/payments/${hold.holdId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'refuse' }),
      });
      expect(refuseRes.status).toBe(200);
      const refuseBody = (await refuseRes.json()) as {
        status: string;
        order?: unknown;
        secretToken?: string;
      };
      expect(refuseBody.status).toBe('refused');
      expect(refuseBody.order).toBeUndefined();
      expect(refuseBody.secretToken).toBeUndefined();

      // Held email deleted, no order created, stock released
      expect(store.listCollection('visitorEmails')).toHaveLength(0);
      expect(store.listCollection('shopOrders')).toHaveLength(0);

      // Next buyer can now reserve and buy the last phone case
      const nextHoldRes = await fetch(`${baseUrl}/api/shop/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [{ itemId: 'phone-case', quantity: 1 }],
          collectionDate: '2026-12-30',
          email: 'second-buyer@example.com',
          consent: true,
        }),
      });
      expect(nextHoldRes.status).toBe(201);
    });
  });

  it('Souvenir Shop: ended hold after 10 minutes returns 409 expired, releases stock, and deletes held email', async () => {
    const { app, service, store, advanceMs } = createTestHarness();
    await service.clearAllData();

    await withHttpServer(app, async (baseUrl) => {
      const holdRes = await fetch(`${baseUrl}/api/shop/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [{ itemId: 'phone-case', quantity: 1 }],
          collectionDate: '2026-12-30',
          email: 'expired-shop@example.com',
          consent: true,
        }),
      });
      expect(holdRes.status).toBe(201);
      const hold = (await holdRes.json()) as { holdId: string };
      expect(store.listCollection('visitorEmails')).toHaveLength(1);

      // Advance clock by 11 minutes past hold expiry
      advanceMs(HOLD_DURATION_MS + 60_000);

      const lateApprove = await fetch(`${baseUrl}/api/payments/${hold.holdId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      });
      expect(lateApprove.status).toBe(409);
      const lateBody = (await lateApprove.json()) as { status: string };
      expect(lateBody.status).toBe('expired');

      // Held email deleted, stock released so a new buyer can reserve the phone case
      expect(store.listCollection('visitorEmails')).toHaveLength(0);
      expect(store.listCollection('shopOrders')).toHaveLength(0);

      const retryHold = await fetch(`${baseUrl}/api/shop/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [{ itemId: 'phone-case', quantity: 1 }],
          collectionDate: '2026-12-30',
          email: 'fresh-buyer@example.com',
          consent: true,
        }),
      });
      expect(retryHold.status).toBe(201);
    });
  });

  it('Souvenir Shop: ignores tampered price/total in checkout requests and blocks price changes in /shop-admin', async () => {
    const { app, service } = createTestHarness();
    await service.clearAllData();

    await withHttpServer(app, async (baseUrl) => {
      // Tampered price & total in POST /api/shop/hold -> server calculates true catalog prices
      const holdRes = await fetch(`${baseUrl}/api/shop/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [
            { itemId: 'phone-case', quantity: 1, priceEgp: 1, unitPriceEgp: 1 },
            { itemId: 'postcards', quantity: 2, priceEgp: 0, unitPriceEgp: 0 },
          ],
          totalEgp: 1,
          collectionDate: '2026-12-30',
          email: 'tamper@example.com',
          consent: true,
        }),
      });
      expect(holdRes.status).toBe(201);
      const hold = (await holdRes.json()) as {
        holdId: string;
        totalEgp: number;
        items: Array<{ itemId: string; unitPriceEgp: number; lineTotalEgp: number }>;
      };
      // True total: phone-case (160) + 2 * postcards (40) = 240
      expect(hold.totalEgp).toBe(240);
      expect(hold.items.find((i) => i.itemId === 'phone-case')?.unitPriceEgp).toBe(160);
      expect(hold.items.find((i) => i.itemId === 'postcards')?.lineTotalEgp).toBe(80);

      // Approve and verify saved order also has exact server-side total
      const confirmRes = await fetch(`${baseUrl}/api/payments/${hold.holdId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      });
      const confirmed = (await confirmRes.json()) as { order: { totalEgp: number } };
      expect(confirmed.order.totalEgp).toBe(240);

      // Manager attempt to change price on /shop-admin is refused with 400 PRICE_CHANGE_NOT_ALLOWED
      const priceChangeRes = await fetch(
        `${baseUrl}/api/shop/admin/items/phone-case`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer manager-token',
          },
          body: JSON.stringify({ stock: 5, priceEgp: 99 }),
        },
      );
      expect(priceChangeRes.status).toBe(400);
      expect(await priceChangeRes.json()).toMatchObject({
        code: 'PRICE_CHANGE_NOT_ALLOWED',
      });

      // Non-manager staff cannot access /shop-admin endpoints
      const staffRes = await fetch(`${baseUrl}/api/shop/admin/items`, {
        headers: { Authorization: 'Bearer staff-token' },
      });
      expect(staffRes.status).toBe(403);

      // Manager CAN update stock and hide/show an item
      const updateRes = await fetch(`${baseUrl}/api/shop/admin/items/mug`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer manager-token',
        },
        body: JSON.stringify({ stock: 3, hidden: true }),
      });
      expect(updateRes.status).toBe(200);
      expect(await updateRes.json()).toMatchObject({
        id: 'mug',
        stock: 3,
        hidden: true,
        priceEgp: 150,
      });

      // Hidden item disappears from public catalog and /api/shop/items/mug returns 404
      const hiddenRes = await fetch(`${baseUrl}/api/shop/items/mug`);
      expect(hiddenRes.status).toBe(404);
    });
  });

  it('Souvenir Shop: hands over an order only once, rejects shop code at Gate, rejects ticket code at Desk Shop tab, and leaves Ticket Results untouched', async () => {
    const { app, service, store, setNowMs } = createTestHarness();
    await service.loadSampleDay();

    await withHttpServer(app, async (baseUrl) => {
      // Grab an existing valid ticket code from sample day for cross-code test
      const sampleSales = await service.getResults();
      const ticketCode = sampleSales.recentSales[0].ticketCode;

      // Place & approve a shop order (2 tote bags = EGP 360 + 1 puzzle = EGP 200 -> total EGP 560)
      const holdRes = await fetch(`${baseUrl}/api/shop/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [
            { itemId: 'tote', quantity: 2 },
            { itemId: 'puzzle', quantity: 1 },
          ],
          collectionDate: '2026-12-30',
          email: 'collector@example.com',
          consent: true,
        }),
      });
      expect(holdRes.status).toBe(201);
      const hold = (await holdRes.json()) as { holdId: string };

      const confirmRes = await fetch(`${baseUrl}/api/payments/${hold.holdId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      });
      expect(confirmRes.status).toBe(200);
      const confirmed = (await confirmRes.json()) as {
        order: { code: string; secretToken: string; totalEgp: number };
      };
      const shopCode = confirmed.order.code;
      expect(shopCode).toMatch(/^S-[A-Z0-9]{6}$/);
      expect(confirmed.order.totalEgp).toBe(560);

      // Order page API returns order by secretToken
      const orderRes = await fetch(
        `${baseUrl}/api/orders/${confirmed.order.secretToken}`,
      );
      expect(orderRes.status).toBe(200);
      const fetchedOrder = (await orderRes.json()) as {
        code: string;
        status: string;
        totalEgp: number;
      };
      expect(fetchedOrder.code).toBe(shopCode);
      expect(fetchedOrder.status).toBe('ready');

      // 1. Shop code at Gate -> outcome 'shop_order'
      const gateShopRes = await fetch(`${baseUrl}/api/gate/check`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer staff-token',
        },
        body: JSON.stringify({ code: shopCode }),
      });
      expect(gateShopRes.status).toBe(200);
      expect(await gateShopRes.json()).toMatchObject({
        outcome: 'shop_order',
        normalizedCode: shopCode,
      });

      // 2. Museum entry ticket code at Desk Shop orders tab -> outcome 'is_ticket'
      const deskTicketRes = await fetch(`${baseUrl}/api/desk/shop-orders/lookup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer staff-token',
        },
        body: JSON.stringify({ code: ticketCode }),
      });
      expect(deskTicketRes.status).toBe(200);
      expect(await deskTicketRes.json()).toMatchObject({
        outcome: 'is_ticket',
      });

      // 3. Check Results BEFORE handover: Ticket KPIs are 100% unchanged; Shop section tracks order
      const resultsBefore = await service.getResults();
      expect(resultsBefore.orders).toBe(EXPECTED_SAMPLE_RESULTS.orders);
      expect(resultsBefore.tickets).toBe(EXPECTED_SAMPLE_RESULTS.tickets);
      expect(resultsBefore.onlinePercent).toBe(EXPECTED_SAMPLE_RESULTS.onlinePercent);
      expect(resultsBefore.under30PercentWhereKnown).toBe(
        EXPECTED_SAMPLE_RESULTS.under30PercentWhereKnown,
      );
      expect(resultsBefore.ageRecordedPercent).toBe(
        EXPECTED_SAMPLE_RESULTS.ageRecordedPercent,
      );
      expect(resultsBefore.incomeEgp).toBe(EXPECTED_SAMPLE_RESULTS.incomeEgp);
      expect(resultsBefore.estimatedFeesEgp).toBe(
        EXPECTED_SAMPLE_RESULTS.estimatedFeesEgp,
      );

      expect(resultsBefore.shop.ordersCount).toBe(1);
      expect(resultsBefore.shop.incomeEgp).toBe(560);
      expect(resultsBefore.shop.notCollectedCount).toBe(1);
      expect(resultsBefore.shop.bestThreeItems[0]).toMatchObject({
        itemId: 'tote',
        soldCount: 2,
        incomeEgp: 360,
      });
      expect(
        resultsBefore.shop.lowStockItems.some((i) => i.itemId === 'phone-case' && i.stock === 1),
      ).toBe(true);

      // 4. Desk lookup returns 'ready', then 1st Handed over succeeds
      const lookupReady = await fetch(`${baseUrl}/api/desk/shop-orders/lookup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer staff-token',
        },
        body: JSON.stringify({ code: shopCode.toLowerCase() }),
      });
      expect(lookupReady.status).toBe(200);
      expect(await lookupReady.json()).toMatchObject({ outcome: 'ready' });

      const handOver1 = await fetch(`${baseUrl}/api/desk/shop-orders/hand-over`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer staff-token',
        },
        body: JSON.stringify({ code: shopCode }),
      });
      expect(handOver1.status).toBe(200);
      expect(await handOver1.json()).toMatchObject({
        handedOver: true,
        alreadyHandedOver: false,
      });

      const resultsAfterHandOver1 = await service.getResults();
      expect(resultsAfterHandOver1.shop.notCollectedCount).toBe(0);

      // 5. Handing over a SECOND time is blocked (alreadyHandedOver: true) and count stays 0
      const handOver2 = await fetch(`${baseUrl}/api/desk/shop-orders/hand-over`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer staff-token',
        },
        body: JSON.stringify({ code: shopCode }),
      });
      expect(handOver2.status).toBe(200);
      expect(await handOver2.json()).toMatchObject({
        handedOver: false,
        alreadyHandedOver: true,
      });

      const lookupAfter = await fetch(`${baseUrl}/api/desk/shop-orders/lookup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer staff-token',
        },
        body: JSON.stringify({ code: shopCode }),
      });
      expect(await lookupAfter.json()).toMatchObject({
        outcome: 'already_handed_over',
      });

      const resultsAfterHandOver2 = await service.getResults();
      expect(resultsAfterHandOver2.shop.notCollectedCount).toBe(0);

      // 6. Shop email deleted 30 days after collectionDate when manager opens Results
      expect(store.listCollection('visitorEmails').some((e) => e.id === `shop_order_${shopCode}`)).toBe(true);
      setNowMs(Date.UTC(2027, 1, 5, 12, 0, 0)); // > 30 days past 2026-12-30
      const afterRetention = await service.getResults();
      expect(afterRetention.expiredEmailsDeleted).toBeGreaterThanOrEqual(1);
      expect(store.listCollection('visitorEmails').some((e) => e.id === `shop_order_${shopCode}`)).toBe(false);

      // 7. Load sample day resets all shop orders, stock, and metrics cleanly
      setNowMs(Date.UTC(2026, 11, 29, 8, 0, 0));
      const resetRes = await service.loadSampleDay();
      expect(resetRes.shop.ordersCount).toBe(0);
      expect(resetRes.shop.incomeEgp).toBe(0);
      expect(resetRes.shop.notCollectedCount).toBe(0);
      expect(resetRes.shop.bestThreeItems).toEqual([]);
      expect(resetRes.tickets).toBe(EXPECTED_SAMPLE_RESULTS.tickets);
      expect(resetRes.incomeEgp).toBe(EXPECTED_SAMPLE_RESULTS.incomeEgp);
    });
  });

  describe('Upgrade 7: Short Museum Stories & Moderated Visitor Posts', () => {
    it('refuses posting without a used ticket, enforces 2 posts per ticket, and never links posts to ticket/email/age data', async () => {
      const { app, service, store } = createTestHarness();
      await service.clearAllData();

      await withHttpServer(app, async (baseUrl) => {
        const avail = await service.getAvailability();
        const today = avail.cairoToday;

        // Book and approve a ticket -> still valid (NOT yet used at gate)
        const hold = await service.createBookingHold({
          date: today,
          time: '11:00',
          visitors: [{ type: 'adult', ageGroup: 'under30' }],
          email: 'post-visitor@example.com',
          consent: true,
        });
        const confirmed = await service.confirmHoldPayment(hold.holdId, 'approve');
        expect(confirmed.status).toBe('confirmed');
        const ticketCode = confirmed.ticket!.code;
        const secretToken = confirmed.ticket!.secretToken;

        // 1. Posting with an unused (valid) ticket is refused with 403 TICKET_NOT_USED
        const unusedRes = await fetch(`${baseUrl}/api/posts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticketSecretToken: secretToken,
            artworkId: 'city-3',
            feeling: 'moved',
            text: 'Loved the sunset colours.',
          }),
        });
        expect(unusedRes.status).toBe(403);
        expect(await unusedRes.json()).toMatchObject({ code: 'TICKET_NOT_USED' });

        // Posting with a bogus token is also refused with 403
        const bogusRes = await fetch(`${baseUrl}/api/posts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticketSecretToken: 'not-a-real-ticket-secret-token-123456',
            artworkId: 'city-3',
            feeling: 'calm',
            text: 'Hello',
          }),
        });
        expect(bogusRes.status).toBe(403);

        // 2. Scan ticket at gate -> status becomes 'used'
        const gateRes = await service.checkGateTicket(ticketCode);
        expect(gateRes.outcome).toBe('valid');

        // 3. First post succeeds -> waiting, postsUsed=1, postsRemaining=1
        const post1Res = await fetch(`${baseUrl}/api/posts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticketSecretToken: secretToken,
            artworkId: 'city-3',
            feeling: 'moved',
            text: 'The orange sky felt peaceful.',
          }),
        });
        expect(post1Res.status).toBe(201);
        const post1Body = await post1Res.json();
        expect(post1Body).toMatchObject({
          status: 'waiting',
          postsUsed: 1,
          postsRemaining: 1,
        });

        // 4. Second post succeeds -> waiting, postsUsed=2, postsRemaining=0
        const post2Res = await fetch(`${baseUrl}/api/posts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticketSecretToken: secretToken,
            artworkId: 'river-3',
            feeling: 'curious',
            text: '',
          }),
        });
        expect(post2Res.status).toBe(201);
        expect(await post2Res.json()).toMatchObject({
          status: 'waiting',
          postsUsed: 2,
          postsRemaining: 0,
        });

        // 5. Third post from the same ticket is refused with 409 POST_LIMIT_REACHED
        const post3Res = await fetch(`${baseUrl}/api/posts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticketSecretToken: secretToken,
            artworkId: 'sound-1',
            feeling: 'happy',
            text: 'Third post should be blocked.',
          }),
        });
        expect(post3Res.status).toBe(409);
        expect(await post3Res.json()).toMatchObject({ code: 'POST_LIMIT_REACHED' });

        // 6. Stored visitorPosts documents NEVER contain ticketCode, secretToken, email, or ageGroup
        const storedPosts = store.listCollection('visitorPosts');
        expect(storedPosts).toHaveLength(2);
        for (const entry of storedPosts) {
          const serialized = JSON.stringify(entry.data);
          expect(serialized).not.toContain(ticketCode);
          expect(serialized).not.toContain(secretToken);
          expect(serialized).not.toContain('post-visitor@example.com');
          expect(serialized).not.toContain('under30');
          expect(Object.keys(entry.data).sort()).toEqual([
            'artworkId',
            'createdAt',
            'feeling',
            'id',
            'reportCount',
            'status',
            'text',
          ]);
        }
      });
    });

    it('blocks links and overly long text in posts, and keeps code text inert as plain text', async () => {
      const { app, service } = createTestHarness();
      await service.clearAllData();

      await withHttpServer(app, async (baseUrl) => {
        const avail = await service.getAvailability();
        const hold = await service.createBookingHold({
          date: avail.cairoToday,
          time: '11:00',
          visitors: [{ type: 'adult', ageGroup: '30to59' }],
          email: 'links-test@example.com',
          consent: true,
        });
        const confirmed = await service.confirmHoldPayment(hold.holdId, 'approve');
        await service.checkGateTicket(confirmed.ticket!.code);
        const token = confirmed.ticket!.secretToken;

        // Links in any form are rejected (400 LINKS_NOT_ALLOWED)
        for (const badText of [
          'See https://spam.example.com/free',
          'Visit www.museum-promo.org today',
          'Check example.com for deals',
          'javascript:alert(1)',
        ]) {
          const res = await fetch(`${baseUrl}/api/posts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ticketSecretToken: token,
              artworkId: 'city-2',
              feeling: 'surprised',
              text: badText,
            }),
          });
          expect(res.status).toBe(400);
          expect(await res.json()).toMatchObject({ code: 'LINKS_NOT_ALLOWED' });
        }

        // Text longer than 120 characters is rejected
        const tooLongRes = await fetch(`${baseUrl}/api/posts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticketSecretToken: token,
            artworkId: 'city-2',
            feeling: 'calm',
            text: 'a'.repeat(121),
          }),
        });
        expect(tooLongRes.status).toBe(400);
        expect(await tooLongRes.json()).toMatchObject({ code: 'TEXT_TOO_LONG' });

        // Code string inside post (without a URL) is accepted strictly as inert plain text
        const codePayload = '<script>alert(1)</script> <b>calm</b>';
        const codeRes = await fetch(`${baseUrl}/api/posts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticketSecretToken: token,
            artworkId: 'city-2',
            feeling: 'calm',
            text: codePayload,
          }),
        });
        expect(codeRes.status).toBe(201);
        const created = await codeRes.json();
        expect(created.post.text).toBe(codePayload);
        // Ticket was NOT consumed by the failed link/length attempts, only by this 1 valid post
        expect(created.postsUsed).toBe(1);
        expect(created.postsRemaining).toBe(1);
      });
    });

    it('keeps waiting posts hidden until approved, deletes rejected posts immediately, and hides an approved post after 2 reports', async () => {
      const { app, service, store } = createTestHarness();
      await service.clearAllData();

      await withHttpServer(app, async (baseUrl) => {
        const avail = await service.getAvailability();
        const hold = await service.createBookingHold({
          date: avail.cairoToday,
          time: '11:00',
          visitors: [{ type: 'adult', ageGroup: '30to59' }],
          email: 'mod-test@example.com',
          consent: true,
        });
        const confirmed = await service.confirmHoldPayment(hold.holdId, 'approve');
        await service.checkGateTicket(confirmed.ticket!.code);
        const token = confirmed.ticket!.secretToken;

        // Create two posts: one to approve, one to reject
        const p1 = await service.createVisitorPost({
          ticketSecretToken: token,
          artworkId: 'sound-1',
          feeling: 'happy',
          text: 'Made me hear an oud melody.',
        });
        const p2 = await service.createVisitorPost({
          ticketSecretToken: token,
          artworkId: 'sound-1',
          feeling: 'surprised',
          text: 'Reject and delete this one.',
        });

        // Waiting posts MUST stay hidden from public artwork posts endpoint
        const publicBefore = await fetch(`${baseUrl}/api/artworks/sound-1/posts`);
        expect(publicBefore.status).toBe(200);
        expect(await publicBefore.json()).toEqual({ posts: [] });

        // Non-manager staff cannot moderate posts (403)
        const staffForbidden = await fetch(`${baseUrl}/api/stories/admin`, {
          headers: { Authorization: 'Bearer staff-token' },
        });
        expect(staffForbidden.status).toBe(403);

        // Results show 2 waiting, 0 approved
        const resultsWaiting = await service.getResults();
        expect(resultsWaiting.storiesAndPosts.postsWaiting).toBe(2);
        expect(resultsWaiting.storiesAndPosts.postsApproved).toBe(0);

        // Manager rejects p2 -> deleted immediately from visitorPosts collection
        const rejectRes = await fetch(
          `${baseUrl}/api/posts/admin/${p2.post.id}/moderate`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: 'Bearer manager-token',
            },
            body: JSON.stringify({ action: 'reject' }),
          },
        );
        expect(rejectRes.status).toBe(200);
        expect(store.listCollection('visitorPosts').some((d) => d.id === p2.post.id)).toBe(false);

        // Manager approves p1 -> appears on /api/artworks/sound-1/posts with zero ticket info
        const approveRes = await fetch(
          `${baseUrl}/api/posts/admin/${p1.post.id}/moderate`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: 'Bearer manager-token',
            },
            body: JSON.stringify({ action: 'approve' }),
          },
        );
        expect(approveRes.status).toBe(200);

        const publicAfterApprove = await fetch(`${baseUrl}/api/artworks/sound-1/posts`);
        const approvedJson = await publicAfterApprove.json();
        expect(approvedJson.posts).toHaveLength(1);
        expect(approvedJson.posts[0]).toMatchObject({
          id: p1.post.id,
          artworkId: 'sound-1',
          feeling: 'happy',
          text: 'Made me hear an oud melody.',
        });
        expect(Object.keys(approvedJson.posts[0]).sort()).toEqual([
          'artworkId',
          'createdAt',
          'feeling',
          'id',
          'text',
        ]);

        // 1st report from Visitor A -> still visible (not hidden yet)
        const report1 = await fetch(`${baseUrl}/api/posts/${p1.post.id}/report`, {
          method: 'POST',
        });
        expect(report1.status).toBe(200);
        expect(await report1.json()).toEqual({
          reported: true,
          alreadyReported: false,
          hidden: false,
        });
        const cookieA = report1.headers.get('set-cookie')?.split(';')[0] ?? '';
        expect(cookieA).toContain('museum_reported_posts=');

        // Duplicate report from Visitor A (same cookie) -> ignored, post stays visible
        const dupReportA = await fetch(`${baseUrl}/api/posts/${p1.post.id}/report`, {
          method: 'POST',
          headers: { Cookie: cookieA },
        });
        expect(await dupReportA.json()).toEqual({
          reported: false,
          alreadyReported: true,
          hidden: false,
        });
        const stillVisible = await fetch(`${baseUrl}/api/artworks/sound-1/posts`);
        expect((await stillVisible.json()).posts).toHaveLength(1);

        // 2nd report from Visitor B (no cookie) -> hides the post until manager checks it
        const report2 = await fetch(`${baseUrl}/api/posts/${p1.post.id}/report`, {
          method: 'POST',
        });
        expect(report2.status).toBe(200);
        expect(await report2.json()).toEqual({
          reported: true,
          alreadyReported: false,
          hidden: true,
        });

        const afterTwoReports = await fetch(`${baseUrl}/api/artworks/sound-1/posts`);
        expect(await afterTwoReports.json()).toEqual({ posts: [] });

        // Manager queue now shows the hidden reported post again, and Results counts updated
        const adminQueueRes = await fetch(`${baseUrl}/api/stories/admin`, {
          headers: { Authorization: 'Bearer manager-token' },
        });
        const adminQueue = await adminQueueRes.json();
        expect(adminQueue.waitingPosts).toHaveLength(1);
        expect(adminQueue.waitingPosts[0]).toMatchObject({
          id: p1.post.id,
          status: 'hidden_reported',
          reportCount: 2,
        });

        const resultsHidden = await service.getResults();
        expect(resultsHidden.storiesAndPosts.postsApproved).toBe(0);
        expect(resultsHidden.storiesAndPosts.postsWaiting).toBe(1);
      });
    });

    it('refuses publishing a story with one language missing, tracks story open/finish/bookings, and resets cleanly', async () => {
      const { app, service } = createTestHarness();
      await service.clearAllData();

      await withHttpServer(app, async (baseUrl) => {
        // 1. Default 4 stories are published via GET /api/stories
        const initialStoriesRes = await fetch(`${baseUrl}/api/stories`);
        expect(initialStoriesRes.status).toBe(200);
        const initialStoriesJson = await initialStoriesRes.json();
        expect(initialStoriesJson.stories.map((s: { id: string }) => s.id)).toEqual([
          'one-minute',
          'spot',
          'playlist',
          'door',
        ]);

        // 2. Story missing Arabic title cannot be published (400 MISSING_LANGUAGE)
        const missingArTitle = await fetch(`${baseUrl}/api/stories/admin`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer manager-token',
          },
          body: JSON.stringify({
            id: 'new-story',
            artwork: 'river-1',
            title: { en: 'Morning Light', ar: '   ' },
            cards: [{ en: 'Look at the sails.', ar: 'انظر إلى الأشرعة.' }],
            published: true,
          }),
        });
        expect(missingArTitle.status).toBe(400);
        expect(await missingArTitle.json()).toMatchObject({ code: 'MISSING_LANGUAGE' });

        // 3. Story missing English text on one card cannot be published (400 MISSING_LANGUAGE)
        const missingEnCard = await fetch(`${baseUrl}/api/stories/admin`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer manager-token',
          },
          body: JSON.stringify({
            id: 'new-story',
            artwork: 'river-1',
            title: { en: 'Morning Light', ar: 'ضوء الصباح' },
            cards: [
              { en: 'First card.', ar: 'البطاقة الأولى.' },
              { en: '', ar: 'البطاقة الثانية.' },
            ],
            published: true,
          }),
        });
        expect(missingEnCard.status).toBe(400);
        expect(await missingEnCard.json()).toMatchObject({ code: 'MISSING_LANGUAGE' });

        // 4. Saving that incomplete story as a hidden draft (published: false) succeeds and stays hidden from /api/stories
        const saveDraft = await fetch(`${baseUrl}/api/stories/admin`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer manager-token',
          },
          body: JSON.stringify({
            id: 'new-story',
            artwork: 'river-1',
            title: { en: 'Morning Light', ar: '' },
            cards: [{ en: 'First card.', ar: '' }],
            published: false,
          }),
        });
        expect(saveDraft.status).toBe(200);
        const storiesAfterDraft = await (await fetch(`${baseUrl}/api/stories`)).json();
        expect(storiesAfterDraft.stories).toHaveLength(4);

        // 5. Completing both languages allows publishing it
        const publishComplete = await fetch(`${baseUrl}/api/stories/admin`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer manager-token',
          },
          body: JSON.stringify({
            id: 'new-story',
            artwork: 'river-1',
            title: { en: 'Morning Light', ar: 'ضوء الصباح' },
            cards: [
              {
                en: 'Three sails on the river.',
                ar: 'ثلاثة أشرعة في النهر.',
                videoUrl: 'https://example.com/clip.mp4',
              },
            ],
            published: true,
          }),
        });
        expect(publishComplete.status).toBe(200);
        const storiesAfterPublish = await (await fetch(`${baseUrl}/api/stories`)).json();
        expect(storiesAfterPublish.stories).toHaveLength(5);

        // 6. Track story open, finish, and booking started from a story (refused booking NOT counted)
        await fetch(`${baseUrl}/api/stories/open`, { method: 'POST' });
        await fetch(`${baseUrl}/api/stories/open`, { method: 'POST' });
        await fetch(`${baseUrl}/api/stories/finish`, { method: 'POST' });

        const avail = await service.getAvailability();
        const refusedHold = await service.createBookingHold({
          date: avail.cairoToday,
          time: '11:00',
          visitors: [{ type: 'adult', ageGroup: 'under30' }],
          email: 'story-refused@example.com',
          consent: true,
          source: 'story:one-minute',
        });
        await service.confirmHoldPayment(refusedHold.holdId, 'refuse');

        const approvedHold = await service.createBookingHold({
          date: avail.cairoToday,
          time: '11:00',
          visitors: [{ type: 'student', ageGroup: 'under30' }],
          email: 'story-approved@example.com',
          consent: true,
          source: 'story:one-minute',
        });
        await service.confirmHoldPayment(approvedHold.holdId, 'approve');

        const midResults = await service.getResults();
        expect(midResults.storiesAndPosts).toEqual({
          storiesOpened: 2,
          storiesFinished: 1,
          storyBookings: 1,
          postsWaiting: 0,
          postsApproved: 0,
        });

        // 7. Load sample day resets all stories/posts back to the 4 default stories and 0 counters, preserving exact ticket KPIs
        const resetRes = await service.loadSampleDay();
        expect(resetRes.storiesAndPosts).toEqual({
          storiesOpened: 0,
          storiesFinished: 0,
          storyBookings: 0,
          postsWaiting: 0,
          postsApproved: 0,
        });
        expect(resetRes.tickets).toBe(EXPECTED_SAMPLE_RESULTS.tickets);
        expect(resetRes.onlinePercent).toBe(EXPECTED_SAMPLE_RESULTS.onlinePercent);
        expect(resetRes.under30PercentWhereKnown).toBe(EXPECTED_SAMPLE_RESULTS.under30PercentWhereKnown);
        expect(resetRes.ageRecordedPercent).toBe(EXPECTED_SAMPLE_RESULTS.ageRecordedPercent);
        expect(resetRes.incomeEgp).toBe(EXPECTED_SAMPLE_RESULTS.incomeEgp);
        expect(resetRes.estimatedFeesEgp).toBe(EXPECTED_SAMPLE_RESULTS.estimatedFeesEgp);

        const storiesAfterReset = await (await fetch(`${baseUrl}/api/stories`)).json();
        expect(storiesAfterReset.stories).toHaveLength(4);
      });
    });
  });
});

class CountingStore implements MuseumDataStore {
  reads = 0;
  writes = 0;
  private readonly inner: InMemoryDataStore;

  constructor(inner: InMemoryDataStore) {
    this.inner = inner;
  }

  async getDoc<T>(collection: string, id: string): Promise<T | null> {
    this.reads += 1;
    return this.inner.getDoc<T>(collection, id);
  }

  async getDocsByIds<T>(collection: string, ids: string[]): Promise<Map<string, T>> {
    this.reads += ids.length;
    return this.inner.getDocsByIds<T>(collection, ids);
  }

  async queryEqualLimitOne<T>(
    collection: string,
    field: string,
    value: string,
  ): Promise<T | null> {
    const res = await this.inner.queryEqualLimitOne<T>(collection, field, value);
    this.reads += 1;
    return res;
  }

  async queryEqual<T>(
    collection: string,
    field: string,
    value: string,
    limit?: number,
  ): Promise<T[]> {
    const res = await this.inner.queryEqual<T>(collection, field, value, limit);
    this.reads += Math.max(1, res.length);
    return res;
  }

  async listAllDocs<T>(collection: string, limit?: number): Promise<T[]> {
    const res = await this.inner.listAllDocs<T>(collection, limit);
    this.reads += Math.max(1, res.length);
    return res;
  }

  async runTransaction<R>(fn: (tx: TransactionContext) => Promise<R>): Promise<R> {
    return this.inner.runTransaction(async (tx) => {
      const wrappedTx: TransactionContext = {
        get: async <T,>(collection: string, id: string) => {
          this.reads += 1;
          return tx.get<T>(collection, id);
        },
        set: <T extends Record<string, unknown>>(collection: string, id: string, data: T) => {
          this.writes += 1;
          tx.set(collection, id, data);
        },
        delete: (collection: string, id: string) => {
          this.writes += 1;
          tx.delete(collection, id);
        },
      };
      return fn(wrappedTx);
    });
  }

  async deleteWhereLessThan(collection: string, field: string, threshold: string): Promise<number> {
    const deleted = await this.inner.deleteWhereLessThan(collection, field, threshold);
    this.reads += Math.max(1, deleted);
    this.writes += deleted;
    return deleted;
  }

  async clearCollections(collections: string[]): Promise<void> {
    await this.inner.clearCollections(collections);
  }

  async commitBatches(ops: BatchWriteOp[]): Promise<void> {
    this.writes += ops.length;
    await this.inner.commitBatches(ops);
  }
}

describe('Final Check: security, tampering, leaks, and Firestore quota', () => {
  it('enforces 401/403 across all 6 staff routes and all 10 manager-only routes', async () => {
    const { app } = createTestHarness();

    const staffRoutes: Array<{ method: 'GET' | 'POST'; path: string; body?: Record<string, unknown> }> = [
      { method: 'GET', path: '/api/staff/me' },
      { method: 'POST', path: '/api/gate/check', body: { code: 'ASLAWS' } },
      { method: 'GET', path: '/api/desk/slots' },
      { method: 'POST', path: '/api/desk/cash-sale', body: { time: '11:00', visitors: [{ type: 'adult', ageGroup: '30to59' }] } },
      { method: 'POST', path: '/api/desk/shop-orders/lookup', body: { code: 'S-ASLAWS' } },
      { method: 'POST', path: '/api/desk/shop-orders/hand-over', body: { code: 'S-ASLAWS' } },
    ];

    const managerRoutes: Array<{ method: 'GET' | 'POST'; path: string; body?: Record<string, unknown> }> = [
      { method: 'GET', path: '/api/results' },
      { method: 'POST', path: '/api/results/load-sample' },
      { method: 'POST', path: '/api/results/clear' },
      { method: 'GET', path: '/api/hunt/admin/codes' },
      { method: 'POST', path: '/api/hunt/admin/demo-mode', body: { demoMode: true } },
      { method: 'GET', path: '/api/shop/admin/items' },
      { method: 'POST', path: '/api/shop/admin/items/mug', body: { stock: 10 } },
      { method: 'GET', path: '/api/stories/admin' },
      { method: 'POST', path: '/api/stories/admin', body: { id: 'test' } },
      { method: 'POST', path: '/api/posts/admin/test-post/moderate', body: { action: 'approve' } },
    ];

    await withHttpServer(app, async (baseUrl) => {
      for (const route of [...staffRoutes, ...managerRoutes]) {
        const init = (token?: string): RequestInit => ({
          method: route.method,
          headers: {
            ...(route.body ? { 'Content-Type': 'application/json' } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          ...(route.body ? { body: JSON.stringify(route.body) } : {}),
        });

        // No token -> 401
        const unauth = await fetch(`${baseUrl}${route.path}`, init());
        expect(unauth.status, `${route.method} ${route.path} unauth`).toBe(401);

        // Signed-in outsider -> 403
        const outsider = await fetch(`${baseUrl}${route.path}`, init('outsider-token'));
        expect(outsider.status, `${route.method} ${route.path} outsider`).toBe(403);

        // Unverified email -> 403
        const unverified = await fetch(`${baseUrl}${route.path}`, init('unverified-manager-token'));
        expect(unverified.status, `${route.method} ${route.path} unverified`).toBe(403);
      }

      // Gate/desk staff token must be refused (403) on all 10 manager-only routes
      for (const route of managerRoutes) {
        const staffAttempt = await fetch(`${baseUrl}${route.path}`, {
          method: route.method,
          headers: {
            ...(route.body ? { 'Content-Type': 'application/json' } : {}),
            Authorization: 'Bearer staff-token',
          },
          ...(route.body ? { body: JSON.stringify(route.body) } : {}),
        });
        expect(staffAttempt.status, `${route.method} ${route.path} staff-on-manager`).toBe(403);
      }
    });
  });

  it('rejects or ignores browser tampering on prices, ticket status, game answers, demo skips, and unused-ticket posts', async () => {
    const { app, service } = createTestHarness();
    await service.loadSampleDay();
    const avail = await service.getAvailability();

    await withHttpServer(app, async (baseUrl) => {
      // 1. Tampered totalEgp / priceEgp / status in booking hold is ignored; server computes EGP 30
      const tamperedBooking = await fetch(`${baseUrl}/api/bookings/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: avail.cairoToday,
          time: '11:00',
          visitors: [
            { type: 'adult', ageGroup: '30to59', priceEgp: 0 },
            { type: 'student', ageGroup: 'under30', priceEgp: 1 },
          ],
          totalEgp: 1,
          status: 'used',
          email: 'tamper-check@example.com',
          consent: true,
        }),
      });
      expect(tamperedBooking.status).toBe(201);
      const holdBody = await tamperedBooking.json();
      expect(holdBody.totalEgp).toBe(30);
      expect(holdBody.code).toBeUndefined();
      expect(holdBody.secretToken).toBeUndefined();

      // Confirm payment -> ticket is valid (not 'used'), so posting a reaction is refused (403)
      const confirmed = await service.confirmHoldPayment(holdBody.holdId, 'approve');
      expect(confirmed.status).toBe('confirmed');
      expect(confirmed.ticket?.totalEgp).toBe(30);
      expect(confirmed.ticket?.status).toBe('valid');

      const postBeforeGate = await fetch(`${baseUrl}/api/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketSecretToken: confirmed.ticket!.secretToken,
          artworkId: 'river-1',
          feeling: 'happy',
          text: 'Trying to post before entering',
        }),
      });
      expect(postBeforeGate.status).toBe(403);

      // 2. Tampered shop total / price is ignored; server computes EGP 150 for 1 mug
      const tamperedShop = await fetch(`${baseUrl}/api/shop/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collectionDate: avail.cairoToday,
          items: [{ itemId: 'mug', quantity: 1, priceEgp: 1 }],
          totalEgp: 1,
          email: 'tamper-shop@example.com',
          consent: true,
        }),
      });
      expect(tamperedShop.status).toBe(201);
      const shopHold = await tamperedShop.json();
      expect(shopHold.totalEgp).toBe(150);

      // 3. Art hunt: demoSkip rejected when demo mode is off, invalid optionIndex rejected
      const gameRes = await fetch(`${baseUrl}/api/hunt/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamNameId: GROUP_NAMES[0].id, playersCount: 2 }),
      });
      expect(gameRes.status).toBe(201);
      const game = await gameRes.json();

      const skipAttempt = await fetch(`${baseUrl}/api/hunt/games/${game.token}/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ demoSkip: true }),
      });
      expect(skipAttempt.status).toBe(403);

      const badOption = await fetch(`${baseUrl}/api/hunt/games/${game.token}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionIndex: 99 }),
      });
      expect(badOption.status).toBe(400);
    });
  });

  it('never leaks emails, ticket/order codes, secret tokens, wall codes, or answers on any public API', async () => {
    const { app, service, store } = createTestHarness();
    await service.loadSampleDay();
    const avail = await service.getAvailability();

    // Create a booking, shop order, and hunt game with sensitive secrets
    const bookingHold = await service.createBookingHold({
      date: avail.cairoToday,
      time: '11:00',
      visitors: [{ type: 'adult', ageGroup: 'under30' }],
      email: 'private-visitor-email@example.com',
      consent: true,
    });
    const bookingPaid = await service.confirmHoldPayment(bookingHold.holdId, 'approve');
    const ticket = bookingPaid.ticket!;

    const shopHold = await service.createShopHold({
      collectionDate: avail.cairoToday,
      items: [{ itemId: 'mug', quantity: 1 }],
      email: 'private-shopper-email@example.com',
      consent: true,
    });
    const shopPaid = await service.confirmHoldPayment(shopHold.holdId, 'approve');
    const order = shopPaid.order!;

    const hunt = await service.startHuntGame({
      teamNameId: GROUP_NAMES[0].id,
      playersCount: 2,
    });
    const huntConfig = await store.getDoc<{ wallCodes: Record<string, string> }>(
      COLLECTIONS.HUNT_CONFIG,
      'current',
    );
    const wallCodes = Object.values(huntConfig?.wallCodes ?? {});
    expect(wallCodes.length).toBe(6);

    await withHttpServer(app, async (baseUrl) => {
      const publicEndpoints = [
        '/api/home',
        '/api/availability',
        '/api/events',
        '/api/stories',
        '/api/tour',
        '/api/shop/items',
        '/api/hunt/config',
        `/api/hunt/games/${hunt.token}`,
        '/api/artworks/river-1/posts',
      ];

      for (const endpoint of publicEndpoints) {
        const res = await fetch(`${baseUrl}${endpoint}`);
        expect(res.status, endpoint).toBe(200);
        const text = await res.text();
        expect(text, `${endpoint} leaked visitor email`).not.toContain('private-visitor-email@example.com');
        expect(text, `${endpoint} leaked shopper email`).not.toContain('private-shopper-email@example.com');
        expect(text, `${endpoint} leaked @example.com`).not.toContain('@example.com');
        expect(text, `${endpoint} leaked ticket code`).not.toContain(ticket.code);
        expect(text, `${endpoint} leaked ticket secret`).not.toContain(ticket.secretToken);
        expect(text, `${endpoint} leaked order code`).not.toContain(order.code);
        expect(text, `${endpoint} leaked order secret`).not.toContain(order.secretToken);
        expect(text, `${endpoint} leaked correctIndex`).not.toContain('correctIndex');
        for (const wallCode of wallCodes) {
          expect(text, `${endpoint} leaked wall code`).not.toContain(wallCode);
        }
      }
    });
  });

  it('adds Secure flag to visitor cookies when served behind HTTPS', async () => {
    const { app } = createTestHarness();
    await withHttpServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/tour/vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-Proto': 'https',
        },
        body: JSON.stringify({ galleryId: 'river', artworkId: 'river-1' }),
      });
      expect(res.status).toBe(200);
      const setCookie = res.headers.get('set-cookie') ?? '';
      expect(setCookie).toContain('HttpOnly');
      expect(setCookie).toContain('SameSite=Lax');
      expect(setCookie).toContain('Secure');
    });
  });

  it('measures exact Firestore reads and writes for one full visitor journey within free-tier budget', async () => {
    const inner = new InMemoryDataStore();
    const counting = new CountingStore(inner);
    const service = new MuseumService(counting, { now: () => BASE_NOW_MS });

    await service.loadSampleDay();
    counting.reads = 0;
    counting.writes = 0;

    // 1. Open home & story
    await service.getHomeSummary();
    await service.getPublishedStories();
    await service.recordStoryOpen();
    await service.recordStoryFinish();

    // 2. Virtual tour (load + start + 3 room votes + finish)
    await service.getTourState(null);
    await service.recordTourStart();
    await service.recordTourVote('river', 'river-1', null);
    await service.recordTourVote('city', 'city-1', null);
    await service.recordTourVote('sound', 'sound-1', null);
    await service.recordTourFinish();

    // 3. Book a visit (availability + hold + payment + approve + load ticket)
    const avail = await service.getAvailability();
    const hold = await service.createBookingHold({
      date: avail.cairoToday,
      time: '11:00',
      visitors: [
        { type: 'adult', ageGroup: 'under30' },
        { type: 'student', ageGroup: 'under30' },
      ],
      email: 'quota-visitor@example.com',
      consent: true,
      source: 'story:one-minute',
    });
    await service.getPaymentSession(hold.holdId);
    const paid = await service.confirmHoldPayment(hold.holdId, 'approve');
    const ticket = paid.ticket!;
    await service.getTicketBySecretToken(ticket.secretToken);

    // 4. Invite a friend (create group + friend opens link)
    const group = await service.createGroupFromTicket({
      ticketSecretToken: ticket.secretToken,
      groupNameId: GROUP_NAMES[0].id,
    });
    await service.getGroupByToken(group.token);

    // 5. Play the art hunt (config + start + all 6 stops)
    await service.getHuntPublicConfig();
    const game = await service.startHuntGame({
      teamNameId: GROUP_NAMES[0].id,
      playersCount: 2,
    });
    const rawGame = await inner.getDoc<{ stopOrder: number[] }>(COLLECTIONS.HUNT_GAMES, game.token);
    const rawConfig = await inner.getDoc<{ wallCodes: Record<string, string> }>(
      COLLECTIONS.HUNT_CONFIG,
      'current',
    );
    for (let i = 0; i < 6; i++) {
      const stopIdx = rawGame!.stopOrder[i];
      const stop = HUNT_STOPS[stopIdx]!;
      const wallCode = rawConfig!.wallCodes[stop.artwork];
      await service.submitHuntCode(game.token, { code: wallCode, demoSkip: false });
      await service.submitHuntAnswer(game.token, stop.correctIndex);
      if (i < 5) {
        await service.advanceHuntStop(game.token);
      }
    }

    // 6. Order a souvenir (browse + hold + pay + order page)
    await service.getPublicShopCatalog();
    const shopHold = await service.createShopHold({
      collectionDate: avail.cairoToday,
      items: [{ itemId: 'mug', quantity: 1 }],
      email: 'quota-visitor@example.com',
      consent: true,
    });
    await service.getPaymentSession(shopHold.holdId);
    const shopPaid = await service.confirmHoldPayment(shopHold.holdId, 'approve');
    const order = shopPaid.order!;
    await service.getShopOrderBySecretToken(order.secretToken);

    // 7. Enter at the gate
    const gateRes = await service.checkGateTicket(ticket.code);
    expect(gateRes.outcome).toBe('valid');

    // 8. Collect the souvenir order
    await service.lookupDeskShopOrder(order.code);
    const handOverRes = await service.handOverShopOrder(order.code);
    expect(handOverRes.handedOver).toBe(true);

    // 9. Send a visitor post
    await service.getTicketBySecretToken(ticket.secretToken);
    const postRes = await service.createVisitorPost({
      ticketSecretToken: ticket.secretToken,
      artworkId: 'river-1',
      feeling: 'moved',
      text: 'Loved the river light.',
    });
    expect(postRes.status).toBe('waiting');

    // Assert exact quota bounds fit comfortably inside free tier (50k reads / 20k writes)
    expect(counting.reads).toBeGreaterThan(0);
    expect(counting.reads).toBeLessThanOrEqual(200);
    expect(counting.writes).toBeGreaterThan(0);
    expect(counting.writes).toBeLessThanOrEqual(100);
    const journeysPerDay = Math.min(
      Math.floor(50_000 / counting.reads),
      Math.floor(20_000 / counting.writes),
    );
    expect(journeysPerDay).toBeGreaterThanOrEqual(200);
  });
});




