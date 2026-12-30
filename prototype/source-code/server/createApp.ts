import express, { type NextFunction, type Request, type Response } from 'express';
import {
  ARTWORKS,
  GALLERIES,
  getArtworkById,
  getArtworksForGallery,
  getGalleryById,
  getNextArtwork,
  type GalleryId,
} from '../shared/catalog.ts';
import type { StaffRole } from '../shared/types.ts';
import type { VerifiedUser } from './firebaseAdmin.ts';
import {
  MuseumService,
  MuseumServiceError,
  type ParsedReportedPostsCookie,
  type ParsedTourVoteCookie,
} from './museumService.ts';
import type { ArtistPhotoService } from './artistPhotos.ts';
import { rateLimit } from './rateLimit.ts';
import {
  getStaffAccessConfig,
  resolveStaffRole,
  type StaffAccessConfig,
} from './staffConfig.ts';

export interface StaffRequest extends Request {
  staffUser?: {
    email: string;
    role: StaffRole;
  };
}

export interface CreateApiAppOptions {
  service: MuseumService;
  photos?: ArtistPhotoService;
  verifyToken: (idToken: string) => Promise<VerifiedUser>;
  getStaffConfig?: () => StaffAccessConfig;
  /** Turns on request limits for visitors. The real server always sets this. */
  limitRequests?: boolean;
}

const TOUR_VOTE_COOKIE_NAME = 'museum_tour_voted';
const VALID_GALLERY_IDS = new Set<GalleryId>(GALLERIES.map((g) => g.id));

function parseTourVoteCookie(cookieHeader: string | undefined): ParsedTourVoteCookie | null {
  if (!cookieHeader || typeof cookieHeader !== 'string') return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${TOUR_VOTE_COOKIE_NAME}=`)) continue;
    const rawVal = trimmed.slice(TOUR_VOTE_COOKIE_NAME.length + 1).trim();
    let decoded = rawVal;
    try {
      decoded = decodeURIComponent(rawVal);
    } catch {
      return null;
    }
    const colonIdx = decoded.indexOf(':');
    if (colonIdx <= 0) return null;
    const version = decoded.slice(0, colonIdx);
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(version)) return null;
    const roomsPart = decoded.slice(colonIdx + 1);
    const rooms = Array.from(
      new Set(
        roomsPart
          .split(',')
          .map((s) => s.trim())
          .filter((s): s is GalleryId => VALID_GALLERY_IDS.has(s as GalleryId)),
      ),
    );
    return { version, rooms };
  }
  return null;
}

function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') {
    return proto.split(',')[0]?.trim().toLowerCase() === 'https';
  }
  return false;
}

function setTourVoteCookie(
  req: Request,
  res: Response,
  resetVersion: string,
  votedRooms: GalleryId[],
): void {
  const safeValue = encodeURIComponent(`${resetVersion}:${votedRooms.join(',')}`);
  const secureFlag = isHttpsRequest(req) ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${TOUR_VOTE_COOKIE_NAME}=${safeValue}; Path=/; HttpOnly; SameSite=Lax${secureFlag}; Max-Age=2592000`,
  );
}

const REPORTED_POSTS_COOKIE_NAME = 'museum_reported_posts';

function parseReportedPostsCookie(
  cookieHeader: string | undefined,
): ParsedReportedPostsCookie | null {
  if (!cookieHeader || typeof cookieHeader !== 'string') return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${REPORTED_POSTS_COOKIE_NAME}=`)) continue;
    const rawVal = trimmed.slice(REPORTED_POSTS_COOKIE_NAME.length + 1).trim();
    let decoded = rawVal;
    try {
      decoded = decodeURIComponent(rawVal);
    } catch {
      return null;
    }
    const colonIdx = decoded.indexOf(':');
    if (colonIdx <= 0) return null;
    const version = decoded.slice(0, colonIdx);
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(version)) return null;
    const idsPart = decoded.slice(colonIdx + 1);
    const postIds = Array.from(
      new Set(
        idsPart
          .split(',')
          .map((s) => s.trim())
          .filter((s) => /^[a-zA-Z0-9_-]{4,64}$/.test(s)),
      ),
    ).slice(-50);
    return { version, postIds };
  }
  return null;
}

function setReportedPostsCookie(
  req: Request,
  res: Response,
  resetVersion: string,
  postIds: string[],
): void {
  const safeValue = encodeURIComponent(`${resetVersion}:${postIds.join(',')}`);
  const secureFlag = isHttpsRequest(req) ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${REPORTED_POSTS_COOKIE_NAME}=${safeValue}; Path=/; HttpOnly; SameSite=Lax${secureFlag}; Max-Age=2592000`,
  );
}

export function createApiRouter(options: CreateApiAppOptions): express.Router {
  const { service, photos, verifyToken, getStaffConfig = getStaffAccessConfig } = options;
  const router = express.Router();

  // Only artist photos may be larger than 64 KB.
  router.use('/artists/admin/photos', express.json({ limit: '260kb' }));
  router.use(express.json({ limit: '64kb' }));

  if (options.limitRequests) {
    // A whole class can share one internet address, so the limits leave room for about 30 people.
    const writes = rateLimit({ windowMs: 60_000, max: 240 });
    const holds = rateLimit({ windowMs: 10 * 60_000, max: 60 });
    router.use((req, res, next) => (req.method === 'POST' ? writes(req, res, next) : next()));
    router.post(['/bookings/hold', '/shop/hold'], holds);
  }

  const requireRole =
    (required: 'staff' | 'manager') =>
    async (req: StaffRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
          res.status(401).json({ error: 'Sign in required' });
          return;
        }
        const token = authHeader.slice('Bearer '.length).trim();
        if (!token) {
          res.status(401).json({ error: 'Sign in required' });
          return;
        }

        let verified: VerifiedUser;
        try {
          verified = await verifyToken(token);
        } catch {
          res.status(401).json({ error: 'Invalid or expired sign-in token' });
          return;
        }

        if (!verified.email || !verified.emailVerified) {
          res.status(403).json({ error: 'You do not have access' });
          return;
        }

        const role = resolveStaffRole(verified.email, getStaffConfig());
        if (!role) {
          res.status(403).json({ error: 'You do not have access' });
          return;
        }

        if (required === 'manager' && role !== 'manager') {
          res.status(403).json({ error: 'You do not have access' });
          return;
        }

        req.staffUser = { email: verified.email, role };
        next();
      } catch (err) {
        next(err);
      }
    };

  // --- Public Visitor Routes ---

  router.get('/home', async (_req, res, next) => {
    try {
      const data = await service.getHomeSummary();
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  // Fixed catalog served directly from memory (no Firestore reads)
  router.get('/catalog', (_req, res) => {
    res.json({
      galleries: GALLERIES,
      artworks: ARTWORKS,
    });
  });

  router.get('/galleries/:id', (req, res) => {
    const gallery = getGalleryById(String(req.params.id ?? ''));
    if (!gallery) {
      res.status(404).json({ error: 'Gallery not found.', code: 'GALLERY_NOT_FOUND' });
      return;
    }
    res.json({
      gallery,
      artworks: getArtworksForGallery(gallery.id),
    });
  });

  router.get('/artworks/:id', (req, res) => {
    const artwork = getArtworkById(String(req.params.id ?? ''));
    if (!artwork) {
      res.status(404).json({ error: 'Artwork not found.', code: 'ARTWORK_NOT_FOUND' });
      return;
    }
    res.json({
      artwork,
      gallery: getGalleryById(artwork.gallery),
      nextArtworkId: getNextArtwork(artwork.id).id,
    });
  });

  router.post('/interest/view', async (req, res, next) => {
    try {
      const artworkId = typeof req.body?.artworkId === 'string' ? req.body.artworkId : '';
      const metrics = await service.recordArtworkView(artworkId);
      res.json(metrics);
    } catch (err) {
      next(err);
    }
  });

  router.post('/interest/share', async (req, res, next) => {
    try {
      const artworkId = typeof req.body?.artworkId === 'string' ? req.body.artworkId : '';
      const metrics = await service.recordArtworkShare(artworkId);
      res.json(metrics);
    } catch (err) {
      next(err);
    }
  });

  router.get('/events', async (_req, res, next) => {
    try {
      const data = await service.getEvents();
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.get('/events/:id', async (req, res, next) => {
    try {
      const event = await service.getEvent(String(req.params.id ?? ''));
      if (!event) {
        res.status(404).json({ error: 'Event not found.', code: 'EVENT_NOT_FOUND' });
        return;
      }
      res.json(event);
    } catch (err) {
      next(err);
    }
  });

  router.post('/groups', async (req, res, next) => {
    try {
      const group = await service.createGroupFromTicket(req.body);
      res.status(201).json(group);
    } catch (err) {
      next(err);
    }
  });

  router.get('/groups/:token', async (req, res, next) => {
    try {
      const token = String(req.params.token ?? '');
      const group = await service.getGroupByToken(token);
      if (!group) {
        res.status(404).json({ error: 'Invitation not found.', code: 'GROUP_NOT_FOUND' });
        return;
      }
      res.json(group);
    } catch (err) {
      next(err);
    }
  });

  router.get('/availability', async (_req, res, next) => {
    try {
      const data = await service.getAvailability();
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.post('/bookings/hold', async (req, res, next) => {
    try {
      const data = await service.createBookingHold(req.body);
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  });

  router.get('/payments/:holdId', async (req, res, next) => {
    try {
      const holdId = String(req.params.holdId ?? '');
      const data = await service.getPaymentSession(holdId);
      if (!data) {
        res.status(404).json({ error: 'Payment session not found.' });
        return;
      }
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.post('/payments/:holdId/confirm', async (req, res, next) => {
    try {
      const holdId = String(req.params.holdId ?? '');
      const action = req.body?.action;
      const data = await service.confirmHoldPayment(holdId, action);
      if (data.status === 'expired') {
        res.status(409).json(data);
        return;
      }
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.get('/tickets/:secretToken', async (req, res, next) => {
    try {
      const token = String(req.params.secretToken ?? '');
      const ticket = await service.getTicketBySecretToken(token);
      if (!ticket) {
        res.status(404).json({ error: 'Ticket not found.' });
        return;
      }
      res.json(ticket);
    } catch (err) {
      next(err);
    }
  });

  // --- Public Art Hunt Routes (Server-authoritative, never sends answers/wall codes early) ---

  router.get('/hunt/config', async (_req, res, next) => {
    try {
      const cfg = await service.getHuntPublicConfig();
      res.json(cfg);
    } catch (err) {
      next(err);
    }
  });

  router.post('/hunt/start', async (req, res, next) => {
    try {
      const state = await service.startHuntGame(req.body);
      res.status(201).json(state);
    } catch (err) {
      next(err);
    }
  });

  router.get('/hunt/games/:token', async (req, res, next) => {
    try {
      const token = String(req.params.token ?? '');
      const state = await service.getHuntGame(token);
      if (!state) {
        res.status(404).json({ error: 'Game not found.', code: 'HUNT_NOT_FOUND' });
        return;
      }
      res.json(state);
    } catch (err) {
      next(err);
    }
  });

  router.post('/hunt/games/:token/code', async (req, res, next) => {
    try {
      const token = String(req.params.token ?? '');
      const result = await service.submitHuntCode(token, {
        code: typeof req.body?.code === 'string' ? req.body.code : undefined,
        demoSkip: req.body?.demoSkip === true,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/hunt/games/:token/answer', async (req, res, next) => {
    try {
      const token = String(req.params.token ?? '');
      const optionIndex = Number(req.body?.optionIndex);
      const result = await service.submitHuntAnswer(token, optionIndex);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/hunt/games/:token/next', async (req, res, next) => {
    try {
      const token = String(req.params.token ?? '');
      const state = await service.advanceHuntStop(token);
      res.json(state);
    } catch (err) {
      next(err);
    }
  });

  // --- Public Virtual Tour Routes (Totals-only, cookie enforces 1 vote/room/phone) ---

  router.get('/tour', async (req, res, next) => {
    try {
      const parsedCookie = parseTourVoteCookie(req.headers.cookie);
      const state = await service.getTourState(parsedCookie);
      res.json(state);
    } catch (err) {
      next(err);
    }
  });

  router.post('/tour/start', async (_req, res, next) => {
    try {
      const result = await service.recordTourStart();
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/tour/finish', async (_req, res, next) => {
    try {
      const result = await service.recordTourFinish();
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/tour/vote', async (req, res, next) => {
    try {
      const galleryId = typeof req.body?.galleryId === 'string' ? req.body.galleryId : '';
      const artworkId = typeof req.body?.artworkId === 'string' ? req.body.artworkId : '';
      const parsedCookie = parseTourVoteCookie(req.headers.cookie);
      const result = await service.recordTourVote(galleryId, artworkId, parsedCookie);
      setTourVoteCookie(req, res, result.resetVersion, result.votedRooms);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // --- Public Souvenir Shop Routes (Click & Collect only, server-authoritative prices/stock) ---

  router.get('/shop/items', async (_req, res, next) => {
    try {
      const data = await service.getPublicShopCatalog();
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.get('/shop/items/:id', async (req, res, next) => {
    try {
      const item = await service.getPublicShopItem(String(req.params.id ?? ''));
      if (!item) {
        res.status(404).json({ error: 'Item not found.', code: 'ITEM_NOT_FOUND' });
        return;
      }
      res.json(item);
    } catch (err) {
      next(err);
    }
  });

  router.post('/shop/hold', async (req, res, next) => {
    try {
      const hold = await service.createShopHold(req.body);
      res.status(201).json(hold);
    } catch (err) {
      next(err);
    }
  });

  router.get('/orders/:secretToken', async (req, res, next) => {
    try {
      const token = String(req.params.secretToken ?? '');
      const order = await service.getShopOrderBySecretToken(token);
      if (!order) {
        res.status(404).json({ error: 'Order not found.', code: 'ORDER_NOT_FOUND' });
        return;
      }
      res.json(order);
    } catch (err) {
      next(err);
    }
  });

  // --- Public Museum Stories & Moderated Visitor Posts Routes ---

  router.get('/stories', async (_req, res, next) => {
    try {
      const stories = await service.getPublishedStories();
      res.json({ stories });
    } catch (err) {
      next(err);
    }
  });

  router.post('/stories/open', async (_req, res, next) => {
    try {
      const result = await service.recordStoryOpen();
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/stories/finish', async (_req, res, next) => {
    try {
      const result = await service.recordStoryFinish();
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/artworks/:artworkId/posts', async (req, res, next) => {
    try {
      const artworkId = String(req.params.artworkId ?? '');
      const posts = await service.getApprovedPostsForArtwork(artworkId);
      res.json({ posts });
    } catch (err) {
      next(err);
    }
  });

  router.post('/posts', async (req, res, next) => {
    try {
      const created = await service.createVisitorPost(req.body);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  router.post('/posts/:postId/report', async (req, res, next) => {
    try {
      const postId = String(req.params.postId ?? '');
      const parsedCookie = parseReportedPostsCookie(req.headers.cookie);
      const outcome = await service.reportVisitorPost(postId, parsedCookie);
      setReportedPostsCookie(req, res, outcome.resetVersion, outcome.reportedPostIds);
      res.json(outcome.result);
    } catch (err) {
      next(err);
    }
  });

  // --- Staff Routes (Google Sign-In verified on every request) ---

  router.get('/staff/me', requireRole('staff'), (req: StaffRequest, res) => {
    res.json({
      email: req.staffUser!.email,
      role: req.staffUser!.role,
    });
  });

  router.post('/gate/check', requireRole('staff'), async (req, res, next) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code : '';
      const result = await service.checkGateTicket(code);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/desk/slots', requireRole('staff'), async (_req, res, next) => {
    try {
      const availability = await service.getAvailability();
      res.json({
        cairoToday: availability.cairoToday,
        cairoNowTime: availability.cairoNowTime,
        today: availability.days[0],
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/desk/cash-sale', requireRole('staff'), async (req, res, next) => {
    try {
      const result = await service.recordDoorCashSale(req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/desk/shop-orders/lookup', requireRole('staff'), async (req, res, next) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code : '';
      const result = await service.lookupDeskShopOrder(code);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/desk/shop-orders/hand-over', requireRole('staff'), async (req, res, next) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code : '';
      const result = await service.handOverShopOrder(code);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // --- Manager-only Routes ---

  router.get('/results', requireRole('manager'), async (_req, res, next) => {
    try {
      const data = await service.getResults();
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.post('/results/load-sample', requireRole('manager'), async (_req, res, next) => {
    try {
      const data = await service.loadSampleDay();
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.post('/results/clear', requireRole('manager'), async (_req, res, next) => {
    try {
      const data = await service.clearAllData();
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.get('/hunt/admin/codes', requireRole('manager'), async (_req, res, next) => {
    try {
      const data = await service.getPrintWallCodes();
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.post('/hunt/admin/demo-mode', requireRole('manager'), async (req, res, next) => {
    try {
      const data = await service.setHuntDemoMode(req.body?.enabled);
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.get('/shop/admin/items', requireRole('manager'), async (_req, res, next) => {
    try {
      const items = await service.getAdminShopItems();
      res.json({ items });
    } catch (err) {
      next(err);
    }
  });

  router.post('/shop/admin/items/:id', requireRole('manager'), async (req, res, next) => {
    try {
      const itemId = String(req.params.id ?? '');
      const updated = await service.updateAdminShopItem(itemId, req.body);
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.get('/stories/admin', requireRole('manager'), async (_req, res, next) => {
    try {
      const data = await service.getStoriesAdmin();
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.post('/stories/admin', requireRole('manager'), async (req, res, next) => {
    try {
      const saved = await service.saveAdminStory(req.body);
      res.json({ story: saved });
    } catch (err) {
      next(err);
    }
  });

  router.post('/posts/admin/:postId/moderate', requireRole('manager'), async (req, res, next) => {
    try {
      const postId = String(req.params.postId ?? '');
      const outcome = await service.moderateVisitorPost(postId, req.body?.action);
      res.json(outcome);
    } catch (err) {
      next(err);
    }
  });

  // --- Artist photos ---

  if (photos) {
    router.get('/artists/photos', async (_req, res, next) => {
      try {
        res.json({ photos: await photos.list() });
      } catch (err) {
        next(err);
      }
    });

    router.get('/artists/photos/:id', async (req, res, next) => {
      try {
        const jpeg = await photos.getJpeg(String(req.params.id ?? ''));
        if (!jpeg) {
          res.status(404).json({ error: 'Photo not found' });
          return;
        }
        res.setHeader('Content-Type', 'image/jpeg');
        // The address changes with every upload, so a browser may keep its copy for a day.
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.send(jpeg);
      } catch (err) {
        next(err);
      }
    });

    router.post(
      '/artists/admin/photos/:id',
      requireRole('manager'),
      async (req: StaffRequest, res, next) => {
        try {
          const addedBy = req.staffUser?.email ?? '';
          const photo = await photos.save(String(req.params.id ?? ''), req.body, addedBy);
          res.json({ photo });
        } catch (err) {
          next(err);
        }
      },
    );

    router.post(
      '/artists/admin/photos/:id/remove',
      requireRole('manager'),
      async (req, res, next) => {
        try {
          await photos.remove(String(req.params.id ?? ''));
          res.json({ removed: true });
        } catch (err) {
          next(err);
        }
      },
    );
  }

  // Error handler — never logs visitor emails or request bodies
  router.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof MuseumServiceError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code,
        ...(err.steps ? { steps: err.steps } : {}),
      });
      return;
    }

    const message = err instanceof Error ? err.message : 'Internal server error';
    const isPermissionDenied =
      message.includes('PERMISSION_DENIED') ||
      (typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code?: unknown }).code === 7);

    if (isPermissionDenied) {
      console.error('Firestore PERMISSION_DENIED error');
      res.status(503).json({
        error: 'Database permission denied. Check server service account IAM role.',
        code: 'PERMISSION_DENIED',
      });
      return;
    }

    console.error('Server API error:', err instanceof Error ? err.name : 'UnknownError');
    res.status(500).json({ error: 'Unexpected server error.' });
  });

  return router;
}

export function createApiApp(options: CreateApiAppOptions): express.Express {
  const app = express();
  app.use('/api', createApiRouter(options));
  return app;
}
