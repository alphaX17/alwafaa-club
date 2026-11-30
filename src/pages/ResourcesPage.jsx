import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  DownloadCloud,
  File,
  FileQuestion,
  FileText,
  Presentation,
  Search,
} from 'lucide-react';
import { fetchGet } from '../api/client';
import Layout from '../components/Layout';
import {
  BlurTextReveal,
  SpotlightCard,
  useCardStagger,
} from '../components/motion/ReactBits';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { sanitizeExternalUrl } from '../utils/security';

const CATEGORY_FILTERS = [
  { id: 'all', labelKey: 'resources.filterAll' },
  { id: 'exam', labelKey: 'resources.filterExam' },
  { id: 'summary', labelKey: 'resources.filterSummary' },
  { id: 'book', labelKey: 'resources.filterBook' },
  { id: 'assignment', labelKey: 'resources.filterAssignment' },
];

const FACULTY_FILTERS = [
  { id: 'engineering', labelKey: 'resources.facultyEngineering' },
  { id: 'arts_sciences', labelKey: 'resources.facultyScience' },
  { id: 'business', labelKey: 'resources.facultyBusiness' },
  { id: 'pharmacy', labelKey: 'resources.facultyPharmacy' },
  { id: 'education', labelKey: 'resources.facultyEducation' },
];

const TERM_FILTERS = [
  { id: 'all', labelKey: 'resources.termAll' },
  { id: 'fall', labelKey: 'resources.termFall' },
  { id: 'spring', labelKey: 'resources.termSpring' },
  { id: 'summer', labelKey: 'resources.termSummer' },
];

function isInvalidMeta(val) {
  if (!val) return true;
  const s = String(val).trim().toLowerCase();
  return s === '' || s === 'غير محدد' || s === 'لا يوجد' || s === 'null' || s === 'undefined' || s === '-';
}

function detectFileTypeInfo(type = '', link = '', name = '', t) {
  const combined = `${type} ${link} ${name}`.toLowerCase();
  if (combined.includes('.doc') || combined.includes('.docx') || combined.includes('word')) {
    return {
      label: 'Word Doc',
      Icon: File,
      colorClass: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
    };
  }
  if (
    combined.includes('.ppt') ||
    combined.includes('.pptx') ||
    combined.includes('powerpoint') ||
    combined.includes('presentation') ||
    combined.includes('سلايد') ||
    combined.includes('slides')
  ) {
    return {
      label: 'Presentation',
      Icon: Presentation,
      colorClass: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
    };
  }
  if (combined.includes('كتاب') || combined.includes('book') || combined.includes('مرجع')) {
    return {
      label: t('resources.fileBook'),
      Icon: BookOpen,
      colorClass: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
    };
  }
  return {
    label: t('resources.filePdf'),
    Icon: FileText,
    colorClass: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
  };
}

function detectResourceMetadata(faculty = '', type = '', name = '', code = '') {
  const combined = `${faculty} ${type} ${name} ${code}`.toLowerCase();
  const categories = [];

  if (
    combined.includes('امتحان') ||
    combined.includes('دورة') ||
    combined.includes('exam') ||
    combined.includes('final') ||
    combined.includes('midterm') ||
    combined.includes('نصفي') ||
    combined.includes('نهائي')
  ) {
    categories.push('exam');
  }
  if (
    combined.includes('ملخص') ||
    combined.includes('سلايد') ||
    combined.includes('summary') ||
    combined.includes('شرح') ||
    combined.includes('نوطة') ||
    combined.includes('تلخيص') ||
    combined.includes('slides')
  ) {
    categories.push('summary');
  }
  if (
    combined.includes('كتاب') ||
    combined.includes('book') ||
    combined.includes('ebook') ||
    combined.includes('e-book')
  ) {
    categories.push('book');
  }
  if (
    combined.includes('واجب') ||
    combined.includes('اختبار') ||
    combined.includes('assignment') ||
    combined.includes('test') ||
    combined.includes('quiz')
  ) {
    categories.push('assignment');
  }

  if (combined.includes('pharmacy') || combined.includes('صيدل') || combined.includes('phar')) {
    categories.push('pharmacy');
  }
  if (
    combined.includes('business') ||
    combined.includes('أعمال') ||
    combined.includes('اعمال') ||
    combined.includes('account') ||
    combined.includes('محاسب') ||
    combined.includes('economic') ||
    combined.includes('اقتصاد') ||
    combined.includes('finance') ||
    combined.includes('مالي') ||
    combined.includes('tourism') ||
    combined.includes('hotel') ||
    combined.includes('marketing') ||
    combined.includes('تسويق') ||
    combined.includes('mis') ||
    combined.includes('mgmt') ||
    combined.includes('mktg')
  ) {
    categories.push('business');
  }
  if (
    combined.includes('education') ||
    combined.includes('تربي') ||
    combined.includes('tefl') ||
    combined.includes('translation') ||
    combined.includes('ترجم') ||
    combined.includes('english') ||
    combined.includes('إنجليز') ||
    combined.includes('انكليز') ||
    combined.includes('engl')
  ) {
    categories.push('education');
  }
  if (
    combined.includes('engineer') ||
    combined.includes('هندس') ||
    combined.includes('mech') ||
    combined.includes('ميكانيك') ||
    combined.includes('civil') ||
    combined.includes('survey') ||
    combined.includes('electric') ||
    combined.includes('كهرب') ||
    combined.includes('telecom') ||
    combined.includes('اتصال') ||
    combined.includes('industr') ||
    combined.includes('electron') ||
    combined.includes('ceng') ||
    combined.includes('eeng') ||
    combined.includes('meng')
  ) {
    categories.push('engineering');
  }
  if (
    combined.includes('art') ||
    combined.includes('science') ||
    combined.includes('فنون') ||
    combined.includes('علوم') ||
    combined.includes('computer science') ||
    combined.includes('cs') ||
    combined.includes('csci') ||
    combined.includes('حاسوب') ||
    combined.includes('it') ||
    combined.includes('graphic') ||
    combined.includes('جرافيك') ||
    combined.includes('advertising') ||
    combined.includes('إعلان') ||
    combined.includes('journalism') ||
    combined.includes('صحاف') ||
    combined.includes('radio') ||
    combined.includes('nutrition') ||
    combined.includes('تغذية') ||
    combined.includes('math') ||
    combined.includes('رياضيات') ||
    combined.includes('phys') ||
    combined.includes('فيزياء') ||
    combined.includes('chem') ||
    combined.includes('كيمياء') ||
    combined.includes('biol') ||
    combined.includes('بيولوجيا')
  ) {
    categories.push('arts_sciences');
  }

  let typeBadgeClass = 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
  const lowerType = String(type).toLowerCase();
  if (lowerType.includes('كتاب') || lowerType.includes('book')) {
    typeBadgeClass = 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
  } else if (
    lowerType.includes('واجب') ||
    lowerType.includes('اختبار') ||
    lowerType.includes('assignment') ||
    lowerType.includes('test')
  ) {
    typeBadgeClass = 'bg-purple-500/10 text-purple-600 dark:text-purple-400';
  } else if (lowerType.includes('نهائي') || lowerType.includes('final')) {
    typeBadgeClass = 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
  } else if (lowerType.includes('نصفي') || lowerType.includes('midterm')) {
    typeBadgeClass = 'bg-blue-500/10 text-blue-600 dark:text-blue-400';
  }

  return { categories, typeBadgeClass };
}

function localizeDisplayType(tStr, lang) {
  const s = String(tStr || '').toLowerCase();
  if (lang === 'en') {
    if (s.includes('كتاب') || s.includes('book') || s.includes('مرجع')) return 'E-Book / Reference';
    if (s.includes('نصفي') || s.includes('midterm')) return 'Midterm Exam';
    if (s.includes('نهائي') || s.includes('final')) return 'Final Exam';
    if (s.includes('ملخص') || s.includes('سلايد') || s.includes('summary') || s.includes('slide'))
      return 'Summary / Slides';
    if (
      s.includes('واجب') ||
      s.includes('اختبار') ||
      s.includes('تمارين') ||
      s.includes('assignment') ||
      s.includes('quiz')
    ) {
      return 'Assignment / Quiz';
    }
    return 'Study Material';
  }
  if (lang === 'fr') {
    if (s.includes('كتاب') || s.includes('book') || s.includes('مرجع')) return 'Livre / Référence';
    if (s.includes('نصفي') || s.includes('midterm')) return 'Examen Partiel';
    if (s.includes('نهائي') || s.includes('final')) return 'Examen Final';
    if (s.includes('ملخص') || s.includes('سلايد') || s.includes('summary') || s.includes('slide'))
      return 'Résumé / Diapos';
    if (
      s.includes('واجب') ||
      s.includes('اختبار') ||
      s.includes('تمارين') ||
      s.includes('assignment') ||
      s.includes('quiz')
    ) {
      return 'Devoir / Quiz';
    }
    return "Matériel d'étude";
  }
  return tStr;
}

export default function ResourcesPage() {
  const { lang, t } = useLanguage();
  const { showToast } = useToast();
  const scopeRef = useRef(null);

  const [resources, setResources] = useState(() => {
    try {
      const cached = localStorage.getItem('nadi_resources_cache');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(() => {
    try {
      return !localStorage.getItem('nadi_resources_cache');
    } catch {
      return true;
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [currentFilter, setCurrentFilter] = useState('all');
  const [currentTerm, setCurrentTerm] = useState('all');
  const [copiedIdx, setCopiedIdx] = useState(null);

  useEffect(() => {
    let active = true;
    const startTime = Date.now();

    async function load() {
      try {
        const data = await fetchGet({ req: 'resources' });
        const elapsed = Date.now() - startTime;
        if (elapsed < 250) {
          await new Promise((r) => setTimeout(r, 250 - elapsed));
        }
        if (active && data?.resources && Array.isArray(data.resources)) {
          setResources(data.resources);
          try {
            localStorage.setItem('nadi_resources_cache', JSON.stringify(data.resources));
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

  const preparedResources = useMemo(() => {
    return (resources || []).map((item) => {
      const name = String(item['اسم المادة'] || item.name || item.title || '').trim();
      const code = String(item['رمز المادة'] || item.code || '').trim();
      const faculty = String(item['الكلية'] || item.college || 'عام').trim();
      const rawType = String(item['نوع الملف'] || item['نوع المورد'] || item.type || 'ملف دراسي').trim();
      const rawLink = String(item['رابط التحميل'] || item.link || '').trim();
      const safeLink = sanitizeExternalUrl(rawLink);

      const rawTerm = item['الفصل'] || item['الفصل والسنة الدراسية'] || item.term || '';
      const term = isInvalidMeta(rawTerm) ? '' : String(rawTerm).trim();

      let desc = String(item['الوصف'] || '').trim();
      if (desc === term || isInvalidMeta(desc) || desc === name || desc === code) {
        desc = '';
      }

      const lowerTerm = term.toLowerCase();
      let termCode = 'other';
      if (lowerTerm.includes('fall') || lowerTerm.includes('خريف')) termCode = 'fall';
      else if (lowerTerm.includes('spring') || lowerTerm.includes('ربيع')) termCode = 'spring';
      else if (lowerTerm.includes('summer') || lowerTerm.includes('صيف')) termCode = 'summer';

      const meta = detectResourceMetadata(faculty, rawType, name, code);
      const searchString = `${name} ${code} ${faculty} ${rawType} ${term} ${desc}`.toLowerCase();

      return {
        name,
        code,
        faculty,
        rawType,
        safeLink,
        term,
        termCode,
        desc,
        meta,
        searchString,
      };
    });
  }, [resources]);

  const filteredResources = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return preparedResources.filter((item) => {
      const matchesFilter =
        currentFilter === 'all' || item.meta.categories.includes(currentFilter);
      const matchesTerm = currentTerm === 'all' || item.termCode === currentTerm;
      const matchesSearch = !q || item.searchString.includes(q);
      return matchesFilter && matchesTerm && matchesSearch;
    });
  }, [preparedResources, currentFilter, currentTerm, searchQuery]);

  useCardStagger(scopeRef, '.js-resource-card', [loading, currentFilter, currentTerm]);

  async function handleCopyLink(safeLink, idx) {
    if (!safeLink) {
      showToast(t('resources.linkUnavailable'), 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(safeLink);
      showToast(t('resources.linkCopied'), 'success');
      setCopiedIdx(idx);
      setTimeout(() => {
        setCopiedIdx((prev) => (prev === idx ? null : prev));
      }, 1800);
    } catch {
      showToast(t('resources.copyFailed'), 'error');
    }
  }

  return (
    <Layout footerKey="resources.footer">
      <main ref={scopeRef} className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Banner + Search + Filters */}
        <div className="p-6 sm:p-8 rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)] space-y-4">
          <div className="max-w-2xl space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border border-gold-500/30 bg-gold-500/10 text-gold-600 dark:text-gold-400 shadow-sm shadow-amber-500/10">
              <DownloadCloud className="w-3.5 h-3.5" />
              <span>{t('resources.badge')}</span>
            </span>
            <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
              <BlurTextReveal text={t('resources.title')} delay={0.04} stagger={0.04} />
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('resources.desc')}
            </p>
          </div>

          <div className="relative pt-1">
            <Search className="w-4 h-4 absolute rtl:right-3.5 ltr:left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('resources.searchPlaceholder')}
              className="w-full text-base sm:text-xs p-3 rtl:pr-10 ltr:pl-10 rounded-full border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 transition"
            />
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-1">
              <span className="text-[11px] font-bold text-slate-400 shrink-0 rtl:ml-1 ltr:mr-1">
                {t('resources.filterCategory')}
              </span>
              {CATEGORY_FILTERS.map((btn) => {
                const isActive = currentFilter === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setCurrentFilter(btn.id)}
                    className={`shrink-0 px-4 py-1.5 rounded-full text-xs transition cursor-pointer ${
                      isActive
                        ? 'font-bold bg-gold-500 text-white shadow-sm'
                        : 'font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-gold-500'
                    }`}
                  >
                    {t(btn.labelKey)}
                  </button>
                );
              })}

              <span className="w-px h-4 bg-slate-200 dark:bg-slate-700 shrink-0 mx-1" />

              {FACULTY_FILTERS.map((btn) => {
                const isActive = currentFilter === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setCurrentFilter(btn.id)}
                    className={`shrink-0 px-4 py-1.5 rounded-full text-xs transition cursor-pointer ${
                      isActive
                        ? 'font-bold bg-gold-500 text-white shadow-sm'
                        : 'font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-gold-500'
                    }`}
                  >
                    {t(btn.labelKey)}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-1 pt-0.5">
              <span className="text-[11px] font-bold text-slate-400 shrink-0 rtl:ml-1 ltr:mr-1">
                {t('resources.filterTerm')}
              </span>
              {TERM_FILTERS.map((btn) => {
                const isActive = currentTerm === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setCurrentTerm(btn.id)}
                    className={`shrink-0 px-3 py-1 rounded-full text-xs transition cursor-pointer ${
                      isActive
                        ? 'font-bold bg-[#0d172a] text-white dark:bg-slate-700 dark:text-gold-400'
                        : 'font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-gold-500'
                    }`}
                  >
                    {t(btn.labelKey)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Resources Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 items-start min-h-[200px]">
          {loading ? (
            [0, 1, 2, 3, 4, 5].map((s) => (
              <div
                key={s}
                className="rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-[#0a0f1d] p-5 space-y-3"
              >
                <div className="flex justify-between">
                  <div className="h-5 w-16 rounded-full skeleton-shimmer" />
                  <div className="h-5 w-20 rounded-full skeleton-shimmer" />
                </div>
                <div className="h-5 w-3/4 rounded-full skeleton-shimmer" />
                <div className="h-4 w-full rounded-full skeleton-shimmer" />
              </div>
            ))
          ) : preparedResources.length === 0 ? (
            <div className="col-span-full py-16 text-center text-xs text-slate-400">
              {t('resources.emptyDb')}
            </div>
          ) : (
            filteredResources.map((item, idx) => {
              const fileInfo = detectFileTypeInfo(item.rawType, item.safeLink || '', item.name, t);
              const FileIcon = fileInfo.Icon;
              const localizedType = localizeDisplayType(item.rawType, lang);
              const isCopied = copiedIdx === idx;

              return (
                <SpotlightCard
                  key={`${item.name}-${item.code}-${idx}`}
                  className="js-resource-card rounded-3xl h-full"
                >
                  <div className="h-full rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md p-5 flex flex-col justify-between hover:border-gold-500/50 dark:hover:border-blue-500/40 hover:shadow-lg dark:hover:shadow-[0_12px_36px_rgba(0,0,0,0.5)] transition duration-200 shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)]">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {item.code && (
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold text-[11px] font-mono">
                            {item.code}
                          </span>
                        )}
                        {item.term && (
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-slate-100 dark:bg-[#0b1222] border border-transparent dark:border-[#152033] text-slate-500 dark:text-slate-400"
                            dir="ltr"
                          >
                            {item.term}
                          </span>
                        )}
                      </div>
                      <span className={`px-3 py-0.5 rounded-full ${item.meta.typeBadgeClass} font-bold text-[10px]`}>
                        {localizedType}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 pt-0.5 leading-snug">
                      {item.name}
                    </h3>
                    {item.desc && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2 pt-0.5">
                        {item.desc}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-mono px-2.5 py-1 rounded-full border flex items-center gap-1.5 shrink-0 ${fileInfo.colorClass}`}
                    >
                      <FileIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{fileInfo.label}</span>
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(item.safeLink, idx)}
                        title={t('resources.tooltipCopy')}
                        className="p-2 rounded-full border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] hover:border-gold-500 text-slate-600 dark:text-slate-300 transition shadow-sm cursor-pointer flex items-center justify-center"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {item.safeLink ? (
                        <a
                          href={item.safeLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={t('resources.btnDownload')}
                          className="p-2 rounded-full bg-gold-500 hover:bg-gold-600 text-white transition shadow-sm cursor-pointer flex items-center justify-center"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => showToast(t('resources.linkUnavailable'), 'error')}
                          title={t('resources.linkUnavailable')}
                          className="p-2 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed flex items-center justify-center"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                </SpotlightCard>
              );
            })
          )}
        </div>

        {/* No Results */}
        {!loading && preparedResources.length > 0 && filteredResources.length === 0 && (
          <div className="text-center py-16">
            <FileQuestion className="w-12 h-12 mx-auto text-slate-400 mb-3 opacity-60" />
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
              {t('resources.noResultsTitle')}
            </h3>
            <p className="text-xs text-slate-400 mt-1">{t('resources.noResultsDesc')}</p>
          </div>
        )}
      </main>
    </Layout>
  );
}
