
// Re-evaluating file to clear cache
import React, { useState, createContext, useContext, ReactNode } from 'react';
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
  const [language, setLanguage] = useState<Language>('en');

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
    throw new Error('useLocalization must be used within a LocalizationProvider');
  }
  return context;
};
