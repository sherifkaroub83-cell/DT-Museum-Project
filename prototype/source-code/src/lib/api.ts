import type {
  AdminShopItem,
  AdminVisitorPost,
  AvailabilityResponse,
  ConfirmPaymentResponse,
  CreateGroupRequest,
  CreateHoldRequest,
  CreateHoldResponse,
  CreateShopHoldRequest,
  CreateShopHoldResponse,
  CreateVisitorPostRequest,
  CreateVisitorPostResponse,
  DayAvailability,
  DeskCashSaleRequest,
  DeskCashSaleResponse,
  DeskShopLookupResponse,
  EventsListResponse,
  GateCheckResponse,
  HomeSummaryResponse,
  HuntConfigPublic,
  HuntPrintCodesResponse,
  InterestMetrics,
  MuseumStory,
  PaymentSessionResponse,
  PublicEventSummary,
  PublicGroupInfo,
  PublicHuntState,
  PublicShopItem,
  PublicShopListResponse,
  PublicShopOrder,
  PublicTicket,
  PublicVisitorPost,
  ReportPostResponse,
  ResultsResponse,
  SaveStoryRequest,
  ShopHandOverResponse,
  StaffMeResponse,
  StoriesAdminResponse,
  TourPublicStateResponse,
  TourVoteResponse,
} from '../../shared/types.ts';
import type {
  ArtistPhotoInfo,
  ArtistPhotoList,
  SaveArtistPhotoRequest,
} from '../../shared/artistPhotos.ts';
import type { GalleryId } from '../../shared/catalog.ts';

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly payload?: unknown;

  constructor(status: number, message: string, code?: string, payload?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  idToken?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (idToken) {
    headers.set('Authorization', `Bearer ${idToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = { error: text };
    }
  }

  if (!res.ok) {
    throw new ApiError(
      res.status,
      typeof json.error === 'string' ? json.error : `Request failed (${res.status})`,
      typeof json.code === 'string' ? json.code : undefined,
      json,
    );
  }

  return json as T;
}

export const api = {
  getArtistPhotos(): Promise<{ photos: ArtistPhotoList }> {
    return requestJson<{ photos: ArtistPhotoList }>('/api/artists/photos');
  },

  saveArtistPhoto(
    idToken: string,
    artistId: string,
    body: SaveArtistPhotoRequest,
  ): Promise<{ photo: ArtistPhotoInfo }> {
    return requestJson<{ photo: ArtistPhotoInfo }>(
      `/api/artists/admin/photos/${encodeURIComponent(artistId)}`,
      { method: 'POST', body: JSON.stringify(body) },
      idToken,
    );
  },

  removeArtistPhoto(idToken: string, artistId: string): Promise<{ removed: boolean }> {
    return requestJson<{ removed: boolean }>(
      `/api/artists/admin/photos/${encodeURIComponent(artistId)}/remove`,
      { method: 'POST' },
      idToken,
    );
  },

  getHomeSummary(): Promise<HomeSummaryResponse> {
    return requestJson<HomeSummaryResponse>('/api/home');
  },

  recordArtworkView(artworkId: string): Promise<InterestMetrics> {
    return requestJson<InterestMetrics>('/api/interest/view', {
      method: 'POST',
      body: JSON.stringify({ artworkId }),
    });
  },

  recordArtworkShare(artworkId: string): Promise<InterestMetrics> {
    return requestJson<InterestMetrics>('/api/interest/share', {
      method: 'POST',
      body: JSON.stringify({ artworkId }),
    });
  },

  getEvents(): Promise<EventsListResponse> {
    return requestJson<EventsListResponse>('/api/events');
  },

  getEvent(eventId: string): Promise<PublicEventSummary> {
    return requestJson<PublicEventSummary>(
      `/api/events/${encodeURIComponent(eventId)}`,
    );
  },

  createGroup(body: CreateGroupRequest): Promise<PublicGroupInfo> {
    return requestJson<PublicGroupInfo>('/api/groups', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getGroup(token: string): Promise<PublicGroupInfo> {
    return requestJson<PublicGroupInfo>(
      `/api/groups/${encodeURIComponent(token)}`,
    );
  },

  getAvailability(): Promise<AvailabilityResponse> {
    return requestJson<AvailabilityResponse>('/api/availability');
  },

  createBookingHold(body: CreateHoldRequest): Promise<CreateHoldResponse> {
    return requestJson<CreateHoldResponse>('/api/bookings/hold', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getPaymentSession(holdId: string): Promise<PaymentSessionResponse> {
    return requestJson<PaymentSessionResponse>(
      `/api/payments/${encodeURIComponent(holdId)}`,
    );
  },

  confirmPayment(
    holdId: string,
    action: 'approve' | 'refuse',
  ): Promise<ConfirmPaymentResponse> {
    return requestJson<ConfirmPaymentResponse>(
      `/api/payments/${encodeURIComponent(holdId)}/confirm`,
      {
        method: 'POST',
        body: JSON.stringify({ action }),
      },
    );
  },

  getTicket(secretToken: string): Promise<PublicTicket> {
    return requestJson<PublicTicket>(
      `/api/tickets/${encodeURIComponent(secretToken)}`,
    );
  },

  getStaffMe(idToken: string): Promise<StaffMeResponse> {
    return requestJson<StaffMeResponse>('/api/staff/me', {}, idToken);
  },

  checkGateTicket(idToken: string, code: string): Promise<GateCheckResponse> {
    return requestJson<GateCheckResponse>(
      '/api/gate/check',
      {
        method: 'POST',
        body: JSON.stringify({ code }),
      },
      idToken,
    );
  },

  getDeskSlots(
    idToken: string,
  ): Promise<{ cairoToday: string; cairoNowTime: string; today: DayAvailability }> {
    return requestJson('/api/desk/slots', {}, idToken);
  },

  recordDoorCashSale(
    idToken: string,
    body: DeskCashSaleRequest,
  ): Promise<DeskCashSaleResponse> {
    return requestJson<DeskCashSaleResponse>(
      '/api/desk/cash-sale',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      idToken,
    );
  },

  getResults(idToken: string): Promise<ResultsResponse> {
    return requestJson<ResultsResponse>('/api/results', {}, idToken);
  },

  loadSampleDay(idToken: string): Promise<ResultsResponse> {
    return requestJson<ResultsResponse>(
      '/api/results/load-sample',
      { method: 'POST' },
      idToken,
    );
  },

  clearAllData(idToken: string): Promise<ResultsResponse> {
    return requestJson<ResultsResponse>(
      '/api/results/clear',
      { method: 'POST' },
      idToken,
    );
  },

  // --- Art Hunt ---

  getHuntConfig(): Promise<HuntConfigPublic> {
    return requestJson<HuntConfigPublic>('/api/hunt/config');
  },

  startHuntGame(body: {
    teamNameId: string;
    playersCount: number;
  }): Promise<PublicHuntState> {
    return requestJson<PublicHuntState>('/api/hunt/start', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getHuntGame(token: string): Promise<PublicHuntState> {
    return requestJson<PublicHuntState>(
      `/api/hunt/games/${encodeURIComponent(token)}`,
    );
  },

  submitHuntCode(
    token: string,
    payload: { code?: string; demoSkip?: boolean },
  ): Promise<{ matched: boolean; wrongArtwork: boolean; state: PublicHuntState }> {
    return requestJson(
      `/api/hunt/games/${encodeURIComponent(token)}/code`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  submitHuntAnswer(
    token: string,
    optionIndex: number,
  ): Promise<{ outcome: 'correct' | 'retry' | 'revealed'; state: PublicHuntState }> {
    return requestJson(
      `/api/hunt/games/${encodeURIComponent(token)}/answer`,
      {
        method: 'POST',
        body: JSON.stringify({ optionIndex }),
      },
    );
  },

  advanceHuntStop(token: string): Promise<PublicHuntState> {
    return requestJson<PublicHuntState>(
      `/api/hunt/games/${encodeURIComponent(token)}/next`,
      { method: 'POST' },
    );
  },

  getHuntPrintCodes(idToken: string): Promise<HuntPrintCodesResponse> {
    return requestJson<HuntPrintCodesResponse>('/api/hunt/admin/codes', {}, idToken);
  },

  setHuntDemoMode(idToken: string, enabled: boolean): Promise<HuntConfigPublic> {
    return requestJson<HuntConfigPublic>(
      '/api/hunt/admin/demo-mode',
      {
        method: 'POST',
        body: JSON.stringify({ enabled }),
      },
      idToken,
    );
  },

  // --- Virtual Tour ---

  getTourState(): Promise<TourPublicStateResponse> {
    return requestJson<TourPublicStateResponse>('/api/tour');
  },

  recordTourStart(): Promise<{ toursStarted: number }> {
    return requestJson<{ toursStarted: number }>('/api/tour/start', {
      method: 'POST',
    });
  },

  recordTourFinish(): Promise<{ toursFinished: number }> {
    return requestJson<{ toursFinished: number }>('/api/tour/finish', {
      method: 'POST',
    });
  },

  voteTourRoom(galleryId: GalleryId, artworkId: string): Promise<TourVoteResponse> {
    return requestJson<TourVoteResponse>('/api/tour/vote', {
      method: 'POST',
      body: JSON.stringify({ galleryId, artworkId }),
    });
  },

  // --- Souvenir Shop ---

  getShopItems(): Promise<PublicShopListResponse> {
    return requestJson<PublicShopListResponse>('/api/shop/items');
  },

  getShopItem(itemId: string): Promise<PublicShopItem> {
    return requestJson<PublicShopItem>(
      `/api/shop/items/${encodeURIComponent(itemId)}`,
    );
  },

  createShopHold(body: CreateShopHoldRequest): Promise<CreateShopHoldResponse> {
    return requestJson<CreateShopHoldResponse>('/api/shop/hold', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getShopOrder(secretToken: string): Promise<PublicShopOrder> {
    return requestJson<PublicShopOrder>(
      `/api/orders/${encodeURIComponent(secretToken)}`,
    );
  },

  lookupDeskShopOrder(
    idToken: string,
    code: string,
  ): Promise<DeskShopLookupResponse> {
    return requestJson<DeskShopLookupResponse>(
      '/api/desk/shop-orders/lookup',
      {
        method: 'POST',
        body: JSON.stringify({ code }),
      },
      idToken,
    );
  },

  handOverShopOrder(
    idToken: string,
    code: string,
  ): Promise<ShopHandOverResponse> {
    return requestJson<ShopHandOverResponse>(
      '/api/desk/shop-orders/hand-over',
      {
        method: 'POST',
        body: JSON.stringify({ code }),
      },
      idToken,
    );
  },

  getAdminShopItems(idToken: string): Promise<{ items: AdminShopItem[] }> {
    return requestJson<{ items: AdminShopItem[] }>(
      '/api/shop/admin/items',
      {},
      idToken,
    );
  },

  updateAdminShopItem(
    idToken: string,
    itemId: string,
    body: { stock?: number; hidden?: boolean },
  ): Promise<AdminShopItem> {
    return requestJson<AdminShopItem>(
      `/api/shop/admin/items/${encodeURIComponent(itemId)}`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      idToken,
    );
  },

  // --- Museum Stories & Moderated Visitor Posts ---

  getStories(): Promise<{ stories: MuseumStory[] }> {
    return requestJson<{ stories: MuseumStory[] }>('/api/stories');
  },

  recordStoryOpen(): Promise<{ storiesOpened: number }> {
    return requestJson<{ storiesOpened: number }>('/api/stories/open', {
      method: 'POST',
    });
  },

  recordStoryFinish(): Promise<{ storiesFinished: number }> {
    return requestJson<{ storiesFinished: number }>('/api/stories/finish', {
      method: 'POST',
    });
  },

  getArtworkPosts(artworkId: string): Promise<{ posts: PublicVisitorPost[] }> {
    return requestJson<{ posts: PublicVisitorPost[] }>(
      `/api/artworks/${encodeURIComponent(artworkId)}/posts`,
    );
  },

  createVisitorPost(body: CreateVisitorPostRequest): Promise<CreateVisitorPostResponse> {
    return requestJson<CreateVisitorPostResponse>('/api/posts', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  reportVisitorPost(postId: string): Promise<ReportPostResponse> {
    return requestJson<ReportPostResponse>(
      `/api/posts/${encodeURIComponent(postId)}/report`,
      { method: 'POST' },
    );
  },

  getStoriesAdmin(idToken: string): Promise<StoriesAdminResponse> {
    return requestJson<StoriesAdminResponse>('/api/stories/admin', {}, idToken);
  },

  saveAdminStory(
    idToken: string,
    body: SaveStoryRequest,
  ): Promise<{ story: MuseumStory }> {
    return requestJson<{ story: MuseumStory }>(
      '/api/stories/admin',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      idToken,
    );
  },

  moderateAdminPost(
    idToken: string,
    postId: string,
    action: 'approve' | 'reject',
  ): Promise<{ action: 'approve' | 'reject'; post?: AdminVisitorPost }> {
    return requestJson<{ action: 'approve' | 'reject'; post?: AdminVisitorPost }>(
      `/api/posts/admin/${encodeURIComponent(postId)}/moderate`,
      {
        method: 'POST',
        body: JSON.stringify({ action }),
      },
      idToken,
    );
  },
};
