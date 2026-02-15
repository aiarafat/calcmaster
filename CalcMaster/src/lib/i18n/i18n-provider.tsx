'use client';

import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { useUser } from '@/firebase';

import en from './locales/en.json';
import bn from './bn.json';

const translations = { en, bn };

type I18nContextType = {
  lang: 'en' | 'bn';
  translations: Record<string, any>;
};

export const I18nContext = createContext<I18nContextType | undefined>(undefined);

export const I18nProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useUser();
  const [lang, setLang] = useState<'en' | 'bn'>('en');

  useEffect(() => {
    if (user && user.language) {
      setLang(user.language as 'en' | 'bn');
    }
  }, [user]);

  const value = {
    lang,
    translations: translations[lang] || en,
  };

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
};
