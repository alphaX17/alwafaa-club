import { useEffect, useState } from 'react';
import { ArrowLeft, Bell, CheckCircle, Eye, Save } from 'lucide-react';
import { fetchGet, postAction } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { useToast } from '../../context/ToastContext';
import { useAdminGuard } from '../../utils/adminAuth';

const TARGET_PAGES = [
  { value: 'scholarship.html', label: 'بوابة المنح الطلابية (التسجيل المباشر)' },
  { value: 'books.html', label: 'مكتبة استعارة وتبرع الكتب الورقية' },
  { value: 'resources.html', label: 'بنك الموارد الرقمية والامتحانات السابقة' },
  { value: 'archive.html', label: 'أرشيف الفعاليات والأنشطة الجامعية' },
  { value: 'faculty.html', label: 'دليل الأساتذة والساعات المكتبية' },
  { value: 'guidance.html', label: 'شبكة التوجيه ومجموعات الواتساب' },
  { value: 'index.html', label: 'الصفحة الرئيسية' },
];

export default function AdminAnnouncementPage() {
  const { isAuthenticated, adminName, token, handleUnauthorized } = useAdminGuard();
  const { showToast } = useToast();

  const [text, setText] = useState('');
  const [btnText, setBtnText] = useState('التقديم المباشر');
  const [btnLink, setBtnLink] = useState('scholarship.html');
  const [active, setActive] = useState('نعم');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let activeReq = true;

    async function loadCurrent() {
      try {
        const data = await fetchGet({ req: 'announcement' });
        if (!activeReq || !data?.announcement) return;
        const ann = data.announcement;
        setText(ann.text || '');
        setBtnText(ann.btnText || 'التقديم المباشر');
        if (ann.btnLink) setBtnLink(ann.btnLink);
        const isDisabled = ann.active === false || String(ann.active).toLowerCase() === 'false';
        setActive(isDisabled ? 'لا' : 'نعم');
      } catch {}
    }

    loadCurrent();
    return () => {
      activeReq = false;
    };
  }, [isAuthenticated]);

  if (!isAuthenticated) return null;

  const isEnabled = active === 'نعم';

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'update_announcement',
        text: text.trim(),
        btnText: btnText.trim(),
        btnLink,
        active,
      });

      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }

      try {
        localStorage.removeItem('nadi_home_cache');
      } catch {}
      setSavedNotice(true);
      showToast('تم حفظ ونشر الإعلان بنجاح في المنصة!', 'success');
      setTimeout(() => setSavedNotice(false), 4000);
    } catch {
      showToast('تعذر الاتصال بالسيرفر، يرجى المحاولة ثانية', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminLayout
      title="إدارة الإعلانات"
      subtitle={adminName ? `المشرف: ${adminName}` : 'التحكم بالشريط التنبيهي أعلى المنصة'}
      footerLabel="إدارة الإعلانات"
      maxWidthClass="max-w-4xl"
    >
      {/* Live Preview */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            <span>معاينة حية ومباشرة للشريط كما يظهر في المنصة</span>
          </span>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
              isEnabled
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
            }`}
          >
            {isEnabled ? 'مفعل حالياً' : 'معطل ومخفي'}
          </span>
        </div>

        <div
          className={`rounded-2xl border border-gold-500/30 bg-amber-50 dark:bg-[#17120a] p-3.5 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm shadow-sm transition-all ${
            isEnabled ? '' : 'opacity-40'
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <span className="flex-shrink-0 p-1.5 rounded-md bg-gold-500/20 text-gold-600 dark:text-gold-400">
              <Bell className="w-4 h-4" />
            </span>
            <p className="text-slate-800 dark:text-amber-100/90 font-medium text-xs sm:text-sm">
              <strong className="text-gold-600 dark:text-gold-400">إعلان هام: </strong>
              <span>{text.trim() || 'اكتب نص الإعلان لمعاينته...'}</span>
            </p>
          </div>
          <div className="w-full sm:w-auto text-center px-4 py-1.5 rounded-lg bg-clubNavy-light dark:bg-gold-500 text-white dark:text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow shrink-0">
            <span>{btnText.trim() || 'زر الانتقال'}</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* Form Card */}
      <section className="p-5 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark shadow-sm space-y-6">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
          <span className="text-xs font-bold text-gold-500">التحكم المركزي</span>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1">
            تعديل بيانات ورابط الإعلان العاجل
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
          <div>
            <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
              نص الإعلان التنبيهي *
            </label>
            <textarea
              rows={3}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="اكتب نص الإعلان الذي سيظهر للطلاب في أعلى الموقع..."
              className="w-full text-xs p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 transition custom-scrollbar"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                نص الزر التفاعلي *
              </label>
              <input
                type="text"
                required
                value={btnText}
                onChange={(e) => setBtnText(e.target.value)}
                placeholder="مثال: التقديم المباشر، تصفح الكتب، استكشف..."
                className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                القسم المستهدف عند ضغط الزر *
              </label>
              <select
                required
                value={btnLink}
                onChange={(e) => setBtnLink(e.target.value)}
                className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 transition"
              >
                {TARGET_PAGES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0c1427] space-y-2">
            <label className="block text-xs font-bold text-slate-900 dark:text-white">
              تفعيل وعرض الإعلان في المنصة <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-6 sm:gap-8 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200">
                <input
                  type="radio"
                  name="annActiveRadio"
                  value="نعم"
                  checked={active === 'نعم'}
                  onChange={(e) => setActive(e.target.value)}
                  className="w-4 h-4 text-gold-500 focus:ring-gold-500 accent-gold-500"
                />
                <span>نعم (مفعل ومعروض للطلاب)</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200">
                <input
                  type="radio"
                  name="annActiveRadio"
                  value="لا"
                  checked={active === 'لا'}
                  onChange={(e) => setActive(e.target.value)}
                  className="w-4 h-4 text-gold-500 focus:ring-gold-500 accent-gold-500"
                />
                <span>لا (إخفاء وتعطيل الإعلان)</span>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            {savedNotice ? (
              <div className="text-xs font-bold text-emerald-500 flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4" />
                <span>تم حفظ ونشر الإعلان بنجاح في المنصة!</span>
              </div>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-clubNavy-light dark:bg-gold-500 text-white dark:text-slate-950 font-bold text-xs flex items-center justify-center gap-2 hover:opacity-95 transition shadow-md cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <span>جاري الحفظ والنشر...</span>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>حفظ ونشر التعديل فوراً</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </AdminLayout>
  );
}
