import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import cs from './locales/cs.json';
import de from './locales/de.json';

i18n
  // Detekce jazyka z browseru
  .use(LanguageDetector)
  // Propojení s React
  .use(initReactI18next)
  // Inicializace i18next
  .init({
    resources: {
      en: {
        translation: en,
      },
      cs: {
        translation: cs,
      },
      de: {
        translation: de,
      },
    },
    fallbackLng: 'en', // Výchozí jazyk, pokud není detekován
    debug: false, // Zapněte pro debugging
    
    interpolation: {
      escapeValue: false, // React již escapuje
    },

    detection: {
      // Pořadí detekce jazyka
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'], // Ukládá preferovaný jazyk do localStorage
    },
  });

export default i18n;
