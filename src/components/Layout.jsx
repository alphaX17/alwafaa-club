import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { prefersReducedMotion } from './motion/ReactBits';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  Compass,
  Download,
  FileText,
  Globe,
  GraduationCap,
  LayoutGrid,
  Menu,
  Moon,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import ScrollToTopButton from './ScrollToTopButton';

const NAV_LINKS = [
  { to: '/resources', labelKey: 'nav.examBank', sidebarKey: 'nav.resourcesLink', icon: FileText },
  { to: '/books', labelKey: 'nav.books', sidebarKey: 'nav.booksLink', icon: BookOpen },
  { to: '/scholarship', labelKey: 'nav.scholarship', sidebarKey: 'nav.scholarshipLink', icon: GraduationCap },
  { to: '/faculty', labelKey: 'nav.faculty', sidebarKey: 'nav.facultyLink', icon: Users },
  { to: '/guidance', labelKey: 'nav.guidance', sidebarKey: 'nav.guidanceLink', icon: Compass },
  { to: '/archive', labelKey: 'nav.archive', sidebarKey: 'nav.archiveLink', icon: Calendar },
];

export default function Layout({ children, footerKey = 'footer.tagline', maxWidthClass = 'max-w-6xl' }) {
  const { lang, isRtl, setLanguage, t } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPwaBanner, setShowPwaBanner] = useState(false);

  const langContainerRef = useRef(null);
  const pageContentRef = useRef(null);

  const currentPath = location.pathname.replace(/\.html$/, '') || '/';

  useGSAP(
    () => {
      if (prefersReducedMotion() || !pageContentRef.current) return;
      gsap.fromTo(
        pageContentRef.current,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.42, ease: 'power2.out', clearProps: 'transform,opacity' }
      );
    },
    { scope: pageContentRef, dependencies: [location.pathname] }
  );

  // Close language dropdown when clicking outside
  useEffect(() => {
    function handleOutsideClick(e) {
      if (langContainerRef.current && !langContainerRef.current.contains(e.target)) {
        setLangMenuOpen(false);
      }
    }
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  // Close sidebar on route change
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // PWA install prompt
  useEffect(() => {
    function handleBeforeInstall(e) {
      e.preventDefault();
      setDeferredPrompt(e);
      try {
        if (!localStorage.getItem('nadi_pwa_dismissed')) {
          setShowPwaBanner(true);
        }
      } catch {}
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  async function handleInstallPWA() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    if (choiceResult?.outcome === 'accepted') {
      setShowPwaBanner(false);
    }
    setDeferredPrompt(null);
  }

  function handleDismissPWA() {
    setShowPwaBanner(false);
    try {
      localStorage.setItem('nadi_pwa_dismissed', 'true');
    } catch {}
  }

  const langLabel = lang === 'ar' ? 'العربية' : lang === 'en' ? 'English' : 'Français';

  return (
    <div className="min-h-screen relative overflow-x-clip flex flex-col justify-between text-[#0d172a] dark:text-slate-100">
      {/* Dark Mode Ambient Gradients */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden hidden dark:block" aria-hidden="true">
        <div className="absolute -top-28 -left-28 w-[620px] h-[620px] rounded-full bg-gradient-to-br from-blue-600/30 via-indigo-600/15 to-transparent blur-[115px]" />
        <div className="absolute top-[35%] -right-20 w-[520px] h-[520px] rounded-full bg-gradient-to-bl from-blue-700/18 via-blue-950/12 to-transparent blur-[135px]" />
        <div className="absolute -bottom-20 left-[20%] w-[620px] h-[520px] rounded-full bg-gradient-to-t from-blue-800/16 via-indigo-950/12 to-transparent blur-[125px]" />
      </div>

      <div>
        {/* Floating Pill Navbar */}
        <header className="sticky top-0 z-40 px-3 sm:px-6 py-2.5 sm:py-3 pointer-events-none transition-colors">
          <nav className="rounded-full max-w-6xl mx-auto px-4 sm:px-6 py-2.5 sm:py-3 border backdrop-blur-md bg-white/85 dark:bg-[#0c1427]/85 border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between pointer-events-auto transition-colors">
            <Link to="/" className="flex items-center gap-2 sm:gap-3 min-w-0 group shrink">
              <img
                src="./logo.png"
                alt={t('nav.clubName')}
                className="w-7 h-7 sm:w-10 sm:h-10 object-contain shrink-0 drop-shadow-sm group-hover:scale-105 transition-transform"
              />
              <div className="min-w-0">
                <span className="text-xs sm:text-base font-extrabold tracking-tight text-[#0d172a] dark:text-white truncate block">
                  {t('nav.clubName')}
                </span>
                <span className="text-[9px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                  {t('nav.campusSubtitle')}
                </span>
              </div>
            </Link>

            <div className="hidden md:flex items-center gap-1 lg:gap-2">
              {NAV_LINKS.map((item) => {
                const isActive = currentPath === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                      isActive
                        ? 'bg-gold-500/15 text-gold-600 dark:text-gold-400'
                        : 'text-slate-700 dark:text-slate-200 hover:text-gold-500 hover:bg-slate-100 dark:hover:bg-[#131e3a]'
                    }`}
                  >
                    {t(item.labelKey)}
                  </Link>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Language Switcher */}
              <div className="relative" ref={langContainerRef}>
                <button
                  type="button"
                  aria-label={t('nav.selectLang')}
                  aria-expanded={langMenuOpen}
                  onClick={() => setLangMenuOpen((prev) => !prev)}
                  className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 text-xs font-bold transition hover:border-gold-500/50 active:scale-95 cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold-500 shrink-0" />
                  <span className="hidden sm:inline">{langLabel}</span>
                  <span className="inline sm:hidden font-mono text-[10px]">{lang.toUpperCase()}</span>
                  <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
                </button>

                {langMenuOpen && (
                  <div className="absolute top-full mt-2 rtl:left-0 ltr:right-0 w-36 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0c1427]/95 backdrop-blur-md shadow-xl py-1.5 z-50">
                    {[
                      { code: 'ar', label: 'العربية', short: 'AR' },
                      { code: 'en', label: 'English', short: 'EN' },
                      { code: 'fr', label: 'Français', short: 'FR' },
                    ].map((opt) => (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => {
                          setLanguage(opt.code);
                          setLangMenuOpen(false);
                        }}
                        className={`w-full text-start px-3.5 py-2 text-xs font-bold hover:bg-slate-100 dark:hover:bg-[#131e3a] transition flex items-center justify-between cursor-pointer ${
                          lang === opt.code ? 'bg-gold-500/15 text-gold-500 font-extrabold' : ''
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{opt.short}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={t('nav.theme')}
                className="flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 text-xs font-bold transition hover:border-gold-500/50 active:scale-95 cursor-pointer"
              >
                {isDark ? (
                  <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-400" />
                ) : (
                  <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold-500" />
                )}
                <span className="hidden sm:inline">{isDark ? t('nav.themeDark') : t('nav.themeLight')}</span>
              </button>

              {/* Mobile Menu Button */}
              <button
                type="button"
                aria-label={t('nav.openMenu')}
                onClick={() => setSidebarOpen(true)}
                className="md:hidden p-2 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-gold-500/50 transition cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
            </div>
          </nav>
        </header>

        {/* Page Content */}
        <div ref={pageContentRef} className={maxWidthClass === 'none' ? '' : ''}>
          {children}
        </div>
      </div>

      {/* Footer */}
      <footer className="py-6 px-4 border-t border-[#eae7dc] dark:border-[#1e293b] text-xs text-slate-500 text-center">
        {t(footerKey)}
      </footer>

      {/* Slide-Over Mobile Sidebar */}
      <div
        onClick={() => setSidebarOpen(false)}
        className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
          sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <aside
        aria-hidden={!sidebarOpen}
        className={`fixed top-0 rtl:right-0 ltr:left-0 z-50 h-full w-80 max-w-[85vw] bg-white dark:bg-[#0c1427] rtl:border-l ltr:border-r border-slate-200 dark:border-slate-800 shadow-2xl transition-[transform,visibility] duration-300 ease-out flex flex-col justify-between ${
          sidebarOpen
            ? 'translate-x-0 sidebar-open visible pointer-events-auto'
            : `invisible pointer-events-none ${isRtl ? 'translate-x-full' : '-translate-x-full'}`
        }`}
      >
        <div>
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                {t('nav.sidebarTitle')}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {t('nav.sidebarSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label={t('nav.closeMenu')}
              title={t('nav.closeMenu')}
              className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-red-500 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav
            data-lenis-prevent
            className="p-3.5 sm:p-4 space-y-1.5 overflow-y-auto max-h-[calc(100vh-210px)] custom-scrollbar"
          >
            <Link
              to="/"
              className={`sidebar-link flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs transition ${
                currentPath === '/'
                  ? 'bg-gold-500/10 text-gold-600 dark:text-gold-400 font-bold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#131e3a] font-medium'
              }`}
            >
              <LayoutGrid className="w-4 h-4 shrink-0" />
              <span>{t('nav.homeLink')}</span>
            </Link>

            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`sidebar-link flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs transition ${
                    isActive
                      ? 'bg-gold-500/10 text-gold-600 dark:text-gold-400 font-bold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#131e3a] font-medium'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? '' : 'text-slate-400'}`} />
                  <span>{t(item.sidebarKey)}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div>
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-2">
              <Globe className="w-4 h-4 text-gold-500" />
              <span>{t('nav.selectLang')}</span>
            </span>
            <div className="flex items-center gap-1.5">
              {[
                { code: 'ar', label: 'عربي' },
                { code: 'en', label: 'EN' },
                { code: 'fr', label: 'FR' },
              ].map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLanguage(opt.code)}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border border-slate-200 dark:border-slate-800 transition cursor-pointer ${
                    lang === opt.code ? 'bg-gold-500/15 text-gold-500 font-extrabold' : ''
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 text-[11px] text-slate-500 text-center border-t border-slate-200 dark:border-slate-800">
            {t('nav.campusSubtitle')}
          </div>
        </div>
      </aside>

      {/* PWA Install Banner */}
      {showPwaBanner && (
        <div className="fixed bottom-4 inset-x-3.5 sm:inset-x-auto sm:left-6 sm:bottom-6 z-50 max-w-sm rounded-3xl border border-gold-500/40 bg-white/95 dark:bg-[#0c1427]/95 backdrop-blur-md p-4 shadow-2xl transition-all">
          <div className="flex items-center gap-3">
            <img
              src="./logo.png"
              alt={t('nav.clubName')}
              className="w-10 h-10 object-contain rounded-2xl bg-gold-500/10 p-1 shrink-0"
            />
            <div className="space-y-0.5 min-w-0 flex-1">
              <h4 className="font-bold text-xs text-slate-900 dark:text-white">{t('pwa.title')}</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{t('pwa.subtitle')}</p>
            </div>
            <button
              type="button"
              onClick={handleDismissPWA}
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleInstallPWA}
              className="flex-1 py-2.5 px-3 rounded-full bg-[#0d172a] dark:bg-gold-500 text-white dark:text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('pwa.install')}</span>
            </button>
            <button
              type="button"
              onClick={handleDismissPWA}
              className="py-2.5 px-4 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs cursor-pointer"
            >
              {t('pwa.later')}
            </button>
          </div>
        </div>
      )}

      <ScrollToTopButton />
    </div>
  );
}
