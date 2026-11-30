import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useLenis } from 'lenis/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUpLeft,
  BookOpen,
  Camera,
  Clock,
  Feather,
  FolderDown,
  GraduationCap,
  Image as ImageIcon,
  Images,
  Maximize2,
  MessageCircle,
  Users,
} from 'lucide-react';
import { fetchGet } from '../api/client';
import AIAssistant from '../components/AIAssistant';
import ImageLightbox from '../components/ImageLightbox';
import Layout from '../components/Layout';
import {
  BlurTextReveal,
  MagneticButton,
  SpotlightCard,
  prefersReducedMotion,
} from '../components/motion/ReactBits';
import { useLanguage } from '../context/LanguageContext';
import { isActivityHidden, isRecentActivity, parseActivityImages } from '../utils/activities';
import { sanitizeUrl } from '../utils/security';

gsap.registerPlugin(ScrollTrigger);

const SERVICE_CARDS = [
  {
    to: '/books',
    icon: BookOpen,
    titleKey: 'services.books.title',
    descKey: 'services.books.desc',
    linkKey: 'services.books.link',
  },
  {
    to: '/resources',
    icon: FolderDown,
    titleKey: 'services.resources.title',
    descKey: 'services.resources.desc',
    linkKey: 'services.resources.link',
  },
  {
    to: '/scholarship',
    icon: GraduationCap,
    titleKey: 'services.scholarship.title',
    descKey: 'services.scholarship.desc',
    linkKey: 'services.scholarship.link',
  },
  {
    to: '/faculty',
    icon: Users,
    titleKey: 'services.faculty.title',
    descKey: 'services.faculty.desc',
    linkKey: 'services.faculty.link',
  },
  {
    to: '/guidance',
    icon: MessageCircle,
    titleKey: 'services.guidance.title',
    descKey: 'services.guidance.desc',
    linkKey: 'services.guidance.link',
  },
  {
    to: '/archive',
    icon: Camera,
    titleKey: 'services.archive.title',
    descKey: 'services.archive.desc',
    linkKey: 'services.archive.link',
  },
];

export default function HomePage() {
  const { t, lang } = useLanguage();
  const lenis = useLenis();
  const pageScopeRef = useRef(null);

  const [homeData, setHomeData] = useState(() => {
    try {
      const cached = localStorage.getItem('nadi_home_cache');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => {
    try {
      return !localStorage.getItem('nadi_home_cache');
    } catch {
      return true;
    }
  });
  const [failedImages, setFailedImages] = useState({});
  const [lightbox, setLightbox] = useState({
    isOpen: false,
    images: [],
    index: 0,
    caption: '',
  });

  useEffect(() => {
    let active = true;
    const startTime = Date.now();

    async function load() {
      try {
        const freshData = await fetchGet({ req: 'home' });
        const elapsed = Date.now() - startTime;
        if (elapsed < 250) {
          await new Promise((r) => setTimeout(r, 250 - elapsed));
        }
        if (!active || !freshData) return;
        setHomeData(freshData);
        try {
          localStorage.setItem('nadi_home_cache', JSON.stringify(freshData));
        } catch {}
      } catch {
        // Keep cached data if available
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const announcement = homeData?.announcement;
  const showAnnouncement =
    !announcement ||
    (announcement.active !== false && String(announcement.active).toLowerCase() !== 'false');

  const safeAnnouncementRoute =
    sanitizeUrl(announcement?.btnLink || 'scholarship.html', { allowInternal: true }) || '/scholarship';
  const isExternalAnnLink = /^https?:\/\//i.test(safeAnnouncementRoute);

  const featuredActivities = Array.isArray(homeData?.activities)
    ? homeData.activities
        .filter((act) => {
          const isFeatured =
            String(act['عرض في الرئيسية'] || act['عرض في الرئسية'] || act.featured || '').trim() ===
            'نعم';
          const hidden = isActivityHidden(act);
          const hasTitle =
            String(act['العنوان'] || act['عنوان النشاط'] || act.title || '').trim() !== '';
          return isFeatured && !hidden && hasTitle;
        })
        .slice(0, 3)
    : [];

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;

      gsap.to('.js-hero-orbit', {
        rotation: 360,
        duration: 95,
        repeat: -1,
        ease: 'none',
        transformOrigin: 'center center',
      });

      gsap.fromTo(
        '.js-hero-item',
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );

      gsap.fromTo(
        '.js-service-card',
        { opacity: 0, y: 26, scale: 0.98 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.js-services-grid',
            start: 'top 86%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '.js-quote-box',
        { opacity: 0, y: 22, scale: 0.97 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.75,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.js-quote-box',
            start: 'top 88%',
            once: true,
          },
        }
      );
    },
    { scope: pageScopeRef }
  );

  useGSAP(
    () => {
      if (prefersReducedMotion() || loading || featuredActivities.length === 0) return;
      ScrollTrigger.refresh();
      gsap.fromTo(
        '.js-activity-card',
        { opacity: 0, y: 24, scale: 0.98 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.65,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '#activitiesSection',
            start: 'top 86%',
            once: true,
          },
        }
      );
    },
    { scope: pageScopeRef, dependencies: [loading, featuredActivities.length] }
  );

  function handleScrollToActivities() {
    if (lenis) {
      lenis.scrollTo('#activitiesSection', { offset: -96, duration: 1.05 });
    } else {
      document.getElementById('activitiesSection')?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <Layout footerKey="footer.tagline">
      <div ref={pageScopeRef}>
        {/* HERO SECTION */}
        <section className="relative max-w-6xl mx-auto px-4 pt-4 sm:pt-8 pb-12 sm:pb-16 text-center overflow-hidden">
          <div className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center opacity-30 dark:opacity-15 -z-10">
            <svg className="js-hero-orbit w-[720px] h-[720px] max-w-none text-slate-400 dark:text-slate-600" viewBox="0 0 800 800" fill="none">
              <circle cx="400" cy="400" r="160" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
              <circle cx="400" cy="400" r="270" stroke="currentColor" strokeWidth="1" />
              <circle cx="400" cy="400" r="380" stroke="currentColor" strokeWidth="1" strokeDasharray="6 6" />
            </svg>
          </div>

          {/* Announcement Pill */}
          {showAnnouncement && (
            <div className="js-hero-item max-w-2xl mx-auto mb-6 sm:mb-8 transition-all">
            <div className="rounded-full border border-gold-500/30 bg-amber-500/10 dark:bg-gradient-to-r dark:from-[#13203f]/90 dark:to-[#0c1529]/90 dark:border-blue-500/30 px-4 py-2 sm:px-5 sm:py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm shadow-sm shadow-amber-500/10 backdrop-blur-sm">
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-extrabold bg-gold-500 text-slate-950 shadow-sm shadow-amber-500/10">
                  {t('announcement.badge')}
                </span>
                <p className="text-slate-800 dark:text-slate-200 font-medium text-xs sm:text-sm truncate">
                  {announcement?.text ? (
                    <>
                      <strong className="text-gold-600 dark:text-gold-400">
                        {t('announcement.importantPrefix')}{' '}
                      </strong>
                      {announcement.text}
                    </>
                  ) : (
                    t('announcement.defaultText')
                  )}
                </p>
              </div>

              {isExternalAnnLink ? (
                <a
                  href={safeAnnouncementRoute}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 px-4 py-1.5 rounded-full bg-[#0d172a] dark:bg-white text-white dark:text-[#0d172a] hover:opacity-90 font-bold text-xs transition flex items-center gap-1.5 shadow-sm"
                >
                  <span>{announcement?.btnText || t('announcement.btn')}</span>
                  <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180 transition-transform" />
                </a>
              ) : (
                <Link
                  to={safeAnnouncementRoute}
                  className="shrink-0 px-4 py-1.5 rounded-full bg-[#0d172a] dark:bg-white text-white dark:text-[#0d172a] hover:opacity-90 font-bold text-xs transition flex items-center gap-1.5 shadow-sm"
                >
                  <span>{announcement?.btnText || t('announcement.btn')}</span>
                  <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180 transition-transform" />
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Headline & CTA */}
        <div className="text-center mx-auto flex flex-col items-center justify-center max-w-4xl px-4 space-y-4 sm:space-y-6">
          <p className="js-hero-item text-xs sm:text-sm font-bold text-gold-500 tracking-wider inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/20 shadow-sm shadow-amber-500/10">
            {t('hero.tagline')}
          </p>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-[#0d172a] dark:text-white leading-[1.25] tracking-tight">
            <BlurTextReveal text={t('hero.titleLine1')} delay={0.05} stagger={0.045} />
            <br className="hidden sm:inline" />{' '}
            <BlurTextReveal text={t('hero.titleLine2')} delay={0.22} stagger={0.045} />{' '}
            <BlurTextReveal
              text={t('hero.titleHighlight')}
              className="text-gold-500"
              delay={0.34}
              stagger={0.05}
            />
          </h1>

          <p className="js-hero-item text-xs sm:text-sm md:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
            {t('hero.description')}
          </p>

          <div className="js-hero-item flex items-center justify-center mt-5">
            <MagneticButton strength={0.22}>
              <button
                type="button"
                onClick={handleScrollToActivities}
                className="group px-6 py-3 rounded-full border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-[#0a0f1d] hover:border-gold-500/60 dark:hover:border-gold-500/60 shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)] hover:shadow-md backdrop-blur-md transition-all duration-300 flex items-center gap-2.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 hover:text-gold-600 dark:hover:text-gold-400 active:scale-95 cursor-pointer"
              >
                <span>{t('hero.activitiesBtn')}</span>
                <span className="w-6 h-6 rounded-full bg-gold-500/10 text-gold-500 flex items-center justify-center group-hover:translate-y-0.5 transition-transform shadow-sm shadow-amber-500/10">
                  <ArrowDown className="w-3.5 h-3.5" />
                </span>
              </button>
            </MagneticButton>
          </div>
        </div>
      </section>

      {/* SERVICES GRID */}
      <section className="max-w-6xl mx-auto px-4 my-8 sm:my-12">
        <div className="flex items-center justify-between mb-6 sm:mb-8">
          <div>
            <span className="text-xs font-bold text-gold-500 tracking-wider block mb-1">
              {t('services.subtitle')}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0d172a] dark:text-white">
              {t('services.title')}
            </h2>
          </div>
        </div>

        <div className="js-services-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 items-stretch">
          {SERVICE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.to} className="js-service-card h-full">
                <SpotlightCard className="rounded-3xl h-full">
                  <Link
                    to={card.to}
                    className="service-card group p-5 sm:p-6 rounded-3xl flex flex-col justify-between h-full"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-11 h-11 rounded-full bg-gold-500/10 border border-gold-500/20 shadow-sm shadow-amber-500/10 flex items-center justify-center text-gold-500 group-hover:scale-110 transition-transform">
                          <Icon className="w-5 h-5 text-gold-500" />
                        </div>
                        <span className="w-8 h-8 rounded-full border border-slate-200/70 dark:border-white/10 flex items-center justify-center text-slate-400 group-hover:text-gold-500 dark:group-hover:text-gold-400 group-hover:border-gold-500/40 transition-colors">
                          <ArrowUpLeft className="w-4 h-4 rtl:scale-x-100 ltr:-scale-x-100 transition-transform" />
                        </span>
                      </div>
                      <h3 className="font-extrabold text-base sm:text-lg text-[#0d172a] dark:text-white mb-2">
                        {t(card.titleKey)}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {t(card.descKey)}
                      </p>
                    </div>
                    <div className="mt-5 pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs font-bold text-gold-500 dark:text-gold-400 rtl:group-hover:translate-x-[-4px] ltr:group-hover:translate-x-[4px] transition-transform">
                      <span>{t(card.linkKey)}</span>
                      <ArrowUpLeft className="w-4 h-4 rtl:scale-x-100 ltr:-scale-x-100 transition-transform" />
                    </div>
                  </Link>
                </SpotlightCard>
              </div>
            );
          })}
        </div>
      </section>

      {/* QUOTE SECTION */}
      <section className="js-quote-box max-w-4xl mx-auto px-4 my-14 sm:my-20 text-center">
        <div className="relative p-7 sm:p-12 rounded-3xl border border-amber-900/10 dark:border-blue-500/20 bg-white/85 dark:bg-gradient-to-br dark:from-[#11203d] dark:via-[#0c1527] dark:to-[#070b16] backdrop-blur-md shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)]">
          <div className="flex justify-center mb-4">
            <span className="w-10 h-10 rounded-full bg-gold-500/10 border border-gold-500/20 shadow-sm shadow-amber-500/10 flex items-center justify-center text-gold-500">
              <Feather className="w-5 h-5" />
            </span>
          </div>
          <blockquote className="text-base sm:text-xl lg:text-2xl font-bold text-[#0d172a] dark:text-slate-100 leading-relaxed max-w-2xl mx-auto">
            {t('quote.text')}
          </blockquote>
          <p className="mt-4 text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
            {t('quote.author')}
          </p>
        </div>
      </section>

      {/* ACTIVITIES SECTION */}
      <main id="activitiesSection" className="max-w-6xl mx-auto px-4 my-10 sm:my-14 space-y-5 scroll-mt-24">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-gold-500 tracking-wider block mb-1">
              {t('activities.subtitle')}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0d172a] dark:text-white">
              {t('activities.title')}
            </h2>
          </div>
          <Link
            to="/archive"
            className="px-4 py-2 rounded-full border border-slate-200 dark:border-[#152033] bg-white dark:bg-[#0a0f1d] hover:border-gold-500 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition shadow-sm"
          >
            <span>{t('activities.archiveBtn')}</span>
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 min-h-[160px]">
          {loading ? (
            [0, 1, 2].map((skeletonIdx) => (
              <div
                key={skeletonIdx}
                className="bg-white/85 dark:bg-gradient-to-br dark:from-[#11203d] dark:via-[#0c1527] dark:to-[#070b16] backdrop-blur-md rounded-3xl p-4 shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)] border border-amber-900/10 dark:border-blue-500/20"
              >
                <div className="h-44 w-full rounded-2xl skeleton-shimmer mb-4" />
                <div className="h-5 w-24 rounded-full skeleton-shimmer mb-3" />
                <div className="h-6 w-3/4 rounded-full skeleton-shimmer mb-2" />
                <div className="h-4 w-full rounded-full skeleton-shimmer mb-1" />
                <div className="h-4 w-2/3 rounded-full skeleton-shimmer mb-4" />
                <div className="h-10 w-full rounded-full skeleton-shimmer" />
              </div>
            ))
          ) : featuredActivities.length === 0 ? (
            <div className="col-span-full py-12 text-center text-xs text-slate-400">
              {t('activities.empty')}
            </div>
          ) : (
            featuredActivities.map((act, idx) => {
              const title = act['العنوان'] || act['عنوان النشاط'] || act.title || 'فعالية جامعية';
              const date = act['التاريخ'] || act.date || '';
              const cat = act['التصنيف'] || act.category || 'نشاط جامعي';
              const desc =
                act['التفاصيل الكاملة'] || act['الوصف المختصر'] || act['الوصف'] || act.desc || '';
              const imgs = parseActivityImages(act['رابط الصورة'] || act.imageUrl);
              const coverImg = imgs[0] || '';
              const recent = isRecentActivity(date);
              const imgFailed = failedImages[idx];

              return (
                <div key={`${title}-${idx}`} className="js-activity-card h-full">
                  <SpotlightCard className="rounded-3xl h-full">
                    <article className="h-full rounded-3xl border border-amber-900/10 dark:border-blue-500/20 bg-white/85 dark:bg-gradient-to-br dark:from-[#11203d] dark:via-[#0c1527] dark:to-[#070b16] backdrop-blur-md overflow-hidden flex flex-col justify-between hover:border-gold-500/50 dark:hover:border-blue-500/40 hover:shadow-lg dark:hover:shadow-[0_12px_36px_rgba(0,0,0,0.5)] transition duration-200 shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)] group">
                    <div>
                      <div
                        onClick={() => {
                          if (imgs.length > 0) {
                            setLightbox({ isOpen: true, images: imgs, index: 0, caption: title });
                          }
                        }}
                        className={`h-48 relative flex items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-900 ${
                          imgs.length > 0 ? 'cursor-pointer' : ''
                        }`}
                      >
                        {coverImg && !imgFailed ? (
                          <img
                            src={coverImg}
                            alt={title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() => setFailedImages((prev) => ({ ...prev, [idx]: true }))}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                            <ImageIcon className="w-10 h-10 opacity-40" />
                          </div>
                        )}

                        {recent ? (
                          <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-emerald-600/90 backdrop-blur-sm text-white text-[11px] font-bold shadow-sm flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-ping" />
                            <span>{t('activities.recent')}</span>
                          </span>
                        ) : (
                          <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-[#0d172a] text-white text-[11px] font-bold shadow-sm">
                            {cat}
                          </span>
                        )}

                        {imgs.length > 1 && (
                          <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-sm text-white text-[10px] font-bold flex items-center gap-1 shadow-sm">
                            <Images className="w-3 h-3" />
                            <span>
                              {imgs.length} {t('activities.photos')}
                            </span>
                          </span>
                        )}

                        {imgs.length > 0 && (
                          <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition flex items-center justify-center pointer-events-none">
                            <span className="p-2 rounded-full bg-black/60 text-white backdrop-blur-sm shadow-md">
                              <Maximize2 className="w-4 h-4" />
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-5 space-y-2">
                        <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white line-clamp-1">
                          {title}
                        </h4>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">
                          {desc}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{date}</span>
                      </span>
                      <Link
                        to="/archive"
                        className="text-gold-500 font-bold hover:underline flex items-center gap-1"
                      >
                        <span>{t('activities.details')}</span>
                        <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180 transition-transform" />
                      </Link>
                    </div>
                  </article>
                  </SpotlightCard>
                </div>
              );
            })
          )}
        </div>
      </main>
      </div>

      <AIAssistant />

      <ImageLightbox
        isOpen={lightbox.isOpen}
        images={lightbox.images}
        currentIndex={lightbox.index}
        caption={lightbox.caption}
        onClose={() => setLightbox((prev) => ({ ...prev, isOpen: false }))}
        onNavigate={(dir) =>
          setLightbox((prev) => ({
            ...prev,
            index: (prev.index + dir + prev.images.length) % prev.images.length,
          }))
        }
      />
    </Layout>
  );
}
