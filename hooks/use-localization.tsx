
// Re-evaluating file to clear cache
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import en from '../locales/en';
import tr from '../locales/tr';

const translations = {
  en,
  tr,
};

type Language = keyof typeof translations;

interface LocalizationContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: keyof typeof en) => string;
}

const LocalizationContext = createContext<LocalizationContextType | undefined>(undefined);

export function LocalizationProvider({ children }: { children: ReactNode }): React.ReactElement {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    AsyncStorage.getItem('viewshield_language').then(val => {
      if (val === 'tr' || val === 'en') {
        setLanguageState(val);
      }
    });
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    AsyncStorage.setItem('viewshield_language', lang);
  };

  const t = (key: keyof typeof en) => {
    return translations[language][key] || translations.en[key];
  };

  return (
    <LocalizationContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LocalizationContext.Provider>
  );
}

export const useLocalization = () => {
  const context = useContext(LocalizationContext);
  if (!context) {
    // Fallback instead of crash to be safe during init/reloads
    console.warn('useLocalization called outside provider! using fallback');
    return {
      language: 'en',
      setLanguage: () => { },
      t: (key: keyof typeof en) => translations.en[key] || translations.en[key]
    };
  }
  return context;
};
