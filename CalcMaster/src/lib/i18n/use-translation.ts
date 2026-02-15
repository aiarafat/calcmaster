'use client';
import { useContext } from 'react';
import { I18nContext } from './i18n-provider';

export const useTranslation = () => {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error('useTranslation must be used within an I18nProvider');
  }

  const { translations } = context;

  // Simple key-value lookup. Supports nested keys like 'calculators.standard'
  const t = (key: string): string => {
    return key.split('.').reduce((obj: any, k: string) => {
      return obj?.[k];
    }, translations) || key;
  };

  return { t, lang: context.lang };
};
