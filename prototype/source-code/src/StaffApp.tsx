import React from 'react';
import { AuthProvider } from './context/AuthContext.tsx';
import { ArtistPhotosAdminPage } from './pages/ArtistPhotosAdminPage.tsx';
import { PrintCodesPage } from './pages/PrintCodesPage.tsx';
import { ShopAdminPage } from './pages/ShopAdminPage.tsx';
import { DemoPage, DeskPage, GatePage, ResultsPage } from './pages/StaffPages.tsx';
import { StoriesAdminPage } from './pages/StoriesAdminPage.tsx';

const PAGES: Record<string, React.ComponentType> = {
  '/gate': GatePage,
  '/desk': DeskPage,
  '/results': ResultsPage,
  '/shop-admin': ShopAdminPage,
  '/stories-admin': StoriesAdminPage,
  '/photos-admin': ArtistPhotosAdminPage,
  '/print-codes': PrintCodesPage,
  '/demo': DemoPage,
};

/** Staff pages and Google sign-in, in their own download. */
export default function StaffApp({ pathname }: { pathname: string }) {
  const Page = PAGES[pathname] ?? GatePage;
  return (
    <AuthProvider>
      <Page />
    </AuthProvider>
  );
}
