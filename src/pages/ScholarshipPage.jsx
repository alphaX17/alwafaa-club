import { useEffect, useRef, useState } from 'react';
import { CheckCircle, GraduationCap, Lock, Send, ShieldAlert, User } from 'lucide-react';
import { fetchGet, postAction } from '../api/client';
import Layout from '../components/Layout';
import {
  BlurTextReveal,
  MagneticButton,
  useCardStagger,
} from '../components/motion/ReactBits';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';

const SCHOLARSHIP_STATUS_KEY = 'club_scholarship_status';
const SCHOLARSHIP_COOLDOWN_KEY = 'nadi_scholarship_last_sub';
const COOLDOWN_MS = 60000;

const FATHER_JOB_OPTIONS = [
  { value: 'أستاذ رسمي (ملاك)', labelKey: 'scholarship.jobOfficialTeacher' },
  { value: 'أستاذ رسمي متعاقد', labelKey: 'scholarship.jobContractTeacher' },
  { value: 'أستاذ (قطاع خاص)', labelKey: 'scholarship.jobPrivateTeacher' },
  { value: 'قوى أمن (جيش/درك/أمن عام..)', labelKey: 'scholarship.jobSecurity' },
  { value: 'موظف (قطاع عام)', labelKey: 'scholarship.jobPublicEmployee' },
  { value: 'موظف (قطاع خاص)', labelKey: 'scholarship.jobPrivateEmployee' },
  { value: 'عمل حرّ (تجارة..)', labelKey: 'scholarship.jobFreelance' },
  { value: 'مهن حرّة (مهندس/طبيب/محامي..)', labelKey: 'scholarship.jobProfessional' },
  {
    value: 'مهني أو حرفي (ميكانيكي/نجار/حداد/كهربائي/ديلفري/بلات...',
    labelKey: 'scholarship.jobCraftsman',
  },
  { value: 'مزارع', labelKey: 'scholarship.jobFarmer' },
  { value: 'عامل يومي', labelKey: 'scholarship.jobDailyWorker' },
  { value: 'متقاعد (قطاع عام)', labelKey: 'scholarship.jobRetiredPublic' },
  { value: 'متقاعد (قوى أمنية)', labelKey: 'scholarship.jobRetiredMilitary' },
  { value: 'لا يعمل', labelKey: 'scholarship.jobUnemployed' },
  { value: 'غير ذلك', labelKey: 'scholarship.jobOther', spanTwo: true },
];

const ACADEMIC_YEAR_OPTIONS = [
  { value: 'الأولى', labelKey: 'scholarship.year1' },
  { value: 'الثانية', labelKey: 'scholarship.year2' },
  { value: 'الثالثة', labelKey: 'scholarship.year3' },
  { value: 'ماستر 1', labelKey: 'scholarship.yearM1' },
  { value: 'ماستر 2', labelKey: 'scholarship.yearM2' },
  { value: 'أخرى', labelKey: 'scholarship.yearOther' },
];

const INITIAL_FORM = {
  fullName: '',
  fatherName: '',
  lastName: '',
  motherName: '',
  originTown: '',
  currentAddress: '',
  gender: '',
  birthDate: '',
  phone: '',
  fatherJob: '',
  university: '',
  major: '',
  academicYear: '',
  studentId: '',
  bacGrade: '',
  hasScholarship: '',
  reason: '',
  honeypot: '',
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

function readCachedScholarshipStatus() {
  try {
    const cached = localStorage.getItem(SCHOLARSHIP_STATUS_KEY);
    if (cached !== null && cached !== undefined) {
      return normalizeScholarshipStatus(cached);
    }
  } catch {}
  return true;
}

function LabelWithRequired({ text }) {
  const clean = String(text || '');
  if (clean.endsWith('*')) {
    return (
      <>
        {clean.slice(0, -1).trimEnd()} <span className="text-red-500">*</span>
      </>
    );
  }
  return clean;
}

export default function ScholarshipPage() {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [isOpen, setIsOpen] = useState(readCachedScholarshipStatus);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const successNoticeRef = useRef(null);
  const scopeRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function syncStatus() {
      try {
        const data = await fetchGet({ req: 'scholarship_status' });
        if (!active) return;
        const currentStatus = normalizeScholarshipStatus(data);
        setIsOpen(currentStatus);
        try {
          localStorage.setItem(SCHOLARSHIP_STATUS_KEY, currentStatus ? 'open' : 'closed');
        } catch {}
      } catch {
        // Retain cached status if offline
      }
    }

    syncStatus();
    return () => {
      active = false;
    };
  }, []);

  function updateField(field) {
    return (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!isOpen) {
      showToast(t('scholarship.closedToast'), 'error');
      return;
    }

    try {
      const lastSub = parseInt(localStorage.getItem(SCHOLARSHIP_COOLDOWN_KEY) || '0', 10);
      const now = Date.now();
      if (now - lastSub < COOLDOWN_MS) {
        const remainingSec = Math.ceil((COOLDOWN_MS - (now - lastSub)) / 1000);
        showToast(t('scholarship.cooldownToast', { seconds: remainingSec }), 'error');
        return;
      }
    } catch {}

    if (form.honeypot.trim() !== '') {
      setSubmitSuccess(true);
      setForm(INITIAL_FORM);
      setTimeout(() => {
        successNoticeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
      return;
    }

    setSubmitting(true);
    try {
      const res = await postAction({
        formType: 'scholarship',
        honeypot: form.honeypot,
        fullName: form.fullName,
        fatherName: form.fatherName,
        lastName: form.lastName,
        motherName: form.motherName,
        originTown: form.originTown,
        currentAddress: form.currentAddress,
        gender: form.gender,
        birthDate: form.birthDate,
        phone: form.phone,
        fatherJob: form.fatherJob,
        university: form.university,
        major: form.major,
        academicYear: form.academicYear,
        studentId: form.studentId,
        bacGrade: form.bacGrade,
        hasScholarship: form.hasScholarship,
        reason: form.reason,
      });

      if (res && res.status === 'error') {
        showToast(res.message || t('scholarship.errorToast'), 'error');
        return;
      }

      try {
        localStorage.setItem(SCHOLARSHIP_COOLDOWN_KEY, String(Date.now()));
      } catch {}
      setSubmitSuccess(true);
      setForm(INITIAL_FORM);
      showToast(t('scholarship.successToast'), 'success');
      setTimeout(() => {
        successNoticeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
    } catch {
      showToast(t('scholarship.errorToast'), 'error');
    } finally {
      setSubmitting(false);
    }
  }

  useCardStagger(scopeRef, '.js-sch-card', []);

  return (
    <Layout footerKey="scholarship.footer" maxWidthClass="max-w-3xl">
      <div ref={scopeRef} className="space-y-6">
        {/* Header Card + Live Open/Closed Badge */}
        <div className="js-sch-card p-6 sm:p-8 rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/20 text-gold-500 text-xs font-bold shadow-sm shadow-amber-500/10">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>{t('scholarship.badge')}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100">
                <BlurTextReveal text={t('scholarship.title')} delay={0.04} stagger={0.04} />
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                {t('scholarship.desc')}
              </p>
            </div>

            <div className="shrink-0">
              {isOpen ? (
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold transition-all bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{t('scholarship.statusOpen')}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold transition-all bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span>{t('scholarship.statusClosed')}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Closed Alert Banner */}
        {!isOpen && (
          <div className="p-5 rounded-3xl border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300 shadow-sm transition-all duration-300">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-rose-500/20 text-rose-600 dark:text-rose-300 shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-200">
                  {t('scholarship.closedAlertTitle')}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                  {t('scholarship.closedAlertDesc')}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Application Form Container */}
        <div className="js-sch-card relative rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)] overflow-hidden p-5 sm:p-8">
          {/* Closed Overlay */}
          {!isOpen && (
            <div className="absolute inset-0 z-30 bg-white/75 dark:bg-[#070b14]/85 backdrop-blur-[3px] rounded-3xl flex items-center justify-center p-4">
              <div className="p-6 rounded-3xl border border-slate-200 dark:border-[#152033] bg-white/95 dark:bg-[#0c1427]/95 shadow-2xl text-center max-w-sm mx-auto space-y-3">
                <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('scholarship.overlayTitle')}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t('scholarship.overlayDesc')}
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <fieldset disabled={!isOpen || submitting} className="space-y-6">
              {/* 1. Personal & Family Info */}
              <div className="space-y-4">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-500 shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {t('scholarship.secPersonal')}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      <LabelWithRequired text={t('scholarship.lblFirstName')} />
                    </label>
                    <input
                      type="text"
                      required
                      value={form.fullName}
                      onChange={updateField('fullName')}
                      placeholder={t('scholarship.phFirstName')}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      <LabelWithRequired text={t('scholarship.lblFatherName')} />
                    </label>
                    <input
                      type="text"
                      required
                      value={form.fatherName}
                      onChange={updateField('fatherName')}
                      placeholder={t('scholarship.phFatherName')}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      <LabelWithRequired text={t('scholarship.lblLastName')} />
                    </label>
                    <input
                      type="text"
                      required
                      value={form.lastName}
                      onChange={updateField('lastName')}
                      placeholder={t('scholarship.phLastName')}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      <LabelWithRequired text={t('scholarship.lblMotherName')} />
                    </label>
                    <input
                      type="text"
                      required
                      value={form.motherName}
                      onChange={updateField('motherName')}
                      placeholder={t('scholarship.phMotherName')}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      <LabelWithRequired text={t('scholarship.lblHometown')} />
                    </label>
                    <input
                      type="text"
                      required
                      value={form.originTown}
                      onChange={updateField('originTown')}
                      placeholder={t('scholarship.phHometown')}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      <LabelWithRequired text={t('scholarship.lblResidence')} />
                    </label>
                    <input
                      type="text"
                      required
                      value={form.currentAddress}
                      onChange={updateField('currentAddress')}
                      placeholder={t('scholarship.phResidence')}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 transition"
                    />
                  </div>
                </div>

                {/* Gender */}
                <div className="pt-1">
                  <label className="block text-xs font-bold mb-2">
                    <LabelWithRequired text={t('scholarship.lblGender')} />
                  </label>
                  <div className="flex items-center gap-6">
                    <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="radio"
                        name="gender"
                        value="ذكر"
                        required
                        checked={form.gender === 'ذكر'}
                        onChange={updateField('gender')}
                        className="w-4 h-4 text-gold-500 focus:ring-gold-500 accent-gold-500"
                      />
                      <span>{t('scholarship.optMale')}</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="radio"
                        name="gender"
                        value="أنثى"
                        required
                        checked={form.gender === 'أنثى'}
                        onChange={updateField('gender')}
                        className="w-4 h-4 text-gold-500 focus:ring-gold-500 accent-gold-500"
                      />
                      <span>{t('scholarship.optFemale')}</span>
                    </label>
                  </div>
                </div>

                {/* Birth Date & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      <LabelWithRequired text={t('scholarship.lblBirthDate')} />
                    </label>
                    <input
                      type="date"
                      required
                      value={form.birthDate}
                      onChange={updateField('birthDate')}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 text-right transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      <LabelWithRequired text={t('scholarship.lblPhone')} />
                    </label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={form.phone}
                      onChange={updateField('phone')}
                      placeholder={t('scholarship.phPhone')}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 text-left font-mono transition"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Father Job */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <label className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                    <LabelWithRequired text={t('scholarship.secFatherJob')} />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {FATHER_JOB_OPTIONS.map((job, idx) => (
                    <label
                      key={job.value}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border border-[#eae7dc] dark:border-[#152033] bg-slate-50/60 dark:bg-[#0b1222]/80 text-xs cursor-pointer hover:border-gold-500/50 transition ${
                        job.spanTwo ? 'sm:col-span-2' : ''
                      }`}
                    >
                      <input
                        type="radio"
                        name="fatherJob"
                        value={job.value}
                        required={idx === 0}
                        checked={form.fatherJob === job.value}
                        onChange={updateField('fatherJob')}
                        className="w-4 h-4 text-gold-500 focus:ring-gold-500 accent-gold-500 shrink-0"
                      />
                      <span>{t(job.labelKey)}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 3. Academic Details */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-500 shrink-0">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {t('scholarship.secAcademic')}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      <LabelWithRequired text={t('scholarship.lblUniversity')} />
                    </label>
                    <input
                      type="text"
                      required
                      value={form.university}
                      onChange={updateField('university')}
                      placeholder={t('scholarship.phUniversity')}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      <LabelWithRequired text={t('scholarship.lblMajor')} />
                    </label>
                    <input
                      type="text"
                      required
                      value={form.major}
                      onChange={updateField('major')}
                      placeholder={t('scholarship.phMajor')}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 transition"
                    />
                  </div>
                </div>

                {/* Academic Year */}
                <div>
                  <label className="block text-xs font-bold mb-2">
                    <LabelWithRequired text={t('scholarship.lblYear')} />
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
                    {ACADEMIC_YEAR_OPTIONS.map((yr, idx) => (
                      <label
                        key={yr.value}
                        className="flex items-center gap-2 text-xs font-medium cursor-pointer p-2.5 rounded-xl border border-[#eae7dc] dark:border-[#152033] bg-slate-50/60 dark:bg-[#0b1222]/80 hover:border-gold-500/50 transition"
                      >
                        <input
                          type="radio"
                          name="academicYear"
                          value={yr.value}
                          required={idx === 0}
                          checked={form.academicYear === yr.value}
                          onChange={updateField('academicYear')}
                          className="w-4 h-4 text-gold-500 focus:ring-gold-500 accent-gold-500 shrink-0"
                        />
                        <span>{t(yr.labelKey)}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      {t('scholarship.lblStudentId')}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={form.studentId}
                      onChange={updateField('studentId')}
                      placeholder={t('scholarship.phStudentId')}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 text-left font-mono transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      <LabelWithRequired text={t('scholarship.lblHighSchoolGrade')} />
                    </label>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      value={form.bacGrade}
                      onChange={updateField('bacGrade')}
                      placeholder={t('scholarship.phHighSchoolGrade')}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 text-left font-mono transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5">
                    <LabelWithRequired text={t('scholarship.lblCurrentScholarship')} />
                  </label>
                  <input
                    type="text"
                    required
                    value={form.hasScholarship}
                    onChange={updateField('hasScholarship')}
                    placeholder={t('scholarship.phCurrentScholarship')}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5">
                    {t('scholarship.lblWhyMajor')}
                  </label>
                  <textarea
                    rows={3}
                    value={form.reason}
                    onChange={updateField('reason')}
                    placeholder={t('scholarship.phWhyMajor')}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 custom-scrollbar transition"
                  />
                </div>
              </div>

              {/* Official Disclaimer */}
              <div className="p-4 rounded-2xl border border-gold-500/30 bg-gold-500/5 text-slate-700 dark:text-slate-300 text-xs leading-relaxed text-center font-medium">
                {t('scholarship.disclaimer')}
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
                  value={form.honeypot}
                  onChange={updateField('honeypot')}
                />
              </div>

              <div className="pt-2">
                <MagneticButton strength={0.18} className="w-full">
                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-full bg-[#0d172a] hover:bg-slate-800 dark:bg-gold-500 dark:hover:bg-gold-600 text-white dark:text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition shadow-md hover:scale-[1.01] active:scale-95 cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                        <span>{t('scholarship.submitting')}</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>{t('scholarship.btnSubmit')}</span>
                      </>
                    )}
                  </button>
                </MagneticButton>
              </div>
            </fieldset>
          </form>

          {submitSuccess && (
            <div
              ref={successNoticeRef}
              className="mt-6 p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs"
            >
              <div className="flex items-center gap-2 font-bold mb-1">
                <CheckCircle className="w-4 h-4" />
                <span>{t('scholarship.successTitle')}</span>
              </div>
              <p className="leading-relaxed">{t('scholarship.successDesc')}</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
