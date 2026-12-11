import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Calendar,
  ChevronLeft,
  EyeOff,
  FolderDown,
  Info,
  KeyRound,
  Lock,
  LogOut,
  MessageCircle,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { postAction, verifyAdminToken } from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import {
  clearAdminSession,
  getAdminSession,
  logoutAdminSession,
  setAdminSession,
} from '../../utils/adminAuth';

const HUB_SECTIONS = [
  {
    to: '/admin/books',
    title: 'إدارة مكتبة الكتب الورقية',
    desc: 'إضافة كتب جديدة، إدارة المخزون، معالجة طلبات الاستعارة والتبرعات، وسجل الإعارات والاسترداد.',
    cta: 'فتح لوحة الكتب',
    Icon: BookOpen,
    iconBg: 'bg-amber-500/10 text-amber-500',
  },
  {
    to: '/admin/activities',
    title: 'الأنشطة والفعاليات',
    desc: 'نشر ورش العمل والندوات، الرفع المباشر للألبومات بالسحب والإفلات، وخيارات العرض بالرئيسية والإخفاء.',
    cta: 'فتح لوحة الأنشطة',
    Icon: Calendar,
    iconBg: 'bg-blue-500/10 text-blue-500',
  },
  {
    to: '/admin/announcement',
    title: 'إدارة الإعلانات العاجلة',
    desc: 'تعديل نص الشريط التنبيهي أعلى المنصة، تغيير القسم المستهدف بنقرة واحدة، وتفعيل أو إخفاء الإعلان.',
    cta: 'فتح لوحة الإعلانات',
    Icon: Bell,
    iconBg: 'bg-gold-500/10 text-gold-500',
  },
  {
    to: '/admin/faculty',
    title: 'دليل الأساتذة والإدارة',
    desc: 'تحديث بيانات الكادر التعليمي، البريد الجامعي الرسمي، أماكن المكاتب، والساعات المكتبية للأساتذة.',
    cta: 'فتح لوحة الأساتذة',
    Icon: Users,
    iconBg: 'bg-emerald-500/10 text-emerald-500',
  },
  {
    to: '/admin/resources',
    title: 'الموارد والامتحانات',
    desc: 'إضافة نماذج الامتحانات النصفية والنهائية، الملخصات الشاملة، وروابط ملفات Google Drive للطلاب.',
    cta: 'فتح بنك الموارد',
    Icon: FolderDown,
    iconBg: 'bg-indigo-500/10 text-indigo-500',
  },
  {
    to: '/admin/guidance',
    title: 'التوجيه والمجموعات',
    desc: 'إدارة ممثلي الاختصاصات، المرشدين الأكاديميين للفرع، وروابط مجموعات الواتساب الرسمية لكل كلية.',
    cta: 'فتح شبكة التوجيه',
    Icon: MessageCircle,
    iconBg: 'bg-rose-500/10 text-rose-500',
  },
];

export default function AdminHubPage() {
  const [session, setSession] = useState(getAdminSession);
  const [sessionVerified, setSessionVerified] = useState(false);
  const [verifyingSession, setVerifyingSession] = useState(() => Boolean(getAdminSession()?.token));
  const [studentId, setStudentId] = useState('');
  const [passcode, setPasscode] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const notifRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('click', handleOutside);
    return () => document.removeEventListener('click', handleOutside);
  }, []);

  useEffect(() => {
    if (!session?.token) {
      setSessionVerified(false);
      setVerifyingSession(false);
      return undefined;
    }
    if (sessionVerified) {
      setVerifyingSession(false);
      return undefined;
    }
    let active = true;
    setVerifyingSession(true);

    async function verifyAndLoad() {
      const valid = await verifyAdminToken(session.token);
      if (!active) return;
      if (valid !== true) {
        if (valid === false) {
          clearAdminSession();
          setSession(null);
        } else {
          setLoginError('تعذر التحقق من الجلسة مع السيرفر، يرجى التحقق من الاتصال والمحاولة مجدداً.');
        }
        setSessionVerified(false);
        setVerifyingSession(false);
        return;
      }

      setSessionVerified(true);
      setVerifyingSession(false);

      try {
        const data = await postAction({ action: 'get_admin_notifications', adminToken: session.token });
        if (!active || !data) return;
        if (data.status === 'unauthorized') {
          clearAdminSession();
          setSession(null);
          setSessionVerified(false);
          return;
        }

        const items = [];
        if (Array.isArray(data.bookRequests) && data.bookRequests.length > 0) {
          items.push({
            title: 'طلبات كتب جديدة واردة',
            desc: `يوجد ${data.bookRequests.length} طلب استعارة أو تبرع بانتظار المراجعة.`,
            Icon: BookOpen,
            to: '/admin/books',
          });
        }
        if (Array.isArray(data.activities) && data.activities.length > 0) {
          const hiddenCount = data.activities.filter(
            (a) => (a['الحالة'] || a.status) === 'مخفي'
          ).length;
          if (hiddenCount > 0) {
            items.push({
              title: 'أنشطة مخفية في الأرشيف',
              desc: `لديك ${hiddenCount} نشاط معطل عن العرض للطلاب.`,
              Icon: EyeOff,
              to: '/admin/activities',
            });
          }
        }
        setNotifications(items);
      } catch {}
    }

    verifyAndLoad();
    return () => {
      active = false;
    };
  }, [session?.token, sessionVerified]);

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setLoginError('');
    setSubmitting(true);

    try {
      const data = await postAction({
        action: 'admin_login',
        studentId: studentId.trim(),
        passcode: passcode.trim(),
      });

      if (data?.status === 'success') {
        const adminName = data.adminName || 'مشرف معتمد';
        const token = data.adminToken || '';
        setAdminSession(adminName, token);
        setSessionVerified(true);
        setSession({ adminName, token });
        setStudentId('');
        setPasscode('');
      } else {
        setLoginError(data?.message || 'بيانات الدخول غير صحيحة');
      }
    } catch {
      setLoginError('تعذر الاتصال بالسيرفر للتحقق، يرجى المحاولة ثانية');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmLogout() {
    setLogoutModalOpen(false);
    await logoutAdminSession();
    setSessionVerified(false);
    setSession(null);
    setNotifications([]);
  }

  const headerActions = session && sessionVerified ? (
    <>
      <div className="relative" ref={notifRef}>
        <button
          type="button"
          onClick={() => setNotifOpen((p) => !p)}
          aria-label="الإشعارات"
          title="مركز التنبيهات"
          className="relative flex items-center justify-center p-0 w-8 h-8 sm:w-auto sm:h-auto sm:p-2 rounded-xl border border-slate-200 dark:border-clubNavy-borderDark bg-slate-100 dark:bg-[#131e3a] hover:border-gold-500/50 text-slate-700 dark:text-slate-300 transition shrink-0 cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          {notifications.length > 0 && (
            <span className="absolute top-1 right-1 sm:-top-1 sm:-right-1 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-gold-500 rounded-full border-2 border-white dark:border-[#080e1c]" />
          )}
        </button>

        {notifOpen && (
          <div className="absolute left-0 mt-2 w-72 sm:w-80 p-3.5 rounded-2xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-[#0c1427] shadow-2xl z-50 space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                مركز التنبيهات والإشعارات
              </span>
              <span className="text-[10px] font-bold text-gold-500 bg-gold-500/10 px-2 py-0.5 rounded-full">
                {notifications.length > 0 ? `${notifications.length} تنبيهات` : 'نشط'}
              </span>
            </div>
            <div className="space-y-2 text-xs max-h-60 overflow-y-auto custom-scrollbar">
              {notifications.length > 0 ? (
                notifications.map((item, idx) => (
                  <Link
                    key={idx}
                    to={item.to}
                    onClick={() => setNotifOpen(false)}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#131e3a] hover:bg-gold-500/10 flex items-start gap-2.5 transition block"
                  >
                    <div className="p-1.5 rounded-lg bg-gold-500/10 text-gold-500 shrink-0">
                      <item.Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="font-bold text-[11px] text-slate-800 dark:text-slate-200">
                        {item.title}
                      </p>
                      <p className="text-[10px] text-slate-400">{item.desc}</p>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#131e3a] flex items-start gap-2.5">
                  <div className="p-1.5 rounded-lg bg-gold-500/10 text-gold-500 shrink-0">
                    <Info className="w-3.5 h-3.5" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="font-bold text-[11px] text-slate-800 dark:text-slate-200">
                      المنظومة السحابية متصلة
                    </p>
                    <p className="text-[10px] text-slate-400">
                      تصلك هنا إشعارات وتنبيهات طلبات الكتب الورقية وحالات الأنشطة.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => setLogoutModalOpen(true)}
        title="تسجيل الخروج"
        className="flex items-center justify-center p-0 sm:px-3 sm:py-1.5 w-8 h-8 sm:w-auto sm:h-auto rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-600 hover:text-white text-rose-600 dark:text-rose-400 text-xs font-bold transition shrink-0 cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span className="hidden sm:inline mr-1.5">خروج</span>
      </button>
    </>
  ) : null;

  return (
    <AdminLayout
      title="بوابة المشرفين"
      subtitle="لوحة التحكم وإدارة خدمات منصة نادي الوفاء"
      footerLabel="بوابة الإدارة والتحكم"
      showBackButton={false}
      showHubLink={false}
      maxWidthClass="max-w-7xl"
      mainClassName="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 sm:py-8 flex items-center justify-center"
      headerActions={headerActions}
    >
      {verifyingSession ? (
        <div className="py-12 flex flex-col items-center gap-3 text-xs text-slate-400">
          <div className="w-8 h-8 rounded-full border-2 border-gold-500 border-t-transparent animate-spin" />
          <span>جاري التحقق من صلاحية الجلسة...</span>
        </div>
      ) : !session || !sessionVerified ? (
        <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-500">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              تسجيل دخول المشرفين
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              يرجى إدخال رقم ملفك الجامعي المسجل ورمز المرور السحابي الخاص بك.
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                رقم الملف الجامعي (Student ID) *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="مثال: 42130000"
                  className="w-full text-xs p-3 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 font-mono text-left"
                />
                <User className="w-4 h-4 text-slate-400 absolute top-3.5 right-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                الرمز السري الخاص *
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  dir="ltr"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-xs p-3 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 font-mono text-left"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute top-3.5 right-3 pointer-events-none" />
              </div>
            </div>

            {loginError && (
              <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs text-center font-medium">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-clubNavy-light dark:bg-gold-500 text-white dark:text-slate-950 font-bold text-xs flex items-center justify-center gap-2 hover:opacity-95 transition shadow-md cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <span>جاري التحقق من الصلاحيات...</span>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>التحقق والدخول إلى النظام</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
            <Link to="/" className="text-xs font-bold text-gold-500 hover:underline">
              العودة إلى البوابة الطلابية العامة
            </Link>
          </div>
        </div>
      ) : (
        <div className="w-full space-y-6 sm:space-y-8">
          <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold text-gold-500">الجلسة نشطة وموثقة</span>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5">
                أهلاً بك، {session.adminName}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                اختر القسم الذي تود إدارته وتحديث بياناته الحية في قاعدة البيانات.
              </p>
            </div>
            <Link
              to="/"
              className="self-start sm:self-auto px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#131e3a] hover:border-gold-500 text-xs font-bold text-slate-700 dark:text-slate-200 transition"
            >
              معاينة الموقع العام
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {HUB_SECTIONS.map((sec) => (
              <Link
                key={sec.to}
                to={sec.to}
                className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark hover:border-gold-500 transition group flex flex-col justify-between space-y-4 shadow-sm"
              >
                <div className="space-y-3">
                  <div
                    className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl ${sec.iconBg} flex items-center justify-center group-hover:scale-105 transition`}
                  >
                    <sec.Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                    {sec.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {sec.desc}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-gold-500">
                  <span>{sec.cta}</span>
                  <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {logoutModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLogoutModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm p-6 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-[#0c1427] shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="p-2.5 rounded-xl bg-rose-500/10">
                <LogOut className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                تأكيد تسجيل الخروج
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              هل أنت متأكد من رغبتك في تسجيل الخروج من لوحة تحكم المشرفين؟
            </p>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>نعم، خروج</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
