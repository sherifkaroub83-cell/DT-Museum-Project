export function artistPhotoUrl(artistId: string, version: string): string {
  return `/api/artists/photos/${encodeURIComponent(artistId)}?v=${encodeURIComponent(version)}`;
}
