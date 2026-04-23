import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from './AuthContext';
import { AppLanguage, translations } from '../i18n/translations';

const LANGUAGE_STORAGE_KEY = 'party_language';

type LocaleContextType = {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => Promise<void>;
  t: (key: string, params?: Record<string, string | number>) => string;
};

const LocaleContext = createContext<LocaleContextType>({
  language: 'fr',
  setLanguage: async () => {},
  t: (key) => key,
});

function resolveTranslation(language: AppLanguage, key: string): string {
  const result = key.split('.').reduce<string | Record<string, unknown> | undefined>((current, segment) => {
    if (typeof current !== 'object' || current === null) {
      return undefined;
    }

    return current[segment] as string | Record<string, unknown> | undefined;
  }, translations[language] as Record<string, unknown>);

  return typeof result === 'string' ? result : key;
}

function interpolate(template: string, params?: Record<string, string | number>) {
  if (!params) {
    return template;
  }

  return Object.entries(params).reduce(
    (current, [key, value]) => current.replace(new RegExp(`{{${key}}}`, 'g'), String(value)),
    template,
  );
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const { user, sessionVersion } = useAuth();
  const [language, setLanguageState] = useState<AppLanguage>('fr');

  const setLanguage = async (nextLanguage: AppLanguage) => {
    setLanguageState(nextLanguage);
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
  };

  useEffect(() => {
    let isActive = true;

    const loadStoredLanguage = async () => {
      const storedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (isActive && (storedLanguage === 'fr' || storedLanguage === 'en')) {
        setLanguageState(storedLanguage);
      }
    };

    loadStoredLanguage();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    const syncLanguageFromBackend = async () => {
      if (!user) {
        return;
      }

      try {
        const data = await apiClient<{ language?: string }>('/settings');
        const nextLanguage = data.language === 'en' ? 'en' : 'fr';
        if (isActive) {
          setLanguageState(nextLanguage);
          await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
        }
      } catch (error) {
        console.error(error);
      }
    };

    syncLanguageFromBackend();

    return () => {
      isActive = false;
    };
  }, [user, sessionVersion]);

  const value = useMemo<LocaleContextType>(
    () => ({
      language,
      setLanguage,
      t: (key, params) => interpolate(resolveTranslation(language, key), params),
    }),
    [language],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

