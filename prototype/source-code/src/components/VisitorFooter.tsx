import React from 'react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { Link } from '../lib/router.tsx';
import { BrandMark } from './BrandMark.tsx';

export function VisitorFooter() {
  const { t } = useLanguage();
  const link =
    'min-h-[44px] inline-flex items-center text-base text-white underline-offset-4 hover:underline';
  return (
    <footer className="bg-[#084650] text-white" data-dark-surface="true">
      <div className="max-w-6xl mx-auto px-4 pt-10 pb-32 lg:pb-10 grid gap-8 md:grid-cols-[1.4fr_1fr_auto]">
        <div className="space-y-3">
          <p className="flex items-center gap-2.5 text-xl font-bold">
            <BrandMark className="w-9 h-9 shrink-0" />
            {t.museumName}
          </p>
          <p className="text-sm leading-relaxed text-white/85 max-w-sm">{t.homeDemoNotice}</p>
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-bold">{t.openingTimes}</h2>
          <p className="text-base text-white/90">{t.openingHoursValue}</p>
        </div>
        <ul className="grid grid-cols-2 md:grid-cols-1 gap-x-6">
          <li><Link to="/artists" className={link}>{t.artists}</Link></li>
          <li><Link to="/tour" className={link}>{t.virtualTour}</Link></li>
          <li><Link to="/shop" className={link}>{t.shop}</Link></li>
          <li><Link to="/events" className={link}>{t.events}</Link></li>
          <li><Link to="/gate" className={link}>{t.staffArea}</Link></li>
        </ul>
      </div>
    </footer>
  );
}
