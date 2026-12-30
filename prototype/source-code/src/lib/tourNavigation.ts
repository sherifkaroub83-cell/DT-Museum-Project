import { GALLERIES, getArtworksForGallery, type ArtworkItem, type GalleryId } from '../../shared/catalog.ts';

export interface TourNavState {
  roomIndex: number; // 0..2
  artworkIndex: number; // 0..2
  zoomedArtworkId: string | null;
  finished: boolean;
}

export interface RoomVisualTheme {
  galleryId: GalleryId;
  wallBg: string;
  wallUpperBg: string;
  dadoBg: string;
  dadoBorder: string;
  floorBg: string;
  floorLine: string;
  spotlightColor: string;
  frameOuter: string;
  frameMat: string;
  accentDot: string;
}

export const ROOM_THEMES: Record<GalleryId, RoomVisualTheme> = {
  river: {
    galleryId: 'river',
    wallBg: '#dfeef1',
    wallUpperBg: '#cee4e8',
    dadoBg: '#c9dfe3',
    dadoBorder: '#a8cbd2',
    floorBg: '#d8cbb8',
    floorLine: '#bda98e',
    spotlightColor: 'rgba(255, 250, 235, 0.72)',
    frameOuter: '#2d3b3e',
    frameMat: '#fbfaf6',
    accentDot: '#0d6b76',
  },
  city: {
    galleryId: 'city',
    wallBg: '#f3e7de',
    wallUpperBg: '#ead9cc',
    dadoBg: '#e4d0c1',
    dadoBorder: '#ccb19c',
    floorBg: '#cfc7be',
    floorLine: '#b1a69a',
    spotlightColor: 'rgba(255, 246, 230, 0.75)',
    frameOuter: '#3a2c26',
    frameMat: '#fcf9f5',
    accentDot: '#c9543f',
  },
  sound: {
    galleryId: 'sound',
    wallBg: '#e8efe4',
    wallUpperBg: '#dae5d4',
    dadoBg: '#d4e0ce',
    dadoBorder: '#b4c6ac',
    floorBg: '#dcd2be',
    floorLine: '#bfb297',
    spotlightColor: 'rgba(255, 252, 236, 0.72)',
    frameOuter: '#2a362e',
    frameMat: '#fafaf5',
    accentDot: '#2f6e52',
  },
};

export function getRoomTheme(galleryId: GalleryId): RoomVisualTheme {
  return ROOM_THEMES[galleryId];
}

export function getCurrentRoomArtworks(roomIndex: number): ArtworkItem[] {
  const safeRoom = GALLERIES[Math.max(0, Math.min(GALLERIES.length - 1, roomIndex))];
  return getArtworksForGallery(safeRoom.id);
}

export function stepTourForward(state: TourNavState): TourNavState {
  if (state.finished) return state;
  const roomArtworks = getCurrentRoomArtworks(state.roomIndex);
  if (state.artworkIndex < roomArtworks.length - 1) {
    return {
      ...state,
      artworkIndex: state.artworkIndex + 1,
      zoomedArtworkId: null,
    };
  }
  if (state.roomIndex < GALLERIES.length - 1) {
    return {
      roomIndex: state.roomIndex + 1,
      artworkIndex: 0,
      zoomedArtworkId: null,
      finished: false,
    };
  }
  return {
    ...state,
    zoomedArtworkId: null,
    finished: true,
  };
}

export function stepTourBackward(state: TourNavState): TourNavState {
  if (state.finished) {
    const lastRoomIdx = GALLERIES.length - 1;
    const lastArtworks = getCurrentRoomArtworks(lastRoomIdx);
    return {
      roomIndex: lastRoomIdx,
      artworkIndex: Math.max(0, lastArtworks.length - 1),
      zoomedArtworkId: null,
      finished: false,
    };
  }
  if (state.artworkIndex > 0) {
    return {
      ...state,
      artworkIndex: state.artworkIndex - 1,
      zoomedArtworkId: null,
    };
  }
  if (state.roomIndex > 0) {
    const prevRoomIdx = state.roomIndex - 1;
    const prevArtworks = getCurrentRoomArtworks(prevRoomIdx);
    return {
      roomIndex: prevRoomIdx,
      artworkIndex: Math.max(0, prevArtworks.length - 1),
      zoomedArtworkId: null,
      finished: false,
    };
  }
  return state;
}

export function stepToNextRoom(state: TourNavState): TourNavState {
  if (state.finished) return state;
  if (state.roomIndex < GALLERIES.length - 1) {
    return {
      roomIndex: state.roomIndex + 1,
      artworkIndex: 0,
      zoomedArtworkId: null,
      finished: false,
    };
  }
  return {
    ...state,
    zoomedArtworkId: null,
    finished: true,
  };
}

export function stepToPreviousRoom(state: TourNavState): TourNavState {
  if (state.finished) {
    return {
      roomIndex: GALLERIES.length - 1,
      artworkIndex: 0,
      zoomedArtworkId: null,
      finished: false,
    };
  }
  if (state.roomIndex > 0) {
    return {
      roomIndex: state.roomIndex - 1,
      artworkIndex: 0,
      zoomedArtworkId: null,
      finished: false,
    };
  }
  return state;
}

/**
 * Pure keyboard handler for navigating the 2D virtual tour without a mouse.
 * Respects RTL direction so ArrowLeft advances in Arabic and ArrowRight advances in English.
 */
export function moveTourByKey(
  state: TourNavState,
  key: string,
  isRtl: boolean,
): TourNavState {
  if (key === 'Escape') {
    if (state.zoomedArtworkId) {
      return { ...state, zoomedArtworkId: null };
    }
    return state;
  }

  // While zoomed in on an artwork, Escape closes it; ignore left/right wall jumps
  if (state.zoomedArtworkId) {
    return state;
  }

  if (key === 'ArrowRight') {
    return isRtl ? stepTourBackward(state) : stepTourForward(state);
  }

  if (key === 'ArrowLeft') {
    return isRtl ? stepTourForward(state) : stepTourBackward(state);
  }

  if ((key === 'Enter' || key === ' ') && !state.finished) {
    const roomArtworks = getCurrentRoomArtworks(state.roomIndex);
    const activeArtwork = roomArtworks[state.artworkIndex];
    if (activeArtwork) {
      return { ...state, zoomedArtworkId: activeArtwork.id };
    }
  }

  return state;
}

/**
 * Breaks an artwork story into short, easy-to-scan lines for mobile reading.
 */
export function splitStoryIntoShortLines(story: string): string[] {
  const trimmed = story.trim();
  if (!trimmed) return [];
  const matches = trimmed.match(/[^.!?؟]+[.!?؟]?/g);
  if (!matches) return [trimmed];
  return matches.map((s) => s.trim()).filter((s) => s.length > 0);
}
