import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  MessageSquare,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { ARTWORKS, getArtworkById } from '../../shared/catalog.ts';
import {
  MAX_CARDS_PER_STORY,
  type StoryCardContent,
} from '../../shared/storiesAndPosts.ts';
import type {
  AdminVisitorPost,
  MuseumStory,
} from '../../shared/types.ts';
import { StaffShell } from '../components/StaffShell.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { api, ApiError } from '../lib/api.ts';

interface StoryDraftForm {
  id?: string;
  artwork: string;
  titleEn: string;
  titleAr: string;
  cards: Array<{ en: string; ar: string; videoUrl: string }>;
  published: boolean;
}

function isSafeVideoUrl(url: string): boolean {
  if (!url || url.length > 500) return false;
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function emptyDraft(): StoryDraftForm {
  return {
    artwork: ARTWORKS[0].id,
    titleEn: '',
    titleAr: '',
    cards: [
      { en: '', ar: '', videoUrl: '' },
      { en: '', ar: '', videoUrl: '' },
    ],
    published: false,
  };
}

function storyToDraft(story: MuseumStory): StoryDraftForm {
  return {
    id: story.id,
    artwork: story.artwork,
    titleEn: story.title.en,
    titleAr: story.title.ar,
    cards: story.cards.map((c) => ({
      en: c.en,
      ar: c.ar,
      videoUrl: c.videoUrl ?? '',
    })),
    published: story.published,
  };
}

function StoriesAdminContent() {
  const { getIdToken } = useAuth();
  const [stories, setStories] = useState<MuseumStory[]>([]);
  const [waitingPosts, setWaitingPosts] = useState<AdminVisitorPost[]>([]);
  const [approvedPosts, setApprovedPosts] = useState<AdminVisitorPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [draft, setDraft] = useState<StoryDraftForm>(emptyDraft);
  const [savingStory, setSavingStory] = useState(false);
  const [busyPostId, setBusyPostId] = useState<string | null>(null);

  // Preview state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLang, setPreviewLang] = useState<'en' | 'ar'>('en');
  const [previewCardIdx, setPreviewCardIdx] = useState(0);
  const previewCloseRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!previewOpen) return;
    previewCloseRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setPreviewOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewOpen]);

  const loadData = useCallback(async () => {
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await api.getStoriesAdmin(token);
      setStories(res.stories);
      setWaitingPosts(res.waitingPosts);
      setApprovedPosts(res.approvedPosts);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load stories and posts.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleEditStory = (story: MuseumStory) => {
    setDraft(storyToDraft(story));
    setStatusMsg(null);
    setErrorMsg(null);
  };

  const handleNewStory = () => {
    setDraft(emptyDraft());
    setStatusMsg(null);
    setErrorMsg(null);
  };

  const handleCardChange = (
    idx: number,
    field: 'en' | 'ar' | 'videoUrl',
    value: string,
  ) => {
    setDraft((prev) => ({
      ...prev,
      cards: prev.cards.map((card, i) =>
        i === idx ? { ...card, [field]: value } : card,
      ),
    }));
  };

  const handleAddCard = () => {
    if (draft.cards.length >= MAX_CARDS_PER_STORY) return;
    setDraft((prev) => ({
      ...prev,
      cards: [...prev.cards, { en: '', ar: '', videoUrl: '' }],
    }));
  };

  const handleRemoveCard = (idx: number) => {
    if (draft.cards.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      cards: prev.cards.filter((_, i) => i !== idx),
    }));
  };

  const saveStoryWithPublishState = async (publishTarget: boolean) => {
    setSavingStory(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      const cards: StoryCardContent[] = draft.cards.map((c) => ({
        en: c.en,
        ar: c.ar,
        ...(c.videoUrl.trim() ? { videoUrl: c.videoUrl.trim() } : {}),
      }));
      const res = await api.saveAdminStory(token, {
        ...(draft.id ? { id: draft.id } : {}),
        artwork: draft.artwork,
        title: { en: draft.titleEn, ar: draft.titleAr },
        cards,
        published: publishTarget,
      });
      setDraft(storyToDraft(res.story));
      setStatusMsg(
        publishTarget
          ? `Story "${res.story.title.en}" is now published.`
          : `Story "${res.story.title.en || res.story.id}" saved as hidden draft.`,
      );
      await loadData();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'MISSING_LANGUAGE') {
        setErrorMsg(
          'Cannot publish: both English and Arabic text are required for the title and every card.',
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Could not save story.');
      }
    } finally {
      setSavingStory(false);
    }
  };

  const handleQuickTogglePublish = async (story: MuseumStory) => {
    setSavingStory(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      await api.saveAdminStory(token, {
        id: story.id,
        artwork: story.artwork,
        title: story.title,
        cards: story.cards,
        published: !story.published,
      });
      setStatusMsg(
        story.published
          ? `Hidden "${story.title.en}".`
          : `Published "${story.title.en}".`,
      );
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update story.');
    } finally {
      setSavingStory(false);
    }
  };

  const handleModeratePost = async (postId: string, action: 'approve' | 'reject') => {
    setBusyPostId(postId);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      await api.moderateAdminPost(token, postId, action);
      setStatusMsg(
        action === 'approve'
          ? 'Post approved and now visible on the artwork page.'
          : 'Post rejected and deleted immediately.',
      );
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not moderate post.');
    } finally {
      setBusyPostId(null);
    }
  };

  const previewArtwork = getArtworkById(draft.artwork);
  const previewCard = draft.cards[previewCardIdx] ?? draft.cards[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#10282c]">Stories &amp; visitor posts</h1>
          <p className="text-sm text-neutral-600">
            Write bilingual museum stories and review visitor reactions before they appear publicly.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="min-h-[44px] px-4 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-[#10282c] hover:bg-neutral-50 inline-flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-base text-[#8f2616] flex items-start gap-2.5"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className="rounded-xl border border-[#0d6b76]/30 bg-[#eef6f7] px-4 py-3 text-base text-[#0d6b76] flex items-start gap-2.5"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-base text-neutral-600">Loading…</div>
      ) : (
        <>
          {/* Part 2: Visitor Posts Moderation Queue */}
          <section
            aria-labelledby="moderation-queue-heading"
            className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="moderation-queue-heading"
                className="text-xl font-bold text-[#10282c] flex items-center gap-2"
              >
                <MessageSquare className="w-5 h-5 text-[#0d6b76] shrink-0" aria-hidden="true" />
                <span>Visitor posts waiting for review ({waitingPosts.length})</span>
              </h2>
              <span className="text-sm text-neutral-600">
                Anonymous reactions only · rejected posts are deleted immediately
              </span>
            </div>

            {waitingPosts.length === 0 ? (
              <p className="text-base text-neutral-600 py-2">
                No visitor posts waiting for review.
              </p>
            ) : (
              <ul className="space-y-3">
                {waitingPosts.map((post) => {
                  const art = getArtworkById(post.artworkId);
                  return (
                    <li
                      key={post.id}
                      className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#10282c]">
                            {art ? art.title.en : post.artworkId}
                          </span>
                          <span className="rounded-lg bg-[#eef6f7] border border-[#0d6b76]/25 px-2.5 py-0.5 text-sm font-semibold text-[#0d6b76] capitalize">
                            {post.feeling}
                          </span>
                          {post.status === 'hidden_reported' && (
                            <span className="rounded-lg bg-[#fef2f0] border border-[#e8604a]/40 px-2.5 py-0.5 text-xs font-semibold text-[#8f2616] inline-flex items-center gap-1">
                              <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Hidden after {post.reportCount} reports</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyPostId === post.id}
                            onClick={() => void handleModeratePost(post.id, 'approve')}
                            className="min-h-[44px] px-4 rounded-xl bg-[#0d6b76] text-sm font-semibold text-white hover:bg-[#09525b] disabled:opacity-60 inline-flex items-center gap-1.5"
                          >
                            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyPostId === post.id}
                            onClick={() => void handleModeratePost(post.id, 'reject')}
                            className="min-h-[44px] px-4 rounded-xl bg-[#e8604a] text-sm font-semibold text-white hover:bg-[#cf4d38] disabled:opacity-60 inline-flex items-center gap-1.5"
                          >
                            <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Reject &amp; delete</span>
                          </button>
                        </div>
                      </div>

                      {post.text ? (
                        <p className="text-base text-[#10282c] bg-white rounded-lg border border-neutral-200 px-3.5 py-2.5 break-words">
                          {post.text}
                        </p>
                      ) : (
                        <p className="text-sm text-neutral-600 italic">Feeling only (no note).</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {approvedPosts.length > 0 && (
              <div className="pt-4 border-t border-neutral-200 space-y-3">
                <h3 className="text-base font-bold text-[#10282c]">
                  Approved posts currently visible ({approvedPosts.length})
                </h3>
                <ul className="space-y-2.5">
                  {approvedPosts.map((post) => {
                    const art = getArtworkById(post.artworkId);
                    return (
                      <li
                        key={post.id}
                        className="rounded-xl border border-neutral-200 bg-white p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="font-semibold text-[#10282c]">
                              {art ? art.title.en : post.artworkId}
                            </span>
                            <span className="text-[#0d6b76] font-semibold capitalize">
                              · {post.feeling}
                            </span>
                            {post.reportCount > 0 && (
                              <span className="text-xs font-semibold text-[#8f2616]">
                                ({post.reportCount} report)
                              </span>
                            )}
                          </div>
                          {post.text && (
                            <p className="text-sm text-neutral-800 break-words">{post.text}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={busyPostId === post.id}
                          onClick={() => void handleModeratePost(post.id, 'reject')}
                          className="min-h-[44px] px-3.5 rounded-xl border border-[#e8604a] text-sm font-semibold text-[#8f2616] hover:bg-[#fef2f0] disabled:opacity-60 inline-flex items-center gap-1.5 shrink-0"
                        >
                          <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>

          {/* Part 1: Museum Stories Manager */}
          <section
            aria-labelledby="stories-manager-heading"
            className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="stories-manager-heading"
                className="text-xl font-bold text-[#10282c] flex items-center gap-2"
              >
                <BookOpen className="w-5 h-5 text-[#0d6b76] shrink-0" aria-hidden="true" />
                <span>Museum stories ({stories.length})</span>
              </h2>

              <button
                type="button"
                onClick={handleNewStory}
                className="min-h-[44px] px-4 rounded-xl bg-[#0d6b76] text-sm font-semibold text-white hover:bg-[#09525b] inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>New story</span>
              </button>
            </div>

            {/* Existing stories list */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {stories.map((story) => {
                const art = getArtworkById(story.artwork);
                const isEditing = draft.id === story.id;
                return (
                  <div
                    key={story.id}
                    className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                      isEditing
                        ? 'border-[#0d6b76] bg-[#eef6f7]/60'
                        : 'border-neutral-200 bg-neutral-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {art && (
                        <img
                          src={art.imageUrl}
                          alt={art.altText.en}
                          className="w-12 h-12 rounded-full object-cover border-2 border-[#0d6b76] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-[#10282c] truncate">
                          {story.title.en || '(Untitled EN)'}
                        </p>
                        <p className="text-xs text-neutral-600 truncate">
                          {story.published ? 'Published' : 'Hidden draft'} · {story.cards.length} cards
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditStory(story)}
                        className="min-h-[44px] px-3 rounded-lg border border-neutral-300 bg-white text-sm font-semibold text-[#10282c] hover:border-[#0d6b76]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={savingStory}
                        onClick={() => void handleQuickTogglePublish(story)}
                        aria-label={story.published ? `Hide ${story.title.en}` : `Publish ${story.title.en}`}
                        className="min-h-[44px] px-3 rounded-lg border border-neutral-300 bg-white text-sm font-semibold text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center gap-1"
                      >
                        {story.published ? (
                          <>
                            <EyeOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Hide</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Publish</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bilingual Story Editor */}
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/50 p-4 sm:p-5 space-y-4">
              <h3 className="text-lg font-bold text-[#10282c]">
                {draft.id ? `Edit story: ${draft.id}` : 'Write a new story'}
              </h3>
              <p className="text-sm text-neutral-600">
                Both English and Arabic text must be filled in before a story can be published.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="story-artwork-select"
                    className="block text-sm font-semibold text-[#10282c]"
                  >
                    Artwork
                  </label>
                  <select
                    id="story-artwork-select"
                    value={draft.artwork}
                    onChange={(e) => setDraft((prev) => ({ ...prev, artwork: e.target.value }))}
                    className="w-full min-h-[46px] rounded-xl border border-neutral-300 bg-white px-3 text-base text-[#10282c]"
                  >
                    {ARTWORKS.map((art) => (
                      <option key={art.id} value={art.id}>
                        {art.title.en} ({art.title.ar})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="story-title-en"
                    className="block text-sm font-semibold text-[#10282c]"
                  >
                    Title (English)
                  </label>
                  <input
                    id="story-title-en"
                    type="text"
                    maxLength={120}
                    value={draft.titleEn}
                    onChange={(e) => setDraft((prev) => ({ ...prev, titleEn: e.target.value }))}
                    placeholder="Short English title"
                    className="w-full min-h-[46px] rounded-xl border border-neutral-300 bg-white px-3 text-base text-[#10282c]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="story-title-ar"
                    className="block text-sm font-semibold text-[#10282c]"
                  >
                    Title (Arabic)
                  </label>
                  <input
                    id="story-title-ar"
                    type="text"
                    dir="rtl"
                    maxLength={120}
                    value={draft.titleAr}
                    onChange={(e) => setDraft((prev) => ({ ...prev, titleAr: e.target.value }))}
                    placeholder="عنوان قصير بالعربية"
                    className="w-full min-h-[46px] rounded-xl border border-neutral-300 bg-white px-3 text-base text-[#10282c]"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-bold text-[#10282c]">
                    Story cards ({draft.cards.length}/{MAX_CARDS_PER_STORY})
                  </h4>
                  {draft.cards.length < MAX_CARDS_PER_STORY && (
                    <button
                      type="button"
                      onClick={handleAddCard}
                      className="min-h-[44px] px-3.5 rounded-xl border border-[#0d6b76] bg-white text-sm font-semibold text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Add card</span>
                    </button>
                  )}
                </div>

                {draft.cards.map((card, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-neutral-200 bg-white p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#0d6b76]">Card {idx + 1}</span>
                      {draft.cards.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCard(idx)}
                          className="min-h-[44px] px-2.5 rounded-lg text-sm font-semibold text-[#8f2616] hover:bg-[#fef2f0] inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label
                          htmlFor={`card-en-${idx}`}
                          className="block text-xs font-semibold text-neutral-700"
                        >
                          English text
                        </label>
                        <input
                          id={`card-en-${idx}`}
                          type="text"
                          maxLength={240}
                          value={card.en}
                          onChange={(e) => handleCardChange(idx, 'en', e.target.value)}
                          className="w-full min-h-[44px] rounded-lg border border-neutral-300 px-3 text-base text-[#10282c]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={`card-ar-${idx}`}
                          className="block text-xs font-semibold text-neutral-700"
                        >
                          Arabic text
                        </label>
                        <input
                          id={`card-ar-${idx}`}
                          type="text"
                          dir="rtl"
                          maxLength={240}
                          value={card.ar}
                          onChange={(e) => handleCardChange(idx, 'ar', e.target.value)}
                          className="w-full min-h-[44px] rounded-lg border border-neutral-300 px-3 text-base text-[#10282c]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`card-video-${idx}`}
                        className="block text-xs font-semibold text-neutral-700"
                      >
                        Optional short video link (https:// or /path — always muted by default)
                      </label>
                      <input
                        id={`card-video-${idx}`}
                        type="url"
                        dir="ltr"
                        value={card.videoUrl}
                        onChange={(e) => handleCardChange(idx, 'videoUrl', e.target.value)}
                        placeholder="https://example.com/clip.mp4"
                        className="w-full min-h-[44px] rounded-lg border border-neutral-300 px-3 text-sm text-[#10282c]"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewCardIdx(0);
                    setPreviewOpen(true);
                  }}
                  className="min-h-[46px] px-4 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-[#10282c] hover:bg-neutral-50 inline-flex items-center gap-2"
                >
                  <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Preview story</span>
                </button>

                <button
                  type="button"
                  disabled={savingStory}
                  onClick={() => void saveStoryWithPublishState(false)}
                  className="min-h-[46px] px-4 rounded-xl border border-[#0d6b76] bg-white text-sm font-semibold text-[#0d6b76] hover:bg-[#eef6f7] disabled:opacity-60"
                >
                  Save hidden draft
                </button>

                <button
                  type="button"
                  disabled={savingStory}
                  onClick={() => void saveStoryWithPublishState(true)}
                  className="min-h-[46px] px-5 rounded-xl bg-[#0d6b76] text-sm font-semibold text-white hover:bg-[#09525b] disabled:opacity-60"
                >
                  {savingStory ? 'Saving…' : 'Publish story'}
                </button>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Full-screen Story Preview Modal */}
      {previewOpen && previewCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Story preview"
          data-dark-surface="true"
          className="fixed inset-0 z-50 bg-[#0d1f23]/95 text-white flex items-center justify-center p-4"
        >
          <div
            dir={previewLang === 'ar' ? 'rtl' : 'ltr'}
            lang={previewLang}
            className="w-full max-w-md rounded-2xl bg-[#10282c] border border-white/15 p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewLang('en')}
                  className={`min-h-[44px] px-3 rounded-lg text-sm font-semibold ${
                    previewLang === 'en' ? 'bg-white text-[#10282c]' : 'bg-white/10 text-white'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLang('ar')}
                  className={`min-h-[44px] px-3 rounded-lg text-sm font-semibold ${
                    previewLang === 'ar' ? 'bg-white text-[#10282c]' : 'bg-white/10 text-white'
                  }`}
                >
                  العربية
                </button>
              </div>

              <button
                ref={previewCloseRef}
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close preview"
                className="min-h-[44px] min-w-[44px] rounded-full bg-white/15 hover:bg-white/25 inline-flex items-center justify-center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <p className="text-base font-bold">
              {previewLang === 'en'
                ? draft.titleEn || '(Missing English title)'
                : draft.titleAr || '(العنوان العربي غير مكتمل)'}
            </p>

            {isSafeVideoUrl(previewCard.videoUrl.trim()) ? (
              <video
                src={previewCard.videoUrl.trim()}
                muted
                playsInline
                controls
                className="w-full aspect-[4/3] rounded-xl object-cover bg-black"
              />
            ) : previewArtwork ? (
              <img
                src={previewArtwork.imageUrl}
                alt={previewArtwork.altText[previewLang]}
                className="w-full aspect-[4/3] rounded-xl object-cover"
              />
            ) : null}

            <div className="rounded-xl bg-white/10 p-4 text-center">
              <p className="text-lg font-bold">
                {previewLang === 'en'
                  ? previewCard.en || '(Missing English card text)'
                  : previewCard.ar || '(النص العربي غير مكتمل)'}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={previewCardIdx <= 0}
                onClick={() => setPreviewCardIdx((i) => Math.max(0, i - 1))}
                className="min-h-[44px] px-4 rounded-xl border border-white/30 disabled:opacity-40 text-sm font-semibold"
              >
                Back
              </button>
              <span className="text-xs text-white/80 tabular-nums">
                {previewCardIdx + 1} / {draft.cards.length}
              </span>
              <button
                type="button"
                disabled={previewCardIdx >= draft.cards.length - 1}
                onClick={() =>
                  setPreviewCardIdx((i) => Math.min(draft.cards.length - 1, i + 1))
                }
                className="min-h-[44px] px-4 rounded-xl bg-[#0d6b76] disabled:opacity-40 text-sm font-semibold"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function StoriesAdminPage() {
  return (
    <StaffShell title="Stories & visitor posts" requireManager>
      <StoriesAdminContent />
    </StaffShell>
  );
}
