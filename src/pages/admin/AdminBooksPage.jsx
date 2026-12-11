import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookCheck,
  BookOpen,
  BookPlus,
  Check,
  CornerUpLeft,
  Inbox,
  Library,
  MessageCircle,
  Pencil,
  PlusCircle,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { fetchGet, postAction } from '../../api/client';
import AdminDeleteModal from '../../components/AdminDeleteModal';
import AdminLayout from '../../components/AdminLayout';
import { useToast } from '../../context/ToastContext';
import { ADMIN_LOANS_CACHE_KEY, useAdminGuard } from '../../utils/adminAuth';
import { getDirectWhatsAppUrl } from '../../utils/security';

const AVAIL_CACHE_KEY = 'nadi_avail_books_cache';
const LOANS_CACHE_KEY = ADMIN_LOANS_CACHE_KEY;
const BELL_DISMISSED_KEY = 'nadi_bell_dismissed_count';

const COLLEGE_OPTIONS = [
  { value: 'كلية الهندسة', label: 'كلية الهندسة (Engineering)' },
  { value: 'كلية إدارة الأعمال', label: 'كلية إدارة الأعمال (Business)' },
  { value: 'كلية الفنون والعلوم', label: 'كلية الفنون والعلوم (Arts & Sciences)' },
  { value: 'كلية التربية واللغات', label: 'كلية التربية واللغات (Education)' },
  { value: 'كلية الصيدلة', label: 'كلية الصيدلة (Pharmacy)' },
  { value: 'الجامعة اللبنانية الدولية', label: 'عام لكافة الكليات' },
];

const INITIAL_ADD_FORM = {
  title: '',
  courseName: '',
  courseCode: '',
  college: 'كلية الهندسة',
  copies: '1',
  desc: '',
};

function parseDonationInfo(rawText = '') {
  let title = rawText;
  let college = 'الجامعة اللبنانية الدولية';
  let desc = 'نسخة مقدمة عبر مبادرة التبرع بالكتب';

  if (rawText.includes('(المقرر:')) {
    const parts = rawText.split('(المقرر:');
    title = parts[0].trim();
    const detailsPart = parts[1] ? parts[1].replace(')', '').trim() : '';
    const segments = detailsPart.split('|').map((s) => s.trim());

    const courseInfo = segments[0] || '';
    segments.forEach((seg) => {
      if (seg.startsWith('الكلية:')) college = seg.replace('الكلية:', '').trim();
      else if (seg.startsWith('الطبعة:')) desc = seg.replace('الطبعة:', '').trim();
    });

    if (desc === 'نسخة مقدمة عبر مبادرة التبرع بالكتب') {
      desc = `معتمد لمقرر ${courseInfo} - بحالة ممتازة`;
    }
  }
  return { title, college, desc };
}

function readCached(key, storage = localStorage) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function AdminBooksPage() {
  const { isAuthenticated, adminName, token, handleUnauthorized } = useAdminGuard();
  const { showToast } = useToast();

  const [tab, setTab] = useState('add');
  const [availBooks, setAvailBooks] = useState(() => readCached(AVAIL_CACHE_KEY));
  const [loanedBooks, setLoanedBooks] = useState(() => readCached(LOANS_CACHE_KEY, sessionStorage));
  const [requests, setRequests] = useState([]);

  const [dismissedCount, setDismissedCount] = useState(() => {
    try {
      return parseInt(localStorage.getItem(BELL_DISMISSED_KEY) || '0', 10) || 0;
    } catch {
      return 0;
    }
  });
  const [notifOpen, setNotifOpen] = useState(false);

  const [addForm, setAddForm] = useState(INITIAL_ADD_FORM);
  const [addSubmitting, setAddSubmitting] = useState(false);

  const [editBookTarget, setEditBookTarget] = useState(null); // { index, oldTitle, form }
  const [editDonationTarget, setEditDonationTarget] = useState(null); // { index, req, form }
  const [donationSubmitting, setDonationSubmitting] = useState(false);
  const [deleteBookTarget, setDeleteBookTarget] = useState(null); // { index, title }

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

  const fetchAvailable = useCallback(async () => {
    try {
      const data = await fetchGet({ req: 'availableBooks' });
      if (Array.isArray(data?.availableBooks)) {
        setAvailBooks(data.availableBooks);
        try {
          localStorage.setItem(AVAIL_CACHE_KEY, JSON.stringify(data.availableBooks));
        } catch {}
      }
    } catch {}
  }, []);

  const fetchLoaned = useCallback(async () => {
    if (!token) return;
    try {
      const data = await postAction({ action: 'get_loaned_books', adminToken: token });
      if (data?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      if (Array.isArray(data?.loanedBooks)) {
        setLoanedBooks(data.loanedBooks);
        try {
          sessionStorage.setItem(LOANS_CACHE_KEY, JSON.stringify(data.loanedBooks));
          localStorage.removeItem(LOANS_CACHE_KEY);
        } catch {}
      }
    } catch {}
  }, [token, handleUnauthorized]);

  const fetchRequests = useCallback(async () => {
    if (!token) return;
    try {
      const data = await postAction({ action: 'get_book_requests', adminToken: token });
      if (data?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      if (Array.isArray(data?.bookRequests)) {
        setRequests(data.bookRequests);
      }
    } catch {}
  }, [token, handleUnauthorized]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    fetchAvailable();
    fetchLoaned();
    fetchRequests();

    const interval = setInterval(fetchRequests, 6000);
    return () => clearInterval(interval);
  }, [isAuthenticated, fetchAvailable, fetchLoaned, fetchRequests]);

  if (!isAuthenticated) return null;

  const unseenCount = Math.max(0, requests.length - dismissedCount);

  function toggleNotifPanel() {
    setNotifOpen((prev) => {
      const opening = !prev;
      if (opening) {
        setDismissedCount(requests.length);
        try {
          localStorage.setItem(BELL_DISMISSED_KEY, String(requests.length));
        } catch {}
      }
      return opening;
    });
  }

  function handleTabSwitch(nextTab) {
    setTab(nextTab);
    if (nextTab === 'manage') fetchAvailable();
    if (nextTab === 'requests') fetchRequests();
    if (nextTab === 'loans') fetchLoaned();
  }

  async function handleAddSubmit(e) {
    e.preventDefault();
    setAddSubmitting(true);

    const title = addForm.title.trim();
    const courseName = addForm.courseName.trim();
    const courseCode = addForm.courseCode.trim().toUpperCase();
    const college = addForm.college;
    const copies = String(addForm.copies).trim();
    const userDesc = addForm.desc.trim();

    let combinedDesc = `مقرر: ${courseName} (${courseCode})`;
    if (userDesc) combinedDesc += ` • ${userDesc}`;

    const newBook = {
      'عنوان الكتاب': title,
      الكلية: college,
      'الوصف والطبعة': combinedDesc,
      'عدد النسخ': copies,
    };

    const nextAvail = [...availBooks, newBook];
    setAvailBooks(nextAvail);
    try {
      localStorage.setItem(AVAIL_CACHE_KEY, JSON.stringify(nextAvail));
    } catch {}

    setAddForm(INITIAL_ADD_FORM);
    setTab('manage');

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'add_book',
        title,
        college,
        desc: combinedDesc,
        copies,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم إدراج الكتاب في المخزون بنجاح.', 'success');
    } catch {
      showToast('تعذر الاتصال بالسيرفر، تم التحديث محلياً مؤقتاً.', 'error');
    } finally {
      setAddSubmitting(false);
    }
  }

  function openEditBook(index) {
    const book = availBooks[index];
    if (!book) return;
    setEditBookTarget({
      index,
      oldTitle: book['عنوان الكتاب'] || '',
      form: {
        title: book['عنوان الكتاب'] || '',
        college: book['الكلية'] || 'كلية الهندسة',
        copies: book['عدد النسخ'] || '1',
        desc: book['الوصف والطبعة'] || '',
      },
    });
  }

  async function handleEditBookSubmit(e) {
    e.preventDefault();
    if (!editBookTarget) return;

    const updated = {
      'عنوان الكتاب': editBookTarget.form.title.trim(),
      الكلية: editBookTarget.form.college,
      'عدد النسخ': String(editBookTarget.form.copies).trim(),
      'الوصف والطبعة': editBookTarget.form.desc.trim(),
    };

    const nextAvail = availBooks.map((b, i) =>
      i === editBookTarget.index ? { ...b, ...updated } : b
    );
    setAvailBooks(nextAvail);
    try {
      localStorage.setItem(AVAIL_CACHE_KEY, JSON.stringify(nextAvail));
    } catch {}

    const oldTitle = editBookTarget.oldTitle;
    setEditBookTarget(null);

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'edit_book',
        originalTitle: oldTitle,
        title: updated['عنوان الكتاب'],
        college: updated['الكلية'],
        desc: updated['الوصف والطبعة'],
        copies: updated['عدد النسخ'],
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم حفظ تعديلات الكتاب بنجاح.', 'success');
    } catch {
      showToast('تعذر حفظ التعديلات سحابياً.', 'error');
    }
  }

  async function handleConfirmDeleteBook() {
    if (!deleteBookTarget) return;
    const { index, title } = deleteBookTarget;
    setDeleteBookTarget(null);

    const nextAvail = availBooks.filter((_, i) => i !== index);
    setAvailBooks(nextAvail);
    try {
      localStorage.setItem(AVAIL_CACHE_KEY, JSON.stringify(nextAvail));
    } catch {}

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'delete_book',
        title,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم حذف الكتاب من الكتب المتوفرة.', 'success');
    } catch {
      showToast('تعذر الحذف من السيرفر.', 'error');
    }
  }

  async function handleReturnBook(index) {
    const target = loanedBooks[index];
    if (!target) return;

    const bookTitle = target['عنوان الكتاب'] || '';
    const college = target['الكلية'] || 'عام';
    const studentId = target['رقم ملف المستعير'] || '';
    const phone = target['رقم هاتف المستعير'] || '';

    const nextLoans = loanedBooks.filter((_, i) => i !== index);
    setLoanedBooks(nextLoans);
    try {
      sessionStorage.setItem(LOANS_CACHE_KEY, JSON.stringify(nextLoans));
    } catch {}

    const nextAvail = [
      ...availBooks,
      {
        'عنوان الكتاب': bookTitle,
        الكلية: college,
        'الوصف والطبعة': 'نسخة مستردة بحالة ممتازة',
        'عدد النسخ': '1',
      },
    ];
    setAvailBooks(nextAvail);
    try {
      localStorage.setItem(AVAIL_CACHE_KEY, JSON.stringify(nextAvail));
    } catch {}

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'return_book',
        bookTitle,
        studentId,
        phone,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم تأكيد استرداد الكتاب وإرجاعه للمخزون.', 'success');
    } catch {
      showToast('تعذر تحديث الاسترداد على السيرفر.', 'error');
    }
  }

  async function handleApproveBorrowDirect(index) {
    const target = requests[index];
    if (!target) return;

    const bookTitle = (target['عنوان الكتاب / المقرر'] || '').trim();
    const studentName = target['الاسم الكامل'] || '';
    const phone = target['رقم الهاتف'] || '';
    const studentId = target['رقم الملف ID'] || '';

    const availIndex = availBooks.findIndex(
      (b) => (b['عنوان الكتاب'] || '').trim().toLowerCase() === bookTitle.toLowerCase()
    );
    let college = 'عام';
    if (availIndex !== -1) {
      college = availBooks[availIndex]['الكلية'] || 'عام';
      const nextAvail = availBooks.filter((_, i) => i !== availIndex);
      setAvailBooks(nextAvail);
      try {
        localStorage.setItem(AVAIL_CACHE_KEY, JSON.stringify(nextAvail));
      } catch {}
    }

    const nextLoans = [
      ...loanedBooks,
      {
        'عنوان الكتاب': bookTitle,
        الكلية: college,
        'اسم المستعير': studentName,
        'رقم هاتف المستعير': phone,
        'رقم ملف المستعير': studentId,
        'تاريخ الاستعارة': 'الآن',
      },
    ];
    setLoanedBooks(nextLoans);
    try {
      sessionStorage.setItem(LOANS_CACHE_KEY, JSON.stringify(nextLoans));
    } catch {}

    setRequests((prev) => prev.filter((_, i) => i !== index));

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'approve_book_borrow',
        bookTitle,
        studentName,
        phone,
        studentId,
        college,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تمت الموافقة على طلب الاستعارة.', 'success');
    } catch {
      showToast('تعذر اعتماد الطلب على السيرفر.', 'error');
    }
  }

  async function handleApproveDonationDirect(index) {
    const target = requests[index];
    if (!target) return;

    const rawBook = target['عنوان الكتاب / المقرر'] || '';
    const parsed = parseDonationInfo(rawBook);

    const nextAvail = [
      ...availBooks,
      {
        'عنوان الكتاب': parsed.title,
        الكلية: parsed.college,
        'الوصف والطبعة': parsed.desc,
        'عدد النسخ': '1',
      },
    ];
    setAvailBooks(nextAvail);
    try {
      localStorage.setItem(AVAIL_CACHE_KEY, JSON.stringify(nextAvail));
    } catch {}

    setRequests((prev) => prev.filter((_, i) => i !== index));

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'approve_book_donation',
        title: parsed.title,
        college: parsed.college,
        desc: parsed.desc,
        copies: '1',
        studentId: target['رقم الملف ID'] || '',
        phone: target['رقم الهاتف'] || '',
        originalRequestTitle: rawBook,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم قبول ونشر الكتاب المتبرع به.', 'success');
    } catch {
      showToast('تعذر نشر التبرع على السيرفر.', 'error');
    }
  }

  function openEditDonation(index) {
    const target = requests[index];
    if (!target) return;
    const rawBook = target['عنوان الكتاب / المقرر'] || '';
    const parsed = parseDonationInfo(rawBook);
    setEditDonationTarget({
      index,
      req: target,
      form: {
        title: parsed.title,
        college: parsed.college,
        desc: parsed.desc,
        copies: '1',
      },
    });
  }

  async function handleEditDonationSubmit(e) {
    e.preventDefault();
    if (!editDonationTarget) return;
    setDonationSubmitting(true);

    const { index, req, form } = editDonationTarget;
    const newBook = {
      'عنوان الكتاب': form.title.trim(),
      الكلية: form.college,
      'الوصف والطبعة': form.desc.trim(),
      'عدد النسخ': String(form.copies).trim(),
    };

    const nextAvail = [...availBooks, newBook];
    setAvailBooks(nextAvail);
    try {
      localStorage.setItem(AVAIL_CACHE_KEY, JSON.stringify(nextAvail));
    } catch {}

    setRequests((prev) => prev.filter((_, i) => i !== index));
    setEditDonationTarget(null);

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'approve_book_donation',
        title: newBook['عنوان الكتاب'],
        college: newBook['الكلية'],
        desc: newBook['الوصف والطبعة'],
        copies: newBook['عدد النسخ'],
        studentId: req['رقم الملف ID'] || '',
        phone: req['رقم الهاتف'] || '',
        originalRequestTitle: req['عنوان الكتاب / المقرر'] || '',
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم مراجعة التبرع ونشره بنجاح.', 'success');
    } catch {
      showToast('تعذر نشر التبرع على السيرفر.', 'error');
    } finally {
      setDonationSubmitting(false);
    }
  }

  async function handleDeleteRequest(index) {
    const target = requests[index];
    if (!target) return;

    const bookTitle = target['عنوان الكتاب / المقرر'] || '';
    const sId = target['رقم الملف ID'] || '';
    const phone = target['رقم الهاتف'] || '';

    setRequests((prev) => prev.filter((_, i) => i !== index));

    try {
      const resData = await postAction({
        adminToken: token,
        action: 'delete_book_request',
        studentId: sId,
        phone,
        bookTitle,
      });
      if (resData?.status === 'unauthorized') {
        handleUnauthorized();
        return;
      }
      showToast('تم رفض الطلب وإزالته.', 'info');
    } catch {
      showToast('تعذر حذف الطلب من السيرفر.', 'error');
    }
  }

  const bellAction = (
    <div className="relative" ref={notifRef}>
      <button
        type="button"
        onClick={toggleNotifPanel}
        title="طلبات الكتب الواردة"
        className="relative p-2 rounded-xl border border-slate-200 dark:border-clubNavy-borderDark bg-slate-100 dark:bg-[#131e3a] hover:border-gold-500/50 text-slate-700 dark:text-slate-200 transition shrink-0 cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unseenCount > 0 && (
          <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-rose-600 text-white min-w-[18px] text-center leading-none shadow-sm">
            {unseenCount}
          </span>
        )}
      </button>

      {notifOpen && (
        <div className="absolute left-0 mt-2 w-72 sm:w-96 rounded-2xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-[#0c1427] shadow-2xl p-4 z-50 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Inbox className="w-4 h-4 text-gold-500" />
              <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                طلبات واستعارات واردة
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setNotifOpen(false)}
              className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 custom-scrollbar">
            {requests.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                لا توجد طلبات جديدة حالياً.
              </div>
            ) : (
              [...requests]
                .reverse()
                .slice(0, 8)
                .map((req, idx) => {
                  const rawType = req['نوع الطلب'] || 'طلب استعارة';
                  const isDonate = rawType.includes('تبرع');
                  return (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#111b33] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5 overflow-hidden">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              isDonate
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {rawType}
                          </span>
                          <span className="text-[10px] text-slate-400 truncate">
                            {req['تاريخ الإرسال'] || ''}
                          </span>
                        </div>
                        <h5 className="font-bold text-slate-900 dark:text-white truncate">
                          {req['عنوان الكتاب / المقرر'] || 'كتاب'}
                        </h5>
                        <p className="text-[11px] text-slate-400 truncate">
                          {req['الاسم الكامل'] || 'طالب'}
                        </p>
                      </div>
                    </div>
                  );
                })
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
            <button
              type="button"
              onClick={() => {
                handleTabSwitch('requests');
                setNotifOpen(false);
              }}
              className="text-[11px] font-bold text-gold-500 hover:underline cursor-pointer"
            >
              الانتقال إلى تبويب إدارة الطلبات الكامل
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <AdminLayout
      title="إدارة مكتبة الكتب"
      subtitle={adminName ? `المشرف: ${adminName}` : 'المخزون وطلبات الاستعارة والتبرع'}
      footerLabel="إدارة مكتبة الكتب"
      headerActions={bellAction}
    >
      {/* 4 Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5 w-full">
        <button
          type="button"
          onClick={() => handleTabSwitch('add')}
          className={`p-3 sm:px-4 sm:py-2.5 rounded-xl text-xs font-bold transition shadow-sm flex items-center justify-between gap-1.5 border cursor-pointer ${
            tab === 'add'
              ? 'bg-clubNavy-light text-white dark:bg-gold-500 dark:text-slate-950 border-transparent'
              : 'bg-white dark:bg-clubNavy-cardDark border-slate-200 dark:border-clubNavy-borderDark text-slate-600 dark:text-slate-300 hover:border-gold-500'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <BookPlus className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">إضافة كتاب</span>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-white/20 dark:bg-black/20 text-current">
            +إدخال
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('manage')}
          className={`p-3 sm:px-4 sm:py-2.5 rounded-xl text-xs font-bold transition shadow-sm flex items-center justify-between gap-1.5 border cursor-pointer ${
            tab === 'manage'
              ? 'bg-clubNavy-light text-white dark:bg-gold-500 dark:text-slate-950 border-transparent'
              : 'bg-white dark:bg-clubNavy-cardDark border-slate-200 dark:border-clubNavy-borderDark text-slate-600 dark:text-slate-300 hover:border-gold-500'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <Library className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">الكتب المتوفرة</span>
          </div>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
            {availBooks.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('requests')}
          className={`p-3 sm:px-4 sm:py-2.5 rounded-xl text-xs font-bold transition shadow-sm flex items-center justify-between gap-1.5 border cursor-pointer ${
            tab === 'requests'
              ? 'bg-clubNavy-light text-white dark:bg-gold-500 dark:text-slate-950 border-transparent'
              : 'bg-white dark:bg-clubNavy-cardDark border-slate-200 dark:border-clubNavy-borderDark text-slate-600 dark:text-slate-300 hover:border-gold-500'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <Inbox className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">طلبات الواردة</span>
          </div>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500/20 text-rose-500 font-mono">
            {requests.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('loans')}
          className={`p-3 sm:px-4 sm:py-2.5 rounded-xl text-xs font-bold transition shadow-sm flex items-center justify-between gap-1.5 border cursor-pointer ${
            tab === 'loans'
              ? 'bg-clubNavy-light text-white dark:bg-gold-500 dark:text-slate-950 border-transparent'
              : 'bg-white dark:bg-clubNavy-cardDark border-slate-200 dark:border-clubNavy-borderDark text-slate-600 dark:text-slate-300 hover:border-gold-500'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <BookCheck className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">سجل الإعارات</span>
          </div>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-500 font-mono">
            {loanedBooks.length}
          </span>
        </button>
      </div>

      {/* Tab 1: Add Book */}
      {tab === 'add' && (
        <section className="p-5 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark shadow-sm space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <span className="text-xs font-bold text-gold-500">
              إدخال مباشر إلى ورقة الكتب_المتوفرة
            </span>
            <h2 className="text-lg font-black text-slate-900 dark:text-white mt-1">
              إضافة مرجع أو كتاب ورقي جديد للمخزون
            </h2>
          </div>

          <form onSubmit={handleAddSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1">
                عنوان الكتاب أو المرجع الأكاديمي *
              </label>
              <input
                type="text"
                required
                value={addForm.title}
                onChange={(e) => setAddForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="مثال: Physics for Scientists and Engineers"
                className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">اسم المادة أو المقرر الأكاديمي *</label>
                <input
                  type="text"
                  required
                  value={addForm.courseName}
                  onChange={(e) => setAddForm((p) => ({ ...p, courseName: e.target.value }))}
                  placeholder="مثال: فيزياء عامة أو Calculus II"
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
                  value={addForm.courseCode}
                  onChange={(e) => setAddForm((p) => ({ ...p, courseCode: e.target.value }))}
                  placeholder="مثال: PHY 200 أو MATH 210"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 text-left font-mono uppercase"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                <label className="block text-xs font-bold mb-1">عدد النسخ المتوفرة حالياً *</label>
                <input
                  type="number"
                  min={1}
                  required
                  dir="ltr"
                  value={addForm.copies}
                  onChange={(e) => setAddForm((p) => ({ ...p, copies: e.target.value }))}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 text-left font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                الوصف أو الطبعة المعتمدة (اختياري)
              </label>
              <input
                type="text"
                value={addForm.desc}
                onChange={(e) => setAddForm((p) => ({ ...p, desc: e.target.value }))}
                placeholder="مثال: الطبعة التاسعة، بحالة ممتازة (يمكن تركه فارغاً)"
                className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
              />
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
                    <span>إدراج في الكتب المتوفرة فوراً</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Tab 2: Available Books */}
      {tab === 'manage' && (
        <section className="p-5 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                قائمة الكتب المتوفرة بالمكتبة
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                البيانات الحية المأخوذة من ورقة «الكتب_المتوفرة»
              </p>
            </div>
            <button
              type="button"
              onClick={fetchAvailable}
              className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-gold-500 text-xs font-bold transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تحديث</span>
            </button>
          </div>

          <div className="space-y-3 min-h-[140px]">
            {availBooks.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                لا توجد كتب متوفرة حالياً في ورقة «الكتب_المتوفرة».
              </div>
            ) : (
              availBooks.map((book, index) => (
                <div
                  key={`${index}-${book['عنوان الكتاب']}`}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-clubNavy-borderDark bg-slate-50/50 dark:bg-[#0c1427] flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-gold-500/40 transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400">
                        {book['الكلية'] || 'عام'}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        متوفر للاستلام
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        النسخ المتاحة: {book['عدد النسخ'] || '1'}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      {book['عنوان الكتاب'] || 'بدون عنوان'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xl">
                      {book['الوصف والطبعة'] || ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => openEditBook(index)}
                      className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-gold-500 hover:text-slate-950 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>تعديل</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteBookTarget({ index, title: book['عنوان الكتاب'] || '' })
                      }
                      className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-600 text-rose-600 hover:text-white dark:text-rose-400 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* Tab 3: Requests */}
      {tab === 'requests' && (
        <section className="p-5 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                طلبات الاستعارة والتبرعات بالكتب
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">الطلبات الواردة في ورقة «الكتب»</p>
            </div>
            <button
              type="button"
              onClick={fetchRequests}
              className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-gold-500 text-xs font-bold transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تحديث الطلبات</span>
            </button>
          </div>

          <div className="space-y-3 min-h-[140px]">
            {requests.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                لا توجد طلبات استعارة أو تبرعات مسجلة حالياً في قاعدة البيانات.
              </div>
            ) : (
              requests.map((req, index) => {
                const rawType = req['نوع الطلب'] || 'طلب استعارة';
                const rawPhone = req['رقم الهاتف'] || '';
                const isDonate = rawType.includes('تبرع');
                const directWaLink = getDirectWhatsAppUrl(rawPhone);

                return (
                  <div
                    key={`${index}-${req['تاريخ الإرسال'] || ''}`}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-clubNavy-borderDark bg-slate-50/50 dark:bg-[#0c1427] flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-gold-500/40 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                            isDonate
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {rawType}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {req['تاريخ الإرسال'] || ''}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                        {req['عنوان الكتاب / المقرر'] || 'كتاب'}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        الاسم:{' '}
                        <strong className="text-gold-500 font-bold">
                          {req['الاسم الكامل'] || 'طالب'}
                        </strong>{' '}
                        • الهاتف:{' '}
                        <span className="font-mono text-slate-700 dark:text-slate-200" dir="ltr">
                          {rawPhone}
                        </span>{' '}
                        • الملف:{' '}
                        <span className="font-mono text-slate-400">
                          {req['رقم الملف ID'] || 'غير محدد'}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 flex-wrap">
                      {isDonate ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleApproveDonationDirect(index)}
                            title="قبول ونشر في الكتب المتوفرة"
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 transition shadow-sm cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>قبول ونشر</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditDonation(index)}
                            className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-gold-500 hover:text-slate-950 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>تعديل</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleApproveBorrowDirect(index)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 transition shadow-sm cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>قبول</span>
                        </button>
                      )}

                      {directWaLink && (
                        <a
                          href={directWaLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white text-xs font-bold flex items-center gap-1.5 transition border border-emerald-500/30"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>واتساب</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeleteRequest(index)}
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-600 text-rose-600 hover:text-white dark:text-rose-400 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>رفض</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* Tab 4: Loaned Books */}
      {tab === 'loans' && (
        <section className="p-5 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-clubNavy-cardDark shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                سجل الكتب المعارة حالياً
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                البيانات الحية المأخوذة من ورقة «الكتب_المستعارة»
              </p>
            </div>
            <button
              type="button"
              onClick={fetchLoaned}
              className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-gold-500 text-xs font-bold transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تحديث السجل</span>
            </button>
          </div>

          <div className="space-y-3 min-h-[140px]">
            {loanedBooks.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                لا توجد إعارات نشطة مسجلة حالياً في ورقة «الكتب_المستعارة».
              </div>
            ) : (
              loanedBooks.map((item, index) => {
                const borrowerPhone = item['رقم هاتف المستعير'] || '';
                const borrowerId = item['رقم ملف المستعير'] || '';
                const loanDate = item['تاريخ الاستعارة'] || '';
                const directWaLink = getDirectWhatsAppUrl(borrowerPhone);

                return (
                  <div
                    key={`${index}-${item['عنوان الكتاب']}`}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-clubNavy-borderDark bg-slate-50/50 dark:bg-[#0c1427] flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-gold-500/40 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400">
                          مُعار حالياً
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400">
                          {item['الكلية'] || 'عام'}
                        </span>
                        {loanDate && (
                          <span className="text-[11px] text-slate-400 font-mono">{loanDate}</span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                        {item['عنوان الكتاب'] || 'بدون عنوان'}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        المستعير:{' '}
                        <strong className="text-gold-500 font-bold">
                          {item['اسم المستعير'] || 'طالب مستعير'}
                        </strong>
                        {borrowerPhone && (
                          <>
                            {' '}
                            • الهاتف:{' '}
                            <span
                              className="font-mono text-slate-700 dark:text-slate-200"
                              dir="ltr"
                            >
                              {borrowerPhone}
                            </span>
                          </>
                        )}
                        {borrowerId && (
                          <>
                            {' '}
                            • الملف: <span className="font-mono text-slate-400">{borrowerId}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 flex-wrap">
                      {directWaLink && (
                        <a
                          href={directWaLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="محادثة واتساب مباشرة"
                          className="px-3.5 py-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white text-xs font-bold flex items-center gap-1.5 transition border border-emerald-500/30"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>مراسلة للاسترداد</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleReturnBook(index)}
                        title="إرجاع الكتاب للمكتبة وحذفه من المستعارة"
                        className="px-3.5 py-2 rounded-xl bg-clubNavy-light hover:bg-clubNavy-light/90 dark:bg-gold-500 dark:hover:bg-gold-600 text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1.5 transition shadow-sm cursor-pointer"
                      >
                        <CornerUpLeft className="w-3.5 h-3.5" />
                        <span>تأكيد الاسترداد (إرجاع)</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* Edit Available Book Modal */}
      {editBookTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditBookTarget(null);
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-xl my-8 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-[#0c1427] shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                تعديل بيانات الكتاب في المخزون
              </h3>
              <button
                type="button"
                onClick={() => setEditBookTarget(null)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-red-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditBookSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold mb-1">عنوان الكتاب أو المرجع *</label>
                <input
                  type="text"
                  required
                  value={editBookTarget.form.title}
                  onChange={(e) =>
                    setEditBookTarget((p) => ({
                      ...p,
                      form: { ...p.form, title: e.target.value },
                    }))
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">الكلية *</label>
                  <select
                    required
                    value={editBookTarget.form.college}
                    onChange={(e) =>
                      setEditBookTarget((p) => ({
                        ...p,
                        form: { ...p.form, college: e.target.value },
                      }))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                  >
                    {COLLEGE_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.value === 'الجامعة اللبنانية الدولية' ? 'عام لكافة الكليات' : c.value}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">عدد النسخ المتوفرة *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    dir="ltr"
                    value={editBookTarget.form.copies}
                    onChange={(e) =>
                      setEditBookTarget((p) => ({
                        ...p,
                        form: { ...p.form, copies: e.target.value },
                      }))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 font-mono text-left"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">تفاصيل المقرر والطبعة *</label>
                <input
                  type="text"
                  required
                  value={editBookTarget.form.desc}
                  onChange={(e) =>
                    setEditBookTarget((p) => ({
                      ...p,
                      form: { ...p.form, desc: e.target.value },
                    }))
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditBookTarget(null)}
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

      {/* Edit & Approve Donation Modal */}
      {editDonationTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditDonationTarget(null);
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-xl my-8 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-clubNavy-borderDark bg-white dark:bg-[#0c1427] shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                مراجعة وتعديل بيانات التبرع قبل النشر
              </h3>
              <button
                type="button"
                onClick={() => setEditDonationTarget(null)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-red-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditDonationSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold mb-1">عنوان الكتاب أو المرجع *</label>
                <input
                  type="text"
                  required
                  value={editDonationTarget.form.title}
                  onChange={(e) =>
                    setEditDonationTarget((p) => ({
                      ...p,
                      form: { ...p.form, title: e.target.value },
                    }))
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">الكلية التابع لها *</label>
                  <select
                    required
                    value={editDonationTarget.form.college}
                    onChange={(e) =>
                      setEditDonationTarget((p) => ({
                        ...p,
                        form: { ...p.form, college: e.target.value },
                      }))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                  >
                    {COLLEGE_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.value === 'الجامعة اللبنانية الدولية' ? 'عام لكافة الكليات' : c.value}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">عدد النسخ *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    dir="ltr"
                    value={editDonationTarget.form.copies}
                    onChange={(e) =>
                      setEditDonationTarget((p) => ({
                        ...p,
                        form: { ...p.form, copies: e.target.value },
                      }))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 text-left font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">الوصف أو الطبعة *</label>
                <input
                  type="text"
                  required
                  value={editDonationTarget.form.desc}
                  onChange={(e) =>
                    setEditDonationTarget((p) => ({
                      ...p,
                      form: { ...p.form, desc: e.target.value },
                    }))
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500"
                />
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditDonationTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={donationSubmitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-60"
                >
                  {donationSubmitting ? (
                    <span>جاري النشر...</span>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>تأكيد ونشر بالمتوفرة فوراً</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminDeleteModal
        isOpen={Boolean(deleteBookTarget)}
        message={
          deleteBookTarget
            ? `هل أنت متأكد من حذف كتاب (${deleteBookTarget.title}) من الكتب المتوفرة نهائياً؟`
            : ''
        }
        onCancel={() => setDeleteBookTarget(null)}
        onConfirm={handleConfirmDeleteBook}
      />
    </AdminLayout>
  );
}
