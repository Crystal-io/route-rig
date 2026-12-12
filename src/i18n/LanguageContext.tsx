import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Lang, translations } from './translations';

type T = typeof translations.nl;

interface LangCtx {
  lang: Lang;
  t: T;
  toggle: () => void;
}

const LanguageContext = createContext<LangCtx>({
  lang: 'nl',
  t: translations.nl,
  toggle: () => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>('nl');

  // Load persisted language on startup
  useEffect(() => {
    AsyncStorage.getItem('lang').then(saved => {
      if (saved === 'nl' || saved === 'en') setLang(saved);
    }).catch(() => {});
  }, []);

  function toggle() {
    const next: Lang = lang === 'nl' ? 'en' : 'nl';
    setLang(next);
    AsyncStorage.setItem('lang', next).catch(() => {});
  }

  const t = translations[lang] as T;

  return (
    <LanguageContext.Provider value={{ lang, t, toggle }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}
