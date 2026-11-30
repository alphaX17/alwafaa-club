import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  ExternalLink,
  FilePlus,
  FolderOpen,
  PlusCircle,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { fetchGet, postAction } from '../../api/client';
import AdminDeleteModal from '../../components/AdminDeleteModal';
import AdminLayout from '../../components/AdminLayout';
import { useToast } from '../../context/ToastContext';
import { useAdminGuard } from '../../utils/adminAuth';
import { sanitizeExternalUrl } from '../../utils/security';

const RESOURCES_CACHE_KEY = 'nadi_resources_cache';

const COLLEGE_OPTIONS = [
  { value: 'كلية الهندسة', label: 'كلية الهندسة', shortLabel: 'كلية الهندسة' },
  { value: 'كلية إدارة الأعمال', label: 'كلية إدارة الأعمال', shortLabel: 'إدارة الأعمال' },
  { value: 'كلية الفنون والعلوم', label: 'كلية الفنون والعلوم', shortLabel: 'الفنون والعلوم' },
  { value: 'كلية التربية واللغات', label: 'كلية التربية واللغات', shortLabel: 'التربية واللغات' },
  { value: 'كلية الصيدلة', label: 'كلية الصيدلة', shortLabel: 'كلية الصيدلة' },
  { value: 'عام لكافة الكليات', label: 'متطلب عام (General)', shortLabel: 'متطلب عام' },
];

const RESOURCE_TYPES = [
  'امتحان نصفي (Midterm)',
  'امتحان نهائي (Final)',
  'واجبات واختبارات (Assignments & Tests)',
  'كتاب رقمي (E-Book / PDF)',
  'ملخص شامل (Summary)',
  'سلايدات المقرر (Slides)',
];

const INITIAL_RESOURCE_FORM = {
  title: '',
  code: '',
  college: 'كلية الهندسة',
  type: 'امتحان نصفي (Midterm)',
  term: '',
  desc: '',
  link: '',
};

function isInvalidMeta(v) {
  if (!v) return true;
  const s = String(v).trim().toLowerCase();
  return s === '' || s === 'غير محدد' || s === 'لا يوجد' || s === 'null' || s === 'undefined' || s === '-';
}

function getTypeBadgeClass(typeStr = '') {
  const t = typeStr.toLowerCase();
  if (t.includes('كتاب') || t.includes('book')) {
    return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
  }
  if (t.includes('واجب') || t.includes('اختبار') || t.includes('assignment') || t.includes('test')) {
    return 'bg-purple-500/10 text-purple-600 dark:text-purple-400';
  }
  if (t.includes('نهائي') || t.includes('final')) {
    return 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
  }
  if (t.includes('نصفي') || t.includes('midterm')) {
    return 'bg-blue-500/10 text-blue-600 dark:text-blue-400';
  }
  return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
}

function readCachedResources() {
  try {
    const raw = localStorage.getItem(RESOURCES_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildResourceRecord(res) {
  return {
    'اسم المادة': res.title,
    'رمز المادة': res.code,
    الكلية: res.college,
    'نوع الملف': res.type,
    'نوع المورد': res.type,
    الفصل: res.term,
    'الفصل والسنة الدراسية': res.term,
    الوصف: res.desc,
    'رابط التحميل': res.link,
  };
}

export default function AdminResourcesPage() {
  const { isAuthenticated, adminName, token, handleUnauthorized } = useAdminGuard();
  const { showToast } = useToast();

  const [tab, setTab] = useState('add');
  const [resourcesList, setResourcesList] = useState(readCachedResources);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCollege, setFilterCollege] = useState('all');

  const [addForm, setAddForm] = useState(INITIAL_RESOURCE_FORM);
  const [addSubmitting, setAddSubmitting] = useState(false);

  const [editTarget, setEditTarget] = useState(null); // { index, origTitle, form }
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { index, title }

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let active = true;

    async function load() {
      try {
        const data = await fetchGet({ req: 'resources' });
        if (active && Array.isArray(data?.resources)) {
          setResourcesList(data.resources);
          try {
            localStorage.setItem(RESOURCES_CACHE_KEY, JSON.stringify(data.resources));
          } catch {}
        }
      } catch {}
    }

    load();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const filteredResources = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return resourcesList
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => {
        const title = (item['اسم المادة'] || item.name || item.title || '').toLowerCase();
        const code = (item['رمز المادة'] || item.code || '').toLowerCase();
        const col = (item['الكلية'] || item.college || '').trim();
        const type = (item['نوع الملف'] || item['نوع المورد'] || item.type || '').toLowerCase();
        const desc = (item['الوصف'] || item.desc || '').toLowerCase();

        const matchCol = filterCollege === 'all' || col === filterCollege;
        const matchQuery =
          !q || title.includes(q) || code.includes(q) || type.includes(q) || desc.includes(q);
        return matchCol && matchQuery;
      });
  }, [resourcesList, filterCollege, searchQuery]);

  if (!isAuthenticated) return null;

  async function refreshResources() {
    setLoading(true);
    try {
      const data = await fetchGet({ req: 'resources' });
      if (Array.isArray(data?.resources)) {
        setResourcesList(data.resources);
        try {
          localStorage.setItem(RESOURCES_CACHE_KEY, JSON.stringify(data.resources));
        } catch {}
      }
    } catch {} finally {
      setLoading(false);
    }
  }

  async function handleAddSubmit(e) {
    e.preventDefault();
    setAddSubmitting(true);

    const newRes = {
      title: addForm.title.trim(),
      code: addForm.code.trim().toUpperCase(),
      college: addForm.college,
      type: addForm.type,
      term: addForm.term.trim(),
      desc: addForm.desc.trim(),
      link: addForm.link.trim(),
    };

    const record = buildResourceRecord(newRes);
    const nextList = [...resourcesList, record];
    setResourcesList(nextList);
    try {
      localStorage.setItem(RESOURCES_CACHE_KEY, JSON.stringify(nextList));
    } catch {}

    setAddForm(INITIAL_RESOURCE_FORM);
    setTab('manage');

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'add_resource',
        ...newRes,
        ...record,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم نشر المورد في بنك الامتحانات بنجاح.', 'success');
    } catch {
      showToast('تعذر النشر السحابي، تم التحديث محلياً مؤقتاً.', 'error');
    } finally {
      setAddSubmitting(false);
    }
  }

  function openEdit(index) {
    const res = resourcesList[index];
    if (!res) return;
    const rawTerm = res['الفصل'] || res['الفصل والسنة الدراسية'] || res.term || '';
    const rawDesc = res['الوصف'] || res.desc || '';
    const title = res['اسم المادة'] || res.name || res.title || '';

    setEditTarget({
      index,
      origTitle: title,
      form: {
        title,
        code: res['رمز المادة'] || res.code || '',
        college: res['الكلية'] || res.college || 'كلية الهندسة',
        type: res['نوع الملف'] || res['نوع المورد'] || res.type || RESOURCE_TYPES[0],
        term: isInvalidMeta(rawTerm) ? '' : String(rawTerm).trim(),
        desc: isInvalidMeta(rawDesc) || rawDesc === rawTerm ? '' : String(rawDesc).trim(),
        link: res['رابط التحميل'] || res.link || '',
      },
    });
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    if (!editTarget) return;
    setEditSubmitting(true);

    const updatedRes = {
      title: editTarget.form.title.trim(),
      code: editTarget.form.code.trim().toUpperCase(),
      college: editTarget.form.college,
      type: editTarget.form.type,
      term: editTarget.form.term.trim(),
      desc: editTarget.form.desc.trim(),
      link: editTarget.form.link.trim(),
    };
    const record = buildResourceRecord(updatedRes);
    const nextList = resourcesList.map((row, idx) => (idx === editTarget.index ? record : row));
    setResourcesList(nextList);
    try {
      localStorage.setItem(RESOURCES_CACHE_KEY, JSON.stringify(nextList));
    } catch {}

    const origTitle = editTarget.origTitle;
    setEditTarget(null);

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'edit_resource',
        originalTitle: origTitle,
        ...updatedRes,
        ...record,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم حفظ تعديلات المورد بنجاح.', 'success');
    } catch {
      showToast('تعذر حفظ التعديلات على السيرفر.', 'error');
    } finally {
      setEditSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const { index, title } = deleteTarget;
    setDeleteTarget(null);

    const nextList = resourcesList.filter((_, idx) => idx !== index);
    setResourcesList(nextList);
    try {
      localStorage.setItem(RESOURCES_CACHE_KEY, JSON.stringify(nextList));
    } catch {}

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'delete_resource',
        title,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم حذف المورد نهائياً.', 'success');
    } catch {
      showToast('تعذر حذف المورد من السيرفر.', 'error');
    }
  }

  return (
    <AdminLayout
      title="إدارة بنك الموارد"
      subtitle={adminName ? `المشرف: ${adminName}` : 'الملخصات والكتب الرقمية والامتحانات'}
      footerLabel="إدارة بنك الموارد"
    >
      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 w-full max-w-md">
        <button
          type="button"
          onClick={() => setTab('add')}
          className={`px-3 py-2.5 sm:py-3 rounded-2xl text-xs font-bold transition shadow-sm flex items-center justify-center gap-2 border cursor-pointer ${
            tab === 'add'
              ? 'bg-clubNavy-light text-white dark:bg-gold-500 dark:text-slate-950 border-transparent ring-2 ring-gold-500/20'
              : 'bg-white dark:bg-clubNavy-cardDark border-slate-200 dark:border-clubNavy-borderDark text-slate-600 dark:text-slate-300 hover:border-gold-500'
          }`}
        >
          <FilePlus className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">إضافة مورد</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full font-mono bg-white/20 dark:bg-black/20 text-current">
            +جديد
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('manage');
            refreshResources();
          }}
          className={`px-3 py-2.5 sm:py-3 rounded-2xl text-xs font-bold transition shadow-sm flex items-center justify-center gap-2 border cursor-pointer ${
            tab === 'manage'
              ? 'bg-clubNavy-light text-white dark:bg-gold-500 dark:text-slate-950 border-transparent ring-2 ring-gold-500/20'
              : 'bg-white dark:bg-clubNavy-cardDark border-slate-200 dark:border-clubNavy-borderDark text-slate-600 dark:text-slate-300 hover:border-gold-500'
          }`}
        >
          <FolderOpen className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">سجل الموارد</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
              tab === 'manage'
                ? 'bg-white/20 dark:bg-black/20 text-current'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            {resourcesList.length}
          </span>
        </button>
      </div>

      {/* Add Form */}
      {tab === 'add' ? (
        <section className="p-5 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark shadow-sm space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <span className="text-xs font-bold text-gold-500">
              بنك الامتحانات والملخصات والكتب الأكاديمية
            </span>
            <h2 className="text-lg font-black text-slate-900 dark:text-white mt-1">
              رفع رابط ملخص، كتاب، واجب أو نموذج امتحان
            </h2>
          </div>

          <form onSubmit={handleAddSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">اسم المادة أو الكتاب والمقرر *</label>
                <input
                  type="text"
                  required
                  value={addForm.title}
                  onChange={(e) => setAddForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="مثال: تفاضل وتكامل 2 أو Calculus II"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  رمز أو كود المقرر (Course Code) *
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={addForm.code}
                  onChange={(e) => setAddForm((p) => ({ ...p, code: e.target.value }))}
                  placeholder="مثال: MATH 210 أو PHY 200"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 text-left font-mono uppercase"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">الكلية التابع لها المقرر *</label>
                <select
                  required
                  value={addForm.college}
                  onChange={(e) => setAddForm((p) => ({ ...p, college: e.target.value }))}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                >
                  {COLLEGE_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">نوع المورد الأكاديمي *</label>
                <select
                  required
                  value={addForm.type}
                  onChange={(e) => setAddForm((p) => ({ ...p, type: e.target.value }))}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                >
                  {RESOURCE_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  الفصل والسنة الدراسية (اختياري)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={addForm.term}
                  onChange={(e) => setAddForm((p) => ({ ...p, term: e.target.value }))}
                  placeholder="مثال: Fall 2025-2026"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                الوصف أو الملاحظات الإضافية (اختياري)
              </label>
              <input
                type="text"
                value={addForm.desc}
                onChange={(e) => setAddForm((p) => ({ ...p, desc: e.target.value }))}
                placeholder="مثال: يشمل حل نماذج امتحانات سابقة وشرح القوانين الأساسية..."
                className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                رابط التحميل المباشر أو Google Drive *
              </label>
              <input
                type="url"
                required
                dir="ltr"
                value={addForm.link}
                onChange={(e) => setAddForm((p) => ({ ...p, link: e.target.value }))}
                placeholder="https://drive.google.com/..."
                className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 text-left font-mono"
              />
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="submit"
                disabled={addSubmitting}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-clubNavy-light dark:bg-gold-500 text-white dark:text-slate-950 font-bold text-xs flex items-center justify-center gap-2 hover:opacity-95 transition shadow-md cursor-pointer disabled:opacity-60"
              >
                {addSubmitting ? (
                  <span>جاري النشر...</span>
                ) : (
                  <>
                    <PlusCircle className="w-4 h-4" />
                    <span>نشر المورد في بنك الامتحانات فوراً</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      ) : (
        /* Manage List */
        <section className="p-5 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                الملخصات والامتحانات والكتب المنشورة
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">البيانات الحية المأخوذة من ورقة «الموارد»</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث باسم المادة، الكود، أو نوع المورد..."
                  className="w-full text-xs p-2.5 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
                <Search className="w-4 h-4 text-slate-400 absolute top-3 right-2.5 pointer-events-none" />
              </div>
              <button
                type="button"
                onClick={refreshResources}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-gold-500 text-xs font-bold transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>تحديث</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-2">
            <button
              type="button"
              onClick={() => setFilterCollege('all')}
              className={`shrink-0 px-3 py-1 rounded-lg text-xs transition cursor-pointer ${
                filterCollege === 'all'
                  ? 'font-bold bg-clubNavy-light dark:bg-gold-500 text-white dark:text-slate-950'
                  : 'font-medium bg-slate-100 dark:bg-[#131e3a] text-slate-700 dark:text-slate-300 hover:border-gold-500/50 border border-transparent'
              }`}
            >
              الكل
            </button>
            {COLLEGE_OPTIONS.map((c) => {
              const isActive = filterCollege === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setFilterCollege(c.value)}
                  className={`shrink-0 px-3 py-1 rounded-lg text-xs transition cursor-pointer ${
                    isActive
                      ? 'font-bold bg-clubNavy-light dark:bg-gold-500 text-white dark:text-slate-950'
                      : 'font-medium bg-slate-100 dark:bg-[#131e3a] text-slate-700 dark:text-slate-300 hover:border-gold-500/50 border border-transparent'
                  }`}
                >
                  {c.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="space-y-3 min-h-[140px]">
            {filteredResources.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                {loading ? 'جاري تحميل بنك الموارد...' : 'لا يوجد مورد مطابق لخيارات البحث.'}
              </div>
            ) : (
              filteredResources.map(({ item, index }) => {
                const title = item['اسم المادة'] || item.name || item.title || 'مقرر بدون اسم';
                const code = item['رمز المادة'] || item.code || '';
                const col = item['الكلية'] || item.college || 'عام';
                const rawType = item['نوع الملف'] || item['نوع المورد'] || item.type || 'ملف دراسي';
                const rawTerm = item['الفصل'] || item['الفصل والسنة الدراسية'] || item.term || '';
                const term = isInvalidMeta(rawTerm) ? '' : String(rawTerm).trim();
                const rawDesc = item['الوصف'] || item.desc || '';
                const desc =
                  isInvalidMeta(rawDesc) || rawDesc === rawTerm ? '' : String(rawDesc).trim();
                const safeLink = sanitizeExternalUrl(item['رابط التحميل'] || item.link || '');

                return (
                  <div
                    key={`${index}-${title}`}
                    className="p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-clubNavy-borderDark bg-slate-50/50 dark:bg-[#0c1427] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 hover:border-gold-500/40 transition"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getTypeBadgeClass(rawType)}`}>
                          {rawType}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400">
                          {col}
                        </span>
                        {code && (
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                            dir="ltr"
                          >
                            {code}
                          </span>
                        )}
                        {term && (
                          <span
                            className="text-[11px] text-slate-500 dark:text-slate-400 font-mono bg-slate-200/60 dark:bg-slate-800/80 px-2 py-0.5 rounded"
                            dir="ltr"
                          >
                            {term}
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {title}
                      </h4>
                      {desc && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                          {desc}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2 self-end sm:self-auto shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openEdit(index)}
                        title="تعديل بيانات المورد"
                        className="p-2 rounded-xl bg-amber-500/10 hover:bg-gold-500 hover:text-slate-950 text-gold-600 dark:text-gold-400 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>تعديل</span>
                      </button>
                      {safeLink && (
                        <a
                          href={safeLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="فتح الرابط الخارجي"
                          className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1 transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>معاينة</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ index, title })}
                        title="حذف المورد"
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-600 text-rose-600 hover:text-white dark:text-rose-400 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* Edit Modal */}
      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditTarget(null);
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-xl p-5 sm:p-7 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-[#0c1427] shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-gold-500 font-bold text-sm">
                <Edit3 className="w-4 h-4" />
                <span>تعديل بيانات المورد الأكاديمي</span>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-red-500 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">اسم المادة أو المقرر *</label>
                  <input
                    type="text"
                    required
                    value={editTarget.form.title}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, title: e.target.value },
                      }))
                    }
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">رمز المقرر (Code) *</label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={editTarget.form.code}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, code: e.target.value },
                      }))
                    }
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 text-left font-mono uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">الكلية *</label>
                  <select
                    required
                    value={editTarget.form.college}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, college: e.target.value },
                      }))
                    }
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                  >
                    {COLLEGE_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">نوع المورد *</label>
                  <select
                    required
                    value={editTarget.form.type}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, type: e.target.value },
                      }))
                    }
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                  >
                    {RESOURCE_TYPES.map((rt) => (
                      <option key={rt} value={rt}>
                        {rt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">الفصل والسنة (اختياري)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editTarget.form.term}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, term: e.target.value },
                      }))
                    }
                    placeholder="مثال: Fall 2025-2026"
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">الوصف أو الملاحظات (اختياري)</label>
                <input
                  type="text"
                  value={editTarget.form.desc}
                  onChange={(e) =>
                    setEditTarget((p) => ({
                      ...p,
                      form: { ...p.form, desc: e.target.value },
                    }))
                  }
                  placeholder="مثال: يشمل حل نماذج امتحانات سابقة وشرح القوانين..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">رابط التحميل *</label>
                <input
                  type="url"
                  required
                  dir="ltr"
                  value={editTarget.form.link}
                  onChange={(e) =>
                    setEditTarget((p) => ({
                      ...p,
                      form: { ...p.form, link: e.target.value },
                    }))
                  }
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 text-left font-mono"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-clubNavy-light dark:bg-gold-500 text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-md hover:opacity-90 transition cursor-pointer disabled:opacity-60"
                >
                  {editSubmitting ? (
                    <span>جاري حفظ التعديل...</span>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>حفظ التعديلات</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminDeleteModal
        isOpen={Boolean(deleteTarget)}
        message={
          deleteTarget
            ? `هل أنت متأكد من حذف مورد (${deleteTarget.title}) نهائياً؟`
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AdminLayout>
  );
}
