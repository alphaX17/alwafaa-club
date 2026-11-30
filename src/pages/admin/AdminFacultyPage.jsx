import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Edit3,
  Mail,
  MapPin,
  PlusCircle,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { fetchGet, postAction } from '../../api/client';
import AdminDeleteModal from '../../components/AdminDeleteModal';
import AdminLayout from '../../components/AdminLayout';
import { useToast } from '../../context/ToastContext';
import { useAdminGuard } from '../../utils/adminAuth';
import { extractOfficeAndHours } from '../../utils/faculty';
import { sanitizeUrl } from '../../utils/security';

const FACULTY_CACHE_KEY = 'nadi_faculty_cache';

const COLLEGE_OPTIONS = [
  { value: 'كلية الهندسة', label: 'كلية الهندسة (Engineering)', shortLabel: 'كلية الهندسة' },
  { value: 'كلية إدارة الأعمال', label: 'كلية إدارة الأعمال (Business)', shortLabel: 'إدارة الأعمال' },
  { value: 'كلية الفنون والعلوم', label: 'كلية الفنون والعلوم (Arts & Sciences)', shortLabel: 'الفنون والعلوم' },
  { value: 'كلية التربية واللغات', label: 'كلية التربية واللغات (Education)', shortLabel: 'التربية واللغات' },
  { value: 'كلية الصيدلة', label: 'كلية الصيدلة (Pharmacy)', shortLabel: 'كلية الصيدلة' },
  { value: 'الإدارة وشؤون الطلاب', label: 'الإدارة وشؤون الطلاب', shortLabel: 'الإدارة والطلاب' },
];

const INITIAL_FACULTY_FORM = {
  name: '',
  college: 'كلية الهندسة',
  title: '',
  email: '',
  office: '',
  hours: '',
};

function readCachedFaculty() {
  try {
    const raw = localStorage.getItem(FACULTY_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildFacultyRecord(form) {
  return {
    'الاسم واللقب': form.name,
    الاسم: form.name,
    الكلية: form.college,
    'الكلية أو القسم': form.college,
    'الاختصاص أو الصفة': form.title,
    الصفة: form.title,
    'البريد الجامعي': form.email,
    'البريد الإلكتروني': form.email,
    المكتب: form.office,
    'مكان المكتب': form.office,
    'الساعات المكتبية': form.hours,
  };
}

export default function AdminFacultyPage() {
  const { isAuthenticated, adminName, token, handleUnauthorized } = useAdminGuard();
  const { showToast } = useToast();

  const [tab, setTab] = useState('add');
  const [facultyList, setFacultyList] = useState(readCachedFaculty);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCollege, setFilterCollege] = useState('all');

  const [addForm, setAddForm] = useState(INITIAL_FACULTY_FORM);
  const [addSubmitting, setAddSubmitting] = useState(false);

  const [editTarget, setEditTarget] = useState(null); // { index, origName, origEmail, form }
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { index, name, email }

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let active = true;

    async function load() {
      try {
        const data = await fetchGet({ req: 'faculty' });
        if (active && Array.isArray(data?.faculty)) {
          setFacultyList(data.faculty);
          try {
            localStorage.setItem(FACULTY_CACHE_KEY, JSON.stringify(data.faculty));
          } catch {}
        }
      } catch {}
    }

    load();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const filteredFaculty = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return facultyList
      .map((fac, index) => ({ fac, index }))
      .filter(({ fac }) => {
        const name = (fac['الاسم واللقب'] || fac['الاسم'] || fac.name || '').toLowerCase();
        const col = (fac['الكلية'] || fac['الكلية أو القسم'] || fac.college || '').trim();
        const email = (fac['البريد الجامعي'] || fac['البريد الإلكتروني'] || fac.email || '').toLowerCase();
        const title = (fac['الاختصاص أو الصفة'] || fac['الصفة'] || fac.title || '').toLowerCase();

        const matchCol = filterCollege === 'all' || col === filterCollege;
        const matchQuery = !q || name.includes(q) || email.includes(q) || title.includes(q);
        return matchCol && matchQuery;
      });
  }, [facultyList, filterCollege, searchQuery]);

  if (!isAuthenticated) return null;

  async function refreshFaculty() {
    setLoading(true);
    try {
      const data = await fetchGet({ req: 'faculty' });
      if (Array.isArray(data?.faculty)) {
        setFacultyList(data.faculty);
        try {
          localStorage.setItem(FACULTY_CACHE_KEY, JSON.stringify(data.faculty));
        } catch {}
      }
    } catch {} finally {
      setLoading(false);
    }
  }

  async function handleAddSubmit(e) {
    e.preventDefault();
    setAddSubmitting(true);

    const newFac = {
      name: addForm.name.trim(),
      college: addForm.college,
      title: addForm.title.trim(),
      email: addForm.email.trim(),
      office: addForm.office.trim(),
      hours: addForm.hours.trim(),
    };

    const record = buildFacultyRecord(newFac);
    const nextList = [...facultyList, record];
    setFacultyList(nextList);
    try {
      localStorage.setItem(FACULTY_CACHE_KEY, JSON.stringify(nextList));
    } catch {}

    setAddForm(INITIAL_FACULTY_FORM);
    setTab('manage');

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'add_faculty',
        ...newFac,
        ...record,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم إدراج الأستاذ في الدليل بنجاح.', 'success');
    } catch {
      showToast('تعذر الاتصال بالسيرفر، تم التحديث محلياً مؤقتاً.', 'error');
    } finally {
      setAddSubmitting(false);
    }
  }

  function openEdit(index) {
    const fac = facultyList[index];
    if (!fac) return;
    const { office, hours } = extractOfficeAndHours(fac);
    const name = fac['الاسم واللقب'] || fac['الاسم'] || fac.name || '';
    const email = fac['البريد الجامعي'] || fac['البريد الإلكتروني'] || fac.email || '';
    setEditTarget({
      index,
      origName: name,
      origEmail: email,
      form: {
        name,
        college: fac['الكلية'] || fac['الكلية أو القسم'] || fac.college || 'كلية الهندسة',
        title: fac['الاختصاص أو الصفة'] || fac['الصفة'] || fac.title || '',
        email,
        office,
        hours,
      },
    });
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    if (!editTarget) return;
    setEditSubmitting(true);

    const updatedFac = {
      name: editTarget.form.name.trim(),
      college: editTarget.form.college,
      title: editTarget.form.title.trim(),
      email: editTarget.form.email.trim(),
      office: editTarget.form.office.trim(),
      hours: editTarget.form.hours.trim(),
    };
    const record = buildFacultyRecord(updatedFac);

    const nextList = facultyList.map((row, idx) => (idx === editTarget.index ? record : row));
    setFacultyList(nextList);
    try {
      localStorage.setItem(FACULTY_CACHE_KEY, JSON.stringify(nextList));
    } catch {}

    const { origName, origEmail } = editTarget;
    setEditTarget(null);

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'edit_faculty',
        originalName: origName,
        originalEmail: origEmail,
        ...updatedFac,
        ...record,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم حفظ التعديلات بنجاح.', 'success');
    } catch {
      showToast('تعذر حفظ التعديلات على السيرفر.', 'error');
    } finally {
      setEditSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const { index, name, email } = deleteTarget;
    setDeleteTarget(null);

    const nextList = facultyList.filter((_, idx) => idx !== index);
    setFacultyList(nextList);
    try {
      localStorage.setItem(FACULTY_CACHE_KEY, JSON.stringify(nextList));
    } catch {}

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'delete_faculty',
        name,
        email,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم حذف الأستاذ من الدليل.', 'success');
    } catch {
      showToast('تعذر الحذف من السيرفر.', 'error');
    }
  }

  return (
    <AdminLayout
      title="إدارة دليل الأساتذة"
      subtitle={adminName ? `المشرف: ${adminName}` : 'الهيئة التعليمية والساعات المكتبية'}
      footerLabel="إدارة دليل الأساتذة"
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
          <UserPlus className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">إضافة أستاذ</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full font-mono bg-white/20 dark:bg-black/20 text-current">
            +جديد
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('manage');
            refreshFaculty();
          }}
          className={`px-3 py-2.5 sm:py-3 rounded-2xl text-xs font-bold transition shadow-sm flex items-center justify-center gap-2 border cursor-pointer ${
            tab === 'manage'
              ? 'bg-clubNavy-light text-white dark:bg-gold-500 dark:text-slate-950 border-transparent ring-2 ring-gold-500/20'
              : 'bg-white dark:bg-clubNavy-cardDark border-slate-200 dark:border-clubNavy-borderDark text-slate-600 dark:text-slate-300 hover:border-gold-500'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">سجل الأساتذة</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
              tab === 'manage'
                ? 'bg-white/20 dark:bg-black/20 text-current'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            {facultyList.length}
          </span>
        </button>
      </div>

      {/* Add Form */}
      {tab === 'add' ? (
        <section className="p-5 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark shadow-sm space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <span className="text-xs font-bold text-gold-500">سجل الكادر التعليمي والإداري</span>
            <h2 className="text-lg font-black text-slate-900 dark:text-white mt-1">
              إضافة أستاذ أو مسؤول إداري جديد
            </h2>
          </div>

          <form onSubmit={handleAddSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">الاسم الكامل مع اللقب *</label>
                <input
                  type="text"
                  required
                  value={addForm.name}
                  onChange={(e) => setAddForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="مثال: د. حسن الموسوي"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">الكلية / القسم الأكاديمي *</label>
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">
                  الاختصاص أو المواد التي يُدرّسها *
                </label>
                <input
                  type="text"
                  required
                  value={addForm.title}
                  onChange={(e) => setAddForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="مثال: هندسة ميكانيكية أو رياضيات أو مدير مالي"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  البريد الإلكتروني الجامعي الرسمي *
                </label>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={addForm.email}
                  onChange={(e) => setAddForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="name@liu.edu.lb"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 text-left font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">المكتب أو القاعة (اختياري)</label>
                <input
                  type="text"
                  value={addForm.office}
                  onChange={(e) => setAddForm((p) => ({ ...p, office: e.target.value }))}
                  placeholder="مثال: Block A - Room 204"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  الساعات المكتبية المعتمدة (اختياري)
                </label>
                <input
                  type="text"
                  value={addForm.hours}
                  onChange={(e) => setAddForm((p) => ({ ...p, hours: e.target.value }))}
                  placeholder="مثال: الإثنين والأربعاء 10:00 - 12:00"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="submit"
                disabled={addSubmitting}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-clubNavy-light dark:bg-gold-500 text-white dark:text-slate-950 font-bold text-xs flex items-center justify-center gap-2 hover:opacity-95 transition shadow-md cursor-pointer disabled:opacity-60"
              >
                {addSubmitting ? (
                  <span>جاري الإدراج...</span>
                ) : (
                  <>
                    <PlusCircle className="w-4 h-4" />
                    <span>إدراج في دليل الأساتذة فوراً</span>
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
                الأساتذة والإداريون المسجلون
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">البيانات الحية المأخوذة من ورقة «الأساتذة»</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث بالاسم، الاختصاص، أو البريد..."
                  className="w-full text-xs p-2.5 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
                <Search className="w-4 h-4 text-slate-400 absolute top-3 right-2.5 pointer-events-none" />
              </div>
              <button
                type="button"
                onClick={refreshFaculty}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-gold-500 text-xs font-bold transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>تحديث</span>
              </button>
            </div>
          </div>

          {/* Filter pills */}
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
            {filteredFaculty.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                {loading
                  ? 'جاري تحميل قائمة الأساتذة...'
                  : 'لا يوجد أستاذ مطابق لخيارات البحث المحددة.'}
              </div>
            ) : (
              filteredFaculty.map(({ fac, index }) => {
                const name = fac['الاسم واللقب'] || fac['الاسم'] || fac.name || 'أستاذ';
                const col = fac['الكلية'] || fac['الكلية أو القسم'] || fac.college || 'عام';
                const title = fac['الاختصاص أو الصفة'] || fac['الصفة'] || fac.title || '';
                const email = String(fac['البريد الجامعي'] || fac['البريد الإلكتروني'] || fac.email || '').trim();
                const safeMailto = email
                  ? sanitizeUrl(`mailto:${email}`, { allowInternal: false, allowMailto: true })
                  : null;
                const { office, hours } = extractOfficeAndHours(fac);

                return (
                  <div
                    key={`${index}-${name}`}
                    className="p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-clubNavy-borderDark bg-slate-50/50 dark:bg-[#0c1427] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 hover:border-gold-500/40 transition"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400">
                          {col}
                        </span>
                        {title && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gold-500/10 text-gold-600 dark:text-gold-400">
                            {title}
                          </span>
                        )}
                        {office && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1 bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded">
                            <MapPin className="w-3 h-3 text-gold-500 shrink-0" />
                            <span>{office}</span>
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {name}
                      </h4>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
                        {safeMailto && (
                          <span>
                            البريد:{' '}
                            <a
                              href={safeMailto}
                              className="font-mono text-slate-700 dark:text-slate-200 hover:text-gold-500 underline"
                              dir="ltr"
                            >
                              {email}
                            </a>
                          </span>
                        )}
                        {hours && (
                          <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                            <Clock className="w-3 h-3 text-gold-500 shrink-0" />
                            <span>
                              الساعات المكتبية:{' '}
                              <strong className="text-slate-700 dark:text-slate-200 font-medium">
                                {hours}
                              </strong>
                            </span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 self-end sm:self-auto shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openEdit(index)}
                        title="تعديل بيانات الأستاذ"
                        className="p-2 rounded-xl bg-amber-500/10 hover:bg-gold-500 hover:text-slate-950 text-gold-600 dark:text-gold-400 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>تعديل</span>
                      </button>

                      {safeMailto && (
                        <a
                          href={safeMailto}
                          title="إرسال بريد إلكتروني"
                          className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1 transition"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>مراسلة</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ index, name, email })}
                        title="حذف الأستاذ من الدليل"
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
                <span>تعديل بيانات الأستاذ</span>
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
                  <label className="block text-xs font-bold mb-1">الاسم الكامل مع اللقب *</label>
                  <input
                    type="text"
                    required
                    value={editTarget.form.name}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, name: e.target.value },
                      }))
                    }
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">الكلية / القسم *</label>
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
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    الاختصاص أو المواد التي يُدرّسها *
                  </label>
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
                  <label className="block text-xs font-bold mb-1">البريد الإلكتروني الجامعي *</label>
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={editTarget.form.email}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, email: e.target.value },
                      }))
                    }
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 text-left font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">المكتب أو القاعة (اختياري)</label>
                  <input
                    type="text"
                    value={editTarget.form.office}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, office: e.target.value },
                      }))
                    }
                    placeholder="مثال: Block A - Room 204"
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    الساعات المكتبية المعتمدة (اختياري)
                  </label>
                  <input
                    type="text"
                    value={editTarget.form.hours}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, hours: e.target.value },
                      }))
                    }
                    placeholder="مثال: الإثنين 10:00 - 12:00"
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                  />
                </div>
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
            ? `هل أنت متأكد من حذف الأستاذ (${deleteTarget.name}) من الدليل نهائياً؟`
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AdminLayout>
  );
}
