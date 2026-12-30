import React, { createContext, useCallback, useContext, useState } from 'react';
import { TRANSLATIONS } from '../../shared/translations.ts';
import type { Language } from '../../shared/types.ts';

interface LanguageContextValue {
  lang: Language;
  t: (typeof TRANSLATIONS)['en'] | (typeof TRANSLATIONS)['ar'];
  isRtl: boolean;
  toggleLang: () => void;
  setLang: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  t: TRANSLATIONS.en,
  isRtl: false,
  toggleLang: () => {},
  setLang: () => {},
});

interface LanguageProviderProps {
  children: React.ReactNode;
  initialLang?: Language;
}

export function LanguageProvider({ children, initialLang }: LanguageProviderProps) {
  const [lang, setLangState] = useState<Language>(() => {
    if (initialLang) return initialLang;
    if (typeof window === 'undefined') return 'en';
    try {
      const saved = window.localStorage.getItem('museum_demo_lang');
      return saved === 'ar' ? 'ar' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('museum_demo_lang', next);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'ar' : 'en');
  }, [lang, setLang]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        t: TRANSLATIONS[lang],
        isRtl: lang === 'ar',
        toggleLang,
        setLang,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
