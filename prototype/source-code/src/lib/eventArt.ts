import { getArtworkById, type ArtworkItem } from '../../shared/catalog.ts';
import type { EventId } from '../../shared/eventsAndGroups.ts';

const EVENT_ARTWORK: Record<EventId, string> = {
  'music-night': 'sound-1',
  'sketch-evening': 'sound-2',
  'late-hunt': 'river-3',
};

export function getEventArtwork(eventId: string): ArtworkItem | null {
  return getArtworkById(EVENT_ARTWORK[eventId as EventId] ?? '') ?? null;
}
