import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  Calendar,
  CalendarX,
  Camera,
  Clock,
  Eye,
  Image as ImageIcon,
  Images,
  MapPin,
  Maximize2,
  Search,
  X,
} from 'lucide-react';
import { fetchGet } from '../api/client';
import ImageLightbox from '../components/ImageLightbox';
import Layout from '../components/Layout';
import {
  BlurTextReveal,
  SpotlightCard,
  prefersReducedMotion,
} from '../components/motion/ReactBits';
import { useLanguage } from '../context/LanguageContext';
import { isActivityHidden, isRecentActivity, parseActivityImages } from '../utils/activities';

const ARCHIVE_FILTERS = [
  { id: 'all', labelKey: 'resources.filterAll' },
  { id: 'workshop', labelKey: 'archive.filterWorkshop' },
  { id: 'scientific', labelKey: 'archive.filterScientific' },
  { id: 'service', labelKey: 'archive.filterService' },
  { id: 'honoring', labelKey: 'archive.filterHonoring' },
];

function classifyActivity(rawCat = '') {
  const lowerCat = String(rawCat).toLowerCase();
  if (lowerCat.includes('ورش') || lowerCat.includes('تدريب') || lowerCat.includes('workshop')) {
    return { catCode: 'workshop', badgeBg: 'bg-indigo-600' };
  }
  if (
    lowerCat.includes('تطوع') ||
    lowerCat.includes('خدم') ||
    lowerCat.includes('مبادر') ||
    lowerCat.includes('اجتماع') ||
    lowerCat.includes('service')
  ) {
    return { catCode: 'service', badgeBg: 'bg-emerald-600' };
  }
  if (
    lowerCat.includes('تكريم') ||
    lowerCat.includes('احتفال') ||
    lowerCat.includes('تخرج') ||
    lowerCat.includes('ثقاف') ||
    lowerCat.includes('ترفيه') ||
    lowerCat.includes('honor')
  ) {
    return { catCode: 'honoring', badgeBg: 'bg-amber-600' };
  }
  return { catCode: 'scientific', badgeBg: 'bg-clubNavy-light' };
}

export default function ArchivePage() {
  const { t } = useLanguage();
  const archiveScopeRef = useRef(null);

  const [activities, setActivities] = useState(() => {
    try {
      const cached = localStorage.getItem('nadi_archive_cache');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(() => {
    try {
      return !localStorage.getItem('nadi_archive_cache');
    } catch {
      return true;
    }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [currentCategory, setCurrentCategory] = useState('all');
  const [failedImages, setFailedImages] = useState({});

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [modalImageIdx, setModalImageIdx] = useState(0);
  const [modalMainImgError, setModalMainImgError] = useState(false);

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
        const data = await fetchGet({ req: 'activities' });
        const elapsed = Date.now() - startTime;
        if (elapsed < 250) {
          await new Promise((r) => setTimeout(r, 250 - elapsed));
        }
        if (active && data?.activities && Array.isArray(data.activities)) {
          setActivities(data.activities);
          try {
            localStorage.setItem('nadi_archive_cache', JSON.stringify(data.activities));
          } catch {}
        }
      } catch {
        // Keep cached data if network fails
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const visibleActivities = useMemo(() => {
    return (activities || [])
      .filter((act) => {
        const title = act['العنوان'] || act['عنوان النشاط'] || act.title || '';
        return String(title).trim() !== '' && !isActivityHidden(act);
      })
      .map((act) => {
        const title = act['العنوان'] || act['عنوان النشاط'] || act.title || 'فعالية بدون عنوان';
        const date = act['التاريخ'] || act.date || '';
        const location = act['المكان'] || act.location || '';
        const category = act['التصنيف'] || act.category || 'فعالية عامة';
        const desc =
          act['التفاصيل الكاملة'] || act['الوصف'] || act['الوصف المختصر'] || act.desc || '';
        const imgs = parseActivityImages(act['رابط الصورة'] || act.imageUrl);
        const { catCode, badgeBg } = classifyActivity(category);
        return { title, date, location, category, desc, imgs, catCode, badgeBg };
      });
  }, [activities]);

  const filteredActivities = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return visibleActivities.filter((item) => {
      const matchesCat = currentCategory === 'all' || item.catCode === currentCategory;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [visibleActivities, currentCategory, searchQuery]);

  useGSAP(
    () => {
      if (prefersReducedMotion() || loading || filteredActivities.length === 0) return;
      gsap.fromTo(
        '.js-archive-card',
        { opacity: 0, y: 20, scale: 0.98 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.5,
          stagger: 0.055,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );
    },
    { scope: archiveScopeRef, dependencies: [loading, currentCategory, filteredActivities.length] }
  );

  function openEventModal(eventObj) {
    setSelectedEvent(eventObj);
    setModalImageIdx(0);
    setModalMainImgError(false);
  }

  return (
    <Layout footerKey="archive.footer">
      <main
        ref={archiveScopeRef}
        className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8"
      >
        {/* Banner & Filter Controls */}
        <div className="p-6 sm:p-8 rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)] space-y-5">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border border-gold-500/30 bg-gold-500/10 text-gold-600 dark:text-gold-400 shadow-sm shadow-amber-500/10">
              <Camera className="w-3.5 h-3.5" />
              <span>{t('archive.badgePhoto')}</span>
            </span>
            <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 leading-tight">
              <BlurTextReveal text={t('archive.title')} delay={0.05} stagger={0.045} />
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('archive.desc')}
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-3.5 sm:gap-4 justify-between items-center pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="relative w-full md:w-80">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('archive.searchPlaceholder')}
                className="w-full text-base sm:text-xs p-3 rtl:pr-10 ltr:pl-10 rounded-full border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 transition"
              />
              <Search className="w-4 h-4 text-slate-400 absolute top-3.5 rtl:right-3.5 ltr:left-3.5" />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 custom-scrollbar">
              {ARCHIVE_FILTERS.map((f) => {
                const isActive = currentCategory === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCurrentCategory(f.id)}
                    className={`px-4 py-2 rounded-full text-xs transition shrink-0 cursor-pointer ${
                      isActive
                        ? 'font-bold bg-gold-500 text-white shadow-sm'
                        : 'font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-gold-500'
                    }`}
                  >
                    {t(f.labelKey)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Events Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 min-h-[250px]">
          {loading ? (
            [0, 1, 2].map((s) => (
              <div
                key={s}
                className="bg-white/85 dark:bg-[#0a0f1d] rounded-3xl p-4 border border-amber-900/10 dark:border-[#152033]"
              >
                <div className="h-44 w-full rounded-2xl skeleton-shimmer mb-4" />
                <div className="h-5 w-24 rounded-full skeleton-shimmer mb-3" />
                <div className="h-6 w-3/4 rounded-full skeleton-shimmer mb-2" />
                <div className="h-4 w-full rounded-full skeleton-shimmer mb-4" />
                <div className="h-10 w-full rounded-full skeleton-shimmer" />
              </div>
            ))
          ) : visibleActivities.length === 0 ? (
            <div className="col-span-full py-16 text-center text-sm text-slate-400">
              {t('archive.empty')}
            </div>
          ) : (
            filteredActivities.map((act, idx) => {
              const coverImg = act.imgs[0] || '';
              const recent = isRecentActivity(act.date);
              const imgFailed = failedImages[idx];

              return (
                <SpotlightCard key={`${act.title}-${idx}`} className="js-archive-card rounded-3xl h-full">
                  <article
                    className="h-full rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md overflow-hidden flex flex-col justify-between hover:border-gold-500/50 dark:hover:border-blue-500/40 hover:shadow-lg dark:hover:shadow-[0_12px_36px_rgba(0,0,0,0.5)] transition duration-200 shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)] group"
                  >
                  <div>
                    <div
                      onClick={() => {
                        if (act.imgs.length > 0) {
                          setLightbox({
                            isOpen: true,
                            images: act.imgs,
                            index: 0,
                            caption: act.title,
                          });
                        }
                      }}
                      className={`h-48 relative flex items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-900 ${
                        act.imgs.length > 0 ? 'cursor-pointer' : ''
                      }`}
                    >
                      {coverImg && !imgFailed ? (
                        <img
                          src={coverImg}
                          alt={act.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() => setFailedImages((prev) => ({ ...prev, [idx]: true }))}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                          <ImageIcon className="w-12 h-12 opacity-30" />
                        </div>
                      )}

                      {recent ? (
                        <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-emerald-600/90 backdrop-blur-sm text-white text-[11px] font-bold shadow-sm flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-ping" />
                          <span>{t('activities.recent')}</span>
                        </span>
                      ) : (
                        <span
                          className={`absolute top-3 right-3 px-3 py-1 rounded-full ${act.badgeBg} text-white text-[11px] font-bold shadow-sm`}
                        >
                          {act.category}
                        </span>
                      )}

                      {act.imgs.length > 1 && (
                        <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-sm text-white text-[10px] font-bold flex items-center gap-1 shadow-sm">
                          <Images className="w-3 h-3" />
                          <span>
                            {act.imgs.length} {t('activities.photos')}
                          </span>
                        </span>
                      )}

                      {act.imgs.length > 0 && (
                        <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition flex items-center justify-center pointer-events-none">
                          <span className="p-2 rounded-full bg-black/60 text-white backdrop-blur-sm shadow-md">
                            <Maximize2 className="w-4 h-4" />
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2 flex-wrap gap-1">
                        <span className="text-gold-600 dark:text-gold-400 font-bold flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{act.date}</span>
                        </span>
                        {act.location && (
                          <span className="flex items-center gap-1 text-slate-400">
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{act.location}</span>
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 mb-2 line-clamp-1">
                        {act.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-3">
                        {act.desc}
                      </p>
                    </div>
                  </div>

                  <div className="p-5 pt-0">
                    <button
                      type="button"
                      onClick={() => openEventModal(act)}
                      className="w-full py-2.5 rounded-full border border-slate-200 dark:border-[#152033] hover:border-gold-500 bg-slate-50 dark:bg-[#0b1222] text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-2 transition shadow-sm cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t('archive.btnDetails')}</span>
                    </button>
                  </div>
                </article>
                </SpotlightCard>
              );
            })
          )}
        </div>

        {/* No Results */}
        {!loading && visibleActivities.length > 0 && filteredActivities.length === 0 && (
          <div className="text-center py-16">
            <CalendarX className="w-12 h-12 mx-auto text-slate-400 mb-3 opacity-60" />
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
              {t('archive.noResults')}
            </h3>
            <p className="text-xs text-slate-400 mt-1">{t('archive.noResultsDesc')}</p>
          </div>
        )}
      </main>

      {/* Event Details Modal */}
      {selectedEvent && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedEvent(null);
          }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            className="w-full max-w-xl rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/95 dark:bg-[#0a0f1d] backdrop-blur-md p-6 sm:p-7 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto custom-scrollbar"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-gold-500/10 text-gold-600 dark:text-gold-400">
                {selectedEvent.category}
              </span>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label={t('archive.closeModal')}
                className="p-1.5 rounded-full bg-slate-100 dark:bg-[#0b1222] text-slate-500 hover:text-red-500 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div
                onClick={() => {
                  if (selectedEvent.imgs.length > 0) {
                    setLightbox({
                      isOpen: true,
                      images: selectedEvent.imgs,
                      index: modalImageIdx,
                      caption: selectedEvent.title,
                    });
                  }
                }}
                className="h-56 sm:h-72 bg-slate-900 rounded-2xl flex items-center justify-center text-slate-400 border border-slate-800 overflow-hidden relative cursor-pointer group"
              >
                {selectedEvent.imgs.length > 0 && !modalMainImgError ? (
                  <img
                    src={selectedEvent.imgs[modalImageIdx]}
                    alt={selectedEvent.title}
                    referrerPolicy="no-referrer"
                    onError={() => setModalMainImgError(true)}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-center">
                    <ImageIcon className="w-8 h-8 mx-auto opacity-40 mb-1" />
                    <span className="text-[11px]">{t('archive.noPhotos')}</span>
                  </div>
                )}

                {selectedEvent.imgs.length > 0 && (
                  <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition flex items-center justify-center pointer-events-none">
                    <span className="p-2 rounded-full bg-black/60 text-white backdrop-blur-sm shadow-md">
                      <Maximize2 className="w-4 h-4" />
                    </span>
                  </div>
                )}
              </div>

              {selectedEvent.imgs.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                  {selectedEvent.imgs.map((src, i) => (
                    <button
                      key={`${src}-${i}`}
                      type="button"
                      onClick={() => {
                        setModalImageIdx(i);
                        setModalMainImgError(false);
                      }}
                      className={`flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                        i === modalImageIdx
                          ? 'border-gold-500'
                          : 'border-slate-700 hover:border-gold-500'
                      }`}
                    >
                      <img
                        src={src}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100">
                {selectedEvent.title}
              </h3>

              <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
                <span className="text-gold-500 font-medium flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{selectedEvent.date}</span>
                </span>
                {selectedEvent.location && (
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{selectedEvent.location}</span>
                  </span>
                )}
              </div>

              <p className="pt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
                {selectedEvent.desc}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="px-5 py-2 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                {t('archive.closeModal')}
              </button>
            </div>
          </div>
        </div>
      )}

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
