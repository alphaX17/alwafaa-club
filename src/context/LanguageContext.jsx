import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { translations } from '../i18n/translations';

const STORAGE_KEY = 'clubLang';
const DEFAULT_LANG = 'ar';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved && translations[saved] ? saved : DEFAULT_LANG;
    } catch {
      return DEFAULT_LANG;
    }
  });

  useEffect(() => {
    const active = translations[lang] ? lang : DEFAULT_LANG;
    const isRtl = active === 'ar';
    document.documentElement.setAttribute('lang', active);
    document.documentElement.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
    try {
      localStorage.setItem(STORAGE_KEY, active);
    } catch {}
  }, [lang]);

  const setLanguage = useCallback((nextLang) => {
    const target = translations[nextLang] ? nextLang : DEFAULT_LANG;
    setLangState(target);
  }, []);

  const t = useCallback(
    (key, params = {}) => {
      const dict = translations[lang] || translations[DEFAULT_LANG];
      let val =
        dict[key] !== undefined
          ? dict[key]
          : translations[DEFAULT_LANG][key] !== undefined
            ? translations[DEFAULT_LANG][key]
            : key;

      if (params && typeof params === 'object') {
        Object.entries(params).forEach(([pKey, pVal]) => {
          val = val.replace(new RegExp(`\\{${pKey}\\}`, 'g'), String(pVal));
        });
      }
      return val;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, isRtl: lang === 'ar', setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
