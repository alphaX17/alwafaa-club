import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BookOpen,
  BookmarkCheck,
  BookX,
  Check,
  CheckCircle2,
  Gift,
  Search,
  X,
} from 'lucide-react';
import { fetchGet, postAction } from '../api/client';
import Layout from '../components/Layout';
import {
  BlurTextReveal,
  SpotlightCard,
  useCardStagger,
} from '../components/motion/ReactBits';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';

const AVAIL_BOOKS_CACHE_KEY = 'nadi_avail_books_cache';
const LEGACY_BOOKS_CACHE_KEY = 'nadi_books_cache';
const BOOKS_COOLDOWN_KEY = 'nadi_books_last_sub';
const COOLDOWN_MS = 30000;

const FACULTY_FILTERS = [
  { id: 'all', labelKey: 'resources.filterAll' },
  { id: 'engineering', labelKey: 'resources.facultyEngineering' },
  { id: 'business', labelKey: 'resources.facultyBusiness' },
  { id: 'arts_sciences', labelKey: 'resources.facultyScience' },
  { id: 'education', labelKey: 'resources.facultyEducation' },
  { id: 'pharmacy', labelKey: 'resources.facultyPharmacy' },
];

const DONATE_COLLEGE_OPTIONS = [
  { value: 'كلية الهندسة', labelKey: 'books.optEngineering' },
  { value: 'كلية إدارة الأعمال', labelKey: 'books.optBusiness' },
  { value: 'كلية الفنون والعلوم', labelKey: 'books.optScience' },
  { value: 'كلية التربية واللغات', labelKey: 'books.optEducation' },
  { value: 'كلية الصيدلة', labelKey: 'books.optPharmacy' },
  { value: 'عام لكافة الكليات', labelKey: 'books.optGeneral' },
];

const INITIAL_DONATE_FORM = {
  fullName: '',
  studentId: '',
  phone: '',
  bookTitle: '',
  courseName: '',
  courseCode: '',
  college: 'كلية الهندسة',
  bookDesc: '',
  honeypot: '',
};

const INITIAL_BORROW_FORM = {
  fullName: '',
  studentId: '',
  phone: '',
  honeypot: '',
};

function detectBookCategory(faculty = '', title = '', desc = '') {
  const combined = `${faculty} ${title} ${desc}`.toLowerCase();

  if (combined.includes('pharmacy') || combined.includes('صيدل') || combined.includes('phar')) {
    return 'pharmacy';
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
    combined.includes('marketing') ||
    combined.includes('تسويق') ||
    combined.includes('mis') ||
    combined.includes('management') ||
    combined.includes('إدارة')
  ) {
    return 'business';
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
    combined.includes('لغات')
  ) {
    return 'education';
  }
  if (
    combined.includes('engineer') ||
    combined.includes('هندس') ||
    combined.includes('mech') ||
    combined.includes('ميكانيك') ||
    combined.includes('civil') ||
    combined.includes('مدني') ||
    combined.includes('electric') ||
    combined.includes('كهرب') ||
    combined.includes('telecom') ||
    combined.includes('اتصال') ||
    combined.includes('survey') ||
    combined.includes('مساح') ||
    combined.includes('industr') ||
    combined.includes('صناع') ||
    combined.includes('statics') ||
    combined.includes('dynamics')
  ) {
    return 'engineering';
  }

  return 'arts_sciences';
}

function readCachedBooks() {
  try {
    const raw =
      localStorage.getItem(AVAIL_BOOKS_CACHE_KEY) || localStorage.getItem(LEGACY_BOOKS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export default function BooksPage() {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const location = useLocation();
  const scopeRef = useRef(null);

  const [activeTab, setActiveTab] = useState(() =>
    location.hash === '#donate' ? 'donate' : 'borrow'
  );
  const [books, setBooks] = useState(() => readCachedBooks() || []);
  const [loading, setLoading] = useState(() => !readCachedBooks());
  const [searchQuery, setSearchQuery] = useState('');
  const [facultyFilter, setFacultyFilter] = useState('all');

  const [borrowModalBook, setBorrowModalBook] = useState(null);
  const [borrowForm, setBorrowForm] = useState(INITIAL_BORROW_FORM);
  const [borrowSubmitting, setBorrowSubmitting] = useState(false);
  const [borrowSuccess, setBorrowSuccess] = useState(false);

  const [donateForm, setDonateForm] = useState(INITIAL_DONATE_FORM);
  const [donateSubmitting, setDonateSubmitting] = useState(false);
  const [donateSuccess, setDonateSuccess] = useState(false);

  const closeModalTimerRef = useRef(null);

  useEffect(() => {
    if (location.hash === '#donate') {
      setActiveTab('donate');
    } else if (location.hash === '#borrow') {
      setActiveTab('borrow');
    }
  }, [location.hash]);

  useEffect(() => {
    return () => {
      if (closeModalTimerRef.current) {
        clearTimeout(closeModalTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!borrowModalBook) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setBorrowModalBook(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [borrowModalBook]);

  useEffect(() => {
    let active = true;
    const startTime = Date.now();

    async function loadBooks() {
      try {
        const data = await fetchGet({ req: 'availableBooks' });
        const elapsed = Date.now() - startTime;
        if (elapsed < 250) {
          await new Promise((resolve) => setTimeout(resolve, 250 - elapsed));
        }

        if (!active) return;
        const list = data?.availableBooks || data?.books;
        if (Array.isArray(list)) {
          setBooks(list);
          try {
            const serialized = JSON.stringify(list);
            localStorage.setItem(AVAIL_BOOKS_CACHE_KEY, serialized);
            localStorage.setItem(LEGACY_BOOKS_CACHE_KEY, serialized);
          } catch {}
        }
      } catch {
        // Retain cached books if network fails
      } finally {
        if (active) setLoading(false);
      }
    }

    loadBooks();
    return () => {
      active = false;
    };
  }, []);

  const enrichedBooks = useMemo(() => {
    return books.map((book, idx) => {
      const rawTitle = book['عنوان الكتاب'] || '';
      const rawFaculty = book['الكلية'] || 'الجامعة اللبنانية الدولية';
      const rawDesc = book['الوصف والطبعة'] || 'النسخة المطبوعة المعتمدة';
      const rawCopies = String(book['عدد النسخ'] || '').trim();
      const copiesNum = parseInt(rawCopies, 10);
      const status = String(book['الحالة'] || '').trim();

      const isAvailable =
        !status.includes('معار') &&
        !status.includes('غير متوفر') &&
        (status.includes('متوفر') || status === '') &&
        (Number.isNaN(copiesNum) || copiesNum > 0);

      const displayCopies = Number.isNaN(copiesNum) ? 1 : copiesNum;
      const category = detectBookCategory(rawFaculty, rawTitle, rawDesc);
      const searchMetadata = `${rawTitle} ${rawFaculty} ${rawDesc} ${category}`.toLowerCase();

      return {
        idx,
        rawTitle,
        rawFaculty,
        rawDesc,
        rawCopies,
        displayCopies,
        isAvailable,
        category,
        searchMetadata,
      };
    });
  }, [books]);

  const filteredBooks = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return enrichedBooks.filter((item) => {
      const matchesFaculty = facultyFilter === 'all' || item.category === facultyFilter;
      const matchesQuery = !query || item.searchMetadata.includes(query);
      return matchesFaculty && matchesQuery;
    });
  }, [enrichedBooks, facultyFilter, searchQuery]);

  function checkBooksCooldown() {
    try {
      const lastSub = parseInt(localStorage.getItem(BOOKS_COOLDOWN_KEY) || '0', 10);
      const now = Date.now();
      if (now - lastSub < COOLDOWN_MS) {
        const remainingSec = Math.ceil((COOLDOWN_MS - (now - lastSub)) / 1000);
        showToast(t('books.cooldownToast', { seconds: remainingSec }), 'error');
        return false;
      }
    } catch {}
    return true;
  }

  function openBorrowModal(title) {
    if (closeModalTimerRef.current) {
      clearTimeout(closeModalTimerRef.current);
      closeModalTimerRef.current = null;
    }
    setBorrowForm(INITIAL_BORROW_FORM);
    setBorrowSuccess(false);
    setBorrowModalBook(title);
  }

  function closeBorrowModal() {
    if (closeModalTimerRef.current) {
      clearTimeout(closeModalTimerRef.current);
      closeModalTimerRef.current = null;
    }
    setBorrowModalBook(null);
  }

  async function handleBorrowSubmit(e) {
    e.preventDefault();
    if (!checkBooksCooldown()) return;

    if (borrowForm.honeypot.trim() !== '') {
      setBorrowSuccess(true);
      showToast(t('books.toastBorrowSuccess'), 'success');
      setBorrowForm(INITIAL_BORROW_FORM);
      closeModalTimerRef.current = setTimeout(() => setBorrowModalBook(null), 1500);
      return;
    }

    setBorrowSubmitting(true);
    try {
      const res = await postAction({
        formType: 'book_borrow',
        honeypot: borrowForm.honeypot,
        fullName: borrowForm.fullName.trim(),
        studentId: borrowForm.studentId.trim(),
        phone: borrowForm.phone.trim(),
        bookTitle: borrowModalBook || '',
      });

      if (res && res.status === 'error') {
        showToast(res.message || t('books.toastBorrowError'), 'error');
        return;
      }

      try {
        localStorage.setItem(BOOKS_COOLDOWN_KEY, String(Date.now()));
      } catch {}
      setBorrowSuccess(true);
      showToast(t('books.toastBorrowSuccess'), 'success');
      setBorrowForm(INITIAL_BORROW_FORM);
      closeModalTimerRef.current = setTimeout(() => setBorrowModalBook(null), 2000);
    } catch {
      showToast(t('books.toastBorrowError'), 'error');
    } finally {
      setBorrowSubmitting(false);
    }
  }

  async function handleDonateSubmit(e) {
    e.preventDefault();
    if (!checkBooksCooldown()) return;

    if (donateForm.honeypot.trim() !== '') {
      setDonateSuccess(true);
      showToast(t('books.toastDonateSuccess'), 'success');
      setDonateForm(INITIAL_DONATE_FORM);
      return;
    }

    setDonateSubmitting(true);
    const fullName = donateForm.fullName.trim();
    const studentId = donateForm.studentId.trim();
    const phone = donateForm.phone.trim();
    const bookTitle = donateForm.bookTitle.trim();
    const courseName = donateForm.courseName.trim();
    const courseCode = donateForm.courseCode.trim().toUpperCase();
    const college = donateForm.college;
    const bookDesc = donateForm.bookDesc.trim();

    const detailedBookInfo = `${bookTitle} (المقرر: ${courseName} - ${courseCode} | الكلية: ${college}${
      bookDesc ? ' | الطبعة: ' + bookDesc : ''
    })`;

    try {
      const res = await postAction({
        formType: 'book_donate',
        honeypot: donateForm.honeypot,
        fullName,
        studentId,
        phone,
        bookTitle: detailedBookInfo,
        rawTitle: bookTitle,
        courseName,
        courseCode,
        college,
        editionDesc: bookDesc,
      });

      if (res && res.status === 'error') {
        showToast(res.message || t('books.toastDonateError'), 'error');
        return;
      }

      try {
        localStorage.setItem(BOOKS_COOLDOWN_KEY, String(Date.now()));
      } catch {}
      setDonateSuccess(true);
      showToast(t('books.toastDonateSuccess'), 'success');
      setDonateForm(INITIAL_DONATE_FORM);
    } catch {
      showToast(t('books.toastDonateError'), 'error');
    } finally {
      setDonateSubmitting(false);
    }
  }

  useCardStagger(scopeRef, '.js-book-card', [loading, activeTab, facultyFilter]);

  return (
    <Layout footerKey="books.footer">
      <div ref={scopeRef}>
      {/* Top Tab Switcher (Borrow / Donate) */}
      <div className="flex justify-center mb-6 sm:mb-8 px-2 sm:px-0">
        <div className="inline-flex items-center p-1 sm:p-1.5 rounded-full border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-[#0b1222] backdrop-blur-md shadow-sm w-full max-w-sm sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveTab('borrow')}
            className={`flex-1 sm:flex-initial px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-full text-xs font-bold transition flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer select-none ${
              activeTab === 'borrow'
                ? 'bg-[#0d172a] text-white dark:bg-gold-500 dark:text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>{t('books.tabBorrow')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('donate')}
            className={`flex-1 sm:flex-initial px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-full text-xs font-bold transition flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer select-none ${
              activeTab === 'donate'
                ? 'bg-[#0d172a] text-white dark:bg-gold-500 dark:text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Gift className="w-4 h-4 shrink-0" />
            <span>{t('books.tabDonate')}</span>
          </button>
        </div>
      </div>

      {/* Section 1: Borrow Books */}
      {activeTab === 'borrow' && (
        <section className="space-y-6">
          <div className="p-6 sm:p-8 rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="space-y-1">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100">
                  <BlurTextReveal text={t('books.borrowTitle')} delay={0.04} stagger={0.04} />
                </h1>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t('books.borrowDesc')}
                </p>
              </div>
              <div className="relative w-full sm:w-80 shrink-0">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('books.searchPlaceholder')}
                  className="w-full text-xs p-3 rtl:pr-10 ltr:pl-10 rounded-full border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500"
                />
                <Search className="w-4 h-4 text-slate-400 absolute top-3.5 rtl:right-3.5 ltr:left-3.5 pointer-events-none" />
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pt-4 border-t border-slate-100 dark:border-slate-800 custom-scrollbar pb-1">
              {FACULTY_FILTERS.map((f) => {
                const isActive = facultyFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFacultyFilter(f.id)}
                    className={`shrink-0 px-4 py-1.5 rounded-full text-xs transition cursor-pointer ${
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 min-h-[220px]">
            {loading && books.length === 0 ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-[#0a0f1d] h-48 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="h-5 w-28 rounded-full skeleton-shimmer" />
                      <div className="h-3 w-20 rounded skeleton-shimmer" />
                    </div>
                    <div className="h-4 w-3/4 rounded skeleton-shimmer" />
                    <div className="h-3 w-full rounded skeleton-shimmer" />
                  </div>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="h-3 w-20 rounded skeleton-shimmer" />
                    <div className="h-8 w-24 rounded-full skeleton-shimmer" />
                  </div>
                </div>
              ))
            ) : books.length === 0 ? (
              <div className="col-span-full py-16 text-center text-xs text-slate-400">
                {t('books.emptyLib')}
              </div>
            ) : (
              filteredBooks.map((item) => (
                <SpotlightCard
                  key={`${item.idx}-${item.rawTitle}`}
                  className={`js-book-card rounded-3xl h-full ${item.isAvailable ? '' : 'opacity-70'}`}
                >
                  <div
                    className="h-full p-6 rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md flex flex-col justify-between hover:border-gold-500/50 dark:hover:border-blue-500/40 hover:shadow-lg dark:hover:shadow-[0_12px_36px_rgba(0,0,0,0.5)] transition duration-200 shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)]"
                  >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      {item.isAvailable ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 shadow-sm">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          <span>
                            {t('books.availableBadge')} ({item.displayCopies})
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                          <span>{t('books.borrowedBadge')}</span>
                        </span>
                      )}
                      <span className="text-xs text-slate-400 font-mono truncate">
                        {item.rawFaculty}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 line-clamp-1">
                      {item.rawTitle}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {item.rawDesc}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 font-mono">
                      {item.isAvailable
                        ? t('books.copiesAvailable', { copies: item.rawCopies || '1' })
                        : t('books.returnsSoon')}
                    </span>
                    {item.isAvailable ? (
                      <button
                        type="button"
                        onClick={() => openBorrowModal(item.rawTitle)}
                        className="px-5 py-2 rounded-full bg-gold-500 text-white text-xs font-bold hover:opacity-90 transition shadow-sm cursor-pointer"
                      >
                        {t('books.btnRequest')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="px-5 py-2 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 text-xs font-bold cursor-not-allowed"
                      >
                        {t('books.unavailableBtn')}
                      </button>
                    )}
                  </div>
                </div>
                </SpotlightCard>
              ))
            )}
          </div>

          {!loading && books.length > 0 && filteredBooks.length === 0 && (
            <div className="text-center py-16">
              <BookX className="w-12 h-12 mx-auto text-slate-400 mb-3 opacity-60" />
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                {t('books.noResultsTitle')}
              </h3>
              <p className="text-xs text-slate-400 mt-1">{t('books.noResultsDesc')}</p>
            </div>
          )}
        </section>
      )}

      {/* Section 2: Donate a Book */}
      {activeTab === 'donate' && (
        <section className="max-w-2xl mx-auto">
          <div className="p-5 sm:p-8 rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)] space-y-6">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2 text-gold-500 mb-1">
                <Gift className="w-4 h-4" />
                <span className="text-xs font-bold">{t('books.donateBadge')}</span>
              </div>
              <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100">
                {t('books.donateHeading')}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                {t('books.donateSubdesc')}
              </p>
            </div>

            <form onSubmit={handleDonateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                  {t('books.formFullName')}
                </label>
                <input
                  type="text"
                  required
                  value={donateForm.fullName}
                  onChange={(e) => setDonateForm((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder={t('books.phFullName')}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                    {t('books.formStudentId')}
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={donateForm.studentId}
                    onChange={(e) => setDonateForm((p) => ({ ...p, studentId: e.target.value }))}
                    placeholder={t('books.phStudentId')}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 text-left font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                    {t('books.formPhone')}
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={donateForm.phone}
                    onChange={(e) => setDonateForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder={t('books.phPhone')}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 text-left font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                  {t('books.formBookTitle')}
                </label>
                <input
                  type="text"
                  required
                  value={donateForm.bookTitle}
                  onChange={(e) => setDonateForm((p) => ({ ...p, bookTitle: e.target.value }))}
                  placeholder={t('books.phBookTitle')}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                    {t('books.formCourseName')}
                  </label>
                  <input
                    type="text"
                    required
                    value={donateForm.courseName}
                    onChange={(e) => setDonateForm((p) => ({ ...p, courseName: e.target.value }))}
                    placeholder={t('books.phCourseName')}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                    {t('books.formCourseCode')}
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={donateForm.courseCode}
                    onChange={(e) => setDonateForm((p) => ({ ...p, courseCode: e.target.value }))}
                    placeholder={t('books.phCourseCode')}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 text-left font-mono uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                    {t('books.formFaculty')}
                  </label>
                  <select
                    required
                    value={donateForm.college}
                    onChange={(e) => setDonateForm((p) => ({ ...p, college: e.target.value }))}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500"
                  >
                    {DONATE_COLLEGE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {t(opt.labelKey)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                    {t('books.formEdition')}
                  </label>
                  <input
                    type="text"
                    value={donateForm.bookDesc}
                    onChange={(e) => setDonateForm((p) => ({ ...p, bookDesc: e.target.value }))}
                    placeholder={t('books.phEdition')}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500"
                  />
                </div>
              </div>

              {/* Honeypot */}
              <div
                className="sr-only"
                aria-hidden="true"
                style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }}
              >
                <input
                  type="text"
                  name="website_url"
                  tabIndex={-1}
                  autoComplete="off"
                  value={donateForm.honeypot}
                  onChange={(e) => setDonateForm((p) => ({ ...p, honeypot: e.target.value }))}
                />
              </div>

              <button
                type="submit"
                disabled={donateSubmitting}
                className="w-full py-3.5 rounded-full bg-gold-500 text-white font-bold text-xs flex items-center justify-center gap-2 hover:opacity-95 transition shadow-md mt-6 cursor-pointer disabled:opacity-60"
              >
                {donateSubmitting ? (
                  <>
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>{t('books.submittingDonate')}</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{t('books.btnSubmitDonate')}</span>
                  </>
                )}
              </button>
            </form>

            {donateSuccess && (
              <div className="mt-4 p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>{t('books.msgDonateSuccess')}</span>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Borrow Confirmation Modal */}
      {borrowModalBook !== null && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeBorrowModal();
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            className="w-full max-w-md rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/95 dark:bg-[#0a0f1d] backdrop-blur-md p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto custom-scrollbar"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  {t('books.modalTitle')}
                </h3>
                <p className="text-xs text-gold-500 font-semibold mt-0.5">{borrowModalBook}</p>
              </div>
              <button
                type="button"
                onClick={closeBorrowModal}
                aria-label="إغلاق"
                className="p-1.5 rounded-full bg-slate-100 dark:bg-[#0b1222] text-slate-500 hover:text-red-500 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBorrowSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                  {t('books.formFullName')}
                </label>
                <input
                  type="text"
                  required
                  value={borrowForm.fullName}
                  onChange={(e) => setBorrowForm((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder={t('books.phFullName')}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                  {t('books.formStudentId')}
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={borrowForm.studentId}
                  onChange={(e) => setBorrowForm((p) => ({ ...p, studentId: e.target.value }))}
                  placeholder={t('books.phStudentId')}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 text-left font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                  {t('books.formPhone')}
                </label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={borrowForm.phone}
                  onChange={(e) => setBorrowForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder={t('books.phPhone')}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 text-left font-mono"
                />
              </div>

              {/* Honeypot */}
              <div
                className="sr-only"
                aria-hidden="true"
                style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }}
              >
                <input
                  type="text"
                  name="website_url"
                  tabIndex={-1}
                  autoComplete="off"
                  value={borrowForm.honeypot}
                  onChange={(e) => setBorrowForm((p) => ({ ...p, honeypot: e.target.value }))}
                />
              </div>

              <button
                type="submit"
                disabled={borrowSubmitting}
                className="w-full py-3.5 rounded-full bg-gold-500 text-white font-bold text-xs flex items-center justify-center gap-2 hover:opacity-95 transition shadow-md mt-2 cursor-pointer disabled:opacity-60"
              >
                {borrowSubmitting ? (
                  <>
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>{t('books.submittingBorrow')}</span>
                  </>
                ) : (
                  <>
                    <BookmarkCheck className="w-4 h-4" />
                    <span>{t('books.btnConfirmBorrow')}</span>
                  </>
                )}
              </button>
            </form>

            {borrowSuccess && (
              <div className="mt-4 p-3.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs">
                {t('books.msgBorrowSuccess')}
              </div>
            )}
          </div>
        </div>
      )}
      </div>
    </Layout>
  );
}
