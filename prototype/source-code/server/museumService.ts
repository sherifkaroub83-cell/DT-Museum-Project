import crypto from 'crypto';
import {
  ADULT_PRICE_EGP,
  ENTRY_TIMES,
  HOLD_DURATION_MS,
  MAX_VISITORS_PER_BOOKING,
  SLOT_CAPACITY,
  STUDENT_PRICE_EGP,
  type AdminShopItem,
  type AdminVisitorPost,
  type AgeGroup,
  type AvailabilityResponse,
  type BookingStepUpdate,
  type ConfirmPaymentResponse,
  type CreateGroupRequest,
  type CreateHoldRequest,
  type CreateHoldResponse,
  type CreateShopHoldRequest,
  type CreateShopHoldResponse,
  type CreateVisitorPostRequest,
  type CreateVisitorPostResponse,
  type DayAvailability,
  type DeskCashSaleRequest,
  type DeskCashSaleResponse,
  type DeskShopLookupResponse,
  type EntryTime,
  type EventResultSummary,
  type EventsListResponse,
  type GateCheckResponse,
  type GroupMetrics,
  type HomeSummaryResponse,
  type HuntConfigPublic,
  type HuntDropoffStop,
  type HuntMetrics,
  type HuntPhase,
  type HuntPrintCodesResponse,
  type HuntWallCodePrintItem,
  type InterestMetrics,
  type MuseumStory,
  type NextFreeEntryInfo,
  type PaymentSessionResponse,
  type PublicEventSummary,
  type PublicGroupInfo,
  type PublicHuntState,
  type PublicHuntStopState,
  type PublicShopItem,
  type PublicShopListResponse,
  type PublicShopOrder,
  type PublicTicket,
  type PublicVisitorPost,
  type RecentSaleSummary,
  type ReportPostResponse,
  type ResultsResponse,
  type SaleChannel,
  type SaveStoryRequest,
  type ShopBestItemMetric,
  type ShopHandOverResponse,
  type ShopLowStockItem,
  type ShopMetrics,
  type ShopOrderItemSummary,
  type StoriesAdminResponse,
  type StoriesAndPostsMetrics,
  type TicketType,
  type TourMetrics,
  type TourPublicStateResponse,
  type TourRoomStats,
  type TourVoteResponse,
  type VisitTime,
  type VisitorItem,
  type VisitorPostStatus,
} from '../shared/types.ts';
import {
  GALLERIES,
  getArtworkById,
  getArtworksForGallery,
  getDailyArtwork,
  getGalleryById,
  isArtworkBookingSource,
  isKnownBookingSource,
  isStoryBookingSource,
  type GalleryId,
} from '../shared/catalog.ts';
import {
  EVENTS,
  getEventById,
  getGroupNameById,
  MAX_GROUP_SIZE,
  type EventDefinition,
  type EventId,
  type EventTime,
} from '../shared/eventsAndGroups.ts';
import {
  getShopItemById,
  MAX_COLLECTION_DAYS_AHEAD,
  MAX_QTY_PER_SHOP_ITEM,
  MAX_TOTAL_SHOP_ITEMS,
  SHOP_ITEMS,
  type ShopItemId,
} from '../shared/shopCatalog.ts';
import {
  containsLinkInPost,
  DEFAULT_STORIES,
  isSafeVideoUrl,
  isValidPostFeeling,
  MAX_CARDS_PER_STORY,
  MAX_POST_TEXT_LENGTH,
  MAX_POSTS_PER_TICKET,
  REPORTS_TO_HIDE_POST,
  type PostFeeling,
  type StoryCardContent,
} from '../shared/storiesAndPosts.ts';
import {
  computeCheckCharacter,
  isShopCodePrefix,
  TICKET_ALPHABET,
  validateShopOrderCode,
  validateTicketCode,
} from '../shared/ticketCode.ts';
import {
  addDaysToDateString,
  getAllowedBookingDates,
  getCairoDateString,
  getCairoDateTimeDisplay,
  getCairoTimeHHMM,
} from './cairoTime.ts';
import {
  generateWallCodes,
  getHuntStopByIndex,
  HUNT_STOP_COUNT,
  HUNT_STOPS,
  normalizeWallCode,
} from './huntContent.ts';
import { confirmPayment, createPayment } from './payment.ts';
import { parseSampleOrders } from './sampleData.ts';
import type { BatchWriteOp, MuseumDataStore } from './store.ts';

export const COLLECTIONS = {
  SLOT_SUMMARIES: 'slotSummaries',
  EVENT_SUMMARIES: 'eventSummaries',
  HOLDS: 'holds',
  TICKETS: 'tickets',
  SALES: 'sales',
  VISITOR_EMAILS: 'visitorEmails',
  RESULTS_SUMMARY: 'resultsSummary',
  INTEREST_SUMMARY: 'interestSummary',
  GROUPS: 'groups',
  GROUPS_SUMMARY: 'groupsSummary',
  HUNT_CONFIG: 'huntConfig',
  HUNT_GAMES: 'huntGames',
  HUNT_SUMMARY: 'huntSummary',
  TOUR_SUMMARY: 'tourSummary',
  SHOP_INVENTORY: 'shopInventory',
  SHOP_HOLDS: 'shopHolds',
  SHOP_ORDERS: 'shopOrders',
  STORIES_STATE: 'storiesState',
  VISITOR_POSTS: 'visitorPosts',
} as const;

const RESULTS_DOC_ID = 'current';
const HUNT_UNFINISHED_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

interface ActiveHoldEntry {
  count: number;
  expiresAtMs: number;
}

interface SlotSummaryDoc {
  date: string;
  time: EntryTime;
  capacity: number;
  soldCount: number;
  activeHolds: Record<string, ActiveHoldEntry>;
  updatedAt: string;
  [key: string]: unknown;
}

interface EventSummaryDoc {
  eventId: EventId;
  date: string;
  time: EventTime;
  capacity: number;
  soldCount: number;
  incomeEgp: number;
  activeHolds: Record<string, ActiveHoldEntry>;
  updatedAt: string;
  [key: string]: unknown;
}

interface HoldDoc {
  holdId: string;
  date: string;
  time: VisitTime;
  eventId?: EventId;
  groupToken?: string;
  visitors: VisitorItem[];
  visitorCount: number;
  totalEgp: number;
  status: 'active' | 'confirmed' | 'refused' | 'expired';
  expiresAtMs: number;
  createdAtMs: number;
  confirmedTicketCode?: string;
  confirmedSecretToken?: string;
  source?: string;
  [key: string]: unknown;
}

interface TicketDoc {
  code: string;
  secretToken: string;
  channel: SaleChannel;
  date: string;
  time: VisitTime;
  eventId?: EventId;
  groupToken?: string;
  visitors: VisitorItem[];
  visitorCount: number;
  totalEgp: number;
  status: 'valid' | 'used';
  usedAt: string | null;
  postsCount?: number;
  createdAt: string;
  [key: string]: unknown;
}

interface SaleDoc {
  saleId: string;
  ticketCode: string;
  channel: SaleChannel;
  date: string;
  time: VisitTime;
  eventId?: EventId;
  groupToken?: string;
  visitors: VisitorItem[];
  visitorCount: number;
  totalEgp: number;
  createdAt: string;
  [key: string]: unknown;
}

interface VisitorEmailDoc {
  email: string;
  holdId?: string;
  saleId?: string;
  visitDate: string;
  deleteAfter: string;
  createdAt: string;
  [key: string]: unknown;
}

interface ResultsSummaryDoc {
  ordersCount: number;
  onlineOrdersCount: number;
  totalTickets: number;
  onlineTickets: number;
  under30Count: number;
  knownAgeCount: number;
  incomeEgp: number;
  onlineIncomeEgp: number;
  recentSales: RecentSaleSummary[];
  updatedAt: string;
  [key: string]: unknown;
}

interface InterestSummaryDoc {
  artworkViews: number;
  artworkShares: number;
  artworkBookings: number;
  updatedAt: string;
  [key: string]: unknown;
}

interface GroupDoc {
  token: string;
  nameId: string;
  date: string;
  time: VisitTime;
  eventId: EventId | null;
  peopleCount: number;
  createdAt: string;
  [key: string]: unknown;
}

interface GroupsSummaryDoc {
  groupsCount: number;
  groupTicketsBooked: number;
  updatedAt: string;
  [key: string]: unknown;
}

interface HuntConfigDoc {
  demoMode: boolean;
  wallCodes: Record<string, string>;
  nextStartIndex: number;
  updatedAt: string;
  [key: string]: unknown;
}

interface HuntGameDoc {
  token: string;
  teamNameId: string;
  playersCount: number;
  stopOrder: number[];
  currentStepIdx: number;
  phase: HuntPhase;
  attemptsOnCurrent: number;
  lastWrongOptionIndex: number | null;
  lastAnswerCorrect: boolean | null;
  score: number;
  isDemo: boolean;
  finished: boolean;
  createdAt: string;
  unfinishedDeleteAfter: string | null;
  [key: string]: unknown;
}

interface HuntSummaryDoc {
  gamesStarted: number;
  gamesFinished: number;
  activeAtStop: Record<string, number>;
  updatedAt: string;
  [key: string]: unknown;
}

interface TourSummaryDoc {
  toursStarted: number;
  toursFinished: number;
  tourBookings: number;
  roomVotes: Record<GalleryId, Record<string, number>>;
  resetVersion: string;
  updatedAt: string;
  [key: string]: unknown;
}

export interface ParsedTourVoteCookie {
  version: string;
  rooms: GalleryId[];
}

interface ShopInventoryItemState {
  stock: number;
  hidden: boolean;
  soldCount: number;
  incomeEgp: number;
  activeHolds: Record<string, ActiveHoldEntry>;
}

interface ShopInventoryDoc {
  items: Record<ShopItemId, ShopInventoryItemState>;
  ordersCount: number;
  incomeEgp: number;
  notCollectedCount: number;
  updatedAt: string;
  [key: string]: unknown;
}

interface ShopHoldDoc {
  holdId: string;
  collectionDate: string;
  items: ShopOrderItemSummary[];
  itemCount: number;
  totalEgp: number;
  status: 'active' | 'confirmed' | 'refused' | 'expired';
  expiresAtMs: number;
  createdAtMs: number;
  confirmedOrderCode?: string;
  confirmedSecretToken?: string;
  [key: string]: unknown;
}

interface ShopOrderDoc {
  code: string;
  secretToken: string;
  collectionDate: string;
  items: ShopOrderItemSummary[];
  itemCount: number;
  totalEgp: number;
  status: 'ready' | 'handed_over';
  handedOverAt: string | null;
  createdAt: string;
  [key: string]: unknown;
}

export class MuseumServiceError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly steps?: BookingStepUpdate[];

  constructor(
    statusCode: number,
    code: string,
    message: string,
    steps?: BookingStepUpdate[],
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.steps = steps;
  }
}

export function generateSecureToken192Bit(): string {
  // 24 bytes = 192 bits of entropy (> 128-bit requirement)
  return crypto.randomBytes(24).toString('base64url');
}

export function generateRandomTicketCode(): string {
  const bytes = crypto.randomBytes(5);
  let prefix = '';
  for (let i = 0; i < 5; i++) {
    // 256 is an exact multiple of 32, so modulo 32 has zero bias
    prefix += TICKET_ALPHABET[bytes[i] % 32];
  }
  return prefix + computeCheckCharacter(prefix);
}

export function slotDocId(date: string, time: EntryTime): string {
  return `${date}_${time}`;
}

export function calculateOrderTotalEgp(visitors: VisitorItem[]): number {
  let total = 0;
  for (const v of visitors) {
    total += v.type === 'student' ? STUDENT_PRICE_EGP : ADULT_PRICE_EGP;
  }
  return total;
}

export function calculateEventOrderTotalEgp(
  event: EventDefinition,
  visitors: VisitorItem[],
): number {
  let total = 0;
  for (const v of visitors) {
    total += v.type === 'student' ? event.priceStudentEgp : event.priceAdultEgp;
  }
  return total;
}

export function calculateEstimatedCardFeesEgp(
  onlineIncomeEgp: number,
  onlineOrdersCount: number,
): number {
  return Math.round(onlineIncomeEgp * 0.0275 + onlineOrdersCount * 3);
}

export function hasVisitStarted(
  visitDate: string,
  visitTime: string,
  cairoToday: string,
  cairoNowTime: string,
): boolean {
  if (cairoToday > visitDate) return true;
  if (cairoToday < visitDate) return false;
  return cairoNowTime >= visitTime;
}

/** An entry time can be sold until its hour is over (10:00 closes at 11:00 Cairo time). */
export function isEntryHourOver(
  visitDate: string,
  visitTime: string,
  cairoToday: string,
  cairoNowTime: string,
): boolean {
  if (visitDate !== cairoToday) return visitDate < cairoToday;
  return Number(cairoNowTime.slice(0, 2)) > Number(visitTime.slice(0, 2));
}

/** Events close when they start. Entry times close when their hour is over. */
export function isVisitClosed(
  visitDate: string,
  visitTime: string,
  cairoToday: string,
  cairoNowTime: string,
): boolean {
  return VALID_TIMES.has(visitTime as EntryTime)
    ? isEntryHourOver(visitDate, visitTime, cairoToday, cairoNowTime)
    : hasVisitStarted(visitDate, visitTime, cairoToday, cairoNowTime);
}

const VALID_TYPES = new Set<TicketType>(['adult', 'student']);
const VALID_AGES = new Set<AgeGroup>(['under30', '30to59', '60plus', 'notSaid']);
const VALID_TIMES = new Set<EntryTime>(ENTRY_TIMES);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateVisitors(visitors: unknown): VisitorItem[] {
  if (!Array.isArray(visitors) || visitors.length < 1 || visitors.length > MAX_VISITORS_PER_BOOKING) {
    throw new MuseumServiceError(
      400,
      'INVALID_VISITORS',
      `A booking must have between 1 and ${MAX_VISITORS_PER_BOOKING} visitors.`,
    );
  }
  return visitors.map((v) => {
    if (!v || typeof v !== 'object') {
      throw new MuseumServiceError(400, 'INVALID_VISITORS', 'Invalid visitor entry.');
    }
    const { type, ageGroup } = v as { type: TicketType; ageGroup: AgeGroup };
    if (!VALID_TYPES.has(type) || !VALID_AGES.has(ageGroup)) {
      throw new MuseumServiceError(400, 'INVALID_VISITORS', 'Invalid ticket type or age group.');
    }
    return { type, ageGroup };
  });
}

function emptySlotSummary(date: string, time: EntryTime, nowIso: string): SlotSummaryDoc {
  return {
    date,
    time,
    capacity: SLOT_CAPACITY,
    soldCount: 0,
    activeHolds: {},
    updatedAt: nowIso,
  };
}

function emptyEventSummary(
  event: EventDefinition,
  date: string,
  nowIso: string,
): EventSummaryDoc {
  return {
    eventId: event.id,
    date,
    time: event.time,
    capacity: event.places,
    soldCount: 0,
    incomeEgp: 0,
    activeHolds: {},
    updatedAt: nowIso,
  };
}

function emptyResultsSummary(nowIso: string): ResultsSummaryDoc {
  return {
    ordersCount: 0,
    onlineOrdersCount: 0,
    totalTickets: 0,
    onlineTickets: 0,
    under30Count: 0,
    knownAgeCount: 0,
    incomeEgp: 0,
    onlineIncomeEgp: 0,
    recentSales: [],
    updatedAt: nowIso,
  };
}

function emptyInterestSummary(nowIso: string): InterestSummaryDoc {
  return {
    artworkViews: 0,
    artworkShares: 0,
    artworkBookings: 0,
    updatedAt: nowIso,
  };
}

function emptyGroupsSummary(nowIso: string): GroupsSummaryDoc {
  return {
    groupsCount: 0,
    groupTicketsBooked: 0,
    updatedAt: nowIso,
  };
}

function defaultHuntConfig(nowIso: string): HuntConfigDoc {
  return {
    demoMode: false,
    wallCodes: generateWallCodes(),
    nextStartIndex: 0,
    updatedAt: nowIso,
  };
}

function emptyHuntSummary(nowIso: string): HuntSummaryDoc {
  return {
    gamesStarted: 0,
    gamesFinished: 0,
    activeAtStop: { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0, '6': 0 },
    updatedAt: nowIso,
  };
}

function emptyTourRoomVotes(): Record<GalleryId, Record<string, number>> {
  const result = {} as Record<GalleryId, Record<string, number>>;
  for (const gallery of GALLERIES) {
    const counts: Record<string, number> = {};
    for (const art of getArtworksForGallery(gallery.id)) {
      counts[art.id] = 0;
    }
    result[gallery.id] = counts;
  }
  return result;
}

function emptyTourSummary(nowIso: string): TourSummaryDoc {
  return {
    toursStarted: 0,
    toursFinished: 0,
    tourBookings: 0,
    roomVotes: emptyTourRoomVotes(),
    resetVersion: crypto.randomBytes(8).toString('hex'),
    updatedAt: nowIso,
  };
}

export function buildTourRoomStats(
  galleryId: GalleryId,
  rawVotes?: Record<string, number>,
): TourRoomStats {
  const gallery = getGalleryById(galleryId)!;
  const artworks = getArtworksForGallery(galleryId);
  const votesByArtwork: Record<string, number> = {};
  let totalVotes = 0;

  for (const art of artworks) {
    const raw = Number(rawVotes?.[art.id] ?? 0);
    const count = Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
    votesByArtwork[art.id] = count;
    totalVotes += count;
  }

  const percentsByArtwork: Record<string, number> = {};
  let favouriteArtworkId: string | null = null;
  let favouriteArtworkTitle = null;
  let favouriteCount = 0;

  for (const art of artworks) {
    const count = votesByArtwork[art.id];
    percentsByArtwork[art.id] =
      totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
    if (count > favouriteCount) {
      favouriteCount = count;
      favouriteArtworkId = art.id;
      favouriteArtworkTitle = art.title;
    }
  }

  return {
    galleryId,
    galleryName: gallery.name,
    totalVotes,
    votesByArtwork,
    percentsByArtwork,
    favouriteArtworkId,
    favouriteArtworkTitle,
    favouritePercent:
      totalVotes > 0 && favouriteArtworkId
        ? percentsByArtwork[favouriteArtworkId]
        : 0,
  };
}

function toTourMetrics(summary: TourSummaryDoc | null | undefined): TourMetrics {
  return {
    tourBookings: summary?.tourBookings ?? 0,
    toursStarted: summary?.toursStarted ?? 0,
    toursFinished: summary?.toursFinished ?? 0,
    rooms: GALLERIES.map((g) => buildTourRoomStats(g.id, summary?.roomVotes?.[g.id])),
  };
}

interface StoriesStateDoc {
  stories: MuseumStory[];
  storiesOpened: number;
  storiesFinished: number;
  storyBookings: number;
  postsWaiting: number;
  postsApproved: number;
  resetVersion: string;
  updatedAt: string;
  [key: string]: unknown;
}

interface VisitorPostDoc {
  id: string;
  artworkId: string;
  feeling: PostFeeling;
  text: string;
  status: VisitorPostStatus;
  reportCount: number;
  createdAt: string;
  [key: string]: unknown;
}

export interface ParsedReportedPostsCookie {
  version: string;
  postIds: string[];
}

function cloneDefaultStories(nowIso: string): MuseumStory[] {
  return DEFAULT_STORIES.map((story) => ({
    id: story.id,
    artwork: story.artwork,
    title: { en: story.title.en, ar: story.title.ar },
    cards: story.cards.map((card) => ({
      en: card.en,
      ar: card.ar,
      ...(card.videoUrl ? { videoUrl: card.videoUrl } : {}),
    })),
    published: true,
    updatedAt: nowIso,
  }));
}

function createInitialStoriesState(nowIso: string): StoriesStateDoc {
  return {
    stories: cloneDefaultStories(nowIso),
    storiesOpened: 0,
    storiesFinished: 0,
    storyBookings: 0,
    postsWaiting: 0,
    postsApproved: 0,
    resetVersion: crypto.randomBytes(8).toString('hex'),
    updatedAt: nowIso,
  };
}

function toStoriesAndPostsMetrics(
  state: StoriesStateDoc | null | undefined,
): StoriesAndPostsMetrics {
  return {
    storiesOpened: state?.storiesOpened ?? 0,
    storiesFinished: state?.storiesFinished ?? 0,
    storyBookings: state?.storyBookings ?? 0,
    postsWaiting: state?.postsWaiting ?? 0,
    postsApproved: state?.postsApproved ?? 0,
  };
}

function toPublicVisitorPost(doc: VisitorPostDoc): PublicVisitorPost {
  return {
    id: doc.id,
    artworkId: doc.artworkId,
    feeling: doc.feeling,
    text: doc.text,
    createdAt: doc.createdAt,
  };
}

function toAdminVisitorPost(doc: VisitorPostDoc): AdminVisitorPost {
  return {
    id: doc.id,
    artworkId: doc.artworkId,
    feeling: doc.feeling,
    text: doc.text,
    status: doc.status,
    reportCount: doc.reportCount ?? 0,
    createdAt: doc.createdAt,
  };
}

function normalizeStoryId(raw: string | undefined): string {
  if (typeof raw === 'string') {
    const cleaned = raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 44);
    if (/^[a-z0-9][a-z0-9_-]{0,47}$/.test(cleaned)) {
      return cleaned;
    }
  }
  return `story-${crypto.randomBytes(4).toString('hex')}`;
}

function defaultShopInventory(nowIso: string): ShopInventoryDoc {
  const items = {} as Record<ShopItemId, ShopInventoryItemState>;
  for (const def of SHOP_ITEMS) {
    items[def.id] = {
      stock: def.stock,
      hidden: false,
      soldCount: 0,
      incomeEgp: 0,
      activeHolds: {},
    };
  }
  return {
    items,
    ordersCount: 0,
    incomeEgp: 0,
    notCollectedCount: 0,
    updatedAt: nowIso,
  };
}

function normalizeShopInventory(
  doc: ShopInventoryDoc | null | undefined,
  nowIso: string,
): ShopInventoryDoc {
  const base = defaultShopInventory(nowIso);
  if (!doc || !doc.items) return base;
  for (const def of SHOP_ITEMS) {
    const existing = doc.items[def.id];
    if (existing) {
      base.items[def.id] = {
        stock: Number.isFinite(existing.stock) ? Math.max(0, Math.floor(existing.stock)) : def.stock,
        hidden: Boolean(existing.hidden),
        soldCount: Number.isFinite(existing.soldCount) ? Math.max(0, Math.floor(existing.soldCount)) : 0,
        incomeEgp: Number.isFinite(existing.incomeEgp) ? Math.max(0, Math.floor(existing.incomeEgp)) : 0,
        activeHolds: existing.activeHolds && typeof existing.activeHolds === 'object' ? { ...existing.activeHolds } : {},
      };
    }
  }
  base.ordersCount = Number.isFinite(doc.ordersCount) ? Math.max(0, Math.floor(doc.ordersCount)) : 0;
  base.incomeEgp = Number.isFinite(doc.incomeEgp) ? Math.max(0, Math.floor(doc.incomeEgp)) : 0;
  base.notCollectedCount = Number.isFinite(doc.notCollectedCount)
    ? Math.max(0, Math.floor(doc.notCollectedCount))
    : 0;
  base.updatedAt = doc.updatedAt ?? nowIso;
  return base;
}

function toPublicShopOrder(doc: ShopOrderDoc): PublicShopOrder {
  return {
    code: doc.code,
    secretToken: doc.secretToken,
    collectionDate: doc.collectionDate,
    items: doc.items,
    itemCount: doc.itemCount,
    totalEgp: doc.totalEgp,
    status: doc.status,
    handedOverAt: doc.handedOverAt,
    createdAt: doc.createdAt,
  };
}

function toShopMetrics(doc: ShopInventoryDoc | null | undefined, nowIso: string): ShopMetrics {
  const inv = normalizeShopInventory(doc, nowIso);
  const bestThreeItems: ShopBestItemMetric[] = SHOP_ITEMS.map((def) => ({
    itemId: def.id,
    name: def.name,
    soldCount: inv.items[def.id].soldCount,
    incomeEgp: inv.items[def.id].incomeEgp,
  }))
    .filter((entry) => entry.soldCount > 0)
    .sort((a, b) => b.soldCount - a.soldCount || b.incomeEgp - a.incomeEgp)
    .slice(0, 3);

  const lowStockItems: ShopLowStockItem[] = SHOP_ITEMS.map((def) => ({
    itemId: def.id,
    name: def.name,
    stock: inv.items[def.id].stock,
    hidden: inv.items[def.id].hidden,
  }))
    .filter((entry) => entry.stock < 5)
    .sort((a, b) => a.stock - b.stock);

  return {
    ordersCount: inv.ordersCount,
    incomeEgp: inv.incomeEgp,
    notCollectedCount: inv.notCollectedCount,
    bestThreeItems,
    lowStockItems,
  };
}

function generateRandomShopOrderCode(): string {
  return `S-${generateRandomTicketCode()}`;
}

function toInterestMetrics(doc: InterestSummaryDoc | null | undefined): InterestMetrics {
  return {
    artworkViews: doc?.artworkViews ?? 0,
    artworkShares: doc?.artworkShares ?? 0,
    artworkBookings: doc?.artworkBookings ?? 0,
  };
}

function toGroupMetrics(doc: GroupsSummaryDoc | null | undefined): GroupMetrics {
  return {
    groupsCount: doc?.groupsCount ?? 0,
    groupTicketsBooked: doc?.groupTicketsBooked ?? 0,
  };
}

function toHuntMetrics(
  summary: HuntSummaryDoc | null | undefined,
  demoMode: boolean,
  expiredGamesDeleted: number,
): HuntMetrics {
  const gamesStarted = summary?.gamesStarted ?? 0;
  const gamesFinished = summary?.gamesFinished ?? 0;
  const percentFinished =
    gamesStarted > 0 ? Math.round((gamesFinished / gamesStarted) * 100) : 0;

  let mostStoppedStop: HuntDropoffStop | null = null;
  const activeMap = summary?.activeAtStop ?? {};
  let bestCount = 0;
  for (const stopDef of HUNT_STOPS) {
    const count = Number(activeMap[String(stopDef.stop)] ?? 0);
    if (count > bestCount) {
      bestCount = count;
      const art = getArtworkById(stopDef.artwork);
      mostStoppedStop = {
        stop: stopDef.stop,
        artworkId: stopDef.artwork,
        artworkTitle: art?.title ?? { en: stopDef.artwork, ar: stopDef.artwork },
        count,
      };
    }
  }

  return {
    gamesStarted,
    gamesFinished,
    percentFinished,
    mostStoppedStop,
    demoMode,
    expiredGamesDeleted,
  };
}

function toPublicHuntState(game: HuntGameDoc, demoModeActive: boolean): PublicHuntState {
  const teamName = getGroupNameById(game.teamNameId) ?? {
    id: game.teamNameId,
    en: game.teamNameId,
    ar: game.teamNameId,
  };

  let currentStop: PublicHuntStopState | null = null;

  if (!game.finished && game.currentStepIdx < HUNT_STOP_COUNT) {
    const stopIndex = game.stopOrder[game.currentStepIdx] ?? 0;
    const stopDef = getHuntStopByIndex(stopIndex);
    const artwork = getArtworkById(stopDef.artwork);

    // Strictly reveal ONLY what is needed for the current stop and current phase.
    // Never include correctIndex, wallCodes, or later clues/questions/facts.
    const baseStop: PublicHuntStopState = {
      stepNumber: game.currentStepIdx + 1,
      totalStops: HUNT_STOP_COUNT,
      phase: game.phase,
      clue: stopDef.clue,
    };

    if (game.phase === 'question' || game.phase === 'fact') {
      baseStop.artworkId = stopDef.artwork;
      baseStop.artworkTitle = artwork?.title ?? { en: stopDef.artwork, ar: stopDef.artwork };
      baseStop.artworkImageUrl = artwork?.imageUrl;
      baseStop.artworkAltText = artwork?.altText;
      baseStop.question = stopDef.question;
      baseStop.options = [...stopDef.options];
      baseStop.attemptsUsed = game.attemptsOnCurrent;

      if (game.phase === 'question' && game.attemptsOnCurrent >= 1) {
        baseStop.hint = stopDef.hint;
        if (game.lastWrongOptionIndex !== null) {
          baseStop.lastWrongOptionIndex = game.lastWrongOptionIndex;
        }
      }

      if (game.phase === 'fact') {
        baseStop.wasCorrect = Boolean(game.lastAnswerCorrect);
        baseStop.correctOptionText = stopDef.options[stopDef.correctIndex];
        baseStop.fact = stopDef.fact;
      }
    }

    currentStop = baseStop;
  }

  return {
    token: game.token,
    teamNameId: game.teamNameId,
    teamName: { en: teamName.en, ar: teamName.ar },
    playersCount: game.playersCount,
    score: game.score,
    totalStops: HUNT_STOP_COUNT,
    isDemo: game.isDemo,
    demoModeActive,
    finished: game.finished,
    currentStop,
  };
}

function pruneActiveHolds(
  activeHolds: Record<string, ActiveHoldEntry> | undefined,
  nowMs: number,
): { kept: Record<string, ActiveHoldEntry>; expiredHoldIds: string[]; heldCount: number } {
  const kept: Record<string, ActiveHoldEntry> = {};
  const expiredHoldIds: string[] = [];
  let heldCount = 0;

  if (activeHolds) {
    for (const [holdId, entry] of Object.entries(activeHolds)) {
      if (entry && typeof entry.expiresAtMs === 'number' && entry.expiresAtMs > nowMs) {
        kept[holdId] = entry;
        heldCount += entry.count;
      } else {
        expiredHoldIds.push(holdId);
      }
    }
  }
  return { kept, expiredHoldIds, heldCount };
}

function toPublicTicket(doc: TicketDoc): PublicTicket {
  const eventDef = doc.eventId ? getEventById(doc.eventId) : null;
  const postsUsed =
    typeof doc.postsCount === 'number' && Number.isFinite(doc.postsCount) && doc.postsCount > 0
      ? Math.floor(doc.postsCount)
      : 0;
  const postsRemaining = Math.max(0, MAX_POSTS_PER_TICKET - postsUsed);
  return {
    code: doc.code,
    secretToken: doc.secretToken,
    channel: doc.channel,
    date: doc.date,
    time: doc.time,
    ...(doc.eventId ? { eventId: doc.eventId } : {}),
    ...(eventDef ? { eventTitle: eventDef.title } : {}),
    ...(doc.groupToken ? { groupToken: doc.groupToken } : {}),
    visitorCount: doc.visitorCount,
    visitors: doc.visitors,
    totalEgp: doc.totalEgp,
    status: doc.status,
    usedAt: doc.usedAt,
    postsUsed,
    postsRemaining,
    createdAt: doc.createdAt,
  };
}

function toPublicEventSummary(
  eventDef: EventDefinition,
  doc: EventSummaryDoc | undefined,
  cairoToday: string,
  cairoNowTime: string,
  nowMs: number,
): PublicEventSummary {
  const date = doc?.date ?? addDaysToDateString(cairoToday, eventDef.dayOffset);
  const soldCount = doc?.soldCount ?? 0;
  const { heldCount } = pruneActiveHolds(doc?.activeHolds, nowMs);
  const placesLeft = Math.max(0, eventDef.places - soldCount - heldCount);
  const started = hasVisitStarted(date, eventDef.time, cairoToday, cairoNowTime);

  return {
    id: eventDef.id,
    date,
    time: eventDef.time,
    places: eventDef.places,
    soldCount,
    heldCount,
    placesLeft,
    priceAdultEgp: eventDef.priceAdultEgp,
    priceStudentEgp: eventDef.priceStudentEgp,
    title: eventDef.title,
    text: eventDef.text,
    started,
  };
}

function applySaleToResults(
  summary: ResultsSummaryDoc,
  sale: SaleDoc,
  nowIso: string,
): ResultsSummaryDoc {
  let under30Added = 0;
  let knownAgeAdded = 0;
  for (const v of sale.visitors) {
    if (v.ageGroup !== 'notSaid') {
      knownAgeAdded++;
      if (v.ageGroup === 'under30') {
        under30Added++;
      }
    }
  }

  const isOnline = sale.channel === 'online';
  const eventDef = sale.eventId ? getEventById(sale.eventId) : null;
  const recentItem: RecentSaleSummary = {
    saleId: sale.saleId,
    ticketCode: sale.ticketCode,
    channel: sale.channel,
    date: sale.date,
    time: sale.time,
    ...(sale.eventId ? { eventId: sale.eventId } : {}),
    ...(eventDef ? { eventTitle: eventDef.title.en } : {}),
    visitorCount: sale.visitorCount,
    totalEgp: sale.totalEgp,
    createdAt: sale.createdAt,
  };

  return {
    ordersCount: summary.ordersCount + 1,
    onlineOrdersCount: summary.onlineOrdersCount + (isOnline ? 1 : 0),
    totalTickets: summary.totalTickets + sale.visitorCount,
    onlineTickets: summary.onlineTickets + (isOnline ? sale.visitorCount : 0),
    under30Count: summary.under30Count + under30Added,
    knownAgeCount: summary.knownAgeCount + knownAgeAdded,
    incomeEgp: summary.incomeEgp + sale.totalEgp,
    onlineIncomeEgp: summary.onlineIncomeEgp + (isOnline ? sale.totalEgp : 0),
    recentSales: [recentItem, ...summary.recentSales].slice(0, 10),
    updatedAt: nowIso,
  };
}

export interface MuseumServiceOptions {
  now?: () => number;
}

export class MuseumService {
  private readonly store: MuseumDataStore;
  private readonly now: () => number;
  private storiesStateCache: StoriesStateDoc | null = null;
  private approvedPostsCache: Map<string, PublicVisitorPost[]> | null = null;

  constructor(store: MuseumDataStore, options: MuseumServiceOptions = {}) {
    this.store = store;
    this.now = options.now ?? (() => Date.now());
  }

  private invalidateStoriesCache(): void {
    this.storiesStateCache = null;
  }

  private invalidateApprovedPostsCache(): void {
    this.approvedPostsCache = null;
  }

  private async loadStoriesState(): Promise<StoriesStateDoc> {
    if (this.storiesStateCache) {
      return structuredClone(this.storiesStateCache);
    }
    const nowIso = new Date(this.now()).toISOString();
    const doc = await this.store.getDoc<StoriesStateDoc>(
      COLLECTIONS.STORIES_STATE,
      RESULTS_DOC_ID,
    );
    const resolved = doc ?? createInitialStoriesState(nowIso);
    this.storiesStateCache = structuredClone(resolved);
    return structuredClone(resolved);
  }

  async getAvailability(): Promise<AvailabilityResponse> {
    const nowMs = this.now();
    const cairoToday = getCairoDateString(nowMs);
    const cairoNowTime = getCairoTimeHHMM(nowMs);
    const allowedDays = getAllowedBookingDates(nowMs);
    const ids: string[] = [];
    for (const day of allowedDays) {
      for (const time of ENTRY_TIMES) {
        ids.push(slotDocId(day.date, time));
      }
    }

    const slotDocs = await this.store.getDocsByIds<SlotSummaryDoc>(
      COLLECTIONS.SLOT_SUMMARIES,
      ids,
    );

    const days: DayAvailability[] = allowedDays.map((day) => ({
      date: day.date,
      dayOffset: day.dayOffset,
      slots: ENTRY_TIMES.map((time) => {
        const doc = slotDocs.get(slotDocId(day.date, time));
        const soldCount = doc?.soldCount ?? 0;
        const { heldCount } = pruneActiveHolds(doc?.activeHolds, nowMs);
        const freePlaces = Math.max(0, SLOT_CAPACITY - soldCount - heldCount);
        return {
          time,
          capacity: SLOT_CAPACITY,
          soldCount,
          heldCount,
          freePlaces,
          closed: isEntryHourOver(day.date, time, cairoToday, cairoNowTime),
        };
      }),
    }));

    return {
      cairoToday,
      cairoNowTime,
      days,
    };
  }

  async getEvents(): Promise<EventsListResponse> {
    const nowMs = this.now();
    const cairoToday = getCairoDateString(nowMs);
    const cairoNowTime = getCairoTimeHHMM(nowMs);
    const eventDocs = await this.store.getDocsByIds<EventSummaryDoc>(
      COLLECTIONS.EVENT_SUMMARIES,
      EVENTS.map((e) => e.id),
    );

    const events = EVENTS.map((ev) =>
      toPublicEventSummary(ev, eventDocs.get(ev.id), cairoToday, cairoNowTime, nowMs),
    );

    return {
      cairoToday,
      cairoNowTime,
      events,
      allEventsOver: events.every((e) => e.started),
    };
  }

  async getEvent(eventId: string): Promise<PublicEventSummary | null> {
    const eventDef = getEventById(eventId);
    if (!eventDef) return null;
    const nowMs = this.now();
    const cairoToday = getCairoDateString(nowMs);
    const cairoNowTime = getCairoTimeHHMM(nowMs);
    const doc = await this.store.getDoc<EventSummaryDoc>(
      COLLECTIONS.EVENT_SUMMARIES,
      eventDef.id,
    );
    return toPublicEventSummary(eventDef, doc ?? undefined, cairoToday, cairoNowTime, nowMs);
  }

  async getHomeSummary(): Promise<HomeSummaryResponse> {
    const [availability, eventsRes] = await Promise.all([
      this.getAvailability(),
      this.getEvents(),
    ]);
    const { cairoToday, cairoNowTime, days } = availability;
    const dailyArtworkId = getDailyArtwork(cairoToday).id;

    let nextFreeEntry: NextFreeEntryInfo | null = null;
    for (const day of days) {
      for (const slot of day.slots) {
        if (slot.freePlaces <= 0) continue;
        if (slot.closed) continue;
        nextFreeEntry = {
          date: day.date,
          dayOffset: day.dayOffset,
          time: slot.time,
          freePlaces: slot.freePlaces,
        };
        break;
      }
      if (nextFreeEntry) break;
    }

    const nextEvent = eventsRes.events.find((ev) => !ev.started) ?? null;

    return {
      cairoToday,
      cairoNowTime,
      dailyArtworkId,
      nextFreeEntry,
      nextEvent,
    };
  }

  async recordArtworkView(artworkId: string): Promise<InterestMetrics> {
    if (!artworkId || typeof artworkId !== 'string' || !getArtworkById(artworkId)) {
      throw new MuseumServiceError(404, 'ARTWORK_NOT_FOUND', 'Artwork not found.');
    }
    const nowIso = new Date(this.now()).toISOString();
    return this.store.runTransaction<InterestMetrics>(async (tx) => {
      const current =
        (await tx.get<InterestSummaryDoc>(COLLECTIONS.INTEREST_SUMMARY, RESULTS_DOC_ID)) ??
        emptyInterestSummary(nowIso);
      const next: InterestSummaryDoc = {
        ...current,
        artworkViews: current.artworkViews + 1,
        updatedAt: nowIso,
      };
      tx.set(COLLECTIONS.INTEREST_SUMMARY, RESULTS_DOC_ID, next);
      return toInterestMetrics(next);
    });
  }

  async recordArtworkShare(artworkId: string): Promise<InterestMetrics> {
    if (!artworkId || typeof artworkId !== 'string' || !getArtworkById(artworkId)) {
      throw new MuseumServiceError(404, 'ARTWORK_NOT_FOUND', 'Artwork not found.');
    }
    const nowIso = new Date(this.now()).toISOString();
    return this.store.runTransaction<InterestMetrics>(async (tx) => {
      const current =
        (await tx.get<InterestSummaryDoc>(COLLECTIONS.INTEREST_SUMMARY, RESULTS_DOC_ID)) ??
        emptyInterestSummary(nowIso);
      const next: InterestSummaryDoc = {
        ...current,
        artworkShares: current.artworkShares + 1,
        updatedAt: nowIso,
      };
      tx.set(COLLECTIONS.INTEREST_SUMMARY, RESULTS_DOC_ID, next);
      return toInterestMetrics(next);
    });
  }

  async createGroupFromTicket(req: CreateGroupRequest): Promise<PublicGroupInfo> {
    if (!req || typeof req !== 'object') {
      throw new MuseumServiceError(400, 'INVALID_REQUEST', 'Invalid group request.');
    }
    const groupName =
      typeof req.groupNameId === 'string' ? getGroupNameById(req.groupNameId) : null;
    if (!groupName) {
      throw new MuseumServiceError(400, 'INVALID_GROUP_NAME', 'Choose one of the ready group names.');
    }

    const secretToken =
      typeof req.ticketSecretToken === 'string' ? req.ticketSecretToken.trim() : '';
    if (!secretToken || secretToken.length < 20 || secretToken.length > 128) {
      throw new MuseumServiceError(404, 'TICKET_NOT_FOUND', 'Ticket not found.');
    }

    const ticket = await this.store.queryEqualLimitOne<TicketDoc>(
      COLLECTIONS.TICKETS,
      'secretToken',
      secretToken,
    );
    if (!ticket) {
      throw new MuseumServiceError(404, 'TICKET_NOT_FOUND', 'Ticket not found.');
    }

    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const cairoToday = getCairoDateString(nowMs);
    const cairoNowTime = getCairoTimeHHMM(nowMs);

    if (isVisitClosed(ticket.date, ticket.time, cairoToday, cairoNowTime)) {
      throw new MuseumServiceError(409, 'GROUP_ENDED', 'This invitation has ended.');
    }

    // If this ticket already created or joined a group, reuse it cleanly without inflating count
    if (ticket.groupToken) {
      const existingGroup = await this.getGroupByToken(ticket.groupToken);
      if (existingGroup) {
        return existingGroup;
      }
    }

    const newToken = generateSecureToken192Bit();

    const createdToken = await this.store.runTransaction<string>(async (tx) => {
      const [freshTicket, groupsSummaryDoc] = await Promise.all([
        tx.get<TicketDoc>(COLLECTIONS.TICKETS, ticket.code),
        tx.get<GroupsSummaryDoc>(COLLECTIONS.GROUPS_SUMMARY, RESULTS_DOC_ID),
      ]);
      if (!freshTicket) {
        throw new MuseumServiceError(404, 'TICKET_NOT_FOUND', 'Ticket not found.');
      }
      if (freshTicket.groupToken) {
        return freshTicket.groupToken;
      }

      // Strictly NO personal data (no names, emails, ticket codes, or age groups)
      const groupDoc: GroupDoc = {
        token: newToken,
        nameId: groupName.id,
        date: freshTicket.date,
        time: freshTicket.time,
        eventId: freshTicket.eventId ?? null,
        peopleCount: freshTicket.visitorCount,
        createdAt: nowIso,
      };

      const summary = groupsSummaryDoc ?? emptyGroupsSummary(nowIso);

      tx.set(COLLECTIONS.GROUPS, newToken, groupDoc);
      tx.set(COLLECTIONS.TICKETS, freshTicket.code, {
        ...freshTicket,
        groupToken: newToken,
      });
      tx.set(COLLECTIONS.GROUPS_SUMMARY, RESULTS_DOC_ID, {
        ...summary,
        groupsCount: summary.groupsCount + 1,
        updatedAt: nowIso,
      });

      return newToken;
    });

    const info = await this.getGroupByToken(createdToken);
    if (!info) {
      throw new MuseumServiceError(500, 'GROUP_CREATE_FAILED', 'Could not load created group.');
    }
    return info;
  }

  async getGroupByToken(token: string): Promise<PublicGroupInfo | null> {
    if (!token || typeof token !== 'string' || token.length < 20 || token.length > 128) {
      return null;
    }
    const group = await this.store.getDoc<GroupDoc>(COLLECTIONS.GROUPS, token);
    if (!group) return null;

    const groupName = getGroupNameById(group.nameId);
    if (!groupName) return null;

    const nowMs = this.now();
    const cairoToday = getCairoDateString(nowMs);
    const cairoNowTime = getCairoTimeHHMM(nowMs);

    let freePlaces = 0;
    let priceAdultEgp = ADULT_PRICE_EGP;
    let priceStudentEgp = STUDENT_PRICE_EGP;
    let eventTitle: { en: string; ar: string } | null = null;

    if (group.eventId) {
      const eventDef = getEventById(group.eventId);
      if (eventDef) {
        const evDoc = await this.store.getDoc<EventSummaryDoc>(
          COLLECTIONS.EVENT_SUMMARIES,
          eventDef.id,
        );
        const soldCount = evDoc?.soldCount ?? 0;
        const { heldCount } = pruneActiveHolds(evDoc?.activeHolds, nowMs);
        freePlaces = Math.max(0, eventDef.places - soldCount - heldCount);
        priceAdultEgp = eventDef.priceAdultEgp;
        priceStudentEgp = eventDef.priceStudentEgp;
        eventTitle = eventDef.title;
      }
    } else if (VALID_TIMES.has(group.time as EntryTime)) {
      const sId = slotDocId(group.date, group.time as EntryTime);
      const slotDoc = await this.store.getDoc<SlotSummaryDoc>(COLLECTIONS.SLOT_SUMMARIES, sId);
      const soldCount = slotDoc?.soldCount ?? 0;
      const { heldCount } = pruneActiveHolds(slotDoc?.activeHolds, nowMs);
      freePlaces = Math.max(0, SLOT_CAPACITY - soldCount - heldCount);
    }

    const ended = isVisitClosed(group.date, group.time, cairoToday, cairoNowTime);
    const remainingGroupCapacity = Math.max(0, MAX_GROUP_SIZE - group.peopleCount);
    const isFull = group.peopleCount >= MAX_GROUP_SIZE;

    // Public group payload contains ZERO PII (no names, emails, ticket codes, or age groups)
    return {
      token: group.token,
      joinUrl: `/join/${group.token}`,
      nameId: group.nameId,
      name: { en: groupName.en, ar: groupName.ar },
      date: group.date,
      time: group.time,
      eventId: group.eventId ?? null,
      eventTitle,
      priceAdultEgp,
      priceStudentEgp,
      peopleCount: group.peopleCount,
      maxPeople: MAX_GROUP_SIZE,
      remainingGroupCapacity,
      freePlaces,
      isFull,
      ended,
    };
  }

  async createBookingHold(req: CreateHoldRequest): Promise<CreateHoldResponse> {
    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const cairoToday = getCairoDateString(nowMs);
    const cairoNowTime = getCairoTimeHHMM(nowMs);
    const allowedDates = getAllowedBookingDates(nowMs).map((d) => d.date);

    if (!req || typeof req !== 'object') {
      throw new MuseumServiceError(400, 'INVALID_REQUEST', 'Invalid booking request.');
    }

    const visitors = validateVisitors(req.visitors);
    const email = typeof req.email === 'string' ? req.email.trim() : '';
    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      throw new MuseumServiceError(400, 'INVALID_EMAIL', 'Enter a valid email address.');
    }
    if (req.consent !== true) {
      throw new MuseumServiceError(400, 'CONSENT_REQUIRED', 'Please tick the box to continue.');
    }

    let source = 'direct';
    if (req.source !== undefined && req.source !== '') {
      if (typeof req.source !== 'string' || !isKnownBookingSource(req.source)) {
        throw new MuseumServiceError(400, 'INVALID_BOOKING_SOURCE', 'Unknown booking source.');
      }
      source = req.source;
    }

    const rawGroupToken =
      typeof req.groupToken === 'string' && req.groupToken.trim() !== ''
        ? req.groupToken.trim()
        : undefined;

    if (rawGroupToken && (rawGroupToken.length < 20 || rawGroupToken.length > 128)) {
      throw new MuseumServiceError(404, 'GROUP_NOT_FOUND', 'Invitation not found.');
    }

    if (!rawGroupToken && !req.eventId) {
      if (!req.date || !allowedDates.includes(req.date)) {
        throw new MuseumServiceError(
          400,
          'INVALID_DATE',
          'Visitors can only book today, tomorrow, or the day after in Cairo time.',
        );
      }
      if (!req.time || !VALID_TIMES.has(req.time as EntryTime)) {
        throw new MuseumServiceError(400, 'INVALID_TIME', 'Invalid entry time.');
      }
      if (isEntryHourOver(req.date, req.time, cairoToday, cairoNowTime)) {
        throw new MuseumServiceError(409, 'TIME_CLOSED', 'This entry time is over.');
      }
    }

    if (!rawGroupToken && req.eventId && !getEventById(req.eventId)) {
      throw new MuseumServiceError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }

    const holdId = generateSecureToken192Bit(); // >= 128-bit random holdId
    const expiresAtMs = nowMs + HOLD_DURATION_MS;

    let expiredIdsToCleanup: string[] = [];

    const txResult = await this.store.runTransaction(async (tx) => {
      let targetEventId: EventId | undefined = req.eventId;
      let targetDate = req.date ?? cairoToday;
      let targetTime: VisitTime = req.time ?? '10:00';

      // If booking through a group link, resolve date/time/event and enforce 10-person & start-time limits
      if (rawGroupToken) {
        const group = await tx.get<GroupDoc>(COLLECTIONS.GROUPS, rawGroupToken);
        if (!group) {
          throw new MuseumServiceError(404, 'GROUP_NOT_FOUND', 'Invitation not found.');
        }
        if (isVisitClosed(group.date, group.time, cairoToday, cairoNowTime)) {
          throw new MuseumServiceError(409, 'GROUP_ENDED', 'This invitation has ended.');
        }
        if (group.peopleCount + visitors.length > MAX_GROUP_SIZE) {
          throw new MuseumServiceError(409, 'GROUP_FULL', 'This group is full.');
        }
        targetEventId = group.eventId ?? undefined;
        targetDate = group.date;
        targetTime = group.time;
      }

      if (targetEventId) {
        const eventDef = getEventById(targetEventId);
        if (!eventDef) {
          throw new MuseumServiceError(404, 'EVENT_NOT_FOUND', 'Event not found.');
        }

        const existingEvent =
          (await tx.get<EventSummaryDoc>(COLLECTIONS.EVENT_SUMMARIES, eventDef.id)) ??
          emptyEventSummary(
            eventDef,
            addDaysToDateString(cairoToday, eventDef.dayOffset),
            nowIso,
          );

        if (hasVisitStarted(existingEvent.date, eventDef.time, cairoToday, cairoNowTime)) {
          throw new MuseumServiceError(409, 'EVENT_STARTED', 'This event has started.');
        }

        const { kept, expiredHoldIds, heldCount } = pruneActiveHolds(
          existingEvent.activeHolds,
          nowMs,
        );
        expiredIdsToCleanup = expiredHoldIds;

        const freePlacesBefore = Math.max(0, eventDef.places - existingEvent.soldCount - heldCount);
        if (freePlacesBefore < visitors.length) {
          if (expiredHoldIds.length > 0) {
            tx.set(COLLECTIONS.EVENT_SUMMARIES, eventDef.id, {
              ...existingEvent,
              activeHolds: kept,
              updatedAt: nowIso,
            });
          }
          throw new MuseumServiceError(
            409,
            'NOT_ENOUGH_PLACES',
            'Not enough places at this time. Please choose another time.',
            [
              {
                step: 1,
                status: 'failed',
                detail: `${freePlacesBefore} places free for ${eventDef.title.en}, ${visitors.length} needed.`,
              },
            ],
          );
        }

        const totalEgp = calculateEventOrderTotalEgp(eventDef, visitors);
        const freePlacesAfter = freePlacesBefore - visitors.length;
        const nextActiveHolds: Record<string, ActiveHoldEntry> = {
          ...kept,
          [holdId]: {
            count: visitors.length,
            expiresAtMs,
          },
        };

        const holdDoc: HoldDoc = {
          holdId,
          date: existingEvent.date,
          time: eventDef.time,
          eventId: eventDef.id,
          ...(rawGroupToken ? { groupToken: rawGroupToken } : {}),
          visitors,
          visitorCount: visitors.length,
          totalEgp,
          status: 'active',
          expiresAtMs,
          createdAtMs: nowMs,
          source,
        };

        const emailDoc: VisitorEmailDoc = {
          email,
          holdId,
          visitDate: existingEvent.date,
          deleteAfter: addDaysToDateString(existingEvent.date, 30),
          createdAt: nowIso,
        };

        tx.set(COLLECTIONS.EVENT_SUMMARIES, eventDef.id, {
          ...existingEvent,
          activeHolds: nextActiveHolds,
          updatedAt: nowIso,
        });
        tx.set(COLLECTIONS.HOLDS, holdId, holdDoc);
        tx.set(COLLECTIONS.VISITOR_EMAILS, `hold_${holdId}`, emailDoc);

        return {
          date: existingEvent.date,
          time: eventDef.time as VisitTime,
          eventId: eventDef.id,
          eventTitle: eventDef.title,
          totalEgp,
          freePlacesBefore,
          freePlacesAfter,
        };
      }

      // Normal museum timed entry slot
      const entryTime = targetTime as EntryTime;
      const sId = slotDocId(targetDate, entryTime);
      const existingSlot =
        (await tx.get<SlotSummaryDoc>(COLLECTIONS.SLOT_SUMMARIES, sId)) ??
        emptySlotSummary(targetDate, entryTime, nowIso);

      const { kept, expiredHoldIds, heldCount } = pruneActiveHolds(
        existingSlot.activeHolds,
        nowMs,
      );
      expiredIdsToCleanup = expiredHoldIds;

      const freePlacesBefore = Math.max(0, SLOT_CAPACITY - existingSlot.soldCount - heldCount);

      if (freePlacesBefore < visitors.length) {
        if (expiredHoldIds.length > 0) {
          tx.set(COLLECTIONS.SLOT_SUMMARIES, sId, {
            ...existingSlot,
            activeHolds: kept,
            updatedAt: nowIso,
          });
        }
        throw new MuseumServiceError(
          409,
          'NOT_ENOUGH_PLACES',
          'Not enough places at this time. Please choose another time.',
          [
            {
              step: 1,
              status: 'failed',
              detail: `${freePlacesBefore} places free at ${entryTime}, ${visitors.length} needed.`,
            },
          ],
        );
      }

      const totalEgp = calculateOrderTotalEgp(visitors);
      const freePlacesAfter = freePlacesBefore - visitors.length;
      const nextActiveHolds: Record<string, ActiveHoldEntry> = {
        ...kept,
        [holdId]: {
          count: visitors.length,
          expiresAtMs,
        },
      };

      const holdDoc: HoldDoc = {
        holdId,
        date: targetDate,
        time: entryTime,
        ...(rawGroupToken ? { groupToken: rawGroupToken } : {}),
        visitors,
        visitorCount: visitors.length,
        totalEgp,
        status: 'active',
        expiresAtMs,
        createdAtMs: nowMs,
        source,
      };

      const emailDoc: VisitorEmailDoc = {
        email,
        holdId,
        visitDate: targetDate,
        deleteAfter: addDaysToDateString(targetDate, 30),
        createdAt: nowIso,
      };

      tx.set(COLLECTIONS.SLOT_SUMMARIES, sId, {
        ...existingSlot,
        activeHolds: nextActiveHolds,
        updatedAt: nowIso,
      });
      tx.set(COLLECTIONS.HOLDS, holdId, holdDoc);
      tx.set(COLLECTIONS.VISITOR_EMAILS, `hold_${holdId}`, emailDoc);

      return {
        date: targetDate,
        time: entryTime as VisitTime,
        eventId: undefined,
        eventTitle: undefined,
        totalEgp,
        freePlacesBefore,
        freePlacesAfter,
      };
    });

    if (expiredIdsToCleanup.length > 0) {
      await this.cleanupExpiredHolds(expiredIdsToCleanup);
    }

    const payment = await createPayment({
      holdId,
      totalEgp: txResult.totalEgp,
      currency: 'EGP',
      expiresAtMs,
    });

    const steps: BookingStepUpdate[] = [
      {
        step: 1,
        status: 'done',
        detail: `${txResult.freePlacesBefore} places free at ${txResult.time}, ${visitors.length} needed.`,
      },
      {
        step: 2,
        status: 'done',
        detail: `Held ${visitors.length} ${visitors.length === 1 ? 'place' : 'places'} for 10 minutes (${txResult.freePlacesAfter} left).`,
      },
      {
        step: 3,
        status: 'pending',
        detail: `Waiting for test payment of EGP ${txResult.totalEgp}.`,
      },
    ];

    return {
      holdId,
      paymentUrl: payment.paymentUrl,
      date: txResult.date,
      time: txResult.time,
      ...(txResult.eventId ? { eventId: txResult.eventId } : {}),
      ...(txResult.eventTitle ? { eventTitle: txResult.eventTitle } : {}),
      ...(rawGroupToken ? { groupToken: rawGroupToken } : {}),
      visitorCount: visitors.length,
      totalEgp: txResult.totalEgp,
      expiresAtMs,
      freePlacesBefore: txResult.freePlacesBefore,
      freePlacesAfter: txResult.freePlacesAfter,
      steps,
    };
  }

  private async cleanupExpiredHolds(expiredHoldIds: string[]): Promise<void> {
    const ops: BatchWriteOp[] = [];
    for (const id of expiredHoldIds) {
      ops.push({
        type: 'delete',
        collection: COLLECTIONS.VISITOR_EMAILS,
        id: `hold_${id}`,
      });
    }
    if (ops.length > 0) {
      await this.store.commitBatches(ops);
    }
  }

  async getPaymentSession(holdId: string): Promise<PaymentSessionResponse | null> {
    if (holdId.startsWith('sh_')) {
      return this.getShopPaymentSession(holdId);
    }
    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const hold = await this.store.getDoc<HoldDoc>(COLLECTIONS.HOLDS, holdId);
    if (!hold) return null;

    const eventDef = hold.eventId ? getEventById(hold.eventId) : null;

    if (hold.status === 'active' && nowMs >= hold.expiresAtMs) {
      await this.expireHold(holdId, nowMs, nowIso);
      return {
        holdId: hold.holdId,
        date: hold.date,
        time: hold.time,
        ...(hold.eventId ? { eventId: hold.eventId } : {}),
        ...(eventDef ? { eventTitle: eventDef.title } : {}),
        ...(hold.groupToken ? { groupToken: hold.groupToken } : {}),
        visitorCount: hold.visitorCount,
        totalEgp: hold.totalEgp,
        status: 'expired',
        expiresAtMs: hold.expiresAtMs,
      };
    }

    const res: PaymentSessionResponse = {
      holdId: hold.holdId,
      date: hold.date,
      time: hold.time,
      ...(hold.eventId ? { eventId: hold.eventId } : {}),
      ...(eventDef ? { eventTitle: eventDef.title } : {}),
      ...(hold.groupToken ? { groupToken: hold.groupToken } : {}),
      visitorCount: hold.visitorCount,
      totalEgp: hold.totalEgp,
      status: hold.status,
      expiresAtMs: hold.expiresAtMs,
    };

    if (hold.status === 'confirmed' && hold.confirmedSecretToken) {
      res.secretToken = hold.confirmedSecretToken;
    }

    return res;
  }

  private async expireHold(holdId: string, nowMs: number, nowIso: string): Promise<void> {
    await this.store.runTransaction(async (tx) => {
      const hold = await tx.get<HoldDoc>(COLLECTIONS.HOLDS, holdId);
      if (!hold || hold.status !== 'active' || nowMs < hold.expiresAtMs) {
        return;
      }

      if (hold.eventId) {
        const eventDoc = await tx.get<EventSummaryDoc>(COLLECTIONS.EVENT_SUMMARIES, hold.eventId);
        tx.set(COLLECTIONS.HOLDS, holdId, { ...hold, status: 'expired' });
        tx.delete(COLLECTIONS.VISITOR_EMAILS, `hold_${holdId}`);
        if (eventDoc) {
          const { kept } = pruneActiveHolds(eventDoc.activeHolds, nowMs);
          delete kept[holdId];
          tx.set(COLLECTIONS.EVENT_SUMMARIES, hold.eventId, {
            ...eventDoc,
            activeHolds: kept,
            updatedAt: nowIso,
          });
        }
        return;
      }

      const sId = slotDocId(hold.date, hold.time as EntryTime);
      const slot = await tx.get<SlotSummaryDoc>(COLLECTIONS.SLOT_SUMMARIES, sId);

      tx.set(COLLECTIONS.HOLDS, holdId, {
        ...hold,
        status: 'expired',
      });
      tx.delete(COLLECTIONS.VISITOR_EMAILS, `hold_${holdId}`);

      if (slot) {
        const { kept } = pruneActiveHolds(slot.activeHolds, nowMs);
        delete kept[holdId];
        tx.set(COLLECTIONS.SLOT_SUMMARIES, sId, {
          ...slot,
          activeHolds: kept,
          updatedAt: nowIso,
        });
      }
    });
  }

  async confirmHoldPayment(
    holdId: string,
    action: 'approve' | 'refuse',
  ): Promise<ConfirmPaymentResponse> {
    if (holdId.startsWith('sh_')) {
      return this.confirmShopHoldPayment(holdId, action);
    }
    if (action !== 'approve' && action !== 'refuse') {
      throw new MuseumServiceError(400, 'INVALID_ACTION', 'Payment action must be approve or refuse.');
    }

    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const cairoToday = getCairoDateString(nowMs);
    const cairoNowTime = getCairoTimeHHMM(nowMs);
    const paymentResult = await confirmPayment({ holdId, action });

    const candidateCodes = [
      generateRandomTicketCode(),
      generateRandomTicketCode(),
      generateRandomTicketCode(),
      generateRandomTicketCode(),
    ];

    let expiredIdsToCleanup: string[] = [];

    const txOutcome = await this.store.runTransaction<ConfirmPaymentResponse>(async (tx) => {
      // ALL READS FIRST (Firestore transaction requirement)
      const hold = await tx.get<HoldDoc>(COLLECTIONS.HOLDS, holdId);
      if (!hold) {
        throw new MuseumServiceError(404, 'HOLD_NOT_FOUND', 'Payment session not found.');
      }

      // Idempotent double confirmation
      if (hold.status === 'confirmed' && hold.confirmedTicketCode && hold.confirmedSecretToken) {
        const existingTicket = await tx.get<TicketDoc>(
          COLLECTIONS.TICKETS,
          hold.confirmedTicketCode,
        );
        return {
          status: 'confirmed',
          alreadyConfirmed: true,
          secretToken: hold.confirmedSecretToken,
          ticketUrl: `/ticket/${hold.confirmedSecretToken}`,
          ticket: existingTicket ? toPublicTicket(existingTicket) : undefined,
          steps: [
            { step: 3, status: 'done', detail: `Payment already approved (EGP ${hold.totalEgp}).` },
            { step: 4, status: 'done', detail: `Existing ticket ${hold.confirmedTicketCode} returned.` },
            { step: 5, status: 'done', detail: 'Ticket page ready.' },
            { step: 6, status: 'done', detail: 'Sale already recorded once.' },
            { step: 7, status: 'done', detail: 'Availability and results unchanged.' },
          ],
        };
      }

      const eventDef = hold.eventId ? getEventById(hold.eventId) : null;
      const sId = hold.eventId ? null : slotDocId(hold.date, hold.time as EntryTime);

      const [slotDoc, eventDoc] = await Promise.all([
        sId ? tx.get<SlotSummaryDoc>(COLLECTIONS.SLOT_SUMMARIES, sId) : Promise.resolve(null),
        hold.eventId
          ? tx.get<EventSummaryDoc>(COLLECTIONS.EVENT_SUMMARIES, hold.eventId)
          : Promise.resolve(null),
      ]);

      const slot =
        !hold.eventId
          ? (slotDoc ?? emptySlotSummary(hold.date, hold.time as EntryTime, nowIso))
          : null;
      const eventSummary =
        hold.eventId && eventDef
          ? (eventDoc ?? emptyEventSummary(eventDef, hold.date, nowIso))
          : null;

      if (hold.status === 'refused') {
        return {
          status: 'refused',
          steps: [{ step: 3, status: 'failed', detail: 'Payment refused. Places released.' }],
        };
      }

      // Handle refusal
      if (!paymentResult.approved) {
        let freeAfter = 0;
        if (eventSummary && eventDef) {
          const { kept, expiredHoldIds } = pruneActiveHolds(eventSummary.activeHolds, nowMs);
          delete kept[holdId];
          expiredIdsToCleanup = expiredHoldIds.filter((id) => id !== holdId);
          tx.set(COLLECTIONS.EVENT_SUMMARIES, eventDef.id, {
            ...eventSummary,
            activeHolds: kept,
            updatedAt: nowIso,
          });
          freeAfter = Math.max(
            0,
            eventDef.places -
              eventSummary.soldCount -
              Object.values(kept).reduce((acc, item) => acc + item.count, 0),
          );
        } else if (slot && sId) {
          const { kept, expiredHoldIds } = pruneActiveHolds(slot.activeHolds, nowMs);
          delete kept[holdId];
          expiredIdsToCleanup = expiredHoldIds.filter((id) => id !== holdId);
          tx.set(COLLECTIONS.SLOT_SUMMARIES, sId, {
            ...slot,
            activeHolds: kept,
            updatedAt: nowIso,
          });
          freeAfter = Math.max(
            0,
            SLOT_CAPACITY -
              slot.soldCount -
              Object.values(kept).reduce((acc, item) => acc + item.count, 0),
          );
        }

        tx.set(COLLECTIONS.HOLDS, holdId, {
          ...hold,
          status: 'refused',
        });
        tx.delete(COLLECTIONS.VISITOR_EMAILS, `hold_${holdId}`);

        return {
          status: 'refused',
          steps: [
            { step: 3, status: 'failed', detail: 'Payment refused. No money taken.' },
            {
              step: 7,
              status: 'done',
              detail: `Released ${hold.visitorCount} held ${hold.visitorCount === 1 ? 'place' : 'places'} (${freeAfter} free at ${hold.time}).`,
            },
          ],
        };
      }

      // Handle approval: ALL remaining reads BEFORE any writes
      const [
        resultsDoc,
        interestDoc,
        tourSummaryDoc,
        storiesStateDoc,
        holdEmailDoc,
        groupDoc,
        groupsSummaryDoc,
        ...existingCandidateTickets
      ] = await Promise.all([
        tx.get<ResultsSummaryDoc>(COLLECTIONS.RESULTS_SUMMARY, RESULTS_DOC_ID),
        tx.get<InterestSummaryDoc>(COLLECTIONS.INTEREST_SUMMARY, RESULTS_DOC_ID),
        hold.source === 'tour'
          ? tx.get<TourSummaryDoc>(COLLECTIONS.TOUR_SUMMARY, RESULTS_DOC_ID)
          : Promise.resolve(null),
        isStoryBookingSource(hold.source)
          ? tx.get<StoriesStateDoc>(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID)
          : Promise.resolve(null),
        tx.get<VisitorEmailDoc>(COLLECTIONS.VISITOR_EMAILS, `hold_${holdId}`),
        hold.groupToken
          ? tx.get<GroupDoc>(COLLECTIONS.GROUPS, hold.groupToken)
          : Promise.resolve(null),
        hold.groupToken
          ? tx.get<GroupsSummaryDoc>(COLLECTIONS.GROUPS_SUMMARY, RESULTS_DOC_ID)
          : Promise.resolve(null),
        ...candidateCodes.map((code) => tx.get<TicketDoc>(COLLECTIONS.TICKETS, code)),
      ]);

      const activeHoldsMap = eventSummary ? eventSummary.activeHolds : slot!.activeHolds;
      const capacity = eventDef ? eventDef.places : SLOT_CAPACITY;
      const soldCount = eventSummary ? eventSummary.soldCount : slot!.soldCount;

      const { kept, expiredHoldIds } = pruneActiveHolds(activeHoldsMap, nowMs);
      expiredIdsToCleanup = expiredHoldIds.filter((id) => id !== holdId);

      const wasActiveInSlot = Boolean(kept[holdId]);
      delete kept[holdId];
      const otherHeldCount = Object.values(kept).reduce((acc, item) => acc + item.count, 0);
      const isExpired = hold.status === 'expired' || nowMs >= hold.expiresAtMs || !wasActiveInSlot;

      const releaseHoldOnFailure = () => {
        tx.set(COLLECTIONS.HOLDS, holdId, {
          ...hold,
          status: 'expired',
        });
        if (eventSummary && eventDef) {
          tx.set(COLLECTIONS.EVENT_SUMMARIES, eventDef.id, {
            ...eventSummary,
            activeHolds: kept,
            updatedAt: nowIso,
          });
        } else if (slot && sId) {
          tx.set(COLLECTIONS.SLOT_SUMMARIES, sId, {
            ...slot,
            activeHolds: kept,
            updatedAt: nowIso,
          });
        }
        tx.delete(COLLECTIONS.VISITOR_EMAILS, `hold_${holdId}`);
      };

      // Re-check event cutoff before issuing ticket
      if (eventSummary && eventDef && hasVisitStarted(eventSummary.date, eventDef.time, cairoToday, cairoNowTime)) {
        releaseHoldOnFailure();
        return {
          status: 'expired',
          message: 'This event has started.',
          steps: [{ step: 3, status: 'failed', detail: 'Event has already started.' }],
        };
      }

      // Re-check group constraints atomically before issuing ticket (blocks 11th person & ended links)
      if (hold.groupToken) {
        if (!groupDoc || isVisitClosed(groupDoc.date, groupDoc.time, cairoToday, cairoNowTime)) {
          releaseHoldOnFailure();
          return {
            status: 'expired',
            message: 'This invitation has ended.',
            steps: [{ step: 3, status: 'failed', detail: 'Group invitation has ended.' }],
          };
        }
        if (groupDoc.peopleCount + hold.visitorCount > MAX_GROUP_SIZE) {
          releaseHoldOnFailure();
          return {
            status: 'expired',
            message: 'This group is full.',
            steps: [{ step: 3, status: 'failed', detail: 'Group reached 10 people before payment finished.' }],
          };
        }
      }

      // Always verify capacity
      const availableForOrder = Math.max(0, capacity - soldCount - otherHeldCount);
      if (availableForOrder < hold.visitorCount) {
        releaseHoldOnFailure();
        return {
          status: 'expired',
          message: 'The 10 minutes have passed and the places were released. Please book again.',
          steps: [
            {
              step: 3,
              status: 'failed',
              detail: `Hold expired and only ${availableForOrder} places remain at ${hold.time}.`,
            },
          ],
        };
      }

      // Pick first unused candidate code
      let ticketCode: string | null = null;
      for (let i = 0; i < candidateCodes.length; i++) {
        if (!existingCandidateTickets[i]) {
          ticketCode = candidateCodes[i];
          break;
        }
      }
      if (!ticketCode) {
        throw new MuseumServiceError(500, 'CODE_GENERATION_FAILED', 'Could not allocate unique ticket code.');
      }

      const secretToken = generateSecureToken192Bit();
      const saleId = `sale_${crypto.randomBytes(12).toString('hex')}`;

      const ticketDoc: TicketDoc = {
        code: ticketCode,
        secretToken,
        channel: 'online',
        date: hold.date,
        time: hold.time,
        ...(hold.eventId ? { eventId: hold.eventId } : {}),
        ...(hold.groupToken ? { groupToken: hold.groupToken } : {}),
        visitors: hold.visitors,
        visitorCount: hold.visitorCount,
        totalEgp: hold.totalEgp,
        status: 'valid',
        usedAt: null,
        createdAt: nowIso,
      };

      const saleDoc: SaleDoc = {
        saleId,
        ticketCode,
        channel: 'online',
        date: hold.date,
        time: hold.time,
        ...(hold.eventId ? { eventId: hold.eventId } : {}),
        ...(hold.groupToken ? { groupToken: hold.groupToken } : {}),
        visitors: hold.visitors,
        visitorCount: hold.visitorCount,
        totalEgp: hold.totalEgp,
        createdAt: nowIso,
      };

      const nextSoldCount = soldCount + hold.visitorCount;
      const freeAfter = Math.max(0, capacity - nextSoldCount - otherHeldCount);

      const currentSummary = resultsDoc ?? emptyResultsSummary(nowIso);
      const nextSummary = applySaleToResults(currentSummary, saleDoc, nowIso);

      // WRITES
      tx.set(COLLECTIONS.TICKETS, ticketCode, ticketDoc);
      tx.set(COLLECTIONS.SALES, saleId, saleDoc);

      if (eventSummary && eventDef) {
        tx.set(COLLECTIONS.EVENT_SUMMARIES, eventDef.id, {
          ...eventSummary,
          soldCount: nextSoldCount,
          incomeEgp: eventSummary.incomeEgp + hold.totalEgp,
          activeHolds: kept,
          updatedAt: nowIso,
        });
      } else if (slot && sId) {
        tx.set(COLLECTIONS.SLOT_SUMMARIES, sId, {
          ...slot,
          soldCount: nextSoldCount,
          activeHolds: kept,
          updatedAt: nowIso,
        });
      }

      tx.set(COLLECTIONS.RESULTS_SUMMARY, RESULTS_DOC_ID, nextSummary);

      if (isArtworkBookingSource(hold.source)) {
        const currentInterest = interestDoc ?? emptyInterestSummary(nowIso);
        tx.set(COLLECTIONS.INTEREST_SUMMARY, RESULTS_DOC_ID, {
          ...currentInterest,
          artworkBookings: currentInterest.artworkBookings + 1,
          updatedAt: nowIso,
        });
      }

      if (hold.source === 'tour') {
        const currentTour = tourSummaryDoc ?? emptyTourSummary(nowIso);
        tx.set(COLLECTIONS.TOUR_SUMMARY, RESULTS_DOC_ID, {
          ...currentTour,
          tourBookings: currentTour.tourBookings + 1,
          updatedAt: nowIso,
        });
      }

      if (isStoryBookingSource(hold.source)) {
        const currentStories = storiesStateDoc ?? createInitialStoriesState(nowIso);
        tx.set(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID, {
          ...currentStories,
          storyBookings: currentStories.storyBookings + 1,
          updatedAt: nowIso,
        });
        this.invalidateStoriesCache();
      }

      if (hold.groupToken && groupDoc) {
        tx.set(COLLECTIONS.GROUPS, hold.groupToken, {
          ...groupDoc,
          peopleCount: groupDoc.peopleCount + hold.visitorCount,
        });
        const currentGroupsSummary = groupsSummaryDoc ?? emptyGroupsSummary(nowIso);
        tx.set(COLLECTIONS.GROUPS_SUMMARY, RESULTS_DOC_ID, {
          ...currentGroupsSummary,
          groupTicketsBooked: currentGroupsSummary.groupTicketsBooked + hold.visitorCount,
          updatedAt: nowIso,
        });
      }

      tx.set(COLLECTIONS.HOLDS, holdId, {
        ...hold,
        status: 'confirmed',
        confirmedTicketCode: ticketCode,
        confirmedSecretToken: secretToken,
      });

      if (holdEmailDoc) {
        tx.set(COLLECTIONS.VISITOR_EMAILS, saleId, {
          email: holdEmailDoc.email,
          saleId,
          visitDate: hold.date,
          deleteAfter: addDaysToDateString(hold.date, 30),
          createdAt: nowIso,
        });
        tx.delete(COLLECTIONS.VISITOR_EMAILS, `hold_${holdId}`);
      }

      const approvalNote = isExpired
        ? `Hold expired, re-checked (${availableForOrder} free), and approved EGP ${hold.totalEgp}.`
        : `Test payment approved (EGP ${hold.totalEgp}).`;

      return {
        status: 'confirmed',
        secretToken,
        ticketUrl: `/ticket/${secretToken}`,
        ticket: toPublicTicket(ticketDoc),
        steps: [
          { step: 3, status: 'done', detail: approvalNote },
          { step: 4, status: 'done', detail: `Ticket ${ticketCode} created for ${hold.visitorCount} ${hold.visitorCount === 1 ? 'visitor' : 'visitors'}.` },
          { step: 5, status: 'done', detail: 'Ticket page shown (no email sent in demo).' },
          { step: 6, status: 'done', detail: `Online sale recorded for EGP ${hold.totalEgp}.` },
          { step: 7, status: 'done', detail: `${freeAfter} places left at ${hold.time}; results updated.` },
        ],
      };
    });

    if (expiredIdsToCleanup.length > 0) {
      await this.cleanupExpiredHolds(expiredIdsToCleanup);
    }

    return txOutcome;
  }

  async getTicketBySecretToken(secretToken: string): Promise<PublicTicket | null> {
    if (!secretToken || secretToken.length < 20 || secretToken.length > 128) {
      return null;
    }
    const doc = await this.store.queryEqualLimitOne<TicketDoc>(
      COLLECTIONS.TICKETS,
      'secretToken',
      secretToken,
    );
    return doc ? toPublicTicket(doc) : null;
  }

  async checkGateTicket(rawCode: string): Promise<GateCheckResponse> {
    const nowMs = this.now();
    const cairoToday = getCairoDateString(nowMs);
    const cairoNowTime = getCairoTimeHHMM(nowMs);

    // If someone scans a shop order code (S-XXXXXX) at the gate, direct them to the ticket desk
    if (isShopCodePrefix(rawCode ?? '')) {
      const shopCheck = validateShopOrderCode(rawCode ?? '');
      return {
        outcome: 'shop_order',
        normalizedCode: shopCheck.normalized,
        cairoToday,
        currentCairoTime: cairoNowTime,
      };
    }

    const { valid, normalized } = validateTicketCode(rawCode ?? '');

    if (!valid) {
      return {
        outcome: 'invalid_check_char',
        normalizedCode: normalized,
        cairoToday,
        currentCairoTime: cairoNowTime,
      };
    }

    return this.store.runTransaction<GateCheckResponse>(async (tx) => {
      const ticket = await tx.get<TicketDoc>(COLLECTIONS.TICKETS, normalized);
      if (!ticket) {
        return {
          outcome: 'not_found',
          normalizedCode: normalized,
          cairoToday,
          currentCairoTime: cairoNowTime,
        };
      }

      const eventDef = ticket.eventId ? getEventById(ticket.eventId) : null;
      const eventMeta = eventDef
        ? { eventId: eventDef.id, eventTitle: eventDef.title.en }
        : {};

      if (ticket.status === 'used') {
        return {
          outcome: 'already_used',
          normalizedCode: normalized,
          visitorCount: ticket.visitorCount,
          date: ticket.date,
          time: ticket.time,
          ...eventMeta,
          usedAt: ticket.usedAt ?? 'earlier',
          cairoToday,
          currentCairoTime: cairoNowTime,
        };
      }

      if (ticket.date !== cairoToday) {
        return {
          outcome: 'wrong_day',
          normalizedCode: normalized,
          visitorCount: ticket.visitorCount,
          date: ticket.date,
          time: ticket.time,
          ...eventMeta,
          cairoToday,
          currentCairoTime: cairoNowTime,
        };
      }

      const usedAtDisplay = getCairoTimeHHMM(nowMs);
      tx.set(COLLECTIONS.TICKETS, normalized, {
        ...ticket,
        status: 'used',
        usedAt: usedAtDisplay,
      });

      const bookedHour = ticket.time.slice(0, 2);
      const currentHour = cairoNowTime.slice(0, 2);

      return {
        outcome: 'valid',
        normalizedCode: normalized,
        visitorCount: ticket.visitorCount,
        date: ticket.date,
        time: ticket.time,
        ...eventMeta,
        usedAt: usedAtDisplay,
        differentHourToday: !eventDef && bookedHour !== currentHour,
        cairoToday,
        currentCairoTime: cairoNowTime,
      };
    });
  }

  async recordDoorCashSale(req: DeskCashSaleRequest): Promise<DeskCashSaleResponse> {
    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const today = getCairoDateString(nowMs);
    const usedAtDisplay = getCairoTimeHHMM(nowMs);

    if (!req || !VALID_TIMES.has(req.time)) {
      throw new MuseumServiceError(400, 'INVALID_TIME', 'Invalid entry time.');
    }
    if (isEntryHourOver(today, req.time, today, usedAtDisplay)) {
      throw new MuseumServiceError(409, 'TIME_CLOSED', `The ${req.time} entry time is over.`);
    }
    const visitors = validateVisitors(req.visitors);
    const totalEgp = calculateOrderTotalEgp(visitors);
    const sId = slotDocId(today, req.time);

    const candidateCodes = [
      generateRandomTicketCode(),
      generateRandomTicketCode(),
      generateRandomTicketCode(),
      generateRandomTicketCode(),
    ];

    let expiredIdsToCleanup: string[] = [];

    const result = await this.store.runTransaction<DeskCashSaleResponse>(async (tx) => {
      const [slotDoc, resultsDoc, ...existingTickets] = await Promise.all([
        tx.get<SlotSummaryDoc>(COLLECTIONS.SLOT_SUMMARIES, sId),
        tx.get<ResultsSummaryDoc>(COLLECTIONS.RESULTS_SUMMARY, RESULTS_DOC_ID),
        ...candidateCodes.map((c) => tx.get<TicketDoc>(COLLECTIONS.TICKETS, c)),
      ]);

      const slot = slotDoc ?? emptySlotSummary(today, req.time, nowIso);
      const { kept, expiredHoldIds, heldCount } = pruneActiveHolds(slot.activeHolds, nowMs);
      expiredIdsToCleanup = expiredHoldIds;

      const freePlaces = Math.max(0, SLOT_CAPACITY - slot.soldCount - heldCount);
      if (freePlaces < visitors.length) {
        throw new MuseumServiceError(
          409,
          'NOT_ENOUGH_PLACES',
          `Only ${freePlaces} places left at ${req.time}.`,
        );
      }

      let code: string | null = null;
      for (let i = 0; i < candidateCodes.length; i++) {
        if (!existingTickets[i]) {
          code = candidateCodes[i];
          break;
        }
      }
      if (!code) {
        throw new MuseumServiceError(500, 'CODE_GENERATION_FAILED', 'Could not allocate unique ticket code.');
      }

      const secretToken = generateSecureToken192Bit();
      const saleId = `sale_${crypto.randomBytes(12).toString('hex')}`;

      const ticketDoc: TicketDoc = {
        code,
        secretToken,
        channel: 'door',
        date: today,
        time: req.time,
        visitors,
        visitorCount: visitors.length,
        totalEgp,
        status: 'used',
        usedAt: usedAtDisplay,
        createdAt: nowIso,
      };

      const saleDoc: SaleDoc = {
        saleId,
        ticketCode: code,
        channel: 'door',
        date: today,
        time: req.time,
        visitors,
        visitorCount: visitors.length,
        totalEgp,
        createdAt: nowIso,
      };

      const nextSoldCount = slot.soldCount + visitors.length;
      const remainingPlaces = Math.max(0, SLOT_CAPACITY - nextSoldCount - heldCount);
      const nextSummary = applySaleToResults(
        resultsDoc ?? emptyResultsSummary(nowIso),
        saleDoc,
        nowIso,
      );

      tx.set(COLLECTIONS.TICKETS, code, ticketDoc);
      tx.set(COLLECTIONS.SALES, saleId, saleDoc);
      tx.set(COLLECTIONS.SLOT_SUMMARIES, sId, {
        ...slot,
        soldCount: nextSoldCount,
        activeHolds: kept,
        updatedAt: nowIso,
      });
      tx.set(COLLECTIONS.RESULTS_SUMMARY, RESULTS_DOC_ID, nextSummary);

      return {
        ticket: {
          code,
          date: today,
          time: req.time,
          visitorCount: visitors.length,
          totalEgp,
          usedAt: usedAtDisplay,
        },
        remainingPlaces,
      };
    });

    if (expiredIdsToCleanup.length > 0) {
      await this.cleanupExpiredHolds(expiredIdsToCleanup);
    }

    return result;
  }

  // --- Art Hunt Game Methods ---

  private async ensureHuntConfig(): Promise<HuntConfigDoc> {
    const existing = await this.store.getDoc<HuntConfigDoc>(
      COLLECTIONS.HUNT_CONFIG,
      RESULTS_DOC_ID,
    );
    if (
      existing &&
      existing.wallCodes &&
      HUNT_STOPS.every((s) => typeof existing.wallCodes[s.artwork] === 'string' && existing.wallCodes[s.artwork].length >= 4)
    ) {
      return existing;
    }

    const nowIso = new Date(this.now()).toISOString();
    return this.store.runTransaction<HuntConfigDoc>(async (tx) => {
      const current = await tx.get<HuntConfigDoc>(COLLECTIONS.HUNT_CONFIG, RESULTS_DOC_ID);
      if (
        current &&
        current.wallCodes &&
        HUNT_STOPS.every((s) => typeof current.wallCodes[s.artwork] === 'string' && current.wallCodes[s.artwork].length >= 4)
      ) {
        return current;
      }
      const created = defaultHuntConfig(nowIso);
      tx.set(COLLECTIONS.HUNT_CONFIG, RESULTS_DOC_ID, created);
      return created;
    });
  }

  async getHuntPublicConfig(): Promise<HuntConfigPublic> {
    const cfg = await this.ensureHuntConfig();
    return { demoMode: Boolean(cfg.demoMode) };
  }

  async startHuntGame(req: {
    teamNameId: string;
    playersCount: number;
  }): Promise<PublicHuntState> {
    if (!req || typeof req !== 'object') {
      throw new MuseumServiceError(400, 'INVALID_REQUEST', 'Invalid game request.');
    }
    const teamName =
      typeof req.teamNameId === 'string' ? getGroupNameById(req.teamNameId) : null;
    if (!teamName) {
      throw new MuseumServiceError(400, 'INVALID_TEAM_NAME', 'Choose one of the ready team names.');
    }
    const playersCount = Number(req.playersCount);
    if (!Number.isInteger(playersCount) || playersCount < 1 || playersCount > 4) {
      throw new MuseumServiceError(400, 'INVALID_PLAYERS', 'Choose between 1 and 4 players.');
    }

    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const token = generateSecureToken192Bit();

    return this.store.runTransaction<PublicHuntState>(async (tx) => {
      const [configDoc, summaryDoc] = await Promise.all([
        tx.get<HuntConfigDoc>(COLLECTIONS.HUNT_CONFIG, RESULTS_DOC_ID),
        tx.get<HuntSummaryDoc>(COLLECTIONS.HUNT_SUMMARY, RESULTS_DOC_ID),
      ]);

      const cfg =
        configDoc &&
        configDoc.wallCodes &&
        HUNT_STOPS.every((s) => typeof configDoc.wallCodes[s.artwork] === 'string')
          ? configDoc
          : defaultHuntConfig(nowIso);

      const startIdx = ((cfg.nextStartIndex ?? 0) % HUNT_STOP_COUNT + HUNT_STOP_COUNT) % HUNT_STOP_COUNT;
      const stopOrder = Array.from(
        { length: HUNT_STOP_COUNT },
        (_, offset) => (startIdx + offset) % HUNT_STOP_COUNT,
      );
      const isDemo = Boolean(cfg.demoMode);
      const firstStop = getHuntStopByIndex(stopOrder[0]);

      const gameDoc: HuntGameDoc = {
        token,
        teamNameId: teamName.id,
        playersCount,
        stopOrder,
        currentStepIdx: 0,
        phase: 'find',
        attemptsOnCurrent: 0,
        lastWrongOptionIndex: null,
        lastAnswerCorrect: null,
        score: 0,
        isDemo,
        finished: false,
        createdAt: nowIso,
        unfinishedDeleteAfter: new Date(nowMs + HUNT_UNFINISHED_TTL_MS).toISOString(),
      };

      const nextCfg: HuntConfigDoc = {
        ...cfg,
        nextStartIndex: (startIdx + 1) % HUNT_STOP_COUNT,
        updatedAt: nowIso,
      };

      tx.set(COLLECTIONS.HUNT_CONFIG, RESULTS_DOC_ID, nextCfg);
      tx.set(COLLECTIONS.HUNT_GAMES, token, gameDoc);

      if (!isDemo) {
        const summary = summaryDoc ?? emptyHuntSummary(nowIso);
        const nextActive = { ...(summary.activeAtStop ?? {}) };
        const key = String(firstStop.stop);
        nextActive[key] = (nextActive[key] ?? 0) + 1;

        tx.set(COLLECTIONS.HUNT_SUMMARY, RESULTS_DOC_ID, {
          ...summary,
          gamesStarted: summary.gamesStarted + 1,
          activeAtStop: nextActive,
          updatedAt: nowIso,
        });
      }

      return toPublicHuntState(gameDoc, Boolean(cfg.demoMode));
    });
  }

  async getHuntGame(token: string): Promise<PublicHuntState | null> {
    if (!token || typeof token !== 'string' || token.length < 20 || token.length > 128) {
      return null;
    }
    const [game, cfg] = await Promise.all([
      this.store.getDoc<HuntGameDoc>(COLLECTIONS.HUNT_GAMES, token),
      this.ensureHuntConfig(),
    ]);
    if (!game) return null;
    return toPublicHuntState(game, Boolean(cfg.demoMode));
  }

  async submitHuntCode(
    token: string,
    payload: { code?: string; demoSkip?: boolean },
  ): Promise<{ matched: boolean; wrongArtwork: boolean; state: PublicHuntState }> {
    if (!token || typeof token !== 'string' || token.length < 20 || token.length > 128) {
      throw new MuseumServiceError(404, 'HUNT_NOT_FOUND', 'Game not found.');
    }

    const nowIso = new Date(this.now()).toISOString();
    const demoSkip = payload?.demoSkip === true;
    const normalizedInput =
      typeof payload?.code === 'string' ? normalizeWallCode(payload.code) : '';

    return this.store.runTransaction(async (tx) => {
      const [game, cfgDoc, summaryDoc] = await Promise.all([
        tx.get<HuntGameDoc>(COLLECTIONS.HUNT_GAMES, token),
        tx.get<HuntConfigDoc>(COLLECTIONS.HUNT_CONFIG, RESULTS_DOC_ID),
        tx.get<HuntSummaryDoc>(COLLECTIONS.HUNT_SUMMARY, RESULTS_DOC_ID),
      ]);

      if (!game) {
        throw new MuseumServiceError(404, 'HUNT_NOT_FOUND', 'Game not found.');
      }

      const cfg = cfgDoc ?? defaultHuntConfig(nowIso);
      if (game.finished || game.currentStepIdx >= HUNT_STOP_COUNT) {
        return { matched: false, wrongArtwork: false, state: toPublicHuntState(game, Boolean(cfg.demoMode)) };
      }

      if (game.phase !== 'find') {
        return { matched: true, wrongArtwork: false, state: toPublicHuntState(game, Boolean(cfg.demoMode)) };
      }

      const currentStop = getHuntStopByIndex(game.stopOrder[game.currentStepIdx]);

      if (demoSkip) {
        if (!cfg.demoMode) {
          throw new MuseumServiceError(403, 'DEMO_MODE_OFF', 'Demo mode is off.');
        }

        const updatedGame: HuntGameDoc = {
          ...game,
          isDemo: true,
          phase: 'question',
          attemptsOnCurrent: 0,
          lastWrongOptionIndex: null,
          lastAnswerCorrect: null,
        };
        tx.set(COLLECTIONS.HUNT_GAMES, token, updatedGame);

        // If this game started before demo mode was switched on, exclude it from Results counts
        if (!game.isDemo && summaryDoc) {
          const nextActive = { ...(summaryDoc.activeAtStop ?? {}) };
          const key = String(currentStop.stop);
          nextActive[key] = Math.max(0, (nextActive[key] ?? 0) - 1);
          tx.set(COLLECTIONS.HUNT_SUMMARY, RESULTS_DOC_ID, {
            ...summaryDoc,
            gamesStarted: Math.max(0, summaryDoc.gamesStarted - 1),
            activeAtStop: nextActive,
            updatedAt: nowIso,
          });
        }

        return {
          matched: true,
          wrongArtwork: false,
          state: toPublicHuntState(updatedGame, Boolean(cfg.demoMode)),
        };
      }

      if (!normalizedInput) {
        return { matched: false, wrongArtwork: false, state: toPublicHuntState(game, Boolean(cfg.demoMode)) };
      }

      const expectedCode = normalizeWallCode(cfg.wallCodes[currentStop.artwork] ?? '');
      if (expectedCode && normalizedInput === expectedCode) {
        const updatedGame: HuntGameDoc = {
          ...game,
          phase: 'question',
          attemptsOnCurrent: 0,
          lastWrongOptionIndex: null,
          lastAnswerCorrect: null,
        };
        tx.set(COLLECTIONS.HUNT_GAMES, token, updatedGame);
        return {
          matched: true,
          wrongArtwork: false,
          state: toPublicHuntState(updatedGame, Boolean(cfg.demoMode)),
        };
      }

      const matchesOtherArtwork = Object.entries(cfg.wallCodes).some(
        ([artId, code]) => artId !== currentStop.artwork && normalizeWallCode(code) === normalizedInput,
      );

      return {
        matched: false,
        wrongArtwork: matchesOtherArtwork,
        state: toPublicHuntState(game, Boolean(cfg.demoMode)),
      };
    });
  }

  async submitHuntAnswer(
    token: string,
    optionIndex: number,
  ): Promise<{ outcome: 'correct' | 'retry' | 'revealed'; state: PublicHuntState }> {
    if (!token || typeof token !== 'string' || token.length < 20 || token.length > 128) {
      throw new MuseumServiceError(404, 'HUNT_NOT_FOUND', 'Game not found.');
    }
    if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 2) {
      throw new MuseumServiceError(400, 'INVALID_ANSWER', 'Choose one of the options.');
    }

    const nowIso = new Date(this.now()).toISOString();

    return this.store.runTransaction(async (tx) => {
      const [game, cfgDoc] = await Promise.all([
        tx.get<HuntGameDoc>(COLLECTIONS.HUNT_GAMES, token),
        tx.get<HuntConfigDoc>(COLLECTIONS.HUNT_CONFIG, RESULTS_DOC_ID),
      ]);

      if (!game) {
        throw new MuseumServiceError(404, 'HUNT_NOT_FOUND', 'Game not found.');
      }
      const cfg = cfgDoc ?? defaultHuntConfig(nowIso);

      if (game.finished || game.phase !== 'question' || game.currentStepIdx >= HUNT_STOP_COUNT) {
        throw new MuseumServiceError(409, 'INVALID_HUNT_PHASE', 'No active question to answer.');
      }

      const currentStop = getHuntStopByIndex(game.stopOrder[game.currentStepIdx]);

      if (optionIndex === currentStop.correctIndex) {
        const updatedGame: HuntGameDoc = {
          ...game,
          score: game.score + 1,
          phase: 'fact',
          attemptsOnCurrent: game.attemptsOnCurrent + 1,
          lastAnswerCorrect: true,
        };
        tx.set(COLLECTIONS.HUNT_GAMES, token, updatedGame);
        return {
          outcome: 'correct' as const,
          state: toPublicHuntState(updatedGame, Boolean(cfg.demoMode)),
        };
      }

      if (game.attemptsOnCurrent === 0) {
        const updatedGame: HuntGameDoc = {
          ...game,
          attemptsOnCurrent: 1,
          lastWrongOptionIndex: optionIndex,
        };
        tx.set(COLLECTIONS.HUNT_GAMES, token, updatedGame);
        return {
          outcome: 'retry' as const,
          state: toPublicHuntState(updatedGame, Boolean(cfg.demoMode)),
        };
      }

      // Second wrong try: show the right answer kindly and move on to the fact
      const updatedGame: HuntGameDoc = {
        ...game,
        attemptsOnCurrent: 2,
        lastWrongOptionIndex: optionIndex,
        phase: 'fact',
        lastAnswerCorrect: false,
      };
      tx.set(COLLECTIONS.HUNT_GAMES, token, updatedGame);
      return {
        outcome: 'revealed' as const,
        state: toPublicHuntState(updatedGame, Boolean(cfg.demoMode)),
      };
    });
  }

  async advanceHuntStop(token: string): Promise<PublicHuntState> {
    if (!token || typeof token !== 'string' || token.length < 20 || token.length > 128) {
      throw new MuseumServiceError(404, 'HUNT_NOT_FOUND', 'Game not found.');
    }

    const nowIso = new Date(this.now()).toISOString();

    return this.store.runTransaction<PublicHuntState>(async (tx) => {
      const [game, cfgDoc, summaryDoc] = await Promise.all([
        tx.get<HuntGameDoc>(COLLECTIONS.HUNT_GAMES, token),
        tx.get<HuntConfigDoc>(COLLECTIONS.HUNT_CONFIG, RESULTS_DOC_ID),
        tx.get<HuntSummaryDoc>(COLLECTIONS.HUNT_SUMMARY, RESULTS_DOC_ID),
      ]);

      if (!game) {
        throw new MuseumServiceError(404, 'HUNT_NOT_FOUND', 'Game not found.');
      }
      const cfg = cfgDoc ?? defaultHuntConfig(nowIso);

      if (game.finished) {
        return toPublicHuntState(game, Boolean(cfg.demoMode));
      }
      if (game.phase !== 'fact') {
        throw new MuseumServiceError(409, 'INVALID_HUNT_PHASE', 'Finish the current stop first.');
      }

      const prevStop = getHuntStopByIndex(game.stopOrder[game.currentStepIdx]);
      const nextStepIdx = game.currentStepIdx + 1;
      const summary = summaryDoc ?? emptyHuntSummary(nowIso);
      const nextActive = { ...(summary.activeAtStop ?? {}) };

      if (nextStepIdx >= HUNT_STOP_COUNT) {
        const finishedGame: HuntGameDoc = {
          ...game,
          currentStepIdx: HUNT_STOP_COUNT,
          phase: 'finished',
          finished: true,
          unfinishedDeleteAfter: null,
        };
        tx.set(COLLECTIONS.HUNT_GAMES, token, finishedGame);

        if (!game.isDemo) {
          const prevKey = String(prevStop.stop);
          nextActive[prevKey] = Math.max(0, (nextActive[prevKey] ?? 0) - 1);
          tx.set(COLLECTIONS.HUNT_SUMMARY, RESULTS_DOC_ID, {
            ...summary,
            gamesFinished: summary.gamesFinished + 1,
            activeAtStop: nextActive,
            updatedAt: nowIso,
          });
        }

        return toPublicHuntState(finishedGame, Boolean(cfg.demoMode));
      }

      const nextStop = getHuntStopByIndex(game.stopOrder[nextStepIdx]);
      const nextGame: HuntGameDoc = {
        ...game,
        currentStepIdx: nextStepIdx,
        phase: 'find',
        attemptsOnCurrent: 0,
        lastWrongOptionIndex: null,
        lastAnswerCorrect: null,
      };
      tx.set(COLLECTIONS.HUNT_GAMES, token, nextGame);

      if (!game.isDemo) {
        const prevKey = String(prevStop.stop);
        const nextKey = String(nextStop.stop);
        nextActive[prevKey] = Math.max(0, (nextActive[prevKey] ?? 0) - 1);
        nextActive[nextKey] = (nextActive[nextKey] ?? 0) + 1;
        tx.set(COLLECTIONS.HUNT_SUMMARY, RESULTS_DOC_ID, {
          ...summary,
          activeAtStop: nextActive,
          updatedAt: nowIso,
        });
      }

      return toPublicHuntState(nextGame, Boolean(cfg.demoMode));
    });
  }

  async getPrintWallCodes(): Promise<HuntPrintCodesResponse> {
    const cfg = await this.ensureHuntConfig();
    const codes: HuntWallCodePrintItem[] = HUNT_STOPS.map((stopDef) => {
      const art = getArtworkById(stopDef.artwork);
      return {
        stop: stopDef.stop,
        artworkId: stopDef.artwork,
        artworkTitle: art?.title ?? { en: stopDef.artwork, ar: stopDef.artwork },
        code: cfg.wallCodes[stopDef.artwork] ?? '',
      };
    });
    return {
      demoMode: Boolean(cfg.demoMode),
      codes,
    };
  }

  async setHuntDemoMode(enabled: boolean): Promise<HuntConfigPublic> {
    if (typeof enabled !== 'boolean') {
      throw new MuseumServiceError(400, 'INVALID_REQUEST', 'enabled must be a boolean.');
    }
    const nowIso = new Date(this.now()).toISOString();
    return this.store.runTransaction<HuntConfigPublic>(async (tx) => {
      const current = await tx.get<HuntConfigDoc>(COLLECTIONS.HUNT_CONFIG, RESULTS_DOC_ID);
      const base =
        current &&
        current.wallCodes &&
        HUNT_STOPS.every((s) => typeof current.wallCodes[s.artwork] === 'string')
          ? current
          : defaultHuntConfig(nowIso);
      const next: HuntConfigDoc = {
        ...base,
        demoMode: enabled,
        updatedAt: nowIso,
      };
      tx.set(COLLECTIONS.HUNT_CONFIG, RESULTS_DOC_ID, next);
      return { demoMode: next.demoMode };
    });
  }

  // --- Virtual Tour Methods (Totals-Only, No Personal Data) ---

  private async ensureTourSummary(): Promise<TourSummaryDoc> {
    const existing = await this.store.getDoc<TourSummaryDoc>(
      COLLECTIONS.TOUR_SUMMARY,
      RESULTS_DOC_ID,
    );
    if (existing && typeof existing.resetVersion === 'string' && existing.resetVersion.length >= 4) {
      return existing;
    }

    const nowIso = new Date(this.now()).toISOString();
    return this.store.runTransaction<TourSummaryDoc>(async (tx) => {
      const current = await tx.get<TourSummaryDoc>(COLLECTIONS.TOUR_SUMMARY, RESULTS_DOC_ID);
      if (current && typeof current.resetVersion === 'string' && current.resetVersion.length >= 4) {
        return current;
      }
      const created = emptyTourSummary(nowIso);
      tx.set(COLLECTIONS.TOUR_SUMMARY, RESULTS_DOC_ID, created);
      return created;
    });
  }

  async getTourState(
    parsedCookie: ParsedTourVoteCookie | null = null,
  ): Promise<TourPublicStateResponse> {
    const summary = await this.ensureTourSummary();
    const votedRooms =
      parsedCookie && parsedCookie.version === summary.resetVersion
        ? parsedCookie.rooms
        : [];
    const rooms = {} as Record<GalleryId, TourRoomStats>;
    for (const gallery of GALLERIES) {
      rooms[gallery.id] = buildTourRoomStats(gallery.id, summary.roomVotes?.[gallery.id]);
    }
    return {
      resetVersion: summary.resetVersion,
      votedRooms,
      rooms,
    };
  }

  async recordTourStart(): Promise<{ toursStarted: number }> {
    const nowIso = new Date(this.now()).toISOString();
    return this.store.runTransaction<{ toursStarted: number }>(async (tx) => {
      const current =
        (await tx.get<TourSummaryDoc>(COLLECTIONS.TOUR_SUMMARY, RESULTS_DOC_ID)) ??
        emptyTourSummary(nowIso);
      const next: TourSummaryDoc = {
        ...current,
        toursStarted: (current.toursStarted ?? 0) + 1,
        updatedAt: nowIso,
      };
      tx.set(COLLECTIONS.TOUR_SUMMARY, RESULTS_DOC_ID, next);
      return { toursStarted: next.toursStarted };
    });
  }

  async recordTourFinish(): Promise<{ toursFinished: number }> {
    const nowIso = new Date(this.now()).toISOString();
    return this.store.runTransaction<{ toursFinished: number }>(async (tx) => {
      const current =
        (await tx.get<TourSummaryDoc>(COLLECTIONS.TOUR_SUMMARY, RESULTS_DOC_ID)) ??
        emptyTourSummary(nowIso);
      const next: TourSummaryDoc = {
        ...current,
        toursFinished: (current.toursFinished ?? 0) + 1,
        updatedAt: nowIso,
      };
      tx.set(COLLECTIONS.TOUR_SUMMARY, RESULTS_DOC_ID, next);
      return { toursFinished: next.toursFinished };
    });
  }

  async recordTourVote(
    galleryId: string,
    artworkId: string,
    parsedCookie: ParsedTourVoteCookie | null = null,
  ): Promise<TourVoteResponse> {
    const gallery = getGalleryById(galleryId);
    if (!gallery) {
      throw new MuseumServiceError(400, 'INVALID_TOUR_ROOM', 'Unknown gallery room.');
    }
    const artwork = getArtworkById(artworkId);
    if (!artwork || artwork.gallery !== gallery.id) {
      throw new MuseumServiceError(
        400,
        'INVALID_TOUR_ARTWORK',
        'Artwork does not belong to this room.',
      );
    }

    const nowIso = new Date(this.now()).toISOString();
    return this.store.runTransaction<TourVoteResponse>(async (tx) => {
      const current =
        (await tx.get<TourSummaryDoc>(COLLECTIONS.TOUR_SUMMARY, RESULTS_DOC_ID)) ??
        emptyTourSummary(nowIso);

      const resetVersion =
        typeof current.resetVersion === 'string' && current.resetVersion.length >= 4
          ? current.resetVersion
          : crypto.randomBytes(8).toString('hex');

      const activeVoted = new Set<GalleryId>(
        parsedCookie && parsedCookie.version === resetVersion ? parsedCookie.rooms : [],
      );

      const baseVotes = emptyTourRoomVotes();
      for (const g of GALLERIES) {
        const storedRoom = current.roomVotes?.[g.id] ?? {};
        for (const art of getArtworksForGallery(g.id)) {
          baseVotes[g.id][art.id] = Number(storedRoom[art.id] ?? 0);
        }
      }

      if (activeVoted.has(gallery.id)) {
        return {
          accepted: false,
          alreadyVoted: true,
          resetVersion,
          votedRooms: Array.from(activeVoted),
          room: buildTourRoomStats(gallery.id, baseVotes[gallery.id]),
        };
      }

      baseVotes[gallery.id][artwork.id] = (baseVotes[gallery.id][artwork.id] ?? 0) + 1;
      activeVoted.add(gallery.id);

      const next: TourSummaryDoc = {
        toursStarted: current.toursStarted ?? 0,
        toursFinished: current.toursFinished ?? 0,
        tourBookings: current.tourBookings ?? 0,
        roomVotes: baseVotes,
        resetVersion,
        updatedAt: nowIso,
      };
      tx.set(COLLECTIONS.TOUR_SUMMARY, RESULTS_DOC_ID, next);

      return {
        accepted: true,
        alreadyVoted: false,
        resetVersion,
        votedRooms: Array.from(activeVoted),
        room: buildTourRoomStats(gallery.id, baseVotes[gallery.id]),
      };
    });
  }

  // --- Souvenir Shop Methods (Click & Collect Only, Server-Authoritative Stock & Prices) ---

  private async ensureShopInventory(): Promise<ShopInventoryDoc> {
    const nowIso = new Date(this.now()).toISOString();
    const existing = await this.store.getDoc<ShopInventoryDoc>(
      COLLECTIONS.SHOP_INVENTORY,
      RESULTS_DOC_ID,
    );
    if (existing && existing.items) {
      return normalizeShopInventory(existing, nowIso);
    }
    return this.store.runTransaction<ShopInventoryDoc>(async (tx) => {
      const current = await tx.get<ShopInventoryDoc>(
        COLLECTIONS.SHOP_INVENTORY,
        RESULTS_DOC_ID,
      );
      if (current && current.items) {
        return normalizeShopInventory(current, nowIso);
      }
      const created = defaultShopInventory(nowIso);
      tx.set(COLLECTIONS.SHOP_INVENTORY, RESULTS_DOC_ID, created);
      return created;
    });
  }

  private async cleanupExpiredShopHolds(expiredHoldIds: string[]): Promise<void> {
    const unique = Array.from(new Set(expiredHoldIds));
    const ops: BatchWriteOp[] = unique.map((id) => ({
      type: 'delete',
      collection: COLLECTIONS.VISITOR_EMAILS,
      id: `shop_hold_${id}`,
    }));
    if (ops.length > 0) {
      await this.store.commitBatches(ops);
    }
  }

  async getPublicShopCatalog(): Promise<PublicShopListResponse> {
    const nowMs = this.now();
    const cairoToday = getCairoDateString(nowMs);
    const maxCollectionDate = addDaysToDateString(cairoToday, MAX_COLLECTION_DAYS_AHEAD);
    const inv = await this.ensureShopInventory();

    const items: PublicShopItem[] = [];
    for (const def of SHOP_ITEMS) {
      const state = inv.items[def.id];
      if (state.hidden) continue;
      const { heldCount } = pruneActiveHolds(state.activeHolds, nowMs);
      const available = Math.max(0, state.stock - heldCount);
      items.push({
        id: def.id,
        artwork: def.artwork,
        priceEgp: def.priceEgp,
        name: def.name,
        soldOut: available <= 0,
      });
    }

    return {
      cairoToday,
      maxCollectionDate,
      items,
    };
  }

  async getPublicShopItem(itemId: string): Promise<PublicShopItem | null> {
    const def = getShopItemById(itemId);
    if (!def) return null;
    const nowMs = this.now();
    const inv = await this.ensureShopInventory();
    const state = inv.items[def.id];
    if (state.hidden) return null;
    const { heldCount } = pruneActiveHolds(state.activeHolds, nowMs);
    const available = Math.max(0, state.stock - heldCount);
    return {
      id: def.id,
      artwork: def.artwork,
      priceEgp: def.priceEgp,
      name: def.name,
      soldOut: available <= 0,
    };
  }

  async createShopHold(req: CreateShopHoldRequest): Promise<CreateShopHoldResponse> {
    if (!req || typeof req !== 'object') {
      throw new MuseumServiceError(400, 'INVALID_REQUEST', 'Invalid shop order request.');
    }

    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const cairoToday = getCairoDateString(nowMs);
    const maxCollectionDate = addDaysToDateString(cairoToday, MAX_COLLECTION_DAYS_AHEAD);

    const collectionDate =
      typeof req.collectionDate === 'string' ? req.collectionDate.trim() : '';
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(collectionDate) ||
      collectionDate < cairoToday ||
      collectionDate > maxCollectionDate
    ) {
      throw new MuseumServiceError(
        400,
        'INVALID_COLLECTION_DATE',
        'Choose a collection day between today and 14 days from now.',
      );
    }

    const email = typeof req.email === 'string' ? req.email.trim().toLowerCase() : '';
    if (!EMAIL_REGEX.test(email) || email.length > 254) {
      throw new MuseumServiceError(400, 'INVALID_EMAIL', 'Enter a valid email address.');
    }
    if (req.consent !== true) {
      throw new MuseumServiceError(
        400,
        'CONSENT_REQUIRED',
        'Please tick the box to continue.',
      );
    }

    if (!Array.isArray(req.items) || req.items.length === 0) {
      throw new MuseumServiceError(400, 'EMPTY_BASKET', 'Your basket is empty.');
    }

    // Aggregate quantities per itemId and strictly ignore any client-supplied prices or totals
    const qtyByItem = new Map<ShopItemId, number>();
    let totalCount = 0;
    for (const line of req.items) {
      if (!line || typeof line !== 'object') {
        throw new MuseumServiceError(400, 'INVALID_ITEM', 'Invalid item in basket.');
      }
      const def = typeof line.itemId === 'string' ? getShopItemById(line.itemId) : null;
      if (!def) {
        throw new MuseumServiceError(400, 'INVALID_ITEM', 'Unknown shop item.');
      }
      const qty = Number(line.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_SHOP_ITEM) {
        throw new MuseumServiceError(
          400,
          'INVALID_QUANTITY',
          `You can order between 1 and ${MAX_QTY_PER_SHOP_ITEM} of each item.`,
        );
      }
      const merged = (qtyByItem.get(def.id) ?? 0) + qty;
      if (merged > MAX_QTY_PER_SHOP_ITEM) {
        throw new MuseumServiceError(
          400,
          'INVALID_QUANTITY',
          `You can order up to ${MAX_QTY_PER_SHOP_ITEM} of one item.`,
        );
      }
      qtyByItem.set(def.id, merged);
      totalCount += qty;
    }

    if (totalCount < 1 || totalCount > MAX_TOTAL_SHOP_ITEMS) {
      throw new MuseumServiceError(
        400,
        'BASKET_LIMIT_EXCEEDED',
        `You can order up to ${MAX_TOTAL_SHOP_ITEMS} items in total.`,
      );
    }

    // Recompute unit prices and order total exclusively from the server catalog
    const orderLines: ShopOrderItemSummary[] = [];
    let totalEgp = 0;
    for (const [itemId, quantity] of qtyByItem.entries()) {
      const def = getShopItemById(itemId)!;
      const lineTotalEgp = def.priceEgp * quantity;
      totalEgp += lineTotalEgp;
      orderLines.push({
        itemId: def.id,
        artwork: def.artwork,
        name: def.name,
        quantity,
        unitPriceEgp: def.priceEgp,
        lineTotalEgp,
      });
    }

    const holdId = `sh_${generateSecureToken192Bit()}`;
    const expiresAtMs = nowMs + HOLD_DURATION_MS;
    let expiredIdsToCleanup: string[] = [];

    await this.store.runTransaction(async (tx) => {
      const rawInv = await tx.get<ShopInventoryDoc>(
        COLLECTIONS.SHOP_INVENTORY,
        RESULTS_DOC_ID,
      );
      const inv = normalizeShopInventory(rawInv, nowIso);
      const expiredCollector: string[] = [];

      // Prune expired holds across all requested items and check available stock atomically
      for (const line of orderLines) {
        const state = inv.items[line.itemId];
        if (state.hidden) {
          throw new MuseumServiceError(
            409,
            'OUT_OF_STOCK',
            'This item is currently unavailable.',
          );
        }
        const { kept, heldCount, expiredHoldIds } = pruneActiveHolds(
          state.activeHolds,
          nowMs,
        );
        expiredCollector.push(...expiredHoldIds);
        state.activeHolds = kept;

        const available = Math.max(0, state.stock - heldCount);
        if (available < line.quantity) {
          throw new MuseumServiceError(
            409,
            'OUT_OF_STOCK',
            'Not enough stock left for one of the items in your basket.',
          );
        }
      }

      // Reserve stock for all items in the same transaction
      for (const line of orderLines) {
        inv.items[line.itemId].activeHolds[holdId] = {
          count: line.quantity,
          expiresAtMs,
        };
      }
      inv.updatedAt = nowIso;
      expiredIdsToCleanup = expiredCollector;

      const holdDoc: ShopHoldDoc = {
        holdId,
        collectionDate,
        items: orderLines,
        itemCount: totalCount,
        totalEgp,
        status: 'active',
        expiresAtMs,
        createdAtMs: nowMs,
      };

      const emailDoc: VisitorEmailDoc = {
        email,
        holdId,
        visitDate: collectionDate,
        deleteAfter: addDaysToDateString(collectionDate, 30),
        createdAt: nowIso,
      };

      tx.set(COLLECTIONS.SHOP_INVENTORY, RESULTS_DOC_ID, inv);
      tx.set(COLLECTIONS.SHOP_HOLDS, holdId, holdDoc);
      tx.set(COLLECTIONS.VISITOR_EMAILS, `shop_hold_${holdId}`, emailDoc);
    });

    if (expiredIdsToCleanup.length > 0) {
      await this.cleanupExpiredShopHolds(expiredIdsToCleanup);
    }

    const payment = await createPayment({
      holdId,
      totalEgp,
      currency: 'EGP',
      expiresAtMs,
    });

    return {
      holdId,
      paymentUrl: payment.paymentUrl,
      collectionDate,
      items: orderLines,
      itemCount: totalCount,
      totalEgp,
      expiresAtMs,
    };
  }

  private async expireShopHold(
    holdId: string,
    nowMs: number,
    nowIso: string,
  ): Promise<void> {
    await this.store.runTransaction(async (tx) => {
      const [hold, rawInv] = await Promise.all([
        tx.get<ShopHoldDoc>(COLLECTIONS.SHOP_HOLDS, holdId),
        tx.get<ShopInventoryDoc>(COLLECTIONS.SHOP_INVENTORY, RESULTS_DOC_ID),
      ]);
      if (!hold || hold.status !== 'active' || nowMs < hold.expiresAtMs) {
        return;
      }

      const inv = normalizeShopInventory(rawInv, nowIso);
      for (const line of hold.items) {
        const state = inv.items[line.itemId];
        if (state) {
          const { kept } = pruneActiveHolds(state.activeHolds, nowMs);
          delete kept[holdId];
          state.activeHolds = kept;
        }
      }
      inv.updatedAt = nowIso;

      tx.set(COLLECTIONS.SHOP_INVENTORY, RESULTS_DOC_ID, inv);
      tx.set(COLLECTIONS.SHOP_HOLDS, holdId, { ...hold, status: 'expired' });
      tx.delete(COLLECTIONS.VISITOR_EMAILS, `shop_hold_${holdId}`);
    });
  }

  private async getShopPaymentSession(
    holdId: string,
  ): Promise<PaymentSessionResponse | null> {
    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const hold = await this.store.getDoc<ShopHoldDoc>(COLLECTIONS.SHOP_HOLDS, holdId);
    if (!hold) return null;

    if (hold.status === 'active' && nowMs >= hold.expiresAtMs) {
      await this.expireShopHold(holdId, nowMs, nowIso);
      return {
        kind: 'shop',
        holdId: hold.holdId,
        date: hold.collectionDate,
        collectionDate: hold.collectionDate,
        items: hold.items,
        itemCount: hold.itemCount,
        totalEgp: hold.totalEgp,
        status: 'expired',
        expiresAtMs: hold.expiresAtMs,
      };
    }

    const res: PaymentSessionResponse = {
      kind: 'shop',
      holdId: hold.holdId,
      date: hold.collectionDate,
      collectionDate: hold.collectionDate,
      items: hold.items,
      itemCount: hold.itemCount,
      totalEgp: hold.totalEgp,
      status: hold.status,
      expiresAtMs: hold.expiresAtMs,
    };

    if (hold.status === 'confirmed' && hold.confirmedSecretToken) {
      res.secretToken = hold.confirmedSecretToken;
    }

    return res;
  }

  private async confirmShopHoldPayment(
    holdId: string,
    action: 'approve' | 'refuse',
  ): Promise<ConfirmPaymentResponse> {
    if (action !== 'approve' && action !== 'refuse') {
      throw new MuseumServiceError(400, 'INVALID_ACTION', 'Invalid payment action.');
    }

    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const paymentResult = await confirmPayment({ holdId, action });

    const candidateCodes: string[] = [];
    if (paymentResult.approved) {
      const seen = new Set<string>();
      while (seen.size < 6) {
        seen.add(generateRandomShopOrderCode());
      }
      candidateCodes.push(...seen);
    }

    let expiredIdsToCleanup: string[] = [];

    const outcome = await this.store.runTransaction<ConfirmPaymentResponse>(async (tx) => {
      const hold = await tx.get<ShopHoldDoc>(COLLECTIONS.SHOP_HOLDS, holdId);
      if (!hold) {
        throw new MuseumServiceError(404, 'HOLD_NOT_FOUND', 'Payment session not found.');
      }

      if (hold.status === 'confirmed' && hold.confirmedOrderCode && hold.confirmedSecretToken) {
        const existingOrder = await tx.get<ShopOrderDoc>(
          COLLECTIONS.SHOP_ORDERS,
          hold.confirmedOrderCode,
        );
        return {
          kind: 'shop',
          status: 'confirmed',
          alreadyConfirmed: true,
          secretToken: hold.confirmedSecretToken,
          orderUrl: `/order/${hold.confirmedSecretToken}`,
          ...(existingOrder ? { order: toPublicShopOrder(existingOrder) } : {}),
          steps: [],
        };
      }

      if (hold.status === 'refused') {
        return { kind: 'shop', status: 'refused', steps: [] };
      }

      const [rawInv, holdEmailDoc, ...existingCandidateOrders] = await Promise.all([
        tx.get<ShopInventoryDoc>(COLLECTIONS.SHOP_INVENTORY, RESULTS_DOC_ID),
        tx.get<VisitorEmailDoc>(COLLECTIONS.VISITOR_EMAILS, `shop_hold_${holdId}`),
        ...candidateCodes.map((code) => tx.get<ShopOrderDoc>(COLLECTIONS.SHOP_ORDERS, code)),
      ]);

      const inv = normalizeShopInventory(rawInv, nowIso);
      const expiredCollector: string[] = [];

      // Refusal: release held stock and delete held email immediately
      if (!paymentResult.approved) {
        for (const line of hold.items) {
          const state = inv.items[line.itemId];
          if (state) {
            const { kept, expiredHoldIds } = pruneActiveHolds(state.activeHolds, nowMs);
            delete kept[holdId];
            state.activeHolds = kept;
            expiredCollector.push(...expiredHoldIds.filter((id) => id !== holdId));
          }
        }
        inv.updatedAt = nowIso;
        expiredIdsToCleanup = expiredCollector;

        tx.set(COLLECTIONS.SHOP_INVENTORY, RESULTS_DOC_ID, inv);
        tx.set(COLLECTIONS.SHOP_HOLDS, holdId, { ...hold, status: 'refused' });
        tx.delete(COLLECTIONS.VISITOR_EMAILS, `shop_hold_${holdId}`);

        return { kind: 'shop', status: 'refused', steps: [] };
      }

      // Expired hold: release stock, delete held email, and return expired
      const isExpired = hold.status === 'expired' || nowMs >= hold.expiresAtMs;
      if (isExpired) {
        for (const line of hold.items) {
          const state = inv.items[line.itemId];
          if (state) {
            const { kept, expiredHoldIds } = pruneActiveHolds(state.activeHolds, nowMs);
            delete kept[holdId];
            state.activeHolds = kept;
            expiredCollector.push(...expiredHoldIds.filter((id) => id !== holdId));
          }
        }
        inv.updatedAt = nowIso;
        expiredIdsToCleanup = expiredCollector;

        tx.set(COLLECTIONS.SHOP_INVENTORY, RESULTS_DOC_ID, inv);
        tx.set(COLLECTIONS.SHOP_HOLDS, holdId, { ...hold, status: 'expired' });
        tx.delete(COLLECTIONS.VISITOR_EMAILS, `shop_hold_${holdId}`);

        return {
          kind: 'shop',
          status: 'expired',
          message:
            'The 10 minutes have passed and the places were released. Please book again.',
          steps: [],
        };
      }

      // Verify stock still covers every line before decrementing
      for (const line of hold.items) {
        const state = inv.items[line.itemId];
        if (!state || state.stock < line.quantity) {
          for (const cleanupLine of hold.items) {
            const s = inv.items[cleanupLine.itemId];
            if (s) {
              const { kept } = pruneActiveHolds(s.activeHolds, nowMs);
              delete kept[holdId];
              s.activeHolds = kept;
            }
          }
          inv.updatedAt = nowIso;
          tx.set(COLLECTIONS.SHOP_INVENTORY, RESULTS_DOC_ID, inv);
          tx.set(COLLECTIONS.SHOP_HOLDS, holdId, { ...hold, status: 'expired' });
          tx.delete(COLLECTIONS.VISITOR_EMAILS, `shop_hold_${holdId}`);
          return {
            kind: 'shop',
            status: 'expired',
            message:
              'The 10 minutes have passed and the places were released. Please book again.',
            steps: [],
          };
        }
      }

      let orderCode: string | null = null;
      for (let i = 0; i < candidateCodes.length; i++) {
        if (!existingCandidateOrders[i]) {
          orderCode = candidateCodes[i];
          break;
        }
      }
      if (!orderCode) {
        throw new MuseumServiceError(
          500,
          'CODE_GENERATION_FAILED',
          'Could not allocate unique shop order code.',
        );
      }

      const secretToken = generateSecureToken192Bit();

      // Update inventory & separate shop totals (NEVER touches ticket resultsSummary!)
      for (const line of hold.items) {
        const state = inv.items[line.itemId];
        const { kept, expiredHoldIds } = pruneActiveHolds(state.activeHolds, nowMs);
        delete kept[holdId];
        expiredCollector.push(...expiredHoldIds.filter((id) => id !== holdId));
        state.activeHolds = kept;
        state.stock = Math.max(0, state.stock - line.quantity);
        state.soldCount += line.quantity;
        state.incomeEgp += line.lineTotalEgp;
      }
      inv.ordersCount += 1;
      inv.incomeEgp += hold.totalEgp;
      inv.notCollectedCount += 1;
      inv.updatedAt = nowIso;
      expiredIdsToCleanup = expiredCollector;

      const orderDoc: ShopOrderDoc = {
        code: orderCode,
        secretToken,
        collectionDate: hold.collectionDate,
        items: hold.items,
        itemCount: hold.itemCount,
        totalEgp: hold.totalEgp,
        status: 'ready',
        handedOverAt: null,
        createdAt: nowIso,
      };

      tx.set(COLLECTIONS.SHOP_INVENTORY, RESULTS_DOC_ID, inv);
      tx.set(COLLECTIONS.SHOP_ORDERS, orderCode, orderDoc);
      tx.set(COLLECTIONS.SHOP_HOLDS, holdId, {
        ...hold,
        status: 'confirmed',
        confirmedOrderCode: orderCode,
        confirmedSecretToken: secretToken,
      });

      if (holdEmailDoc) {
        tx.set(COLLECTIONS.VISITOR_EMAILS, `shop_order_${orderCode}`, {
          email: holdEmailDoc.email,
          saleId: orderCode,
          visitDate: hold.collectionDate,
          deleteAfter: addDaysToDateString(hold.collectionDate, 30),
          createdAt: nowIso,
        });
        tx.delete(COLLECTIONS.VISITOR_EMAILS, `shop_hold_${holdId}`);
      }

      return {
        kind: 'shop',
        status: 'confirmed',
        secretToken,
        orderUrl: `/order/${secretToken}`,
        order: toPublicShopOrder(orderDoc),
        steps: [],
      };
    });

    if (expiredIdsToCleanup.length > 0) {
      await this.cleanupExpiredShopHolds(expiredIdsToCleanup);
    }

    return outcome;
  }

  async getShopOrderBySecretToken(secretToken: string): Promise<PublicShopOrder | null> {
    if (!secretToken || secretToken.length < 20 || secretToken.length > 128) {
      return null;
    }
    const doc = await this.store.queryEqualLimitOne<ShopOrderDoc>(
      COLLECTIONS.SHOP_ORDERS,
      'secretToken',
      secretToken,
    );
    return doc ? toPublicShopOrder(doc) : null;
  }

  async lookupDeskShopOrder(rawCode: string): Promise<DeskShopLookupResponse> {
    const input = typeof rawCode === 'string' ? rawCode.trim() : '';

    if (isShopCodePrefix(input)) {
      const check = validateShopOrderCode(input);
      if (!check.valid) {
        return {
          outcome: 'invalid_code',
          normalizedCode: check.normalized,
          message: 'Check character does not match — code appears to be typed wrongly.',
        };
      }
      const order = await this.store.getDoc<ShopOrderDoc>(
        COLLECTIONS.SHOP_ORDERS,
        check.normalized,
      );
      if (!order) {
        return {
          outcome: 'not_found',
          normalizedCode: check.normalized,
          message: 'This shop order code does not exist.',
        };
      }
      return {
        outcome: order.status === 'handed_over' ? 'already_handed_over' : 'ready',
        normalizedCode: order.code,
        order: toPublicShopOrder(order),
      };
    }

    // If someone scans a 6-character museum entry ticket at the shop orders tab, say it is a ticket
    const ticketCheck = validateTicketCode(input);
    if (ticketCheck.valid) {
      return {
        outcome: 'is_ticket',
        normalizedCode: ticketCheck.normalized,
        message: 'This is a museum entry ticket, not a shop order. Please check it at the gate.',
      };
    }

    return {
      outcome: 'invalid_code',
      normalizedCode: ticketCheck.normalized,
      message: 'Enter a valid shop order code starting with S-.',
    };
  }

  async handOverShopOrder(rawCode: string): Promise<ShopHandOverResponse> {
    const check = validateShopOrderCode(typeof rawCode === 'string' ? rawCode : '');
    if (!check.valid) {
      throw new MuseumServiceError(400, 'INVALID_CODE', 'Invalid shop order code.');
    }

    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const handedOverAt = getCairoTimeHHMM(nowMs);

    return this.store.runTransaction<ShopHandOverResponse>(async (tx) => {
      const [order, rawInv] = await Promise.all([
        tx.get<ShopOrderDoc>(COLLECTIONS.SHOP_ORDERS, check.normalized),
        tx.get<ShopInventoryDoc>(COLLECTIONS.SHOP_INVENTORY, RESULTS_DOC_ID),
      ]);

      if (!order) {
        throw new MuseumServiceError(404, 'ORDER_NOT_FOUND', 'Shop order not found.');
      }

      if (order.status === 'handed_over') {
        return {
          handedOver: false,
          alreadyHandedOver: true,
          order: toPublicShopOrder(order),
        };
      }

      const updatedOrder: ShopOrderDoc = {
        ...order,
        status: 'handed_over',
        handedOverAt,
      };
      const inv = normalizeShopInventory(rawInv, nowIso);
      inv.notCollectedCount = Math.max(0, inv.notCollectedCount - 1);
      inv.updatedAt = nowIso;

      tx.set(COLLECTIONS.SHOP_ORDERS, order.code, updatedOrder);
      tx.set(COLLECTIONS.SHOP_INVENTORY, RESULTS_DOC_ID, inv);

      return {
        handedOver: true,
        alreadyHandedOver: false,
        order: toPublicShopOrder(updatedOrder),
      };
    });
  }

  async getAdminShopItems(): Promise<AdminShopItem[]> {
    const nowMs = this.now();
    const inv = await this.ensureShopInventory();
    return SHOP_ITEMS.map((def) => {
      const state = inv.items[def.id];
      const { heldCount } = pruneActiveHolds(state.activeHolds, nowMs);
      return {
        id: def.id,
        artwork: def.artwork,
        priceEgp: def.priceEgp,
        name: def.name,
        stock: state.stock,
        heldCount,
        availableStock: Math.max(0, state.stock - heldCount),
        hidden: state.hidden,
        soldCount: state.soldCount,
        incomeEgp: state.incomeEgp,
      };
    });
  }

  async updateAdminShopItem(
    itemId: string,
    body: { stock?: unknown; hidden?: unknown; priceEgp?: unknown; price?: unknown },
  ): Promise<AdminShopItem> {
    const def = getShopItemById(itemId);
    if (!def) {
      throw new MuseumServiceError(404, 'ITEM_NOT_FOUND', 'Shop item not found.');
    }
    if (!body || typeof body !== 'object') {
      throw new MuseumServiceError(400, 'INVALID_REQUEST', 'Invalid update payload.');
    }
    if ('priceEgp' in body || 'price' in body) {
      throw new MuseumServiceError(
        400,
        'PRICE_CHANGE_NOT_ALLOWED',
        'Price changes are not allowed in this version.',
      );
    }

    let nextStock: number | undefined;
    if (body.stock !== undefined) {
      const parsed = Number(body.stock);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > 9999) {
        throw new MuseumServiceError(
          400,
          'INVALID_STOCK',
          'Stock must be a whole number between 0 and 9999.',
        );
      }
      nextStock = parsed;
    }

    let nextHidden: boolean | undefined;
    if (body.hidden !== undefined) {
      if (typeof body.hidden !== 'boolean') {
        throw new MuseumServiceError(400, 'INVALID_HIDDEN', 'hidden must be a boolean.');
      }
      nextHidden = body.hidden;
    }

    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();

    return this.store.runTransaction<AdminShopItem>(async (tx) => {
      const rawInv = await tx.get<ShopInventoryDoc>(
        COLLECTIONS.SHOP_INVENTORY,
        RESULTS_DOC_ID,
      );
      const inv = normalizeShopInventory(rawInv, nowIso);
      const state = inv.items[def.id];
      const { kept, heldCount } = pruneActiveHolds(state.activeHolds, nowMs);
      state.activeHolds = kept;

      if (nextStock !== undefined) {
        state.stock = nextStock;
      }
      if (nextHidden !== undefined) {
        state.hidden = nextHidden;
      }
      inv.updatedAt = nowIso;

      tx.set(COLLECTIONS.SHOP_INVENTORY, RESULTS_DOC_ID, inv);

      return {
        id: def.id,
        artwork: def.artwork,
        priceEgp: def.priceEgp,
        name: def.name,
        stock: state.stock,
        heldCount,
        availableStock: Math.max(0, state.stock - heldCount),
        hidden: state.hidden,
        soldCount: state.soldCount,
        incomeEgp: state.incomeEgp,
      };
    });
  }

  // --- Museum Stories & Moderated Visitor Posts ---

  async getPublishedStories(): Promise<MuseumStory[]> {
    const state = await this.loadStoriesState();
    return state.stories.filter((story) => story.published);
  }

  async recordStoryOpen(): Promise<{ storiesOpened: number }> {
    const nowIso = new Date(this.now()).toISOString();
    const updated = await this.store.runTransaction(async (tx) => {
      const current =
        (await tx.get<StoriesStateDoc>(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID)) ??
        createInitialStoriesState(nowIso);
      const next: StoriesStateDoc = {
        ...current,
        storiesOpened: (current.storiesOpened ?? 0) + 1,
        updatedAt: nowIso,
      };
      tx.set(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID, next);
      return next;
    });
    this.storiesStateCache = structuredClone(updated);
    return { storiesOpened: updated.storiesOpened };
  }

  async recordStoryFinish(): Promise<{ storiesFinished: number }> {
    const nowIso = new Date(this.now()).toISOString();
    const updated = await this.store.runTransaction(async (tx) => {
      const current =
        (await tx.get<StoriesStateDoc>(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID)) ??
        createInitialStoriesState(nowIso);
      const next: StoriesStateDoc = {
        ...current,
        storiesFinished: (current.storiesFinished ?? 0) + 1,
        updatedAt: nowIso,
      };
      tx.set(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID, next);
      return next;
    });
    this.storiesStateCache = structuredClone(updated);
    return { storiesFinished: updated.storiesFinished };
  }

  async getStoriesAdmin(): Promise<StoriesAdminResponse> {
    const [state, allPosts] = await Promise.all([
      this.loadStoriesState(),
      this.store.listAllDocs<VisitorPostDoc>(COLLECTIONS.VISITOR_POSTS, 500),
    ]);

    const sorted = [...allPosts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const waitingPosts: AdminVisitorPost[] = [];
    const approvedPosts: AdminVisitorPost[] = [];

    for (const doc of sorted) {
      if (doc.status === 'approved') {
        approvedPosts.push(toAdminVisitorPost(doc));
      } else {
        waitingPosts.push(toAdminVisitorPost(doc));
      }
    }

    return {
      stories: state.stories,
      waitingPosts,
      approvedPosts,
    };
  }

  async saveAdminStory(req: SaveStoryRequest): Promise<MuseumStory> {
    if (!req || typeof req !== 'object') {
      throw new MuseumServiceError(400, 'INVALID_STORY', 'Story data is required.');
    }

    const artworkId = typeof req.artwork === 'string' ? req.artwork.trim() : '';
    if (!getArtworkById(artworkId)) {
      throw new MuseumServiceError(400, 'INVALID_ARTWORK', 'Unknown museum artwork.');
    }

    const titleEn = typeof req.title?.en === 'string' ? req.title.en.trim() : '';
    const titleAr = typeof req.title?.ar === 'string' ? req.title.ar.trim() : '';
    if (titleEn.length > 120 || titleAr.length > 120) {
      throw new MuseumServiceError(400, 'TITLE_TOO_LONG', 'Story title is too long.');
    }

    if (!Array.isArray(req.cards) || req.cards.length === 0 || req.cards.length > MAX_CARDS_PER_STORY) {
      throw new MuseumServiceError(
        400,
        'INVALID_CARDS',
        `A story needs between 1 and ${MAX_CARDS_PER_STORY} cards.`,
      );
    }

    const cleanedCards: StoryCardContent[] = [];
    for (const rawCard of req.cards) {
      const en = typeof rawCard?.en === 'string' ? rawCard.en.trim() : '';
      const ar = typeof rawCard?.ar === 'string' ? rawCard.ar.trim() : '';
      const rawVideo = typeof rawCard?.videoUrl === 'string' ? rawCard.videoUrl.trim() : '';
      if (en.length > 240 || ar.length > 240) {
        throw new MuseumServiceError(400, 'CARD_TOO_LONG', 'Card text is too long.');
      }
      if (rawVideo && !isSafeVideoUrl(rawVideo)) {
        throw new MuseumServiceError(
          400,
          'INVALID_VIDEO_URL',
          'Video link must start with https:// or a local / path.',
        );
      }
      cleanedCards.push({
        en,
        ar,
        ...(rawVideo ? { videoUrl: rawVideo } : {}),
      });
    }

    const published = req.published === true;
    if (published) {
      const missingTitle = titleEn.length === 0 || titleAr.length === 0;
      const missingCard = cleanedCards.some((c) => c.en.length === 0 || c.ar.length === 0);
      if (missingTitle || missingCard) {
        throw new MuseumServiceError(
          400,
          'MISSING_LANGUAGE',
          'A story cannot be published until both English and Arabic text are filled in.',
        );
      }
    }

    const nowIso = new Date(this.now()).toISOString();
    const storyId = normalizeStoryId(req.id);
    const savedStory: MuseumStory = {
      id: storyId,
      artwork: artworkId,
      title: { en: titleEn, ar: titleAr },
      cards: cleanedCards,
      published,
      updatedAt: nowIso,
    };

    const updatedState = await this.store.runTransaction(async (tx) => {
      const current =
        (await tx.get<StoriesStateDoc>(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID)) ??
        createInitialStoriesState(nowIso);
      const existingIdx = current.stories.findIndex((s) => s.id === storyId);
      const nextStories = [...current.stories];
      if (existingIdx >= 0) {
        nextStories[existingIdx] = savedStory;
      } else {
        nextStories.push(savedStory);
      }
      const next: StoriesStateDoc = {
        ...current,
        stories: nextStories,
        updatedAt: nowIso,
      };
      tx.set(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID, next);
      return next;
    });

    this.storiesStateCache = structuredClone(updatedState);
    return structuredClone(savedStory);
  }

  async getApprovedPostsForArtwork(artworkId: string): Promise<PublicVisitorPost[]> {
    if (!getArtworkById(artworkId)) {
      throw new MuseumServiceError(404, 'ARTWORK_NOT_FOUND', 'Artwork not found.');
    }

    if (!this.approvedPostsCache) {
      const approvedDocs = await this.store.queryEqual<VisitorPostDoc>(
        COLLECTIONS.VISITOR_POSTS,
        'status',
        'approved',
        500,
      );
      const map = new Map<string, PublicVisitorPost[]>();
      const sorted = [...approvedDocs].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      );
      for (const doc of sorted) {
        const list = map.get(doc.artworkId) ?? [];
        list.push(toPublicVisitorPost(doc));
        map.set(doc.artworkId, list);
      }
      this.approvedPostsCache = map;
    }

    return structuredClone(this.approvedPostsCache.get(artworkId) ?? []);
  }

  async createVisitorPost(
    req: CreateVisitorPostRequest,
  ): Promise<CreateVisitorPostResponse> {
    if (!req || typeof req !== 'object') {
      throw new MuseumServiceError(400, 'INVALID_POST', 'Post details are required.');
    }

    const token =
      typeof req.ticketSecretToken === 'string' ? req.ticketSecretToken.trim() : '';
    if (!token || token.length < 16 || token.length > 128) {
      throw new MuseumServiceError(
        403,
        'TICKET_NOT_USED',
        'Only a ticket that was already used at the gate can post.',
      );
    }

    const artworkId = typeof req.artworkId === 'string' ? req.artworkId.trim() : '';
    if (!getArtworkById(artworkId)) {
      throw new MuseumServiceError(400, 'INVALID_ARTWORK', 'Unknown museum artwork.');
    }

    if (!isValidPostFeeling(req.feeling)) {
      throw new MuseumServiceError(400, 'INVALID_FEELING', 'Choose one feeling from the list.');
    }
    const feeling = req.feeling;

    if (req.text !== undefined && typeof req.text !== 'string') {
      throw new MuseumServiceError(400, 'INVALID_TEXT', 'Post text must be plain text.');
    }
    const trimmedText = typeof req.text === 'string' ? req.text.trim() : '';
    if (trimmedText.length > MAX_POST_TEXT_LENGTH) {
      throw new MuseumServiceError(
        400,
        'TEXT_TOO_LONG',
        `Post text must be at most ${MAX_POST_TEXT_LENGTH} characters.`,
      );
    }
    if (containsLinkInPost(trimmedText)) {
      throw new MuseumServiceError(
        400,
        'LINKS_NOT_ALLOWED',
        'Links are not allowed in visitor posts.',
      );
    }

    const ticketMatch = await this.store.queryEqualLimitOne<TicketDoc>(
      COLLECTIONS.TICKETS,
      'secretToken',
      token,
    );
    if (!ticketMatch) {
      throw new MuseumServiceError(
        403,
        'TICKET_NOT_USED',
        'Only a ticket that was already used at the gate can post.',
      );
    }

    const nowIso = new Date(this.now()).toISOString();
    const postId = `post_${crypto.randomBytes(12).toString('hex')}`;

    const result = await this.store.runTransaction(async (tx) => {
      const [ticketDoc, storiesDoc] = await Promise.all([
        tx.get<TicketDoc>(COLLECTIONS.TICKETS, ticketMatch.code),
        tx.get<StoriesStateDoc>(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID),
      ]);

      if (!ticketDoc || ticketDoc.secretToken !== token) {
        throw new MuseumServiceError(
          403,
          'TICKET_NOT_USED',
          'Only a ticket that was already used at the gate can post.',
        );
      }

      if (ticketDoc.status !== 'used') {
        throw new MuseumServiceError(
          403,
          'TICKET_NOT_USED',
          'Only a ticket that was already used at the gate can post.',
        );
      }

      const currentPostsCount =
        typeof ticketDoc.postsCount === 'number' && ticketDoc.postsCount > 0
          ? Math.floor(ticketDoc.postsCount)
          : 0;
      if (currentPostsCount >= MAX_POSTS_PER_TICKET) {
        throw new MuseumServiceError(
          409,
          'POST_LIMIT_REACHED',
          'This ticket has already sent the maximum of 2 posts.',
        );
      }

      const nextPostsCount = currentPostsCount + 1;
      const currentState = storiesDoc ?? createInitialStoriesState(nowIso);
      const nextState: StoriesStateDoc = {
        ...currentState,
        postsWaiting: (currentState.postsWaiting ?? 0) + 1,
        updatedAt: nowIso,
      };

      // Strictly anonymous post document: NEVER stores ticket code, secret token, email, or age group.
      const postDoc: VisitorPostDoc = {
        id: postId,
        artworkId,
        feeling,
        text: trimmedText,
        status: 'waiting',
        reportCount: 0,
        createdAt: nowIso,
      };

      tx.set(COLLECTIONS.TICKETS, ticketDoc.code, {
        ...ticketDoc,
        postsCount: nextPostsCount,
      });
      tx.set(COLLECTIONS.VISITOR_POSTS, postId, postDoc);
      tx.set(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID, nextState);

      return {
        post: toPublicVisitorPost(postDoc),
        postsUsed: nextPostsCount,
        postsRemaining: Math.max(0, MAX_POSTS_PER_TICKET - nextPostsCount),
        nextState,
      };
    });

    this.storiesStateCache = structuredClone(result.nextState);

    return {
      post: result.post,
      status: 'waiting',
      postsUsed: result.postsUsed,
      postsRemaining: result.postsRemaining,
    };
  }

  async reportVisitorPost(
    postId: string,
    parsedCookie: ParsedReportedPostsCookie | null,
  ): Promise<{
    result: ReportPostResponse;
    resetVersion: string;
    reportedPostIds: string[];
  }> {
    const cleanedId = typeof postId === 'string' ? postId.trim() : '';
    if (!cleanedId || cleanedId.length > 64) {
      throw new MuseumServiceError(404, 'POST_NOT_FOUND', 'Post not found.');
    }

    const nowIso = new Date(this.now()).toISOString();

    const outcome = await this.store.runTransaction(async (tx) => {
      const [postDoc, storiesDoc] = await Promise.all([
        tx.get<VisitorPostDoc>(COLLECTIONS.VISITOR_POSTS, cleanedId),
        tx.get<StoriesStateDoc>(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID),
      ]);

      const currentState = storiesDoc ?? createInitialStoriesState(nowIso);
      const existingReported =
        parsedCookie && parsedCookie.version === currentState.resetVersion
          ? parsedCookie.postIds
          : [];

      if (!postDoc || postDoc.status !== 'approved') {
        return {
          result: { reported: false, alreadyReported: false, hidden: false },
          resetVersion: currentState.resetVersion,
          reportedPostIds: existingReported,
          nextState: null as StoriesStateDoc | null,
          hidden: false,
        };
      }

      if (existingReported.includes(cleanedId)) {
        return {
          result: { reported: false, alreadyReported: true, hidden: false },
          resetVersion: currentState.resetVersion,
          reportedPostIds: existingReported,
          nextState: null as StoriesStateDoc | null,
          hidden: false,
        };
      }

      const nextReportCount = (postDoc.reportCount ?? 0) + 1;
      const shouldHide = nextReportCount >= REPORTS_TO_HIDE_POST;
      const updatedPost: VisitorPostDoc = {
        ...postDoc,
        reportCount: nextReportCount,
        status: shouldHide ? 'hidden_reported' : 'approved',
      };

      tx.set(COLLECTIONS.VISITOR_POSTS, cleanedId, updatedPost);

      let nextState: StoriesStateDoc | null = null;
      if (shouldHide) {
        nextState = {
          ...currentState,
          postsApproved: Math.max(0, (currentState.postsApproved ?? 0) - 1),
          postsWaiting: (currentState.postsWaiting ?? 0) + 1,
          updatedAt: nowIso,
        };
        tx.set(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID, nextState);
      }

      return {
        result: { reported: true, alreadyReported: false, hidden: shouldHide },
        resetVersion: currentState.resetVersion,
        reportedPostIds: [...existingReported, cleanedId].slice(-50),
        nextState,
        hidden: shouldHide,
      };
    });

    if (outcome.nextState) {
      this.storiesStateCache = structuredClone(outcome.nextState);
    }
    if (outcome.hidden) {
      this.invalidateApprovedPostsCache();
    }

    return {
      result: outcome.result,
      resetVersion: outcome.resetVersion,
      reportedPostIds: outcome.reportedPostIds,
    };
  }

  async moderateVisitorPost(
    postId: string,
    action: unknown,
  ): Promise<{ action: 'approve' | 'reject'; post?: AdminVisitorPost }> {
    if (action !== 'approve' && action !== 'reject') {
      throw new MuseumServiceError(400, 'INVALID_ACTION', 'Action must be approve or reject.');
    }
    const cleanedId = typeof postId === 'string' ? postId.trim() : '';
    if (!cleanedId || cleanedId.length > 64) {
      throw new MuseumServiceError(404, 'POST_NOT_FOUND', 'Post not found.');
    }

    const nowIso = new Date(this.now()).toISOString();

    const outcome = await this.store.runTransaction(async (tx) => {
      const [postDoc, storiesDoc] = await Promise.all([
        tx.get<VisitorPostDoc>(COLLECTIONS.VISITOR_POSTS, cleanedId),
        tx.get<StoriesStateDoc>(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID),
      ]);

      if (!postDoc) {
        throw new MuseumServiceError(404, 'POST_NOT_FOUND', 'Post not found.');
      }

      const currentState = storiesDoc ?? createInitialStoriesState(nowIso);
      let nextWaiting = currentState.postsWaiting ?? 0;
      let nextApproved = currentState.postsApproved ?? 0;

      if (action === 'approve') {
        if (postDoc.status !== 'approved') {
          nextWaiting = Math.max(0, nextWaiting - 1);
          nextApproved += 1;
        }
        const updatedPost: VisitorPostDoc = {
          ...postDoc,
          status: 'approved',
          reportCount: 0,
        };
        const nextState: StoriesStateDoc = {
          ...currentState,
          postsWaiting: nextWaiting,
          postsApproved: nextApproved,
          updatedAt: nowIso,
        };
        tx.set(COLLECTIONS.VISITOR_POSTS, cleanedId, updatedPost);
        tx.set(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID, nextState);
        return {
          action: 'approve' as const,
          post: toAdminVisitorPost(updatedPost),
          nextState,
        };
      }

      // Reject -> delete post immediately
      if (postDoc.status === 'approved') {
        nextApproved = Math.max(0, nextApproved - 1);
      } else {
        nextWaiting = Math.max(0, nextWaiting - 1);
      }
      const nextState: StoriesStateDoc = {
        ...currentState,
        postsWaiting: nextWaiting,
        postsApproved: nextApproved,
        updatedAt: nowIso,
      };
      tx.delete(COLLECTIONS.VISITOR_POSTS, cleanedId);
      tx.set(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID, nextState);
      return {
        action: 'reject' as const,
        nextState,
      };
    });

    this.storiesStateCache = structuredClone(outcome.nextState);
    this.invalidateApprovedPostsCache();

    return {
      action: outcome.action,
      ...(outcome.post ? { post: outcome.post } : {}),
    };
  }

  async getResults(): Promise<ResultsResponse> {
    const nowMs = this.now();
    const cairoToday = getCairoDateString(nowMs);
    const cairoNowTime = getCairoTimeHHMM(nowMs);
    const nowIso = new Date(nowMs).toISOString();

    const [expiredEmailsDeleted, expiredGamesDeleted] = await Promise.all([
      this.store.deleteWhereLessThan(
        COLLECTIONS.VISITOR_EMAILS,
        'deleteAfter',
        cairoToday,
      ),
      this.store.deleteWhereLessThan(
        COLLECTIONS.HUNT_GAMES,
        'unfinishedDeleteAfter',
        nowIso,
      ),
    ]);

    const todaySlotIds = ENTRY_TIMES.map((time) => slotDocId(cairoToday, time));
    const [
      summaryDoc,
      interestDoc,
      groupsSummaryDoc,
      huntSummaryDoc,
      huntConfigDoc,
      tourSummaryDoc,
      shopInventoryDoc,
      storiesStateDoc,
      todaySlots,
      eventDocs,
    ] = await Promise.all([
      this.store.getDoc<ResultsSummaryDoc>(COLLECTIONS.RESULTS_SUMMARY, RESULTS_DOC_ID),
      this.store.getDoc<InterestSummaryDoc>(COLLECTIONS.INTEREST_SUMMARY, RESULTS_DOC_ID),
      this.store.getDoc<GroupsSummaryDoc>(COLLECTIONS.GROUPS_SUMMARY, RESULTS_DOC_ID),
      this.store.getDoc<HuntSummaryDoc>(COLLECTIONS.HUNT_SUMMARY, RESULTS_DOC_ID),
      this.store.getDoc<HuntConfigDoc>(COLLECTIONS.HUNT_CONFIG, RESULTS_DOC_ID),
      this.store.getDoc<TourSummaryDoc>(COLLECTIONS.TOUR_SUMMARY, RESULTS_DOC_ID),
      this.store.getDoc<ShopInventoryDoc>(COLLECTIONS.SHOP_INVENTORY, RESULTS_DOC_ID),
      this.store.getDoc<StoriesStateDoc>(COLLECTIONS.STORIES_STATE, RESULTS_DOC_ID),
      this.store.getDocsByIds<SlotSummaryDoc>(COLLECTIONS.SLOT_SUMMARIES, todaySlotIds),
      this.store.getDocsByIds<EventSummaryDoc>(
        COLLECTIONS.EVENT_SUMMARIES,
        EVENTS.map((e) => e.id),
      ),
    ]);

    const summary = summaryDoc ?? emptyResultsSummary(nowIso);

    const todayPlacesLeft = {} as Record<EntryTime, number>;
    for (const time of ENTRY_TIMES) {
      const doc = todaySlots.get(slotDocId(cairoToday, time));
      const soldCount = doc?.soldCount ?? 0;
      const { heldCount } = pruneActiveHolds(doc?.activeHolds, nowMs);
      todayPlacesLeft[time] = Math.max(0, SLOT_CAPACITY - soldCount - heldCount);
    }

    const events: EventResultSummary[] = EVENTS.map((ev) => {
      const doc = eventDocs.get(ev.id);
      const date = doc?.date ?? addDaysToDateString(cairoToday, ev.dayOffset);
      const soldCount = doc?.soldCount ?? 0;
      const { heldCount } = pruneActiveHolds(doc?.activeHolds, nowMs);
      const placesLeft = Math.max(0, ev.places - soldCount - heldCount);
      const started = hasVisitStarted(date, ev.time, cairoToday, cairoNowTime);
      return {
        id: ev.id,
        title: ev.title,
        date,
        time: ev.time,
        capacity: ev.places,
        soldCount,
        placesLeft,
        incomeEgp: doc?.incomeEgp ?? 0,
        started,
      };
    });

    const onlinePercent =
      summary.totalTickets > 0
        ? Math.round((summary.onlineTickets / summary.totalTickets) * 100)
        : 0;
    const under30PercentWhereKnown =
      summary.knownAgeCount > 0
        ? Math.round((summary.under30Count / summary.knownAgeCount) * 100)
        : 0;
    const ageRecordedPercent =
      summary.totalTickets > 0
        ? Math.round((summary.knownAgeCount / summary.totalTickets) * 100)
        : 0;

    return {
      cairoToday,
      orders: summary.ordersCount,
      tickets: summary.totalTickets,
      onlinePercent,
      under30PercentWhereKnown,
      ageRecordedPercent,
      incomeEgp: summary.incomeEgp,
      estimatedFeesEgp: calculateEstimatedCardFeesEgp(
        summary.onlineIncomeEgp,
        summary.onlineOrdersCount,
      ),
      todayPlacesLeft,
      recentSales: summary.recentSales.slice(0, 10),
      interest: toInterestMetrics(interestDoc),
      events,
      allEventsOver: events.every((e) => e.started),
      groups: toGroupMetrics(groupsSummaryDoc),
      hunt: toHuntMetrics(
        huntSummaryDoc,
        Boolean(huntConfigDoc?.demoMode),
        expiredGamesDeleted,
      ),
      tour: toTourMetrics(tourSummaryDoc),
      shop: toShopMetrics(shopInventoryDoc, nowIso),
      storiesAndPosts: toStoriesAndPostsMetrics(storiesStateDoc),
      expiredEmailsDeleted,
      updatedAt: summary.updatedAt,
    };
  }

  async clearAllData(): Promise<ResultsResponse> {
    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const cairoToday = getCairoDateString(nowMs);

    await this.store.clearCollections([
      COLLECTIONS.TICKETS,
      COLLECTIONS.SALES,
      COLLECTIONS.SLOT_SUMMARIES,
      COLLECTIONS.EVENT_SUMMARIES,
      COLLECTIONS.HOLDS,
      COLLECTIONS.VISITOR_EMAILS,
      COLLECTIONS.RESULTS_SUMMARY,
      COLLECTIONS.INTEREST_SUMMARY,
      COLLECTIONS.GROUPS,
      COLLECTIONS.GROUPS_SUMMARY,
      COLLECTIONS.HUNT_CONFIG,
      COLLECTIONS.HUNT_GAMES,
      COLLECTIONS.HUNT_SUMMARY,
      COLLECTIONS.TOUR_SUMMARY,
      COLLECTIONS.SHOP_INVENTORY,
      COLLECTIONS.SHOP_HOLDS,
      COLLECTIONS.SHOP_ORDERS,
      COLLECTIONS.STORIES_STATE,
      COLLECTIONS.VISITOR_POSTS,
    ]);

    const freshStoriesState = createInitialStoriesState(nowIso);

    const ops: BatchWriteOp[] = [
      {
        type: 'set',
        collection: COLLECTIONS.RESULTS_SUMMARY,
        id: RESULTS_DOC_ID,
        data: emptyResultsSummary(nowIso),
      },
      {
        type: 'set',
        collection: COLLECTIONS.INTEREST_SUMMARY,
        id: RESULTS_DOC_ID,
        data: emptyInterestSummary(nowIso),
      },
      {
        type: 'set',
        collection: COLLECTIONS.GROUPS_SUMMARY,
        id: RESULTS_DOC_ID,
        data: emptyGroupsSummary(nowIso),
      },
      {
        type: 'set',
        collection: COLLECTIONS.HUNT_CONFIG,
        id: RESULTS_DOC_ID,
        data: defaultHuntConfig(nowIso),
      },
      {
        type: 'set',
        collection: COLLECTIONS.HUNT_SUMMARY,
        id: RESULTS_DOC_ID,
        data: emptyHuntSummary(nowIso),
      },
      {
        type: 'set',
        collection: COLLECTIONS.TOUR_SUMMARY,
        id: RESULTS_DOC_ID,
        data: emptyTourSummary(nowIso),
      },
      {
        type: 'set',
        collection: COLLECTIONS.SHOP_INVENTORY,
        id: RESULTS_DOC_ID,
        data: defaultShopInventory(nowIso),
      },
      {
        type: 'set',
        collection: COLLECTIONS.STORIES_STATE,
        id: RESULTS_DOC_ID,
        data: freshStoriesState,
      },
    ];

    for (const ev of EVENTS) {
      ops.push({
        type: 'set',
        collection: COLLECTIONS.EVENT_SUMMARIES,
        id: ev.id,
        data: emptyEventSummary(ev, addDaysToDateString(cairoToday, ev.dayOffset), nowIso),
      });
    }

    await this.store.commitBatches(ops);
    this.storiesStateCache = structuredClone(freshStoriesState);
    this.invalidateApprovedPostsCache();
    return this.getResults();
  }

  async loadSampleDay(): Promise<ResultsResponse> {
    const nowMs = this.now();
    const nowIso = new Date(nowMs).toISOString();
    const cairoToday = getCairoDateString(nowMs);

    await this.store.clearCollections([
      COLLECTIONS.TICKETS,
      COLLECTIONS.SALES,
      COLLECTIONS.SLOT_SUMMARIES,
      COLLECTIONS.EVENT_SUMMARIES,
      COLLECTIONS.HOLDS,
      COLLECTIONS.VISITOR_EMAILS,
      COLLECTIONS.RESULTS_SUMMARY,
      COLLECTIONS.INTEREST_SUMMARY,
      COLLECTIONS.GROUPS,
      COLLECTIONS.GROUPS_SUMMARY,
      COLLECTIONS.HUNT_CONFIG,
      COLLECTIONS.HUNT_GAMES,
      COLLECTIONS.HUNT_SUMMARY,
      COLLECTIONS.TOUR_SUMMARY,
      COLLECTIONS.SHOP_INVENTORY,
      COLLECTIONS.SHOP_HOLDS,
      COLLECTIONS.SHOP_ORDERS,
      COLLECTIONS.STORIES_STATE,
      COLLECTIONS.VISITOR_POSTS,
    ]);

    const rows = parseSampleOrders();
    const slotMap = new Map<string, SlotSummaryDoc>();
    let summary = emptyResultsSummary(nowIso);
    const ops: BatchWriteOp[] = [];

    for (const offset of [0, 1, 2] as const) {
      const dateStr = addDaysToDateString(cairoToday, offset);
      for (const time of ENTRY_TIMES) {
        slotMap.set(slotDocId(dateStr, time), emptySlotSummary(dateStr, time, nowIso));
      }
    }

    rows.forEach((row, index) => {
      const dateStr = addDaysToDateString(cairoToday, row.dayOffset);
      const saleId = `sample_${String(index + 1).padStart(3, '0')}`;
      const secretToken = generateSecureToken192Bit();
      const saleCreatedAt = new Date(nowMs - (rows.length - index) * 60_000).toISOString();

      const ticketDoc: TicketDoc = {
        code: row.code,
        secretToken,
        channel: row.channel,
        date: dateStr,
        time: row.time,
        visitors: row.visitors,
        visitorCount: row.visitors.length,
        totalEgp: row.totalEgp,
        status: row.usedAt ? 'used' : 'valid',
        usedAt: row.usedAt,
        createdAt: saleCreatedAt,
      };

      const saleDoc: SaleDoc = {
        saleId,
        ticketCode: row.code,
        channel: row.channel,
        date: dateStr,
        time: row.time,
        visitors: row.visitors,
        visitorCount: row.visitors.length,
        totalEgp: row.totalEgp,
        createdAt: saleCreatedAt,
      };

      const sId = slotDocId(dateStr, row.time);
      const slot = slotMap.get(sId) ?? emptySlotSummary(dateStr, row.time, nowIso);
      slot.soldCount += row.visitors.length;
      slotMap.set(sId, slot);

      summary = applySaleToResults(summary, saleDoc, nowIso);

      ops.push({
        type: 'set',
        collection: COLLECTIONS.TICKETS,
        id: row.code,
        data: ticketDoc,
      });
      ops.push({
        type: 'set',
        collection: COLLECTIONS.SALES,
        id: saleId,
        data: saleDoc,
      });
    });

    for (const [id, slot] of slotMap.entries()) {
      ops.push({
        type: 'set',
        collection: COLLECTIONS.SLOT_SUMMARIES,
        id,
        data: slot,
      });
    }

    for (const ev of EVENTS) {
      ops.push({
        type: 'set',
        collection: COLLECTIONS.EVENT_SUMMARIES,
        id: ev.id,
        data: emptyEventSummary(ev, addDaysToDateString(cairoToday, ev.dayOffset), nowIso),
      });
    }

    const freshStoriesState = createInitialStoriesState(nowIso);

    ops.push({
      type: 'set',
      collection: COLLECTIONS.RESULTS_SUMMARY,
      id: RESULTS_DOC_ID,
      data: summary,
    });
    ops.push({
      type: 'set',
      collection: COLLECTIONS.INTEREST_SUMMARY,
      id: RESULTS_DOC_ID,
      data: emptyInterestSummary(nowIso),
    });
    ops.push({
      type: 'set',
      collection: COLLECTIONS.GROUPS_SUMMARY,
      id: RESULTS_DOC_ID,
      data: emptyGroupsSummary(nowIso),
    });
    ops.push({
      type: 'set',
      collection: COLLECTIONS.HUNT_CONFIG,
      id: RESULTS_DOC_ID,
      data: defaultHuntConfig(nowIso),
    });
    ops.push({
      type: 'set',
      collection: COLLECTIONS.HUNT_SUMMARY,
      id: RESULTS_DOC_ID,
      data: emptyHuntSummary(nowIso),
    });
    ops.push({
      type: 'set',
      collection: COLLECTIONS.TOUR_SUMMARY,
      id: RESULTS_DOC_ID,
      data: emptyTourSummary(nowIso),
    });
    ops.push({
      type: 'set',
      collection: COLLECTIONS.SHOP_INVENTORY,
      id: RESULTS_DOC_ID,
      data: defaultShopInventory(nowIso),
    });
    ops.push({
      type: 'set',
      collection: COLLECTIONS.STORIES_STATE,
      id: RESULTS_DOC_ID,
      data: freshStoriesState,
    });

    await this.store.commitBatches(ops);
    this.storiesStateCache = structuredClone(freshStoriesState);
    this.invalidateApprovedPostsCache();
    return this.getResults();
  }
}

export function formatCairoDisplayNow(nowMs: number = Date.now()): string {
  return getCairoDateTimeDisplay(nowMs);
}
