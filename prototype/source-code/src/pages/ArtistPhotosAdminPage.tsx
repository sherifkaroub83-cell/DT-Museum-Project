import React, { useEffect, useMemo, useState } from 'react';
import {
  MAX_PHOTO_CREDIT_LENGTH,
  PHOTO_PERMISSIONS,
  type ArtistPhotoList,
  type PhotoPermission,
} from '../../shared/artistPhotos.ts';
import { ARTISTS, getArtistById } from '../../shared/artists.ts';
import { ArtistPicture } from '../components/ArtistPicture.tsx';
import { StaffShell } from '../components/StaffShell.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { api, ApiError } from '../lib/api.ts';
import { rememberArtistPhotos } from '../lib/artistPhotos.ts';
import { resizePhoto } from '../lib/resizePhoto.ts';
import { Link } from '../lib/router.tsx';

const SORTED = [...ARTISTS].sort((a, b) => a.name.en.localeCompare(b.name.en));
const FIELD =
  'block w-full min-h-[48px] rounded-xl border border-neutral-400 bg-white px-3 py-2 text-base font-normal';
const LABEL = 'block text-sm font-semibold space-y-1.5';

function PhotosContent() {
  const { getIdToken } = useAuth();
  const [photos, setPhotos] = useState<ArtistPhotoList | null>(null);
  const [artistId, setArtistId] = useState('');
  const [image, setImage] = useState('');
  const [shows, setShows] = useState<'artist' | 'work'>('artist');
  const [credit, setCredit] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [permission, setPermission] = useState<PhotoPermission | ''>('');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState('');
  const [fileKey, setFileKey] = useState(0);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (next: ArtistPhotoList) => {
    rememberArtistPhotos(next);
    setPhotos(next);
  };

  useEffect(() => {
    api
      .getArtistPhotos()
      .then((data) => update(data.photos))
      .catch(() => setMessage({ ok: false, text: 'The photos could not load. Refresh the page.' }));
  }, []);

  const withPhoto = useMemo(() => SORTED.filter((artist) => photos?.[artist.id]), [photos]);

  const run = async (work: (token: string) => Promise<string>) => {
    setBusy(true);
    setMessage(null);
    try {
      const token = await getIdToken();
      if (!token) throw new ApiError(401, 'Sign in again, then try once more.');
      setMessage({ ok: true, text: await work(token) });
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof ApiError ? err.message : 'Not saved. Check the connection.',
      });
    } finally {
      setBusy(false);
    }
  };

  const chooseFile = async (file: File | undefined) => {
    setImage('');
    setMessage(null);
    if (!file) return;
    try {
      setImage(await resizePhoto(file));
    } catch {
      setMessage({ ok: false, text: 'This file did not open. Choose a JPG, PNG or WebP picture.' });
    }
  };

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!image) {
      setMessage({ ok: false, text: 'Choose a photo first.' });
      return;
    }
    if (!permission) return;
    void run(async (token) => {
      const { photo } = await api.saveArtistPhoto(token, artistId, {
        imageBase64: image,
        shows,
        credit,
        sourceUrl,
        permission,
        confirmed,
      });
      update({ ...photos, [artistId]: photo });
      const name = getArtistById(artistId)?.name.en;
      setImage('');
      setArtistId('');
      setCredit('');
      setSourceUrl('');
      setPermission('');
      setConfirmed(false);
      setFileKey((key) => key + 1);
      return `Photo saved for ${name}. Visitors can see it now.`;
    });
  };

  const remove = (id: string) =>
    void run(async (token) => {
      await api.removeArtistPhoto(token, id);
      const { [id]: _removed, ...rest } = photos ?? {};
      update(rest);
      setRemoving('');
      return `Photo removed for ${getArtistById(id)?.name.en}.`;
    });

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Artist photos</h1>
        <p className="text-base max-w-2xl">
          Add only photos that the museum may use. Finding a photo on the internet is not
          permission. Artists without a photo show their name.
        </p>
      </header>

      {message && (
        <p
          role={message.ok ? 'status' : 'alert'}
          className={`rounded-xl border px-4 py-3 text-base ${
            message.ok
              ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
              : 'border-red-700 bg-red-50 text-red-900'
          }`}
        >
          {message.text}
        </p>
      )}

      <form onSubmit={save} className="grid gap-6 md:grid-cols-[1fr_260px] md:items-start">
        <div className="space-y-5 min-w-0">
          <h2 className="text-xl font-bold">Add or replace a photo</h2>
          <label className={LABEL}>
            <span className="block">Artist</span>
            <select
              required
              value={artistId}
              onChange={(e) => setArtistId(e.target.value)}
              className={FIELD}
            >
              <option value="">Choose an artist</option>
              {SORTED.map((artist) => (
                <option key={artist.id} value={artist.id}>
                  {artist.name.en}
                  {photos?.[artist.id] ? ' (has a photo)' : ''}
                </option>
              ))}
            </select>
          </label>
          <label className={LABEL}>
            <span className="block">Photo file (JPG, PNG or WebP)</span>
            <input
              key={fileKey}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void chooseFile(e.target.files?.[0])}
              className={FIELD}
            />
          </label>
          <label className={LABEL}>
            <span className="block">What does it show?</span>
            <select
              value={shows}
              onChange={(e) => setShows(e.target.value as 'artist' | 'work')}
              className={FIELD}
            >
              <option value="artist">The artist</option>
              <option value="work">A work by the artist</option>
            </select>
          </label>
          <label className={LABEL}>
            <span className="block">Credit that visitors will see</span>
            <input
              required
              minLength={3}
              maxLength={MAX_PHOTO_CREDIT_LENGTH}
              value={credit}
              onChange={(e) => setCredit(e.target.value)}
              placeholder="Name of the photographer or owner, and the licence"
              className={`${FIELD} placeholder:text-neutral-600`}
            />
          </label>
          <label className={LABEL}>
            <span className="block">Web page of the photo (optional)</span>
            <input
              type="url"
              pattern="https://.*"
              title="The link must start with https://"
              maxLength={500}
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://"
              className={`${FIELD} placeholder:text-neutral-600`}
            />
          </label>
          <label className={LABEL}>
            <span className="block">Why may the museum use it?</span>
            <select
              required
              value={permission}
              onChange={(e) => setPermission(e.target.value as PhotoPermission)}
              className={FIELD}
            >
              <option value="">Choose one</option>
              {Object.entries(PHOTO_PERMISSIONS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-start gap-3 text-base min-h-[44px]">
            <input
              type="checkbox"
              required
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-[#0d6b76]"
            />
            <span>I checked the licence or have the permission in writing.</span>
          </label>
          <button
            type="submit"
            disabled={busy}
            className="min-h-[50px] rounded-full bg-[#0d6b76] px-7 text-base font-bold text-white hover:bg-[#09525b] disabled:opacity-60"
          >
            {busy ? 'Saving…' : 'Save photo'}
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold">Preview</p>
          {image ? (
            <img
              src={`data:image/jpeg;base64,${image}`}
              alt="The photo you chose"
              className={`w-full h-72 rounded-2xl bg-[#eef6f7] ${
                shows === 'work' ? 'object-contain' : 'object-cover object-[50%_25%]'
              }`}
            />
          ) : (
            <p className="h-72 grid place-items-center rounded-2xl border border-dashed border-neutral-400 px-6 text-center text-base text-neutral-700">
              Your photo will show here.
            </p>
          )}
        </div>
      </form>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">
          Photos in the app: {withPhoto.length} of {ARTISTS.length}
        </h2>
        {photos && withPhoto.length === 0 && <p className="text-base">No photos yet.</p>}
        <ul className="divide-y divide-neutral-300">
          {withPhoto.map((artist) => (
            <li key={artist.id} className="flex flex-wrap items-center gap-4 py-4">
              <span className="block w-20 shrink-0 rounded-xl overflow-hidden">
                <ArtistPicture
                  artist={artist}
                  lang="en"
                  photo={photos?.[artist.id]}
                  photoClassName="h-20"
                  className="h-20 text-xs"
                />
              </span>
              <span className="flex-1 min-w-[180px] text-base [overflow-wrap:anywhere]">
                <Link
                  to={`/artists/${artist.id}`}
                  className="font-bold text-[#0d6b76] underline underline-offset-4"
                >
                  {artist.name.en}
                </Link>
                <span className="block text-sm text-neutral-700">
                  {photos?.[artist.id]?.credit}
                </span>
              </span>
              {removing === artist.id ? (
                <span className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => remove(artist.id)}
                    className="min-h-[44px] rounded-full bg-red-800 px-5 text-base font-bold text-white disabled:opacity-60"
                  >
                    Yes, remove
                  </button>
                  <button
                    type="button"
                    onClick={() => setRemoving('')}
                    className="min-h-[44px] rounded-full border border-neutral-500 px-5 text-base font-semibold"
                  >
                    Keep
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setRemoving(artist.id)}
                  aria-label={`Remove the photo of ${artist.name.en}`}
                  className="min-h-[44px] rounded-full border border-neutral-500 px-5 text-base font-semibold hover:bg-neutral-100"
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function ArtistPhotosAdminPage() {
  return (
    <StaffShell title="Artist photos" requireManager>
      <PhotosContent />
    </StaffShell>
  );
}
