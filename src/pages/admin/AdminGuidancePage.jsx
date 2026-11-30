import { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  MessageSquarePlus,
  Network,
  Pencil,
  PlusCircle,
  RefreshCw,
  Save,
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

const SCHOLARSHIP_STATUS_KEY = 'club_scholarship_status';
const GUIDANCE_CACHE_KEY = 'nadi_guidance_cache';

const GUIDANCE_TYPES = ['مرشد أكاديمي للفرع', 'ممثل اختصاص', 'مجموعة واتساب رسمية'];

const INITIAL_FORM = {
  major: '',
  type: '',
  name: '',
  phone: '',
  link: '',
};

function normalizeScholarshipStatus(raw) {
  if (raw === null || typeof raw === 'undefined') return true;
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') return raw === 1 || raw > 0;
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase();
    if (
      ['open', 'opened', 'available', 'on', 'true', '1', 'enabled', 'مفتوح', 'متاح'].includes(
        clean
      )
    ) {
      return true;
    }
    if (
      ['closed', 'disabled', 'off', 'false', '0', 'مغلق', 'متوقف', 'غير متاح'].includes(clean)
    ) {
      return false;
    }
  }
  if (typeof raw === 'object') {
    const nested =
      raw.scholarshipStatus ??
      (raw.status !== 'success' && raw.status !== 'error' ? raw.status : undefined) ??
      raw.value ??
      raw.data ??
      raw.result;
    if (nested !== undefined) return normalizeScholarshipStatus(nested);
  }
  return true;
}

function readCachedScholarship() {
  try {
    const cached = localStorage.getItem(SCHOLARSHIP_STATUS_KEY);
    return cached !== null ? normalizeScholarshipStatus(cached) : true;
  } catch {
    return true;
  }
}

function readCachedGuidance() {
  try {
    const raw = localStorage.getItem(GUIDANCE_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function AdminGuidancePage() {
  const { isAuthenticated, adminName, token, handleUnauthorized } = useAdminGuard();
  const { showToast } = useToast();

  const [tab, setTab] = useState('add');
  const [scholarshipOpen, setScholarshipOpen] = useState(readCachedScholarship);
  const [scholarshipUpdating, setScholarshipUpdating] = useState(false);

  const [guidanceList, setGuidanceList] = useState(readCachedGuidance);
  const [loadingList, setLoadingList] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [addForm, setAddForm] = useState(INITIAL_FORM);
  const [addSubmitting, setAddSubmitting] = useState(false);

  const [editTarget, setEditTarget] = useState(null); // { index, oldName, form }
  const [deleteTarget, setDeleteTarget] = useState(null); // { index, name }

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let active = true;

    async function init() {
      try {
        const statusData = await fetchGet({ req: 'scholarship_status' });
        if (active && statusData !== undefined) {
          const isOpen = normalizeScholarshipStatus(statusData);
          setScholarshipOpen(isOpen);
          try {
            localStorage.setItem(SCHOLARSHIP_STATUS_KEY, isOpen ? 'open' : 'closed');
          } catch {}
        }
      } catch {}

      try {
        const gData = await fetchGet({ req: 'guidance' });
        if (active && Array.isArray(gData?.guidance)) {
          setGuidanceList(gData.guidance);
          try {
            localStorage.setItem(GUIDANCE_CACHE_KEY, JSON.stringify(gData.guidance));
          } catch {}
        }
      } catch {}
    }

    init();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const validList = useMemo(() => {
    return guidanceList
      .map((item, rawIndex) => ({ item, rawIndex }))
      .filter(({ item }) => {
        const major = (item['الكلية أو الاختصاص'] || item['التخصص'] || '').trim();
        const name = (item['الاسم أو الصفة'] || item['مسؤول التخصص'] || '').trim();
        const link = (item['رابط الواتساب'] || item['رابط المجموعة'] || '').trim();
        return major !== '' || name !== '' || link !== '';
      });
  }, [guidanceList]);

  const filteredList = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return validList;
    return validList.filter(({ item }) => {
      const major = (item['الكلية أو الاختصاص'] || item['التخصص'] || '').toLowerCase();
      const name = (item['الاسم أو الصفة'] || item['مسؤول التخصص'] || '').toLowerCase();
      const type = (item['النوع'] || '').toLowerCase();
      return major.includes(q) || name.includes(q) || type.includes(q);
    });
  }, [validList, searchQuery]);

  if (!isAuthenticated) return null;

  async function handleRefreshGuidance() {
    setLoadingList(true);
    try {
      const data = await fetchGet({ req: 'guidance' });
      if (Array.isArray(data?.guidance)) {
        setGuidanceList(data.guidance);
        try {
          localStorage.setItem(GUIDANCE_CACHE_KEY, JSON.stringify(data.guidance));
        } catch {}
      }
    } catch {} finally {
      setLoadingList(false);
    }
  }

  async function handleToggleScholarship() {
    const isOpen = !scholarshipOpen;
    const nextStatus = isOpen ? 'open' : 'closed';
    setScholarshipUpdating(true);
    setScholarshipOpen(isOpen);
    try {
      localStorage.setItem(SCHOLARSHIP_STATUS_KEY, nextStatus);
    } catch {}

    let saveSuccess = false;
    try {
      const resData = await postAction({
        adminToken: token,
        action: 'save_scholarship_status',
        status: nextStatus,
        value: isOpen ? 1 : 0,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      if (resData && (resData.status === 'success' || resData.scholarshipStatus === nextStatus)) {
        saveSuccess = true;
      }
    } catch {}

    if (!saveSuccess && token) {
      try {
        const fallbackData = await fetchGet({
          req: 'scholarship_status',
          status: nextStatus,
          adminToken: token,
        });
        if (
          fallbackData &&
          (fallbackData.status === 'success' || fallbackData.scholarshipStatus === nextStatus)
        ) {
          saveSuccess = true;
        }
      } catch {}
    }

    setScholarshipUpdating(false);
    if (saveSuccess) {
      showToast(
        isOpen
          ? 'تم فتح باب استقبال المنح بنجاح وحفظ الحالة سحابياً.'
          : 'تم إغلاق باب استقبال المنح بنجاح وحفظ الحالة سحابياً.',
        'success'
      );
    } else {
      showToast('حدث خطأ أثناء حفظ الحالة سحابياً، يرجى المحاولة مرة أخرى.', 'error');
      setScholarshipOpen(!isOpen);
    }
  }

  async function handleAddSubmit(e) {
    e.preventDefault();
    setAddSubmitting(true);

    const newGuid = {
      major: addForm.major.trim(),
      type: addForm.type,
      name: addForm.name.trim(),
      phone: addForm.phone.trim(),
      link: addForm.link.trim(),
    };

    const nextList = [
      ...guidanceList,
      {
        'الكلية أو الاختصاص': newGuid.major,
        النوع: newGuid.type,
        'الاسم أو الصفة': newGuid.name,
        'رقم الهاتف': newGuid.phone,
        'رابط الواتساب': newGuid.link,
      },
    ];
    setGuidanceList(nextList);
    try {
      localStorage.setItem(GUIDANCE_CACHE_KEY, JSON.stringify(nextList));
    } catch {}

    setAddForm(INITIAL_FORM);
    setTab('manage');

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'add_guidance',
        ...newGuid,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم إدراج السجل في دليل التوجيه بنجاح.', 'success');
    } catch {
      showToast('تعذر الحفظ السحابي، تم التحديث محلياً مؤقتاً.', 'error');
    } finally {
      setAddSubmitting(false);
    }
  }

  function openEdit(rawIndex) {
    const item = guidanceList[rawIndex];
    if (!item) return;
    setEditTarget({
      index: rawIndex,
      oldName: item['الاسم أو الصفة'] || item['مسؤول التخصص'] || '',
      form: {
        major: item['الكلية أو الاختصاص'] || item['التخصص'] || '',
        type: item['النوع'] || 'مرشد أكاديمي للفرع',
        name: item['الاسم أو الصفة'] || item['مسؤول التخصص'] || '',
        phone: item['رقم الهاتف'] || item['هاتف المسؤول'] || '',
        link: item['رابط الواتساب'] || item['رابط المجموعة'] || '',
      },
    });
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    if (!editTarget) return;

    const updated = {
      major: editTarget.form.major.trim(),
      type: editTarget.form.type,
      name: editTarget.form.name.trim(),
      phone: editTarget.form.phone.trim(),
      link: editTarget.form.link.trim(),
    };

    const nextList = guidanceList.map((row, idx) =>
      idx === editTarget.index
        ? {
            ...row,
            'الكلية أو الاختصاص': updated.major,
            النوع: updated.type,
            'الاسم أو الصفة': updated.name,
            'رقم الهاتف': updated.phone,
            'رابط الواتساب': updated.link,
          }
        : row
    );
    setGuidanceList(nextList);
    try {
      localStorage.setItem(GUIDANCE_CACHE_KEY, JSON.stringify(nextList));
    } catch {}

    const oldName = editTarget.oldName;
    setEditTarget(null);

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'edit_guidance',
        oldName,
        ...updated,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم حفظ التعديلات بنجاح.', 'success');
    } catch {
      showToast('تعذر حفظ التعديلات سحابياً.', 'error');
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const { index, name } = deleteTarget;
    setDeleteTarget(null);

    const nextList = guidanceList.filter((_, idx) => idx !== index);
    setGuidanceList(nextList);
    try {
      localStorage.setItem(GUIDANCE_CACHE_KEY, JSON.stringify(nextList));
    } catch {}

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'delete_guidance',
        name,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم حذف السجل نهائياً.', 'success');
    } catch {
      showToast('تعذر حذف السجل من السيرفر.', 'error');
    }
  }

  return (
    <AdminLayout
      title="إدارة التوجيه والمجموعات"
      subtitle={adminName ? `المشرف: ${adminName}` : 'متابعة المرشدين والمجموعات والمنح'}
      footerLabel="إدارة شبكة التوجيه والتواصل"
    >
      {/* Scholarship Status Card */}
      <div className="rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark shadow-sm p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold text-gold-600 dark:text-gold-400">
              إدارة المنح الطلابية
            </p>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1">
              استقبال طلبات المنح
            </h2>
          </div>
          <span
            className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold border ${
              scholarshipOpen
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
            }`}
          >
            {scholarshipOpen ? 'استقبال المنح: متاح حالياً' : 'استقبال المنح: مغلق حالياً'}
          </span>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {scholarshipOpen
              ? 'المتقدمون قادرون على إرسال طلباتهم الآن.'
              : 'تم إيقاف استقبال طلبات المنح مؤقتاً حتى إشعار لاحق.'}
          </p>
          <button
            type="button"
            role="switch"
            aria-checked={scholarshipOpen}
            disabled={scholarshipUpdating}
            onClick={handleToggleScholarship}
            className={`relative inline-flex h-7 w-14 items-center px-0.5 rounded-full shadow-inner transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-[#111b33] cursor-pointer disabled:opacity-60 ${
              scholarshipOpen
                ? 'bg-emerald-500 focus:ring-emerald-400/60'
                : 'bg-rose-500 focus:ring-rose-400/60'
            }`}
          >
            <span className="sr-only">تبديل حالة المنح</span>
            <span
              className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform duration-200 ${
                scholarshipOpen ? '-translate-x-7' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 w-full max-w-md">
        <button
          type="button"
          onClick={() => setTab('add')}
          className={`px-3 py-2.5 sm:py-3 rounded-2xl text-xs font-bold transition shadow-sm flex items-center justify-center gap-2 cursor-pointer ${
            tab === 'add'
              ? 'bg-clubNavy-light text-white dark:bg-gold-500 dark:text-slate-950'
              : 'bg-white dark:bg-clubNavy-cardDark border border-slate-200 dark:border-clubNavy-borderDark text-slate-700 dark:text-slate-200'
          }`}
        >
          <MessageSquarePlus className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">إضافة مرشد</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full font-mono bg-white/20 dark:bg-black/20 text-current">
            +جديد
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('manage');
            handleRefreshGuidance();
          }}
          className={`px-3 py-2.5 sm:py-3 rounded-2xl text-xs font-bold transition shadow-sm flex items-center justify-center gap-2 cursor-pointer ${
            tab === 'manage'
              ? 'bg-clubNavy-light text-white dark:bg-gold-500 dark:text-slate-950'
              : 'bg-white dark:bg-clubNavy-cardDark border border-slate-200 dark:border-clubNavy-borderDark text-slate-700 dark:text-slate-200'
          }`}
        >
          <Network className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">سجل التوجيه</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
              tab === 'manage'
                ? 'bg-white/20 dark:bg-black/20 text-current'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            {validList.length}
          </span>
        </button>
      </div>

      {/* Add Form */}
      {tab === 'add' ? (
        <section className="p-5 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark shadow-sm space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <span className="text-xs font-bold text-gold-500">شبكة الإرشاد الطلابي والأكاديمي</span>
            <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
              إضافة ممثل اختصاص أو رابط مجموعة واتساب
            </h3>
          </div>

          <form onSubmit={handleAddSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">الكلية أو الاختصاص *</label>
                <input
                  type="text"
                  required
                  value={addForm.major}
                  onChange={(e) => setAddForm((p) => ({ ...p, major: e.target.value }))}
                  placeholder="مثال: الهندسة الميكانيكية أو الصيدلة"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gold-500/40"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">النوع أو الصفة التنظيمية *</label>
                <select
                  required
                  value={addForm.type}
                  onChange={(e) => setAddForm((p) => ({ ...p, type: e.target.value }))}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gold-500/40"
                >
                  <option value="">اختر النوع</option>
                  {GUIDANCE_TYPES.map((gt) => (
                    <option key={gt} value={gt}>
                      {gt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">الاسم أو صفة المسؤول *</label>
                <input
                  type="text"
                  required
                  value={addForm.name}
                  onChange={(e) => setAddForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="مثال: الزميل ..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gold-500/40"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">رقم الهاتف للتواصل *</label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={addForm.phone}
                  onChange={(e) => setAddForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="مثال: 71336458"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gold-500/40 text-left font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                رابط الواتساب (مجموعة أو محادثة مباشرة) *
              </label>
              <input
                type="url"
                required
                dir="ltr"
                value={addForm.link}
                onChange={(e) => setAddForm((p) => ({ ...p, link: e.target.value }))}
                placeholder="https://chat.whatsapp.com/... أو https://wa.me/..."
                className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gold-500/40 text-left font-mono"
              />
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="submit"
                disabled={addSubmitting}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-clubNavy-light dark:bg-gold-500 text-white dark:text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-md hover:opacity-95 transition cursor-pointer disabled:opacity-60"
              >
                {addSubmitting ? (
                  <span>جاري الإدراج...</span>
                ) : (
                  <>
                    <PlusCircle className="w-4 h-4" />
                    <span>إدراج في دليل التوجيه فوراً</span>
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
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                المرشدون والمجموعات المسجلة
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                البيانات الحية المأخوذة من ورقة «التوجيه_والتواصل»
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث بالاختصاص أو الاسم..."
                  className="w-full text-xs p-2.5 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gold-500/40"
                />
                <Search className="w-4 h-4 text-slate-400 absolute top-3 right-2.5 pointer-events-none" />
              </div>
              <button
                type="button"
                onClick={handleRefreshGuidance}
                disabled={loadingList}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-gold-500/50 hover:text-gold-500 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                <span>تحديث</span>
              </button>
            </div>
          </div>

          <div className="space-y-3 min-h-[140px]">
            {filteredList.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                {loadingList
                  ? 'جاري تحميل شبكة التوجيه...'
                  : 'لا توجد سجلات مطابقة لخيارات البحث.'}
              </div>
            ) : (
              filteredList.map(({ item, rawIndex }) => {
                const major = item['الكلية أو الاختصاص'] || item['التخصص'] || 'عام';
                const type = item['النوع'] || 'توجيه طلابي';
                const leader = item['الاسم أو الصفة'] || item['مسؤول التخصص'] || 'المسؤول';
                const phone = item['رقم الهاتف'] || item['هاتف المسؤول'] || '';
                const safeLink = sanitizeExternalUrl(
                  item['رابط الواتساب'] || item['رابط المجموعة'] || ''
                );

                return (
                  <div
                    key={`${rawIndex}-${leader}`}
                    className="p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-clubNavy-borderDark bg-slate-50/50 dark:bg-[#0c1427] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400">
                          {major}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gold-500/10 text-gold-600 dark:text-gold-400">
                          {type}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {leader}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        الهاتف:{' '}
                        <span className="font-mono text-slate-700 dark:text-slate-200" dir="ltr">
                          {phone || 'غير مسجل'}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2 self-end sm:self-auto shrink-0 flex-wrap">
                      {safeLink && (
                        <a
                          href={safeLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-gold-500 hover:text-slate-950 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5 transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>معاينة الرابط</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(rawIndex)}
                        className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-gold-500 hover:text-slate-950 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>تعديل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ index: rawIndex, name: leader })}
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-600 text-rose-600 hover:text-white dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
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
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-xl my-8 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-[#0c1427] shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                تعديل بيانات جهة التواصل أو المجموعة
              </h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-red-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">الكلية أو الاختصاص *</label>
                  <input
                    type="text"
                    required
                    value={editTarget.form.major}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, major: e.target.value },
                      }))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gold-500/40"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">النوع أو الصفة *</label>
                  <select
                    required
                    value={editTarget.form.type}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, type: e.target.value },
                      }))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gold-500/40"
                  >
                    {GUIDANCE_TYPES.map((gt) => (
                      <option key={gt} value={gt}>
                        {gt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">الاسم أو الصفة *</label>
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
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gold-500/40"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">رقم الهاتف *</label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={editTarget.form.phone}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, phone: e.target.value },
                      }))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gold-500/40 text-left font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">رابط الواتساب *</label>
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
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gold-500/40 text-left font-mono"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gold-500 text-slate-950 font-bold flex items-center gap-1.5 shadow-md hover:bg-gold-600 transition cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>حفظ التعديلات</span>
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
            ? `هل أنت متأكد من حذف جهة التواصل (${deleteTarget.name}) نهائياً؟`
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AdminLayout>
  );
}
