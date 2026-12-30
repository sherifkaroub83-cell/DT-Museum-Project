import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ARTWORKS, GALLERIES } from '../../shared/catalog.ts';
import { EVENTS, GROUP_NAMES } from '../../shared/eventsAndGroups.ts';
import { SHOP_ITEMS } from '../../shared/shopCatalog.ts';
import { DEFAULT_STORIES } from '../../shared/storiesAndPosts.ts';
import { formatVisitDate, TRANSLATIONS } from '../../shared/translations.ts';
import type {
  Language,
  MuseumStory,
  PublicGroupInfo,
  PublicHuntState,
  PublicShopItem,
  PublicShopOrder,
  PublicVisitorPost,
  ResultsResponse,
} from '../../shared/types.ts';
import { TicketCardWidget } from '../components/BookingFlowWidgets.tsx';
import { ResultsPanel } from '../components/ResultsPanel.tsx';
import {
  moveStoryCardIndex,
  StoriesStripAndViewer,
} from '../components/StoriesStripAndViewer.tsx';
import { LanguageProvider } from '../context/LanguageContext.tsx';
import { RouterProvider, splitPathAndSearch, useRouter } from '../lib/router.tsx';
import { moveTourByKey, ROOM_THEMES, type TourNavState } from '../lib/tourNavigation.ts';
import { ArtworkPage } from '../pages/ArtworkPage.tsx';
import { BookingPage } from '../pages/BookingPage.tsx';
import { EventDetailPage } from '../pages/EventDetailPage.tsx';
import { EventsPage } from '../pages/EventsPage.tsx';
import { GalleryPage } from '../pages/GalleryPage.tsx';
import { HomePage } from '../pages/HomePage.tsx';
import { JoinGroupPage } from '../pages/JoinGroupPage.tsx';
import { MyTicketPage } from '../pages/MyTicketPage.tsx';
import { OrderPage } from '../pages/OrderPage.tsx';
import { PlayPage } from '../pages/PlayPage.tsx';
import { ShopItemPage } from '../pages/ShopItemPage.tsx';
import { ShopPage } from '../pages/ShopPage.tsx';
import { TourPage } from '../pages/TourPage.tsx';

function renderWithProviders(
  node: React.ReactElement,
  lang: Language,
  initialPath: string,
): string {
  return renderToStaticMarkup(
    <RouterProvider initialPath={initialPath}>
      <LanguageProvider initialLang={lang}>{node}</LanguageProvider>
    </RouterProvider>,
  );
}

describe('Bilingual rendering (EN & AR) on all visitor pages', () => {
  it.each<Language>(['en', 'ar'])(
    'renders HomePage in %s with exact strings, next event, all 3 galleries, external artwork <img> files, and 4-tab phone bar',
    (lang) => {
      const t = TRANSLATIONS[lang];
      const html = renderWithProviders(<HomePage />, lang, '/');

      expect(html).toContain(`dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
      expect(html).toContain(`lang="${lang}"`);
      expect(html).toContain(t.museumName);
      expect(html.replace(/<[^>]+>/g, '')).toContain(t.tagline.split(/(?<=[.!؟])\s+/).join(''));
      expect(html).toContain(t.bookAVisit);
      expect(html).toContain(t.nextFreeEntry);
      expect(html).toContain(t.nextEvent);
      expect(html).toContain(EVENTS[0].title[lang]);
      expect(html).toContain(t.homeDemoNotice);
      expect(html).toContain(t.home);
      expect(html).toContain(t.events);
      expect(html).toContain(t.play);
      expect(html).toContain('href="/play"');
      expect(html).toContain(t.book);
      expect(html).toContain(t.myTicket);

      for (const gallery of GALLERIES) {
        expect(html).toContain(gallery.name[lang]);
        expect(html).toContain(`href="/gallery/${gallery.id}"`);
      }

      for (const artwork of ARTWORKS) {
        expect(html).toContain(artwork.title[lang]);
        expect(html).toContain(`src="${artwork.imageUrl}"`);
        expect(html).toContain(`alt="${artwork.altText[lang]}"`);
        expect(html).toContain(`href="/art/${artwork.id}"`);
      }
    },
  );

  it.each<Language>(['en', 'ar'])(
    'renders GalleryPage in %s for valid and unknown gallery IDs',
    (lang) => {
      const t = TRANSLATIONS[lang];
      const river = GALLERIES[0];
      const html = renderWithProviders(
        <GalleryPage galleryId="river" />,
        lang,
        '/gallery/river',
      );

      expect(html).toContain(`dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
      expect(html).toContain(river.name[lang]);
      expect(html).toContain(t.share);
      expect(html).toContain(t.bookAVisit);
      expect(html).toContain('href="/book?source=gallery"');
      expect(html).toContain(ARTWORKS[0].title[lang]);
      expect(html).toContain(ARTWORKS[0].story[lang]);
      expect(html).toContain(`src="${ARTWORKS[0].imageUrl}"`);
      expect(html).toContain(`alt="${ARTWORKS[0].altText[lang]}"`);

      const notFoundHtml = renderWithProviders(
        <GalleryPage galleryId="unknown-room" />,
        lang,
        '/gallery/unknown-room',
      );
      expect(notFoundHtml).toContain(t.galleryNotFound);
    },
  );

  it.each<Language>(['en', 'ar'])(
    'renders ArtworkPage in %s with external image, story, Next artwork, Share, Book a visit, and 404 fallback',
    (lang) => {
      const t = TRANSLATIONS[lang];
      const artwork = ARTWORKS[3]; // city-1: Rooftops
      const html = renderWithProviders(
        <ArtworkPage artworkId={artwork.id} />,
        lang,
        `/art/${artwork.id}`,
      );

      expect(html).toContain(`dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
      expect(html).toContain(artwork.title[lang]);
      expect(html).toContain(artwork.story[lang]);
      expect(html).toContain(`src="${artwork.imageUrl}"`);
      expect(html).toContain(`alt="${artwork.altText[lang]}"`);
      expect(html).toContain(t.nextArtwork);
      expect(html).toContain(t.share);
      expect(html).toContain(t.bookAVisit);
      expect(html).toContain(`href="/book?source=art:${artwork.id}"`);
      expect(html).toContain('href="/art/city-2"');

      const notFoundHtml = renderWithProviders(
        <ArtworkPage artworkId="missing-art" />,
        lang,
        '/art/missing-art',
      );
      expect(notFoundHtml).toContain(t.artworkNotFound);
    },
  );

  it.each<Language>(['en', 'ar'])(
    'renders EventsPage and EventDetailPage in %s for valid and unknown events',
    (lang) => {
      const t = TRANSLATIONS[lang];
      const listHtml = renderWithProviders(<EventsPage />, lang, '/events');
      expect(listHtml).toContain(`dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
      expect(listHtml).toContain(t.events);
      for (const ev of EVENTS) {
        expect(listHtml).toContain(ev.title[lang]);
        expect(listHtml).toContain(`href="/events/${ev.id}"`);
      }

      const detailHtml = renderWithProviders(
        <EventDetailPage eventId="sketch-evening" />,
        lang,
        '/events/sketch-evening',
      );
      expect(detailHtml).toContain(EVENTS[1].title[lang]);
      expect(detailHtml).toContain(EVENTS[1].text[lang]);
      expect(detailHtml).toContain('18:00');

      const notFoundHtml = renderWithProviders(
        <EventDetailPage eventId="not-an-event" />,
        lang,
        '/events/not-an-event',
      );
      expect(notFoundHtml).toContain(t.eventNotFound);
    },
  );

  it.each<Language>(['en', 'ar'])(
    'renders JoinGroupPage in %s with zero personal data, places-not-reserved warning, full/ended states, and 404 for invented token',
    (lang) => {
      const t = TRANSLATIONS[lang];
      const sampleGroup: PublicGroupInfo = {
        token: 'sample-random-token-1234567890abcdef',
        joinUrl: '/join/sample-random-token-1234567890abcdef',
        nameId: 'blue-boat',
        name: { en: 'Blue Boat', ar: 'المركب الأزرق' },
        date: '2026-12-29',
        time: '14:00',
        eventId: null,
        eventTitle: null,
        priceAdultEgp: 20,
        priceStudentEgp: 10,
        peopleCount: 3,
        maxPeople: 10,
        remainingGroupCapacity: 7,
        freePlaces: 15,
        isFull: false,
        ended: false,
      };

      const activeHtml = renderWithProviders(
        <JoinGroupPage token={sampleGroup.token} initialGroup={sampleGroup} />,
        lang,
        sampleGroup.joinUrl,
      );
      expect(activeHtml).toContain(`dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
      expect(activeHtml).toContain(sampleGroup.name[lang]);
      expect(activeHtml).toContain(`3 ${t.peopleAreComing}`);
      expect(activeHtml).toContain(t.placesNotReserved);
      expect(activeHtml).toContain(t.joinAndBook);
      // Confirm no personal data labels/values appear on the group page
      expect(activeHtml).not.toContain('@');
      expect(activeHtml).not.toContain('ASLAWS');
      expect(activeHtml).not.toContain(t.ageUnder30);

      const fullHtml = renderWithProviders(
        <JoinGroupPage
          token={sampleGroup.token}
          initialGroup={{ ...sampleGroup, peopleCount: 10, remainingGroupCapacity: 0, isFull: true }}
        />,
        lang,
        sampleGroup.joinUrl,
      );
      expect(fullHtml).toContain(t.groupFull);
      expect(fullHtml).not.toContain(t.joinAndBook);

      const endedHtml = renderWithProviders(
        <JoinGroupPage
          token={sampleGroup.token}
          initialGroup={{ ...sampleGroup, ended: true }}
        />,
        lang,
        sampleGroup.joinUrl,
      );
      expect(endedHtml).toContain(t.invitationEnded);
      expect(endedHtml).not.toContain(t.joinAndBook);

      const missingHtml = renderWithProviders(
        <JoinGroupPage token="invented-token" initialGroup={null} />,
        lang,
        '/join/invented-token',
      );
      expect(missingHtml).toContain(t.groupNotFound);
    },
  );

  it.each<Language>(['en', 'ar'])(
    'renders MyTicketPage and BookingPage in %s with phone bar',
    (lang) => {
      const t = TRANSLATIONS[lang];
      const myTicketHtml = renderWithProviders(<MyTicketPage />, lang, '/my-ticket');
      expect(myTicketHtml).toContain(`dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
      expect(myTicketHtml).toContain(t.myTicket);
      expect(myTicketHtml).toContain(t.noTicketYet);
      expect(myTicketHtml).toContain(t.bookAVisit);

      const bookingHtml = renderWithProviders(
        <BookingPage />,
        lang,
        '/book?source=art:river-1',
      );
      expect(bookingHtml).toContain(`dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
      expect(bookingHtml).toContain(t.demoNotice);
      expect(bookingHtml).toContain(t.date);
      expect(bookingHtml).toContain(t.entryTime);
      expect(bookingHtml).toContain(t.payTest);
      expect(bookingHtml).toContain(t.home);
      expect(bookingHtml).toContain(t.events);
      expect(bookingHtml).toContain(t.play);
      expect(bookingHtml).toContain(t.book);
      expect(bookingHtml).toContain(t.myTicket);
    },
  );

  it.each<Language>(['en', 'ar'])(
    'renders PlayPage in %s across setup, clue/find, question+hint, fact, and finished badge + wallpaper, and shows Play on the ticket page',
    (lang) => {
      const t = TRANSLATIONS[lang];

      // 1. Setup screen
      const setupHtml = renderWithProviders(<PlayPage initialState={null} />, lang, '/play');
      expect(setupHtml).toContain(`dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
      expect(setupHtml).toContain(t.artHunt);
      expect(setupHtml).toContain(t.howManyPlayers);
      expect(setupHtml).toContain(t.walkDoNotRun);
      expect(setupHtml).toContain(t.start);
      for (const name of GROUP_NAMES) {
        expect(setupHtml).toContain(name[lang]);
      }

      // 2. Active stop - find phase (normal mode: scan or type code)
      const findState: PublicHuntState = {
        token: 'sample-hunt-token-1234567890abcdef',
        teamNameId: 'mint-tea',
        teamName: { en: 'Mint Tea', ar: 'شاي بالنعناع' },
        playersCount: 3,
        score: 2,
        totalStops: 6,
        isDemo: false,
        demoModeActive: false,
        finished: false,
        currentStop: {
          stepNumber: 3,
          totalStops: 6,
          phase: 'find',
          clue: {
            en: 'Go up! Find the view that only birds see every day.',
            ar: 'اصعد! ابحث عن المنظر الذي تراه الطيور وحدها كل يوم.',
          },
        },
      };
      const findHtml = renderWithProviders(<PlayPage initialState={findState} />, lang, '/play');
      expect(findHtml).toContain(t.scanOrTypeCode);
      expect(findHtml).toContain(findState.currentStop!.clue[lang]);
      expect(findHtml).not.toContain(t.demoFoundIt);

      // 3. Question phase with hint after 1st wrong try
      const hintState: PublicHuntState = {
        ...findState,
        currentStop: {
          ...findState.currentStop!,
          phase: 'question',
          artworkId: 'city-1',
          artworkTitle: ARTWORKS[3].title,
          artworkImageUrl: ARTWORKS[3].imageUrl,
          artworkAltText: ARTWORKS[3].altText,
          question: {
            en: 'What colour is the pointed tower?',
            ar: 'ما لون البرج المدبب؟',
          },
          options: [
            { en: 'White', ar: 'أبيض' },
            { en: 'Pink', ar: 'وردي' },
            { en: 'Teal', ar: 'أزرق مخضر' },
          ],
          attemptsUsed: 1,
          lastWrongOptionIndex: 1,
          hint: {
            en: 'It stands on the yellow building.',
            ar: 'يقف فوق المبنى الأصفر.',
          },
        },
      };
      const hintHtml = renderWithProviders(<PlayPage initialState={hintState} />, lang, '/play');
      expect(hintHtml).toContain(t.hint);
      expect(hintHtml).toContain(t.tryOnceMore);
      expect(hintHtml).toContain(hintState.currentStop!.hint![lang]);

      // 4. Finished screen (badge with team name & score, Share, Get your wallpaper with all 9 artworks)
      const finishedState: PublicHuntState = {
        ...findState,
        score: 5,
        finished: true,
        currentStop: null,
      };
      const finishedHtml = renderWithProviders(
        <PlayPage initialState={finishedState} />,
        lang,
        '/play',
      );
      expect(finishedHtml).toContain(`dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
      expect(finishedHtml).toContain(t.finishedHunt);
      expect(finishedHtml).toContain(finishedState.teamName[lang]);
      expect(finishedHtml).toContain('5 / 6');
      expect(finishedHtml).toContain(t.share);
      expect(finishedHtml).toContain(t.getWallpaper);
      for (const art of ARTWORKS) {
        expect(finishedHtml).toContain(art.title[lang]);
      }

      // 5. Ticket page shows Play link to /play
      const ticketHtml = renderWithProviders(
        <TicketCardWidget
          showInviteFriends
          onBookAnother={() => undefined}
          ticket={{
            code: 'ASLAWS',
            secretToken: 'sample-ticket-secret-1234567890abcdef',
            channel: 'online',
            date: '2026-12-29',
            time: '11:00',
            visitorCount: 2,
            visitors: [
              { type: 'adult', ageGroup: '30to59' },
              { type: 'student', ageGroup: 'under30' },
            ],
            totalEgp: 30,
            status: 'valid',
            usedAt: null,
            createdAt: '2026-12-29T08:00:00.000Z',
          }}
        />,
        lang,
        '/ticket/sample-ticket-secret-1234567890abcdef',
      );
      expect(ticketHtml).toContain(t.artHunt);
      expect(ticketHtml).toContain(t.play);
      expect(ticketHtml).toContain('href="/play"');
    },
  );
});

describe('Upgrade 5: Virtual Tour keyboard navigation, reduced motion, and list view', () => {
  it('moves through all 3 rooms, opens Look closer, closes with Escape, and reaches the final screen using keyboard only (LTR & RTL)', () => {
    // 1. LTR (English): ArrowRight moves forward across 9 artworks -> finished
    let state: TourNavState = {
      roomIndex: 0,
      artworkIndex: 0,
      zoomedArtworkId: null,
      finished: false,
    };

    // Open Look closer with Enter, then close with Escape
    state = moveTourByKey(state, 'Enter', false);
    expect(state.zoomedArtworkId).toBe('river-1');
    // ArrowRight while zoomed does not jump wall until closed
    expect(moveTourByKey(state, 'ArrowRight', false).zoomedArtworkId).toBe('river-1');
    state = moveTourByKey(state, 'Escape', false);
    expect(state.zoomedArtworkId).toBeNull();

    // Walk along all 9 artworks using ArrowRight only
    for (let step = 0; step < 8; step++) {
      state = moveTourByKey(state, 'ArrowRight', false);
    }
    expect(state.roomIndex).toBe(2);
    expect(state.artworkIndex).toBe(2);
    expect(state.finished).toBe(false);

    // One more ArrowRight finishes the tour
    state = moveTourByKey(state, 'ArrowRight', false);
    expect(state.finished).toBe(true);

    // ArrowLeft steps back from finished to room 3, artwork 3
    state = moveTourByKey(state, 'ArrowLeft', false);
    expect(state.finished).toBe(false);
    expect(state.roomIndex).toBe(2);
    expect(state.artworkIndex).toBe(2);

    // 2. RTL (Arabic): ArrowLeft advances forward and ArrowRight steps backward
    let rtlState: TourNavState = {
      roomIndex: 0,
      artworkIndex: 0,
      zoomedArtworkId: null,
      finished: false,
    };
    rtlState = moveTourByKey(rtlState, 'ArrowLeft', true);
    expect(rtlState.roomIndex).toBe(0);
    expect(rtlState.artworkIndex).toBe(1);

    rtlState = moveTourByKey(rtlState, 'ArrowLeft', true);
    rtlState = moveTourByKey(rtlState, 'ArrowLeft', true);
    expect(rtlState.roomIndex).toBe(1);
    expect(rtlState.artworkIndex).toBe(0);

    rtlState = moveTourByKey(rtlState, 'ArrowRight', true);
    expect(rtlState.roomIndex).toBe(0);
    expect(rtlState.artworkIndex).toBe(2);

    // Space also opens Look closer on focused artwork
    rtlState = moveTourByKey(rtlState, ' ', true);
    expect(rtlState.zoomedArtworkId).toBe('river-3');
  });

  it('respects prefers-reduced-motion in TourPage markup and global CSS', () => {
    const reducedHtml = renderWithProviders(
      <TourPage initialReducedMotion={true} />,
      'en',
      '/tour',
    );
    expect(reducedHtml).toContain('data-reduced-motion="true"');
    expect(reducedHtml).toContain('transition-none');
    expect(reducedHtml).not.toContain('transition-all duration-300');

    // Global stylesheet also enforces prefers-reduced-motion: reduce
    const cssPath = path.resolve(process.cwd(), 'src/index.css');
    const cssContent = fs.readFileSync(cssPath, 'utf8');
    expect(cssContent).toContain('@media (prefers-reduced-motion: reduce)');
    expect(cssContent).toContain('transition-duration: 0.01ms !important');
  });

  it.each<Language>(['en', 'ar'])(
    'renders TourPage gallery view, final screen, and accessible list view in %s with distinct room colours, no "coming soon", and hidden Listen when no voice exists',
    (lang) => {
      const t = TRANSLATIONS[lang];

      // 3 rooms each have distinct wall colours
      const wallColors = new Set([
        ROOM_THEMES.river.wallBg,
        ROOM_THEMES.city.wallBg,
        ROOM_THEMES.sound.wallBg,
      ]);
      expect(wallColors.size).toBe(3);

      // HomePage links to /tour
      const homeHtml = renderWithProviders(<HomePage />, lang, '/');
      expect(homeHtml).toContain('href="/tour"');
      expect(homeHtml).toContain(t.virtualTour);

      // 1. Default drawn gallery room view
      const galleryHtml = renderWithProviders(<TourPage />, lang, '/tour');
      expect(galleryHtml).toContain(`dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
      expect(galleryHtml).toContain(t.virtualTour);
      expect(galleryHtml).toContain(t.showAsList);
      expect(galleryHtml).toContain(t.lookCloser);
      expect(galleryHtml).toContain(t.nextRoom);
      expect(galleryHtml).toContain(t.hangInYourRoom);
      expect(galleryHtml).toContain(ROOM_THEMES.river.wallBg);
      expect(galleryHtml.toLowerCase()).not.toContain('coming soon');

      // 2. Final screen shows exact heading and all 3 existing feature CTAs
      const finalHtml = renderWithProviders(
        <TourPage initialFinished={true} />,
        lang,
        '/tour',
      );
      expect(finalHtml).toContain(t.realOnesBigger);
      expect(finalHtml).toContain('href="/book?source=tour"');
      expect(finalHtml).toContain('href="/play"');
      expect(finalHtml).toContain(t.inviteFriends);

      // 3. Accessible list view renders all 3 galleries and all 9 artworks linearly
      const listHtml = renderWithProviders(
        <TourPage initialListView={true} />,
        lang,
        '/tour',
      );
      expect(listHtml).toContain(`dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
      expect(listHtml).toContain('data-testid="tour-list-view"');
      expect(listHtml).toContain(t.showGalleryView);
      expect(listHtml).toContain(t.realOnesBigger);
      expect(listHtml).toContain('href="/book?source=tour"');
      for (const gallery of GALLERIES) {
        expect(listHtml).toContain(gallery.name[lang]);
      }
      for (const artwork of ARTWORKS) {
        expect(listHtml).toContain(artwork.title[lang]);
        expect(listHtml).toContain(`src="${artwork.imageUrl}"`);
        expect(listHtml).toContain(`alt="${artwork.altText[lang]}"`);
      }
      // Listen button hidden when no speechSynthesis voice is available in environment
      expect(listHtml).not.toContain(`>${t.listen}<`);
      // Empty videoUrl / photo360Url must render nothing (never "coming soon")
      expect(listHtml.toLowerCase()).not.toContain('coming soon');
      expect(listHtml).not.toContain(t.watchVideo);
      expect(listHtml).not.toContain(t.open360Photo);
    },
  );
});

describe('Upgrade 6: Souvenir Shop bilingual rendering, cross-links, and calm zero-pressure UI', () => {
  it.each<Language>(['en', 'ar'])(
    'renders ShopPage, ShopItemPage, ArtworkPage shop links, OrderPage, and at most 2 calm items on TicketCardWidget in %s',
    (lang) => {
      const t = TRANSLATIONS[lang];

      // 1. ShopPage renders all 10 items, "Sample prices", "Collect at the museum...", and shows "Sold out" ONLY when sold out
      const itemsWithOneSoldOut: PublicShopItem[] = SHOP_ITEMS.map((item) => ({
        id: item.id,
        artwork: item.artwork,
        priceEgp: item.priceEgp,
        name: item.name,
        soldOut: item.id === 'phone-case',
      }));

      const shopHtml = renderWithProviders(
        <ShopPage initialItems={itemsWithOneSoldOut} />,
        lang,
        '/shop',
      );
      expect(shopHtml).toContain(`dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
      expect(shopHtml).toContain(t.shop);
      expect(shopHtml).toContain(t.samplePrices);
      expect(shopHtml).toContain(t.collectNoDelivery);
      expect(shopHtml).toContain(t.soldOut);
      // Zero pressure messages anywhere
      expect(shopHtml.toLowerCase()).not.toContain('only 1 left');
      expect(shopHtml.toLowerCase()).not.toContain('hurry');
      for (const item of SHOP_ITEMS) {
        expect(shopHtml).toContain(item.name[lang]);
        expect(shopHtml).toContain(`href="/shop/${item.id}"`);
        expect(shopHtml).toContain(`href="/art/${item.artwork}"`);
        expect(shopHtml).toContain(`/artworks/${item.artwork}.svg`);
      }

      // 2. ShopItemPage links to its artwork and shows 404 fallback for unknown items
      const itemHtml = renderWithProviders(
        <ShopItemPage itemId="tote" initialItem={itemsWithOneSoldOut[4]} />,
        lang,
        '/shop/tote',
      );
      expect(itemHtml).toContain(SHOP_ITEMS[4].name[lang]);
      expect(itemHtml).toContain(t.samplePrices);
      expect(itemHtml).toContain(t.collectNoDelivery);
      expect(itemHtml).toContain('href="/art/sound-3"');

      const missingItemHtml = renderWithProviders(
        <ShopItemPage itemId="not-real" initialItem={null} />,
        lang,
        '/shop/not-real',
      );
      expect(missingItemHtml).toContain(t.itemNotFound);

      // 3. ArtworkPage for sound-3 links to both tote and phone-case
      const artHtml = renderWithProviders(
        <ArtworkPage artworkId="sound-3" />,
        lang,
        '/art/sound-3',
      );
      expect(artHtml).toContain('href="/shop/tote"');
      expect(artHtml).toContain('href="/shop/phone-case"');

      // 4. OrderPage shows "Your order", S-XXXXXX code, and "Show this code at the ticket desk."
      const sampleOrder: PublicShopOrder = {
        code: 'S-ASLAWS',
        secretToken: 'sample-order-secret-1234567890abcdef',
        collectionDate: '2026-12-30',
        items: [
          {
            itemId: 'tote',
            artwork: 'sound-3',
            name: SHOP_ITEMS[4].name,
            quantity: 1,
            unitPriceEgp: 180,
            lineTotalEgp: 180,
          },
        ],
        itemCount: 1,
        totalEgp: 180,
        status: 'ready',
        handedOverAt: null,
        createdAt: '2026-12-29T08:00:00.000Z',
      };
      const orderHtml = renderWithProviders(
        <OrderPage secretToken={sampleOrder.secretToken} initialOrder={sampleOrder} />,
        lang,
        `/order/${sampleOrder.secretToken}`,
      );
      expect(orderHtml).toContain(`dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
      expect(orderHtml).toContain(t.yourOrder);
      expect(orderHtml).toContain('S-ASLAWS');
      expect(orderHtml).toContain(t.showCodeAtDesk);
      expect(orderHtml).toContain(t.collectNoDelivery);
      expect(orderHtml).toContain(formatVisitDate('2026-12-30', lang));

      // 5. TicketCardWidget shows AT MOST 2 matching shop items even if given 5
      const ticketHtml = renderWithProviders(
        <TicketCardWidget
          showInviteFriends
          matchingShopItems={itemsWithOneSoldOut.slice(0, 5)}
          onBookAnother={() => undefined}
          ticket={{
            code: 'ASLAWS',
            secretToken: 'sample-ticket-secret-1234567890abcdef',
            channel: 'online',
            date: '2026-12-29',
            time: '11:00',
            visitorCount: 1,
            visitors: [{ type: 'adult', ageGroup: '30to59' }],
            totalEgp: 20,
            status: 'valid',
            usedAt: null,
            createdAt: '2026-12-29T08:00:00.000Z',
          }}
        />,
        lang,
        '/ticket/sample-ticket-secret-1234567890abcdef',
      );
      const shopItemLinks = ticketHtml.match(/href="\/shop\/[a-z-]+"/g) ?? [];
      expect(shopItemLinks).toHaveLength(2);
      expect(ticketHtml.toLowerCase()).not.toContain('only 1 left');
    },
  );
});

describe('Upgrade 7: Museum Stories & Moderated Visitor Posts UI', () => {
  it('moves story cards cleanly in LTR and RTL with Arrow keys without wrapping past ends', () => {
    // LTR: ArrowRight advances, ArrowLeft goes back
    expect(moveStoryCardIndex(0, 3, 'ArrowRight', false)).toBe(1);
    expect(moveStoryCardIndex(2, 3, 'ArrowRight', false)).toBe(2);
    expect(moveStoryCardIndex(1, 3, 'ArrowLeft', false)).toBe(0);
    expect(moveStoryCardIndex(0, 3, 'ArrowLeft', false)).toBe(0);

    // RTL: ArrowLeft advances, ArrowRight goes back
    expect(moveStoryCardIndex(0, 3, 'ArrowLeft', true)).toBe(1);
    expect(moveStoryCardIndex(2, 3, 'ArrowLeft', true)).toBe(2);
    expect(moveStoryCardIndex(1, 3, 'ArrowRight', true)).toBe(0);
    expect(moveStoryCardIndex(0, 3, 'ArrowRight', true)).toBe(0);
  });

  it.each<Language>(['en', 'ar'])(
    'renders HomePage round stories strip, full-screen story last card, muted video, XSS-safe ArtworkPage posts, and used-ticket post form in %s',
    (lang) => {
      const t = TRANSLATIONS[lang];

      // 1. HomePage renders the 4 round story pictures and titles
      const homeHtml = renderWithProviders(<HomePage />, lang, '/');
      expect(homeHtml).toContain(t.stories);
      for (const story of DEFAULT_STORIES) {
        expect(homeHtml).toContain(story.title[lang]);
      }

      // 2. StoriesStripAndViewer full-screen dialog on last card shows Share, artwork link, Book a visit, muted video, and reduced motion
      const storyWithVideo: MuseumStory[] = [
        {
          id: 'one-minute',
          artwork: 'city-3',
          title: { en: 'A bad traffic day', ar: 'يوم زحام سيئ' },
          cards: [
            { en: 'Card 1', ar: 'بطاقة 1' },
            {
              en: 'Last card text',
              ar: 'نص البطاقة الأخيرة',
              videoUrl: 'https://example.com/silent-clip.mp4',
            },
          ],
          published: true,
        },
      ];
      const viewerHtml = renderWithProviders(
        <StoriesStripAndViewer
          initialStories={storyWithVideo}
          initialOpenStoryId="one-minute"
          initialCardIndex={1}
          initialReducedMotion={true}
        />,
        lang,
        '/',
      );
      expect(viewerHtml).toContain('role="dialog"');
      expect(viewerHtml).toContain('data-reduced-motion="true"');
      expect(viewerHtml).toContain(t.share);
      expect(viewerHtml).toContain(t.bookAVisit);
      expect(viewerHtml).toContain('href="/art/city-3"');
      expect(viewerHtml).toContain('href="/book?source=story:one-minute"');
      expect(viewerHtml).toContain('<video');
      expect(viewerHtml).toContain('muted=""');

      // 3. ArtworkPage renders approved visitor posts as strictly escaped plain text (never raw <script> or HTML)
      const xssPosts: PublicVisitorPost[] = [
        {
          id: 'post_xss_1',
          artworkId: 'city-3',
          feeling: 'surprised',
          text: '<script>alert(1)</script><img src=x onerror=alert(1)>',
          createdAt: '2026-12-29T09:00:00.000Z',
        },
      ];
      const artHtml = renderWithProviders(
        <ArtworkPage artworkId="city-3" initialPosts={xssPosts} />,
        lang,
        '/art/city-3',
      );
      expect(artHtml).toContain(t.visitorReactions);
      expect(artHtml).toContain(t.feelingSurprised);
      expect(artHtml).toContain(t.report);
      expect(artHtml).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(artHtml).not.toContain('<script>alert(1)</script>');
      expect(artHtml).not.toContain('<img src=x');

      // 4. TicketCardWidget shows post form ONLY when ticket.status === 'used'
      const validTicketHtml = renderWithProviders(
        <TicketCardWidget
          showInviteFriends
          onBookAnother={() => undefined}
          ticket={{
            code: 'ASLAWS',
            secretToken: 'valid-ticket-secret-1234567890abcdef',
            channel: 'online',
            date: '2026-12-29',
            time: '11:00',
            visitorCount: 1,
            visitors: [{ type: 'adult', ageGroup: '30to59' }],
            totalEgp: 20,
            status: 'valid',
            usedAt: null,
            postsUsed: 0,
            postsRemaining: 2,
            createdAt: '2026-12-29T08:00:00.000Z',
          }}
        />,
        lang,
        '/ticket/valid-ticket-secret-1234567890abcdef',
      );
      expect(validTicketHtml).not.toContain(t.howDidItMakeYouFeel);
      expect(validTicketHtml).not.toContain(t.postPrivacyNotice);

      const usedTicketHtml = renderWithProviders(
        <TicketCardWidget
          showInviteFriends
          onBookAnother={() => undefined}
          ticket={{
            code: 'ASLAWS',
            secretToken: 'used-ticket-secret-1234567890abcdef',
            channel: 'online',
            date: '2026-12-29',
            time: '11:00',
            visitorCount: 1,
            visitors: [{ type: 'adult', ageGroup: '30to59' }],
            totalEgp: 20,
            status: 'used',
            usedAt: '2026-12-29T09:15:00.000Z',
            postsUsed: 0,
            postsRemaining: 2,
            createdAt: '2026-12-29T08:00:00.000Z',
          }}
        />,
        lang,
        '/ticket/used-ticket-secret-1234567890abcdef',
      );
      expect(usedTicketHtml).toContain(t.howDidItMakeYouFeel);
      expect(usedTicketHtml).toContain(t.postPrivacyNotice);
      expect(usedTicketHtml).toContain(t.feelingHappy);
      expect(usedTicketHtml).toContain(t.feelingCalm);
      expect(usedTicketHtml).toContain(t.feelingCurious);
      expect(usedTicketHtml).toContain(t.feelingSurprised);
      expect(usedTicketHtml).toContain(t.feelingMoved);
    },
  );
});

describe('Final Check: Results page ordering, Sample data labels, and hash routing', () => {
  it('orders /results into 3 groups (Bookings -> What led to bookings -> Events, game and shop) and labels everything Sample data', () => {
    const sampleResults: ResultsResponse = {
      cairoToday: '2026-12-29',
      orders: 120,
      tickets: 262,
      onlinePercent: 32,
      under30PercentWhereKnown: 22,
      ageRecordedPercent: 91,
      incomeEgp: 4390,
      estimatedFeesEgp: 50,
      todayPlacesLeft: {
        '10:00': 25,
        '11:00': 16,
        '12:00': 12,
        '13:00': 20,
        '14:00': 0,
        '15:00': 25,
      },
      recentSales: [],
      interest: {
        artworkViews: 12,
        artworkShares: 3,
        artworkBookings: 2,
      },
      events: [],
      allEventsOver: false,
      groups: {
        groupsCount: 2,
        groupTicketsBooked: 6,
      },
      hunt: {
        gamesStarted: 10,
        gamesFinished: 7,
        percentFinished: 70,
        mostStoppedStop: null,
        demoMode: false,
        expiredGamesDeleted: 0,
      },
      tour: {
        tourBookings: 3,
        toursStarted: 14,
        toursFinished: 9,
        rooms: [],
      },
      shop: {
        ordersCount: 4,
        incomeEgp: 680,
        notCollectedCount: 2,
        bestThreeItems: [],
        lowStockItems: [],
      },
      storiesAndPosts: {
        storiesOpened: 11,
        storiesFinished: 6,
        storyBookings: 2,
        postsWaiting: 1,
        postsApproved: 4,
      },
      expiredEmailsDeleted: 0,
      updatedAt: '2026-12-29T09:00:00.000Z',
    };

    const html = renderWithProviders(
      <ResultsPanel initialData={sampleResults} />,
      'en',
      '/results',
    );

    const orderedHeadings = [
      'Bookings and young visitors',
      'What led to bookings',
      'Stories &amp; visitor posts',
      'Virtual tour',
      'Artworks (Interest)',
      'Go with friends (Groups)',
      'Events, game and shop',
      'Evening events',
      'Art hunt',
      'Shop',
    ];

    let prevIdx = -1;
    for (const heading of orderedHeadings) {
      const idx = html.indexOf(heading);
      expect(idx, `Missing heading "${heading}"`).toBeGreaterThan(prevIdx);
      prevIdx = idx;
    }

    // Every top-level group and section clearly states Sample data
    const sampleDataMatches = html.match(/Sample data/g) ?? [];
    expect(sampleDataMatches.length).toBeGreaterThanOrEqual(9);
  });

  it('strips #hash fragments cleanly in splitPathAndSearch and RouterProvider', () => {
    expect(splitPathAndSearch('/shop#basket')).toEqual({
      pathname: '/shop',
      search: '',
      hash: '#basket',
    });
    expect(splitPathAndSearch('/book?source=story:one-minute#top')).toEqual({
      pathname: '/book',
      search: '?source=story:one-minute',
      hash: '#top',
    });

    function PathProbe() {
      const { pathname, search } = useRouter();
      return <div data-probe={`${pathname}|${search}`} />;
    }

    const html = renderWithProviders(<PathProbe />, 'en', '/shop#basket');
    expect(html).toContain('data-probe="/shop|"');
  });
});


