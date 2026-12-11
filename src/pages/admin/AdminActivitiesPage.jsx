import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  Clock,
  CloudUpload,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Pencil,
  PlusCircle,
  RefreshCw,
  Save,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { postAction } from '../../api/client';
import AdminDeleteModal from '../../components/AdminDeleteModal';
import AdminLayout from '../../components/AdminLayout';
import { useToast } from '../../context/ToastContext';
import { isActivityFeatured, isActivityHidden, parseActivityImages } from '../../utils/activities';
import { ADMIN_ACTIVITIES_CACHE_KEY, useAdminGuard } from '../../utils/adminAuth';
import { cleanDirectImageUrl, sanitizeExternalUrl } from '../../utils/security';

const ACTIVITIES_CACHE_KEY = ADMIN_ACTIVITIES_CACHE_KEY;
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif)$/i;

const ACTIVITY_CATEGORIES = [
  { value: 'ورشة عمل تدريبية', label: 'ورشة عمل تدريبية (Workshop)', shortLabel: 'ورش عمل' },
  { value: 'ندوة أكاديمية وتوعوية', label: 'ندوة أكاديمية وتوعوية (Seminar)', shortLabel: 'ندوات' },
  { value: 'نشاط ثقافي وترفيهي', label: 'نشاط ثقافي وترفيهي (Cultural)', shortLabel: 'ثقافي وترفيهي' },
  { value: 'حملة تطوعية واجتماعية', label: 'حملة تطوعية واجتماعية (Volunteering)', shortLabel: 'تطوعي واجتماعي' },
  { value: 'معرض أو فعالية طلابية', label: 'معرض أو فعالية طلابية (Exhibition)', shortLabel: 'معارض وفعاليات' },
];

const INITIAL_ACTIVITY_FORM = {
  title: '',
  category: 'ورشة عمل تدريبية',
  date: '',
  location: '',
  featured: 'لا',
  desc: '',
};

const ARABIC_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const ARABIC_MONTHS = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
];

function formatArabicActivityDate(dateString) {
  if (!dateString) return '';
  const parts = String(dateString).trim().split('-');
  if (parts.length !== 3) return dateString;
  const [year, month, day] = parts.map(Number);
  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) return dateString;
  const d = new Date(year, month - 1, day);
  return `${ARABIC_DAYS[d.getDay()]} ${day} ${ARABIC_MONTHS[month - 1]} ${year}`;
}

function parseArabicDateToISO(dateString) {
  if (!dateString) return '';
  const str = String(dateString).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

  const normalized = str.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).trim();
  const monthMap = {
    'كانون الثاني': '01',
    شباط: '02',
    آذار: '03',
    ازار: '03',
    نيسان: '04',
    أيار: '05',
    ايار: '05',
    حزيران: '06',
    تموز: '07',
    آب: '08',
    اب: '08',
    أيلول: '09',
    ايلول: '09',
    'تشرين الأول': '10',
    'تشرين الاول': '10',
    'تشرين الثاني': '11',
    'كانون الأول': '12',
    'كانون الاول': '12',
  };

  const yearMatch = normalized.match(/\b(20\d\d|19\d\d)\b/);
  const year = yearMatch ? yearMatch[1] : '';

  let foundMonth = '';
  for (const mKey of Object.keys(monthMap).sort((a, b) => b.length - a.length)) {
    if (normalized.includes(mKey)) {
      foundMonth = monthMap[mKey];
      break;
    }
  }

  let day = '';
  const withoutYear = normalized.replace(/\b(20\d\d|19\d\d)\b/, '');
  const dayMatch = withoutYear.match(/\b([1-9]|[12]\d|3[01])\b/);
  if (dayMatch) day = String(dayMatch[1]).padStart(2, '0');

  if (year && foundMonth && day) return `${year}-${foundMonth}-${day}`;

  const parsed = Date.parse(str);
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  }

  return '';
}

function readCachedActivities() {
  try {
    const raw = sessionStorage.getItem(ACTIVITIES_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      if (base64) resolve(base64);
      else reject(new Error('READ_EMPTY'));
    };
    reader.onerror = () => reject(new Error('READ_FAILED'));
    reader.readAsDataURL(file);
  });
}

async function uploadImageViaBackend(file, adminToken) {
  const imageBase64 = await readFileAsBase64(file);
  const res = await postAction({
    adminToken,
    action: 'upload_activity_image',
    imageBase64,
    filename: file.name,
  });
  return res;
}

function ImageUploader({
  images,
  setImages,
  scope,
  manualUrl,
  setManualUrl,
  token,
  onUnauthorized,
}) {
  const { showToast } = useToast();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploadingSlots, setUploadingSlots] = useState([]);

  async function processFiles(fileList) {
    const rawFiles = Array.from(fileList || []);
    if (rawFiles.length === 0) return;

    const files = rawFiles.filter(
      (f) => ALLOWED_IMAGE_MIME_TYPES.has(f.type) && ALLOWED_IMAGE_EXT_RE.test(f.name || '')
    );
    if (files.length < rawFiles.length) {
      showToast('يُسمح فقط برفع صور بصيغة JPG أو PNG أو WebP أو GIF (يُمنع SVG والملفات الأخرى).', 'error');
    }
    if (files.length === 0) return;

    for (const file of files) {
      if (file.size > MAX_UPLOAD_BYTES) {
        showToast('حجم الصورة يتجاوز 8MB، يرجى اختيار صورة أصغر.', 'error');
        continue;
      }

      const slotId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setUploadingSlots((prev) => [...prev, { id: slotId, error: false }]);

      try {
        const res = await uploadImageViaBackend(file, token);
        if (res?.status === 'unauthorized') {
          setUploadingSlots((prev) => prev.filter((s) => s.id !== slotId));
          onUnauthorized?.();
          return;
        }
        const safeUrl = cleanDirectImageUrl(res?.url);
        if (res?.status === 'success' && safeUrl) {
          setUploadingSlots((prev) => prev.filter((s) => s.id !== slotId));
          setImages((prev) => [...prev, safeUrl]);
        } else {
          showToast(res?.message || 'فشل رفع الصورة عبر الخادم.', 'error');
          throw new Error('UPLOAD_FAILED');
        }
      } catch {
        setUploadingSlots((prev) =>
          prev.map((s) => (s.id === slotId ? { ...s, error: true } : s))
        );
        setTimeout(() => {
          setUploadingSlots((prev) => prev.filter((s) => s.id !== slotId));
        }, 2500);
      }
    }
  }

  function handleAddManualUrl() {
    const clean = sanitizeExternalUrl(manualUrl);
    if (!clean) {
      showToast('الرجاء إدخال رابط صورة https:// صحيح', 'error');
      return;
    }
    setImages((prev) => [...prev, clean]);
    setManualUrl('');
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-bold mb-1">
          صور الفعالية ({scope === 'add' ? 'الصورة الأولى تلقائياً هي صورة الغلاف الأساسية' : 'الصورة الأولى هي صورة الغلاف الأساسية'})
        </label>
        {scope === 'edit' && images.length > 0 && (
          <button
            type="button"
            onClick={() => setImages([])}
            className="text-[10px] text-rose-500 hover:underline font-bold cursor-pointer"
          >
            مسح جميع الصور
          </button>
        )}
      </div>

      <div
        onClick={() => inputRef.current?.click()}
        onDragEnter={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragging(false);
          processFiles(e.dataTransfer?.files);
        }}
        className={`border-2 border-dashed rounded-2xl p-4 sm:p-5 text-center cursor-pointer transition bg-slate-50/50 dark:bg-[#080e1c] group ${
          dragging
            ? 'border-gold-500 bg-gold-500/5'
            : 'border-slate-300 dark:border-slate-700 hover:border-gold-500 dark:hover:border-gold-500'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            processFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="flex flex-col items-center justify-center space-y-1.5 text-slate-500 dark:text-slate-400 group-hover:text-gold-500 transition">
          <div className="p-2.5 rounded-2xl bg-gold-500/10 text-gold-500">
            <CloudUpload className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
            اسحب الصور وأفلتها هنا أو{' '}
            <span className="text-gold-500 underline">اضغط لاختيارها من جهازك</span>
          </p>
          <p className="text-[10px] text-slate-400">JPG, PNG, WebP (يتم الرفع بأمان عبر خادم Google Apps Script)</p>
        </div>
      </div>

      {/* Fallback manual URL input */}
      <div className="flex gap-2">
        <input
          type="url"
          dir="ltr"
          value={manualUrl}
          onChange={(e) => setManualUrl(e.target.value)}
          placeholder="أو ألصق رابط صورة مباشرة https://..."
          className="flex-1 text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 font-mono text-left"
        />
        <button
          type="button"
          onClick={handleAddManualUrl}
          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#131e3a] hover:border-gold-500 text-xs font-bold transition cursor-pointer shrink-0"
        >
          إضافة رابط
        </button>
      </div>

      {(images.length > 0 || uploadingSlots.length > 0) && (
        <div
          className={`grid gap-2.5 sm:gap-3 pt-2 ${
            scope === 'add' ? 'grid-cols-2 sm:grid-cols-4 md:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          {images.map((url, idx) => (
            <div
              key={`${idx}-${url}`}
              className={`relative h-24 rounded-xl overflow-hidden border bg-slate-100 dark:bg-slate-900 group shadow-sm ${
                idx === 0 ? 'border-2 border-gold-500' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <img src={url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              {idx === 0 && (
                <span className="absolute top-1 right-1 bg-gold-500 text-slate-950 font-bold text-[9px] px-1.5 py-0.5 rounded shadow">
                  الغلاف
                </span>
              )}
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                title="إزالة الصورة"
                className="absolute top-1 left-1 p-1 rounded-md bg-black/75 hover:bg-rose-600 text-white transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          {uploadingSlots.map((slot) => (
            <div
              key={slot.id}
              className={`relative h-24 rounded-xl overflow-hidden border flex flex-col items-center justify-center p-1 text-center ${
                slot.error
                  ? 'border-rose-500 bg-rose-500/10 text-rose-500'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-gold-500'
              }`}
            >
              {slot.error ? (
                <>
                  <AlertCircle className="w-5 h-5" />
                  <span className="text-[9px] mt-1">فشل الرفع</span>
                </>
              ) : (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-[10px] text-slate-400 mt-1">جاري الرفع...</span>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminActivitiesPage() {
  const { isAuthenticated, adminName, token, handleUnauthorized } = useAdminGuard();
  const { showToast } = useToast();

  const [tab, setTab] = useState('add');
  const [activitiesList, setActivitiesList] = useState(readCachedActivities);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCat, setFilterCat] = useState('all');

  const [addForm, setAddForm] = useState(INITIAL_ACTIVITY_FORM);
  const [addImages, setAddImages] = useState([]);
  const [addManualUrl, setAddManualUrl] = useState('');
  const [addSubmitting, setAddSubmitting] = useState(false);

  const [editTarget, setEditTarget] = useState(null); // { index, oldTitle, currentStatus, storedDate, form }
  const [editImages, setEditImages] = useState([]);
  const [editManualUrl, setEditManualUrl] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null); // { index, title }

  const fetchActivities = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await postAction({ action: 'get_admin_activities', adminToken: token });
      if (data?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      if (Array.isArray(data?.activities)) {
        const clean = data.activities.filter((item) => {
          const title = item['العنوان'] || item['عنوان النشاط'] || item.title || '';
          return String(title).trim() !== '';
        });
        setActivitiesList(clean);
        try {
          sessionStorage.setItem(ACTIVITIES_CACHE_KEY, JSON.stringify(clean));
          localStorage.removeItem('nadi_activities_cache');
        } catch {}
      }
    } catch {} finally {
      setLoading(false);
    }
  }, [token, handleUnauthorized]);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchActivities();
  }, [isAuthenticated, fetchActivities]);

  const validActivities = useMemo(() => {
    return activitiesList
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => {
        const title = item['العنوان'] || item['عنوان النشاط'] || item['عنوان الفعالية'] || item.title || '';
        return String(title).trim() !== '';
      });
  }, [activitiesList]);

  const filteredActivities = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return validActivities.filter(({ item }) => {
      const title = (item['العنوان'] || item['عنوان النشاط'] || item.title || '').toLowerCase();
      const cat = (item['التصنيف'] || item.category || '').trim();
      const desc = (item['التفاصيل الكاملة'] || item['الوصف'] || item.desc || '').toLowerCase();
      const matchCat = filterCat === 'all' || cat === filterCat;
      const matchQuery = !q || title.includes(q) || desc.includes(q);
      return matchCat && matchQuery;
    });
  }, [validActivities, filterCat, searchQuery]);

  if (!isAuthenticated) return null;

  const featuredCount = activitiesList.filter(isActivityFeatured).length;
  const addFeaturedBlocked = featuredCount >= 3;

  const editOtherFeaturedCount = editTarget
    ? activitiesList.filter((item, i) => i !== editTarget.index && isActivityFeatured(item)).length
    : 0;
  const editWasFeatured = editTarget ? isActivityFeatured(activitiesList[editTarget.index]) : false;
  const editFeaturedBlocked = !editWasFeatured && editOtherFeaturedCount >= 3;

  async function handleAddSubmit(e) {
    e.preventDefault();
    setAddSubmitting(true);

    const formattedDate = formatArabicActivityDate(addForm.date) || addForm.date;
    const allImagesString = addImages.join(', ');
    const isFeaturedVal = addFeaturedBlocked ? 'لا' : addForm.featured;

    const newActivity = {
      title: addForm.title.trim(),
      category: addForm.category,
      date: formattedDate,
      location: addForm.location.trim(),
      imageUrl: allImagesString,
      desc: addForm.desc.trim(),
      featured: isFeaturedVal,
      status: 'ظاهر',
    };

    const nextList = [
      ...activitiesList,
      {
        العنوان: newActivity.title,
        'عنوان النشاط': newActivity.title,
        التصنيف: newActivity.category,
        التاريخ: newActivity.date,
        المكان: newActivity.location,
        'رابط الصورة': newActivity.imageUrl,
        'التفاصيل الكاملة': newActivity.desc,
        الوصف: newActivity.desc,
        'عرض في الرئيسية': newActivity.featured,
        الحالة: newActivity.status,
      },
    ];
    setActivitiesList(nextList);
    try {
      sessionStorage.setItem(ACTIVITIES_CACHE_KEY, JSON.stringify(nextList));
    } catch {}

    setAddForm(INITIAL_ACTIVITY_FORM);
    setAddImages([]);
    setAddManualUrl('');
    setTab('manage');

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'add_activity',
        ...newActivity,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم نشر النشاط في المنصة بنجاح.', 'success');
    } catch {
      showToast('تعذر الاتصال بالسيرفر، تم التحديث محلياً مؤقتاً.', 'error');
    } finally {
      setAddSubmitting(false);
    }
  }

  async function handleToggleVisibility(index) {
    const target = activitiesList[index];
    if (!target) return;

    const currentlyHidden = isActivityHidden(target);
    const newStatus = currentlyHidden ? 'ظاهر' : 'مخفي';
    const title = target['العنوان'] || target['عنوان النشاط'] || target.title || '';

    const nextList = activitiesList.map((row, idx) =>
      idx === index ? { ...row, الحالة: newStatus, status: newStatus } : row
    );
    setActivitiesList(nextList);
    try {
      sessionStorage.setItem(ACTIVITIES_CACHE_KEY, JSON.stringify(nextList));
    } catch {}

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'edit_activity',
        oldTitle: title,
        title,
        category: target['التصنيف'] || target.category || '',
        date: target['التاريخ'] || target.date || '',
        location: target['المكان'] || target.location || '',
        imageUrl: target['رابط الصورة'] || target.imageUrl || '',
        desc: target['التفاصيل الكاملة'] || target['الوصف'] || target.desc || '',
        featured: isActivityFeatured(target) ? 'نعم' : 'لا',
        status: newStatus,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast(currentlyHidden ? 'تم إظهار النشاط في الأرشيف.' : 'تم إخفاء النشاط من الأرشيف.', 'info');
    } catch {
      showToast('تعذر تحديث حالة الظهور سحابياً.', 'error');
    }
  }

  function openEdit(index) {
    const target = activitiesList[index];
    if (!target) return;
    const storedDate = target['التاريخ'] || target.date || '';
    const title = target['العنوان'] || target['عنوان النشاط'] || target.title || '';
    const rawImages = target['رابط الصورة'] || target.imageUrl || '';

    setEditImages(parseActivityImages(rawImages));
    setEditManualUrl('');
    setEditTarget({
      index,
      oldTitle: title,
      currentStatus: target['الحالة'] || target.status || 'ظاهر',
      storedDate,
      form: {
        title,
        category: target['التصنيف'] || target.category || ACTIVITY_CATEGORIES[0].value,
        date: parseArabicDateToISO(storedDate),
        location: target['المكان'] || target.location || '',
        desc: target['التفاصيل الكاملة'] || target['الوصف'] || target.desc || '',
        featured: isActivityFeatured(target) ? 'نعم' : 'لا',
      },
    });
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    if (!editTarget) return;

    const { index, oldTitle, currentStatus, storedDate, form } = editTarget;
    const formattedEditDate = formatArabicActivityDate(form.date) || form.date || storedDate;
    const allImagesString = editImages.join(', ');
    const isFeaturedVal = editFeaturedBlocked ? 'لا' : form.featured;

    const updated = {
      title: form.title.trim(),
      category: form.category,
      date: formattedEditDate,
      location: form.location.trim(),
      imageUrl: allImagesString,
      desc: form.desc.trim(),
      featured: isFeaturedVal,
      status: currentStatus,
    };

    const nextList = activitiesList.map((row, idx) =>
      idx === index
        ? {
            ...row,
            العنوان: updated.title,
            'عنوان النشاط': updated.title,
            التصنيف: updated.category,
            التاريخ: updated.date,
            المكان: updated.location,
            'رابط الصورة': updated.imageUrl,
            'التفاصيل الكاملة': updated.desc,
            الوصف: updated.desc,
            'عرض في الرئيسية': updated.featured,
            الحالة: updated.status,
          }
        : row
    );
    setActivitiesList(nextList);
    try {
      sessionStorage.setItem(ACTIVITIES_CACHE_KEY, JSON.stringify(nextList));
    } catch {}

    setEditTarget(null);

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'edit_activity',
        oldTitle,
        ...updated,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم حفظ تعديلات النشاط بنجاح.', 'success');
    } catch {
      showToast('تعذر حفظ التعديلات على السيرفر.', 'error');
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const { index, title } = deleteTarget;
    setDeleteTarget(null);

    const nextList = activitiesList.filter((_, i) => i !== index);
    setActivitiesList(nextList);
    try {
      sessionStorage.setItem(ACTIVITIES_CACHE_KEY, JSON.stringify(nextList));
    } catch {}

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'delete_activity',
        title,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم حذف الفعالية نهائياً.', 'success');
    } catch {
      showToast('تعذر الحذف من السيرفر.', 'error');
    }
  }

  return (
    <AdminLayout
      title="إدارة الأنشطة"
      subtitle={adminName ? `المشرف: ${adminName}` : 'الفعاليات والألبومات والأرشيف'}
      footerLabel="إدارة الأنشطة والفعاليات"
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
          <CalendarPlus className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">إضافة نشاط</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full font-mono bg-white/20 dark:bg-black/20 text-current">
            +جديد
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('manage');
            fetchActivities();
          }}
          className={`px-3 py-2.5 sm:py-3 rounded-2xl text-xs font-bold transition shadow-sm flex items-center justify-center gap-2 border cursor-pointer ${
            tab === 'manage'
              ? 'bg-clubNavy-light text-white dark:bg-gold-500 dark:text-slate-950 border-transparent ring-2 ring-gold-500/20'
              : 'bg-white dark:bg-clubNavy-cardDark border-slate-200 dark:border-clubNavy-borderDark text-slate-600 dark:text-slate-300 hover:border-gold-500'
          }`}
        >
          <Calendar className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">سجل الأنشطة</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
              tab === 'manage'
                ? 'bg-white/20 dark:bg-black/20 text-current'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            {validActivities.length}
          </span>
        </button>
      </div>

      {/* Add Form */}
      {tab === 'add' ? (
        <section className="p-5 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark shadow-sm space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <span className="text-xs font-bold text-gold-500">لوحة نشر وتوثيق الفعاليات</span>
            <h2 className="text-lg font-black text-slate-900 dark:text-white mt-1">
              إضافة نشاط أو فعالية جديدة لنادي الوفاء
            </h2>
          </div>

          <form onSubmit={handleAddSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">عنوان النشاط أو الفعالية *</label>
                <input
                  type="text"
                  required
                  value={addForm.title}
                  onChange={(e) => setAddForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="مثال: ورشة تدريبية في الذكاء الاصطناعي"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">تصنيف ونوع النشاط *</label>
                <select
                  required
                  value={addForm.category}
                  onChange={(e) => setAddForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                >
                  {ACTIVITY_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <label className="block text-xs font-bold mb-1 text-slate-900 dark:text-white flex items-center justify-between">
                  <span>
                    تاريخ وموعد النشاط <span className="text-rose-500">*</span>
                  </span>
                  <span className="text-[10px] font-normal text-slate-400">تقويم تفاعلي</span>
                </label>
                <div className="relative">
                  <input
                    type="date"
                    required
                    value={addForm.date}
                    onChange={(e) => setAddForm((p) => ({ ...p, date: e.target.value }))}
                    className="w-full text-xs p-3 pl-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white dark:[color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500 transition cursor-pointer"
                  />
                  <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-gold-500">
                    <Calendar className="w-4 h-4" />
                  </div>
                </div>
                {addForm.date && (
                  <div className="mt-1.5 text-xs">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gold-500/10 text-gold-600 dark:text-gold-400 font-bold border border-gold-500/20">
                      <CalendarCheck className="w-3.5 h-3.5" />
                      <span>{formatArabicActivityDate(addForm.date)}</span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">مكان النشاط (القاعة أو المنصة) *</label>
                <input
                  type="text"
                  required
                  value={addForm.location}
                  onChange={(e) => setAddForm((p) => ({ ...p, location: e.target.value }))}
                  placeholder="مثال: مسرح الجامعة - فرع صور"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>

            {/* Featured toggle */}
            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0c1427] space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="block text-xs font-bold text-slate-900 dark:text-white">
                  عرض النشاط في الصفحة الرئيسية <span className="text-rose-500">*</span>
                </label>
                <span
                  className={`text-[11px] font-bold ${
                    addFeaturedBlocked ? 'text-rose-500' : 'text-gold-500'
                  }`}
                >
                  {addFeaturedBlocked
                    ? 'يوجد 3 أنشطة في الصفحة الرئيسية، لا يمكن إضافة المزيد'
                    : `الحد الأقصى 3 أنشطة (المتبقي متاح: ${3 - featuredCount})`}
                </span>
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label
                  className={`inline-flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 ${
                    addFeaturedBlocked ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <input
                    type="radio"
                    name="addFeaturedRadio"
                    value="نعم"
                    disabled={addFeaturedBlocked}
                    checked={!addFeaturedBlocked && addForm.featured === 'نعم'}
                    onChange={(e) => setAddForm((p) => ({ ...p, featured: e.target.value }))}
                    className="w-4 h-4 text-gold-500 focus:ring-gold-500 accent-gold-500"
                  />
                  <span>نعم</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200">
                  <input
                    type="radio"
                    name="addFeaturedRadio"
                    value="لا"
                    checked={addFeaturedBlocked || addForm.featured === 'لا'}
                    onChange={(e) => setAddForm((p) => ({ ...p, featured: e.target.value }))}
                    className="w-4 h-4 text-gold-500 focus:ring-gold-500 accent-gold-500"
                  />
                  <span>لا</span>
                </label>
              </div>
            </div>

            <ImageUploader
              images={addImages}
              setImages={setAddImages}
              scope="add"
              manualUrl={addManualUrl}
              setManualUrl={setAddManualUrl}
              token={token}
              onUnauthorized={handleUnauthorized}
            />

            <div>
              <label className="block text-xs font-bold mb-1">شرح وتفاصيل النشاط الكاملة *</label>
              <textarea
                rows={4}
                required
                value={addForm.desc}
                onChange={(e) => setAddForm((p) => ({ ...p, desc: e.target.value }))}
                placeholder="اكتب نبذة شاملة عن النشاط وأهدافه والبرنامج الزمني..."
                className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 custom-scrollbar"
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
                    <span>نشر النشاط في المنصة فوراً</span>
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
                قائمة الأنشطة والفعاليات المنشورة
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">البيانات الحية المأخوذة من ورقة «الأنشطة»</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث بعنوان النشاط..."
                  className="w-full text-xs p-2.5 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
                <Search className="w-4 h-4 text-slate-400 absolute top-3 right-2.5 pointer-events-none" />
              </div>
              <button
                type="button"
                onClick={fetchActivities}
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
              onClick={() => setFilterCat('all')}
              className={`shrink-0 px-3 py-1 rounded-lg text-xs transition cursor-pointer ${
                filterCat === 'all'
                  ? 'font-bold bg-clubNavy-light dark:bg-gold-500 text-white dark:text-slate-950'
                  : 'font-medium bg-slate-100 dark:bg-[#131e3a] text-slate-700 dark:text-slate-300 hover:border-gold-500/50 border border-transparent'
              }`}
            >
              الكل
            </button>
            {ACTIVITY_CATEGORIES.map((c) => {
              const isActive = filterCat === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setFilterCat(c.value)}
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
            {filteredActivities.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                {loading ? 'جاري تحميل الأنشطة والفعاليات...' : 'لا توجد أنشطة مطابقة لخيارات البحث.'}
              </div>
            ) : (
              filteredActivities.map(({ item, index }) => {
                const title = item['العنوان'] || item['عنوان النشاط'] || item.title || 'نشاط بدون عنوان';
                const category = item['التصنيف'] || item.category || 'فعالية عامة';
                const date = item['التاريخ'] || item.date || 'الموعد يحدد لاحقاً';
                const location = item['المكان'] || item.location || 'حرم فرع صور';
                const desc = item['التفاصيل الكاملة'] || item['الوصف'] || item.desc || '';
                const isFeatured = isActivityFeatured(item);
                const isHidden = isActivityHidden(item);
                const images = parseActivityImages(item['رابط الصورة'] || item.imageUrl || '');
                const coverImage = images[0] || '';
                const extraImagesCount = images.length > 1 ? images.length : 0;

                return (
                  <div
                    key={`${index}-${title}`}
                    className={`p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-clubNavy-borderDark bg-slate-50/50 dark:bg-[#0c1427] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 transition ${
                      isHidden
                        ? 'opacity-70 border-dashed border-slate-300 dark:border-slate-700'
                        : 'hover:border-gold-500/40'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {coverImage && (
                        <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                          <img
                            src={coverImage}
                            alt={title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {extraImagesCount > 0 && (
                            <span
                              className="absolute bottom-0 right-0 bg-black/75 text-white font-mono text-[9px] px-1.5 py-0.5 rounded-tl-lg font-bold"
                              title={`${extraImagesCount} صور إجمالية`}
                            >
                              +{extraImagesCount}
                            </span>
                          )}
                        </div>
                      )}
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gold-500/10 text-gold-600 dark:text-gold-400">
                            {category}
                          </span>
                          {isFeatured && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                              <Star className="w-3 h-3 fill-current" />
                              <span>معروض بالرئيسية</span>
                            </span>
                          )}
                          {isHidden && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-500/15 text-slate-600 dark:text-slate-400 border border-slate-500/30 flex items-center gap-1">
                              <EyeOff className="w-3 h-3" />
                              <span>مخفي من الأرشيف</span>
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{date}</span>
                          </span>
                          <span className="text-[11px] text-slate-400 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{location}</span>
                          </span>
                        </div>
                        <h4
                          className={`font-bold text-sm text-slate-900 dark:text-white truncate ${
                            isHidden ? 'line-through opacity-80' : ''
                          }`}
                        >
                          {title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xl line-clamp-2">
                          {desc}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 self-end sm:self-auto shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openEdit(index)}
                        title="تعديل بيانات النشاط"
                        className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-gold-500 hover:text-slate-950 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>تعديل</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleVisibility(index)}
                        title={
                          isHidden
                            ? 'النشاط مخفي حالياً - اضغط لإظهاره في الأرشيف'
                            : 'النشاط ظاهر حالياً - اضغط لإخفائه من الأرشيف'
                        }
                        className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                          isHidden
                            ? 'bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500 hover:text-slate-950 text-amber-600 dark:text-amber-400'
                            : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{isHidden ? 'إظهار' : 'إخفاء'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ index, title })}
                        title="حذف النشاط"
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

      {/* Edit Activity Modal */}
      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditTarget(null);
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-xl my-8 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-[#0c1427] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                تعديل بيانات النشاط أو الفعالية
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
                  <label className="block font-bold mb-1">عنوان النشاط *</label>
                  <input
                    type="text"
                    required
                    value={editTarget.form.title}
                    onChange={(e) =>
                      setEditTarget((p) => ({ ...p, form: { ...p.form, title: e.target.value } }))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">التصنيف *</label>
                  <select
                    required
                    value={editTarget.form.category}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, category: e.target.value },
                      }))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                  >
                    {ACTIVITY_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.value}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-900 dark:text-white flex items-center justify-between">
                    <span>
                      تاريخ الفعالية <span className="text-rose-500">*</span>
                    </span>
                    <span className="text-[10px] font-normal text-slate-400">تقويم تفاعلي</span>
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      required
                      value={editTarget.form.date}
                      onChange={(e) =>
                        setEditTarget((p) => ({ ...p, form: { ...p.form, date: e.target.value } }))
                      }
                      className="w-full p-2.5 pl-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white dark:[color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500 transition cursor-pointer"
                    />
                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-gold-500">
                      <Calendar className="w-4 h-4" />
                    </div>
                  </div>
                  {(editTarget.form.date || editTarget.storedDate) && (
                    <div className="mt-1.5 text-xs">
                      {editTarget.form.date ? (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gold-500/10 text-gold-600 dark:text-gold-400 font-bold border border-gold-500/20">
                          <CalendarCheck className="w-3.5 h-3.5" />
                          <span>{formatArabicActivityDate(editTarget.form.date)}</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{editTarget.storedDate}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold mb-1">المكان والقاعة *</label>
                  <input
                    type="text"
                    required
                    value={editTarget.form.location}
                    onChange={(e) =>
                      setEditTarget((p) => ({
                        ...p,
                        form: { ...p.form, location: e.target.value },
                      }))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0c1427] space-y-1.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="block font-bold text-slate-900 dark:text-white">
                    عرض النشاط في الصفحة الرئيسية <span className="text-rose-500">*</span>
                  </label>
                  <span
                    className={`text-[11px] font-bold ${
                      editWasFeatured
                        ? 'text-amber-500'
                        : editFeaturedBlocked
                          ? 'text-rose-500'
                          : 'text-gold-500'
                    }`}
                  >
                    {editWasFeatured
                      ? 'معروض حالياً في الصفحة الرئيسية'
                      : editFeaturedBlocked
                        ? 'يوجد 3 أنشطة في الرئيسية، لا يمكن تفعيل المزيد'
                        : `الحد الأقصى 3 (متاح للإضافة: ${3 - editOtherFeaturedCount})`}
                  </span>
                </div>

                <div className="flex items-center gap-6 pt-1">
                  <label
                    className={`inline-flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200 ${
                      editFeaturedBlocked ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    <input
                      type="radio"
                      name="editFeaturedRadio"
                      value="نعم"
                      disabled={editFeaturedBlocked}
                      checked={!editFeaturedBlocked && editTarget.form.featured === 'نعم'}
                      onChange={(e) =>
                        setEditTarget((p) => ({
                          ...p,
                          form: { ...p.form, featured: e.target.value },
                        }))
                      }
                      className="w-4 h-4 text-gold-500 focus:ring-gold-500 accent-gold-500"
                    />
                    <span>نعم</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-slate-800 dark:text-slate-200">
                    <input
                      type="radio"
                      name="editFeaturedRadio"
                      value="لا"
                      checked={editFeaturedBlocked || editTarget.form.featured === 'لا'}
                      onChange={(e) =>
                        setEditTarget((p) => ({
                          ...p,
                          form: { ...p.form, featured: e.target.value },
                        }))
                      }
                      className="w-4 h-4 text-gold-500 focus:ring-gold-500 accent-gold-500"
                    />
                    <span>لا</span>
                  </label>
                </div>
              </div>

              <ImageUploader
                images={editImages}
                setImages={setEditImages}
                scope="edit"
                manualUrl={editManualUrl}
                setManualUrl={setEditManualUrl}
                token={token}
                onUnauthorized={handleUnauthorized}
              />

              <div>
                <label className="block font-bold mb-1">شرح وتفاصيل الفعالية الكاملة *</label>
                <textarea
                  rows={3}
                  required
                  value={editTarget.form.desc}
                  onChange={(e) =>
                    setEditTarget((p) => ({ ...p, form: { ...p.form, desc: e.target.value } }))
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 custom-scrollbar"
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
            ? `هل أنت متأكد من حذف فعالية (${deleteTarget.title}) نهائياً؟`
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AdminLayout>
  );
}
