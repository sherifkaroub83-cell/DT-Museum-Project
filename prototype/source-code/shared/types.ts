import type { GalleryId, LocalizedText } from './catalog.ts';
import type { EventId, EventTime } from './eventsAndGroups.ts';
import type { ShopItemId } from './shopCatalog.ts';
import type { PostFeeling, StoryCardContent } from './storiesAndPosts.ts';

export type Language = 'en' | 'ar';

export type TicketType = 'adult' | 'student';

export type AgeGroup = 'under30' | '30to59' | '60plus' | 'notSaid';

export type EntryTime = '10:00' | '11:00' | '12:00' | '13:00' | '14:00' | '15:00';
export type VisitTime = EntryTime | EventTime;

export type SaleChannel = 'online' | 'door';

export type StaffRole = 'manager' | 'staff';

export const ENTRY_TIMES: readonly EntryTime[] = [
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
] as const;

export const SLOT_CAPACITY = 60;
export const MAX_VISITORS_PER_BOOKING = 6;
export const HOLD_DURATION_MS = 10 * 60 * 1000; // 10 minutes
export const ADULT_PRICE_EGP = 20;
export const STUDENT_PRICE_EGP = 10;

export interface VisitorItem {
  type: TicketType;
  ageGroup: AgeGroup;
}

export interface SlotAvailability {
  time: EntryTime;
  capacity: number;
  soldCount: number;
  heldCount: number;
  freePlaces: number;
  /** True when this entry hour is over in Cairo, so it can no longer be sold. */
  closed?: boolean;
}

export interface DayAvailability {
  date: string; // YYYY-MM-DD in Africa/Cairo
  dayOffset: 0 | 1 | 2;
  slots: SlotAvailability[];
}

export interface AvailabilityResponse {
  cairoToday: string;
  cairoNowTime: string;
  days: DayAvailability[];
}

export interface BookingStepUpdate {
  step: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  status: 'pending' | 'done' | 'failed';
  detail: string;
}

export interface CreateHoldRequest {
  date?: string;
  time?: VisitTime;
  eventId?: EventId;
  groupToken?: string;
  visitors: VisitorItem[];
  email: string;
  consent: boolean;
  source?: string;
}

export interface InterestMetrics {
  artworkViews: number;
  artworkShares: number;
  artworkBookings: number;
}

export interface PublicEventSummary {
  id: EventId;
  date: string; // YYYY-MM-DD in Africa/Cairo
  time: EventTime;
  places: number;
  soldCount: number;
  heldCount: number;
  placesLeft: number;
  priceAdultEgp: number;
  priceStudentEgp: number;
  title: LocalizedText;
  text: LocalizedText;
  started: boolean;
}

export interface EventsListResponse {
  cairoToday: string;
  cairoNowTime: string;
  events: PublicEventSummary[];
  allEventsOver: boolean;
}

export interface EventResultSummary {
  id: EventId;
  title: LocalizedText;
  date: string;
  time: EventTime;
  capacity: number;
  soldCount: number;
  placesLeft: number;
  incomeEgp: number;
  started: boolean;
}

export interface GroupMetrics {
  groupsCount: number;
  groupTicketsBooked: number;
}

export interface CreateGroupRequest {
  ticketSecretToken: string;
  groupNameId: string;
}

export interface PublicGroupInfo {
  token: string;
  joinUrl: string;
  nameId: string;
  name: LocalizedText;
  date: string;
  time: VisitTime;
  eventId: EventId | null;
  eventTitle: LocalizedText | null;
  priceAdultEgp: number;
  priceStudentEgp: number;
  peopleCount: number;
  maxPeople: number;
  remainingGroupCapacity: number;
  freePlaces: number;
  isFull: boolean;
  ended: boolean;
}

export interface NextFreeEntryInfo {
  date: string;
  dayOffset: 0 | 1 | 2;
  time: EntryTime;
  freePlaces: number;
}

export interface HomeSummaryResponse {
  cairoToday: string;
  cairoNowTime: string;
  dailyArtworkId: string;
  nextFreeEntry: NextFreeEntryInfo | null;
  nextEvent: PublicEventSummary | null;
}

export interface CreateHoldResponse {
  holdId: string;
  paymentUrl: string;
  date: string;
  time: VisitTime;
  eventId?: EventId;
  eventTitle?: LocalizedText;
  groupToken?: string;
  visitorCount: number;
  totalEgp: number;
  expiresAtMs: number;
  freePlacesBefore: number;
  freePlacesAfter: number;
  steps: BookingStepUpdate[];
}

export interface PaymentSessionResponse {
  kind?: 'ticket' | 'shop';
  holdId: string;
  date: string;
  time?: VisitTime;
  collectionDate?: string;
  eventId?: EventId;
  eventTitle?: LocalizedText;
  groupToken?: string;
  visitorCount?: number;
  items?: ShopOrderItemSummary[];
  itemCount?: number;
  totalEgp: number;
  status: 'active' | 'confirmed' | 'refused' | 'expired';
  expiresAtMs: number;
  secretToken?: string;
}

export interface ConfirmPaymentResponse {
  kind?: 'ticket' | 'shop';
  status: 'confirmed' | 'refused' | 'expired';
  secretToken?: string;
  ticketUrl?: string;
  ticket?: PublicTicket;
  orderUrl?: string;
  order?: PublicShopOrder;
  alreadyConfirmed?: boolean;
  steps: BookingStepUpdate[];
  message?: string;
}

export interface PublicTicket {
  code: string;
  secretToken: string;
  channel: SaleChannel;
  date: string;
  time: VisitTime;
  eventId?: EventId;
  eventTitle?: LocalizedText;
  groupToken?: string;
  visitorCount: number;
  visitors: VisitorItem[];
  totalEgp: number;
  status: 'valid' | 'used';
  usedAt: string | null;
  createdAt: string;
  postsUsed?: number;
  postsRemaining?: number;
}

export type GateCheckOutcome =
  | 'valid'
  | 'already_used'
  | 'wrong_day'
  | 'invalid_check_char'
  | 'not_found'
  | 'shop_order';

export interface GateCheckResponse {
  outcome: GateCheckOutcome;
  normalizedCode: string;
  visitorCount?: number;
  date?: string;
  time?: VisitTime;
  eventId?: EventId;
  eventTitle?: string;
  usedAt?: string | null;
  differentHourToday?: boolean;
  currentCairoTime?: string;
  cairoToday?: string;
}

export interface DeskCashSaleRequest {
  time: EntryTime;
  visitors: VisitorItem[];
}

export interface DeskCashSaleResponse {
  ticket: {
    code: string;
    date: string;
    time: EntryTime;
    visitorCount: number;
    totalEgp: number;
    usedAt: string;
  };
  remainingPlaces: number;
}

export interface RecentSaleSummary {
  saleId: string;
  ticketCode: string;
  channel: SaleChannel;
  date: string;
  time: VisitTime;
  eventId?: EventId;
  eventTitle?: string;
  visitorCount: number;
  totalEgp: number;
  createdAt: string;
}

export type HuntPhase = 'find' | 'question' | 'fact' | 'finished';

export interface PublicHuntStopState {
  stepNumber: number; // 1..6 (progress position for this team)
  totalStops: number; // 6
  phase: HuntPhase;
  clue: LocalizedText;
  // Populated only after wall code (or classroom demo skip) succeeds:
  artworkId?: string;
  artworkTitle?: LocalizedText;
  artworkImageUrl?: string;
  artworkAltText?: LocalizedText;
  question?: LocalizedText;
  options?: LocalizedText[];
  // Populated only after a first wrong answer:
  attemptsUsed?: number;
  hint?: LocalizedText;
  lastWrongOptionIndex?: number;
  // Populated only after answering correctly or after 2nd wrong try:
  wasCorrect?: boolean;
  correctOptionText?: LocalizedText;
  fact?: LocalizedText;
}

export interface PublicHuntState {
  token: string;
  teamNameId: string;
  teamName: LocalizedText;
  playersCount: number;
  score: number;
  totalStops: number;
  isDemo: boolean;
  demoModeActive: boolean;
  finished: boolean;
  currentStop: PublicHuntStopState | null;
}

export interface HuntConfigPublic {
  demoMode: boolean;
}

export interface HuntWallCodePrintItem {
  stop: number;
  artworkId: string;
  artworkTitle: LocalizedText;
  code: string;
}

export interface HuntPrintCodesResponse {
  demoMode: boolean;
  codes: HuntWallCodePrintItem[];
}

export interface HuntDropoffStop {
  stop: number;
  artworkId: string;
  artworkTitle: LocalizedText;
  count: number;
}

export interface HuntMetrics {
  gamesStarted: number;
  gamesFinished: number;
  percentFinished: number;
  mostStoppedStop: HuntDropoffStop | null;
  demoMode: boolean;
  expiredGamesDeleted: number;
}

export interface TourRoomStats {
  galleryId: GalleryId;
  galleryName: LocalizedText;
  totalVotes: number;
  votesByArtwork: Record<string, number>;
  percentsByArtwork: Record<string, number>;
  favouriteArtworkId: string | null;
  favouriteArtworkTitle: LocalizedText | null;
  favouritePercent: number;
}

export interface TourPublicStateResponse {
  resetVersion: string;
  votedRooms: GalleryId[];
  rooms: Record<GalleryId, TourRoomStats>;
}

export interface TourVoteResponse {
  accepted: boolean;
  alreadyVoted: boolean;
  resetVersion: string;
  votedRooms: GalleryId[];
  room: TourRoomStats;
}

export interface TourMetrics {
  tourBookings: number;
  toursStarted: number;
  toursFinished: number;
  rooms: TourRoomStats[];
}

export interface PublicShopItem {
  id: ShopItemId;
  artwork: string;
  priceEgp: number;
  name: LocalizedText;
  soldOut: boolean;
}

export interface PublicShopListResponse {
  cairoToday: string;
  maxCollectionDate: string;
  items: PublicShopItem[];
}

export interface AdminShopItem {
  id: ShopItemId;
  artwork: string;
  priceEgp: number;
  name: LocalizedText;
  stock: number;
  heldCount: number;
  availableStock: number;
  hidden: boolean;
  soldCount: number;
  incomeEgp: number;
}

export interface ShopCartLineRequest {
  itemId: string;
  quantity: number;
}

export interface CreateShopHoldRequest {
  items: ShopCartLineRequest[];
  collectionDate: string;
  email: string;
  consent: boolean;
}

export interface ShopOrderItemSummary {
  itemId: ShopItemId;
  artwork: string;
  name: LocalizedText;
  quantity: number;
  unitPriceEgp: number;
  lineTotalEgp: number;
}

export interface CreateShopHoldResponse {
  holdId: string;
  paymentUrl: string;
  collectionDate: string;
  items: ShopOrderItemSummary[];
  itemCount: number;
  totalEgp: number;
  expiresAtMs: number;
}

export interface PublicShopOrder {
  code: string;
  secretToken: string;
  collectionDate: string;
  items: ShopOrderItemSummary[];
  itemCount: number;
  totalEgp: number;
  status: 'ready' | 'handed_over';
  handedOverAt: string | null;
  createdAt: string;
}

export type DeskShopLookupOutcome =
  | 'ready'
  | 'already_handed_over'
  | 'is_ticket'
  | 'invalid_code'
  | 'not_found';

export interface DeskShopLookupResponse {
  outcome: DeskShopLookupOutcome;
  normalizedCode: string;
  order?: PublicShopOrder;
  message?: string;
}

export interface ShopHandOverResponse {
  handedOver: boolean;
  alreadyHandedOver: boolean;
  order: PublicShopOrder;
}

export interface ShopBestItemMetric {
  itemId: ShopItemId;
  name: LocalizedText;
  soldCount: number;
  incomeEgp: number;
}

export interface ShopLowStockItem {
  itemId: ShopItemId;
  name: LocalizedText;
  stock: number;
  hidden: boolean;
}

export interface ShopMetrics {
  ordersCount: number;
  incomeEgp: number;
  notCollectedCount: number;
  bestThreeItems: ShopBestItemMetric[];
  lowStockItems: ShopLowStockItem[];
}

export interface MuseumStory {
  id: string;
  artwork: string;
  title: LocalizedText;
  cards: StoryCardContent[];
  published: boolean;
  updatedAt?: string;
}

export interface SaveStoryRequest {
  id?: string;
  artwork: string;
  title: LocalizedText;
  cards: StoryCardContent[];
  published: boolean;
}

export interface PublicVisitorPost {
  id: string;
  artworkId: string;
  feeling: PostFeeling;
  text: string;
  createdAt: string;
}

export type VisitorPostStatus = 'waiting' | 'approved' | 'hidden_reported';

export interface AdminVisitorPost {
  id: string;
  artworkId: string;
  feeling: PostFeeling;
  text: string;
  status: VisitorPostStatus;
  reportCount: number;
  createdAt: string;
}

export interface CreateVisitorPostRequest {
  ticketSecretToken: string;
  artworkId: string;
  feeling: PostFeeling;
  text?: string;
}

export interface CreateVisitorPostResponse {
  post: PublicVisitorPost;
  status: 'waiting';
  postsUsed: number;
  postsRemaining: number;
}

export interface ReportPostResponse {
  reported: boolean;
  alreadyReported: boolean;
  hidden: boolean;
}

export interface StoriesAdminResponse {
  stories: MuseumStory[];
  waitingPosts: AdminVisitorPost[];
  approvedPosts: AdminVisitorPost[];
}

export interface StoriesAndPostsMetrics {
  storiesOpened: number;
  storiesFinished: number;
  storyBookings: number;
  postsWaiting: number;
  postsApproved: number;
}

export interface ResultsResponse {
  cairoToday: string;
  orders: number;
  tickets: number;
  onlinePercent: number;
  under30PercentWhereKnown: number;
  ageRecordedPercent: number;
  incomeEgp: number;
  estimatedFeesEgp: number;
  todayPlacesLeft: Record<EntryTime, number>;
  recentSales: RecentSaleSummary[];
  interest: InterestMetrics;
  events: EventResultSummary[];
  allEventsOver: boolean;
  groups: GroupMetrics;
  hunt: HuntMetrics;
  tour: TourMetrics;
  shop: ShopMetrics;
  storiesAndPosts: StoriesAndPostsMetrics;
  expiredEmailsDeleted: number;
  updatedAt: string;
}

export interface StaffMeResponse {
  email: string;
  role: StaffRole;
}
