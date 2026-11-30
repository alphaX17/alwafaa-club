import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Clock, Copy, Mail, MapPin, Search, UserX } from 'lucide-react';
import { fetchGet } from '../api/client';
import Layout from '../components/Layout';
import {
  BlurTextReveal,
  SpotlightCard,
  useCardStagger,
} from '../components/motion/ReactBits';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { extractOfficeAndHours } from '../utils/faculty';
import { sanitizeUrl } from '../utils/security';

const FACULTY_CACHE_KEY = 'nadi_faculty_cache';

const FILTER_CATEGORIES = [
  { id: 'all', labelKey: 'resources.filterAll' },
  { id: 'engineering', labelKey: 'resources.facultyEngineering' },
  { id: 'business', labelKey: 'resources.facultyBusiness' },
  { id: 'arts_sciences', labelKey: 'faculty.filterScience' },
  { id: 'education', labelKey: 'resources.facultyEducation' },
  { id: 'pharmacy', labelKey: 'resources.facultyPharmacy' },
  { id: 'admin', labelKey: 'faculty.filterAdmin' },
];

const KNOWN_FACULTY = {
  'هادي نور الدين': { ar: 'د. هادي نور الدين', en: 'Dr. Hadi Noureddine', fr: 'Dr. Hadi Noureddine' },
  'hadi noureddine': { ar: 'د. هادي نور الدين', en: 'Dr. Hadi Noureddine', fr: 'Dr. Hadi Noureddine' },
  'علي أبو خليل': { ar: 'د. علي أبو خليل', en: 'Dr. Ali Abou Khalil', fr: 'Dr. Ali Abou Khalil' },
  'ali abou khalil': { ar: 'د. علي أبو خليل', en: 'Dr. Ali Abou Khalil', fr: 'Dr. Ali Abou Khalil' },
  'علي حلال': { ar: 'د. علي حلال', en: 'Dr. Ali Hallal', fr: 'Dr. Ali Hallal' },
  'ali hallal': { ar: 'د. علي حلال', en: 'Dr. Ali Hallal', fr: 'Dr. Ali Hallal' },
  'حسن جابر': { ar: 'د. حسن جابر', en: 'Dr. Hassan Jaber', fr: 'Dr. Hassan Jaber' },
  'حسان جابر': { ar: 'د. حسن جابر', en: 'Dr. Hassan Jaber', fr: 'Dr. Hassan Jaber' },
  'hassan jaber': { ar: 'د. حسن جابر', en: 'Dr. Hassan Jaber', fr: 'Dr. Hassan Jaber' },
  'إحسان عساكرة': { ar: 'د. إحسان عساكرة', en: 'Dr. Ihsan Asakereh', fr: 'Dr. Ihsan Asakereh' },
  'إحسان عساكري': { ar: 'د. إحسان عساكرة', en: 'Dr. Ihsan Asakereh', fr: 'Dr. Ihsan Asakereh' },
  'احسان عساكرة': { ar: 'د. إحسان عساكرة', en: 'Dr. Ihsan Asakereh', fr: 'Dr. Ihsan Asakereh' },
  'احسان عساكري': { ar: 'د. إحسان عساكرة', en: 'Dr. Ihsan Asakereh', fr: 'Dr. Ihsan Asakereh' },
  'ihsan asakereh': { ar: 'د. إحسان عساكرة', en: 'Dr. Ihsan Asakereh', fr: 'Dr. Ihsan Asakereh' },
  'غيا السمرة': { ar: 'الأستاذة غيا السمرة', en: 'Ms. Gheya El Samra', fr: 'Mme Gheya El Samra' },
  'gheya el samra': { ar: 'الأستاذة غيا السمرة', en: 'Ms. Gheya El Samra', fr: 'Mme Gheya El Samra' },
  'gheya elsamra': { ar: 'الأستاذة غيا السمرة', en: 'Ms. Gheya El Samra', fr: 'Mme Gheya El Samra' },
  'هبة حمود': { ar: 'الأستاذة هبة حمود', en: 'Ms. Hiba Hammoud', fr: 'Mme Hiba Hammoud' },
  'hiba hammoud': { ar: 'الأستاذة هبة حمود', en: 'Ms. Hiba Hammoud', fr: 'Mme Hiba Hammoud' },
};

function detectCollegeCategory(college = '', title = '', rawCat = '') {
  const combined = `${college} ${title} ${rawCat}`.toLowerCase();

  if (combined.includes('pharmacy') || combined.includes('صيدل') || combined.includes('pre-pharmacy')) {
    return { code: 'pharmacy', badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' };
  }

  if (
    combined.includes('admin') ||
    combined.includes('إدار') ||
    combined.includes('ادار') ||
    combined.includes('مكتبة') ||
    combined.includes('library') ||
    combined.includes('شؤون') ||
    combined.includes('تسجيل') ||
    combined.includes('registrar') ||
    combined.includes('سمرة') ||
    (combined.includes('مالية') && !combined.includes('concentration'))
  ) {
    return { code: 'admin', badgeColor: 'bg-rose-500/10 text-rose-600 dark:text-rose-400' };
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
    combined.includes('فندق') ||
    combined.includes('سياح') ||
    combined.includes('market') ||
    combined.includes('تسويق') ||
    combined.includes('mis') ||
    combined.includes('management')
  ) {
    return { code: 'business', badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' };
  }

  if (
    combined.includes('education') ||
    combined.includes('تربي') ||
    combined.includes('tefl') ||
    combined.includes('translation') ||
    combined.includes('ترجم') ||
    combined.includes('interpretation') ||
    combined.includes('childhood') ||
    combined.includes('طفول') ||
    combined.includes('english') ||
    combined.includes('إنجليز') ||
    combined.includes('انكليز') ||
    combined.includes('لغات')
  ) {
    return { code: 'education', badgeColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400' };
  }

  if (
    combined.includes('engineer') ||
    combined.includes('هندس') ||
    combined.includes('mech') ||
    combined.includes('ميكانيك') ||
    combined.includes('civil') ||
    combined.includes('مدني') ||
    combined.includes('survey') ||
    combined.includes('مساح') ||
    combined.includes('electric') ||
    combined.includes('كهرب') ||
    (combined.includes('communicat') && combined.includes('eng')) ||
    (combined.includes('اتصال') && combined.includes('هندس')) ||
    combined.includes('industr') ||
    combined.includes('صناع') ||
    combined.includes('electron') ||
    combined.includes('إلكترون') ||
    combined.includes('biomedical eng')
  ) {
    return { code: 'engineering', badgeColor: 'bg-blue-500/10 text-blue-600 dark:text-blue-400' };
  }

  if (
    combined.includes('art') ||
    combined.includes('science') ||
    combined.includes('فنون') ||
    combined.includes('علوم') ||
    combined.includes('computer science') ||
    combined.includes('cs') ||
    combined.includes('حاسوب') ||
    combined.includes('information tech') ||
    combined.includes('it') ||
    combined.includes('advertis') ||
    combined.includes('إعلان') ||
    combined.includes('اعلان') ||
    combined.includes('journalism') ||
    combined.includes('صحاف') ||
    combined.includes('public relation') ||
    combined.includes('علاقات عام') ||
    combined.includes('radio') ||
    combined.includes('television') ||
    combined.includes('تلفزيون') ||
    combined.includes('graphic') ||
    combined.includes('جرافيك') ||
    combined.includes('interior') ||
    combined.includes('ديكور') ||
    combined.includes('تغذية') ||
    combined.includes('nutrition') ||
    combined.includes('diet') ||
    combined.includes('food') ||
    combined.includes('math') ||
    combined.includes('رياضيات') ||
    combined.includes('physic') ||
    combined.includes('فيزياء') ||
    combined.includes('chemist') ||
    combined.includes('كيمياء') ||
    combined.includes('biolog') ||
    combined.includes('بيولوجيا') ||
    combined.includes('biochem') ||
    combined.includes('biomedical science')
  ) {
    return { code: 'arts_sciences', badgeColor: 'bg-teal-500/10 text-teal-600 dark:text-teal-400' };
  }

  return { code: 'arts_sciences', badgeColor: 'bg-slate-500/10 text-slate-600 dark:text-slate-400' };
}

function isOfficeHourActive(hoursString) {
  if (!hoursString) return null;
  const str = String(hoursString).trim().toLowerCase();
  if (str === '' || str.includes('غير محدد') || str.includes('تنسيق') || str.includes('مسبق') || str.includes('لا يوجد')) {
    return null;
  }

  try {
    const now = new Date();
    const beirutFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Beirut',
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    });
    const parts = beirutFormatter.formatToParts(now);
    let day = '';
    let hour = 0;
    let minute = 0;
    for (const p of parts) {
      if (p.type === 'weekday') day = p.value.toLowerCase();
      if (p.type === 'hour') hour = parseInt(p.value, 10);
      if (p.type === 'minute') minute = parseInt(p.value, 10);
    }
    const currentMins = hour * 60 + minute;

    const dayMap = {
      mon: ['mon', 'monday', 'إثنين', 'الاثنين', 'اثنين', 'm'],
      tue: ['tue', 'tuesday', 'ثلاثاء', 'الثلاثاء', 't'],
      wed: ['wed', 'wednesday', 'أربعاء', 'الاربعاء', 'الأربعاء', 'w'],
      thu: ['thu', 'thursday', 'خميس', 'الخميس', 'r', 'th'],
      fri: ['fri', 'friday', 'جمعة', 'الجمعة', 'f'],
      sat: ['sat', 'saturday', 'سبت', 'السبت', 's'],
      sun: ['sun', 'sunday', 'أحد', 'الاحد', 'الأحد', 'u'],
    };

    const hasAnyDayMentioned = Object.values(dayMap).some((aliases) => aliases.some((a) => str.includes(a)));
    if (hasAnyDayMentioned) {
      const currentDayAliases = dayMap[day] || [];
      const matchesToday = currentDayAliases.some((a) => str.includes(a));
      if (!matchesToday) return false;
    }

    const timeMatch = str.match(/(\d{1,2})(?::(\d{2}))?\s*(?:-|إلى|to)\s*(\d{1,2})(?::(\d{2}))?/);
    if (timeMatch) {
      let startH = parseInt(timeMatch[1], 10);
      const startM = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
      let endH = parseInt(timeMatch[3], 10);
      const endM = timeMatch[4] ? parseInt(timeMatch[4], 10) : 0;

      if (startH < 8 && startH > 0) startH += 12;
      if (endH < 8 && endH > 0) endH += 12;
      if (endH < startH) endH += 12;

      const startTotal = startH * 60 + startM;
      const endTotal = endH * 60 + endM;

      return currentMins >= startTotal && currentMins <= endTotal;
    }
  } catch {}
  return false;
}

function localizeFacultyRole(role, catCode, lang) {
  const r = String(role || '').trim().toLowerCase();
  if (lang === 'ar') {
    if (r.includes('doctor') || r === 'dr' || r === 'dr.' || r === 'دكتور' || r === 'د.') return 'دكتور';
    if (r.includes('admin') || r.includes('إداري') || catCode === 'admin') return 'الجهاز الإداري';
    if (r.includes('lecturer') || r.includes('محاضر')) return 'أستاذ محاضر';
    if (r.includes('librarian') || r.includes('مكتب')) return 'أمانة المكتبة';
    if (r.includes('finance') || r.includes('مالي')) return 'الشؤون المالية';
    if (r.includes('student') || r.includes('شؤون')) return 'شؤون الطلاب';
    if (r.includes('head') || r.includes('coordinator') || r.includes('منسق') || r.includes('رئيس')) return 'منسق قسم';
    return role || 'عضو هيئة تعليمية';
  }
  if (lang === 'fr') {
    if (r.includes('doctor') || r === 'dr' || r === 'dr.' || r === 'دكتور' || r === 'د.') return 'Docteur';
    if (r.includes('admin') || r.includes('إداري') || catCode === 'admin') return 'Personnel Administratif';
    if (r.includes('lecturer') || r.includes('محاضر')) return 'Enseignant';
    if (r.includes('librarian') || r.includes('مكتب')) return 'Bibliothécaire';
    if (r.includes('finance') || r.includes('مالي')) return 'Affaires Financières';
    if (r.includes('student') || r.includes('شؤون')) return 'Affaires Étudiantes';
    if (r.includes('head') || r.includes('coordinator') || r.includes('منسق') || r.includes('رئيس')) return 'Coordinateur';
    return 'Membre du Corps Professoral';
  }
  if (r.includes('doctor') || r === 'dr' || r === 'dr.' || r === 'دكتور' || r === 'د.') return 'Doctor';
  if (r.includes('admin') || r.includes('إداري') || catCode === 'admin') return 'Administrative Staff';
  if (r.includes('lecturer') || r.includes('محاضر')) return 'Lecturer';
  if (r.includes('librarian') || r.includes('مكتب')) return 'Librarian';
  if (r.includes('finance') || r.includes('مالي')) return 'Financial Affairs';
  if (r.includes('student') || r.includes('شؤون')) return 'Student Affairs';
  if (r.includes('head') || r.includes('coordinator') || r.includes('منسق') || r.includes('رئيس')) return 'Department Coordinator';
  return 'Faculty Member';
}

function localizeFacultyName(rawName, lang) {
  if (!rawName) return '';
  const n = String(rawName).trim();
  const clean = n
    .replace(/^(دكتور|د\.|Dr\.|Doctor|الأستاذة|الاستاذة|الأستاذ|الاستاذ|Mr\.|Ms\.|Mrs\.)\s*/i, '')
    .trim();

  const lookupKey = clean.toLowerCase();
  if (KNOWN_FACULTY[lookupKey]) {
    return KNOWN_FACULTY[lookupKey][lang] || KNOWN_FACULTY[lookupKey].ar;
  }

  const isDoctor = /^(دكتور|د\.|Dr\.|Doctor)\b/i.test(n);
  const isMs = /^(الأستاذة|الاستاذة|Ms\.|Mrs\.)\b/i.test(n);
  const isMr = /^(الأستاذ|الاستاذ|Mr\.)\b/i.test(n);

  if (lang === 'ar') {
    if (isDoctor) return `د. ${clean}`;
    if (isMs) return `الأستاذة ${clean}`;
    if (isMr) return `الأستاذ ${clean}`;
    return n;
  }
  const prefix = isDoctor
    ? 'Dr. '
    : isMs
      ? lang === 'fr'
        ? 'Mme '
        : 'Ms. '
      : isMr
        ? lang === 'fr'
          ? 'M. '
          : 'Mr. '
        : '';
  return prefix + clean;
}

function localizeFacultyTitle(rawTitle, lang) {
  if (!rawTitle) return '';
  const titleStr = String(rawTitle).trim();
  if (lang === 'ar') {
    if (/lecturer.*computer/i.test(titleStr) || /computer.*advisor/i.test(titleStr)) {
      return 'أستاذ محاضر في قسم هندسة الكومبيوتر والمستشار الطلابي في كلية الهندسة';
    }
    return titleStr;
  }

  if (
    titleStr.includes('أستاذ محاضر في قسم هندسة الكومبيوتر والمستشار الطلابي في كلية الهندسة') ||
    (titleStr.includes('هندسة الكومبيوتر') && (titleStr.includes('مستشار') || titleStr.includes('محاضر')))
  ) {
    return lang === 'fr'
      ? 'Enseignant en génie informatique & Conseiller académique en ingénierie'
      : 'Lecturer in Computer Engineering & Academic Advisor in College of Engineering';
  }
  if (titleStr.includes('منسق قسم هندسة الكومبيوتر') || titleStr.includes('هندسة الكومبيوتر')) {
    return lang === 'fr' ? 'Génie Informatique & Télécommunications' : 'Computer & Communications Engineering';
  }
  if (titleStr.includes('هندسة الكهرباء') || titleStr.includes('كهرباء')) {
    return lang === 'fr' ? 'Génie Électrique & Électronique' : 'Electrical & Electronics Engineering';
  }
  if (titleStr.includes('هندسة الميكانيك') || titleStr.includes('ميكانيك')) {
    return lang === 'fr' ? 'Génie Mécanique' : 'Mechanical Engineering';
  }
  if (titleStr.includes('العلوم الطبية') || titleStr.includes('علوم طبية')) {
    return lang === 'fr' ? 'Sciences Biomédicales' : 'Biomedical Sciences';
  }
  if (titleStr.includes('المكتبة') || titleStr.includes('أمين المكتبة') || titleStr.includes('أمانة المكتبة')) {
    return lang === 'fr' ? 'Responsable de la Bibliothèque Universitaire' : 'University Library Coordinator';
  }
  if (titleStr.includes('المالية') || titleStr.includes('الشؤون المالية')) {
    return lang === 'fr' ? 'Département des Affaires Financières' : 'Financial Affairs Department';
  }
  if (titleStr.includes('شؤون الطلاب') || titleStr.includes('شؤون الطلبة')) {
    return lang === 'fr' ? 'Bureau des Affaires Étudiantes' : 'Student Affairs Office';
  }
  if (titleStr.includes('إدارة الأعمال') || titleStr.includes('إدارة أعمال')) {
    return lang === 'fr' ? 'Gestion & Administration des Affaires' : 'Business Administration & Management';
  }

  let localized = titleStr;
  if (lang === 'fr') {
    localized = localized
      .replace(/أستاذ محاضر/g, 'Enseignant')
      .replace(/أستاذ/g, 'Professeur')
      .replace(/دكتور/g, 'Docteur')
      .replace(/مستشار طلابي/g, 'Conseiller étudiant')
      .replace(/مستشار/g, 'Conseiller')
      .replace(/في قسم/g, 'au département de ')
      .replace(/في كلية/g, 'à la faculté de ')
      .replace(/كلية الهندسة/g, 'Faculté de Génie')
      .replace(/كلية إدارة الأعمال/g, 'Faculté de Gestion')
      .replace(/كلية الفنون والعلوم/g, 'Faculté des Arts et des Sciences')
      .replace(/رئيس قسم/g, 'Chef de département')
      .replace(/منسق قسم/g, 'Coordinateur de filière');
  } else {
    localized = localized
      .replace(/أستاذ محاضر/g, 'Lecturer')
      .replace(/أستاذ/g, 'Professor')
      .replace(/دكتور/g, 'Doctor')
      .replace(/مستشار طلابي/g, 'Academic Advisor')
      .replace(/مستشار/g, 'Advisor')
      .replace(/في قسم/g, 'in Dept. of ')
      .replace(/في كلية/g, 'in School of ')
      .replace(/كلية الهندسة/g, 'College of Engineering')
      .replace(/كلية إدارة الأعمال/g, 'School of Business')
      .replace(/كلية الفنون والعلوم/g, 'School of Arts & Sciences')
      .replace(/رئيس قسم/g, 'Department Head')
      .replace(/منسق قسم/g, 'Department Coordinator');
  }
  return localized;
}

function localizeOffice(rawOffice, lang) {
  if (!rawOffice) return '';
  const off = String(rawOffice).trim();
  if (lang === 'ar') {
    return off
      .replace(/Block\s*([A-Za-z])/gi, 'مبنى $1')
      .replace(/Bldg\s*([A-Za-z])/gi, 'مبنى $1')
      .replace(/Room\s*(\d+)/gi, 'غرفة $1')
      .replace(/Floor\s*(\d+)/gi, 'طابق $1')
      .replace(/1st\s*floor/gi, 'الطابق الأول')
      .replace(/2nd\s*floor/gi, 'الطابق الثاني')
      .replace(/3rd\s*floor/gi, 'الطابق الثالث')
      .replace(/4th\s*floor/gi, 'الطابق الرابع')
      .replace(/Ground\s*floor/gi, 'الطابق الأرضي');
  }
  if (lang === 'fr') {
    return off
      .replace(/مبنى\s*([A-Za-z])/gi, 'Bâtiment $1')
      .replace(/Block\s*([A-Za-z])/gi, 'Bâtiment $1')
      .replace(/غرفة\s*(\d+)/gi, 'Salle $1')
      .replace(/Room\s*(\d+)/gi, 'Salle $1')
      .replace(/الطابق الأول|1st\s*floor/gi, '1er Étage')
      .replace(/الطابق الثاني|2nd\s*floor/gi, '2ème Étage')
      .replace(/الطابق الثالث|3rd\s*floor/gi, '3ème Étage')
      .replace(/الطابق الرابع|4th\s*floor/gi, '4ème Étage')
      .replace(/الطابق الأرضي|Ground\s*floor/gi, 'Rez-de-chaussée');
  }
  return off
    .replace(/مبنى\s*([A-Za-z])/gi, 'Block $1')
    .replace(/غرفة\s*(\d+)/gi, 'Room $1')
    .replace(/الطابق الأول/gi, '1st Floor')
    .replace(/الطابق الثاني/gi, '2nd Floor')
    .replace(/الطابق الثالث/gi, '3rd Floor')
    .replace(/الطابق الرابع/gi, '4th Floor')
    .replace(/الطابق الأرضي/gi, 'Ground Floor');
}

function localizeHours(rawHours, lang) {
  if (!rawHours) return '';
  const h = String(rawHours).trim();
  if (lang === 'ar') {
    return h
      .replace(/\bMon\b|Monday/gi, 'الإثنين')
      .replace(/\bTue\b|Tuesday/gi, 'الثلاثاء')
      .replace(/\bWed\b|Wednesday/gi, 'الأربعاء')
      .replace(/\bThu\b|Thursday/gi, 'الخميس')
      .replace(/\bFri\b|Friday/gi, 'الجمعة')
      .replace(/\bSat\b|Saturday/gi, 'السبت')
      .replace(/\bSun\b|Sunday/gi, 'الأحد')
      .replace(/\bto\b/gi, 'إلى');
  }
  if (lang === 'fr') {
    return h
      .replace(/الإثنين|الاثنين/g, 'Lun')
      .replace(/الثلاثاء/g, 'Mar')
      .replace(/الأربعاء|الاربعاء/g, 'Mer')
      .replace(/الخميس/g, 'Jeu')
      .replace(/الجمعة/g, 'Ven')
      .replace(/السبت/g, 'Sam')
      .replace(/الأحد|الاحد/g, 'Dim')
      .replace(/إلى/g, 'à')
      .replace(/\bto\b/gi, 'à');
  }
  return h
    .replace(/الإثنين|الاثنين/g, 'Mon')
    .replace(/الثلاثاء/g, 'Tue')
    .replace(/الأربعاء|الاربعاء/g, 'Wed')
    .replace(/الخميس/g, 'Thu')
    .replace(/الجمعة/g, 'Fri')
    .replace(/السبت/g, 'Sat')
    .replace(/الأحد|الاحد/g, 'Sun')
    .replace(/إلى/g, 'to');
}

function getLocalizedCollege(catCode, rawCollege, lang, t) {
  if (lang === 'ar') {
    const colMapAr = {
      engineering: 'كلية الهندسة',
      business: 'كلية إدارة الأعمال',
      arts_sciences: 'كلية الفنون والعلوم',
      education: 'كلية التربية واللغات',
      pharmacy: 'كلية الصيدلة',
      admin: 'الجهاز الإداري',
    };
    return colMapAr[catCode] || rawCollege;
  }
  const colMap = {
    engineering: t('resources.facultyEngineering'),
    business: t('resources.facultyBusiness'),
    arts_sciences: t('faculty.filterScience'),
    education: t('resources.facultyEducation'),
    pharmacy: t('resources.facultyPharmacy'),
    admin: t('faculty.filterAdmin'),
  };
  return colMap[catCode] || rawCollege;
}

function readCachedFaculty() {
  try {
    const raw = localStorage.getItem(FACULTY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function MarqueeText({ text, isRtl }) {
  const trackRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    function updateMarquee() {
      const track = trackRef.current;
      const content = contentRef.current;
      if (!track || !content) return;

      content.style.animation = 'none';
      content.style.transform = 'translateX(0)';
      content.style.opacity = '1';

      const trackWidth = track.clientWidth;
      const contentWidth = content.scrollWidth;

      if (contentWidth > trackWidth + 5) {
        const diff = contentWidth - trackWidth + 16;
        const duration = Math.max(6, diff / 20 + 3);
        content.style.setProperty('--marquee-dist', `${isRtl ? diff : -diff}px`);
        content.style.animation = `marqueeLinear ${duration}s ease-in-out infinite`;
      } else {
        content.style.removeProperty('--marquee-dist');
      }
    }

    updateMarquee();
    const timer = setTimeout(updateMarquee, 150);

    let ro;
    if (typeof ResizeObserver !== 'undefined' && trackRef.current) {
      ro = new ResizeObserver(updateMarquee);
      ro.observe(trackRef.current);
    }
    window.addEventListener('resize', updateMarquee);

    return () => {
      clearTimeout(timer);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateMarquee);
    };
  }, [text, isRtl]);

  return (
    <div ref={trackRef} className="marquee-track overflow-hidden whitespace-nowrap mt-0.5 w-full">
      <span ref={contentRef} className="marquee-content inline-block text-xs text-slate-500 dark:text-slate-400 font-medium">
        {text}
      </span>
    </div>
  );
}

export default function FacultyPage() {
  const { lang, isRtl, t } = useLanguage();
  const { showToast } = useToast();

  const [faculty, setFaculty] = useState(() => readCachedFaculty() || []);
  const [loading, setLoading] = useState(() => !readCachedFaculty());
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [copiedId, setCopiedId] = useState(null);

  const copyTimerRef = useRef(null);
  const scopeRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const startTime = Date.now();

    async function loadFaculty() {
      try {
        const data = await fetchGet({ req: 'faculty' });
        const elapsed = Date.now() - startTime;
        if (elapsed < 250) {
          await new Promise((resolve) => setTimeout(resolve, 250 - elapsed));
        }

        if (!active) return;
        if (data?.faculty && Array.isArray(data.faculty)) {
          setFaculty(data.faculty);
          try {
            localStorage.setItem(FACULTY_CACHE_KEY, JSON.stringify(data.faculty));
          } catch {}
        }
      } catch {
        // Keep cached data if network fails
      } finally {
        if (active) setLoading(false);
      }
    }

    loadFaculty();
    return () => {
      active = false;
    };
  }, []);

  const enrichedFaculty = useMemo(() => {
    return faculty.map((item, idx) => {
      const rawName = item['الاسم واللقب'] || item['الاسم'] || item.name || '';
      const rawCollege = item['الكلية أو القسم'] || item['الكلية'] || item.college || 'الهيئة التعليمية';
      const rawTitle = item['الاختصاص أو الصفة'] || item['الصفة'] || item.title || '';
      const rawEmail = String(item['البريد الجامعي'] || item['البريد الإلكتروني'] || item.email || '').trim();
      const rawCat = item['التصنيف البرمجي'] || '';

      const extracted = extractOfficeAndHours(item);
      const officeRoom = localizeOffice(extracted.office, lang);
      const officeHours = localizeHours(extracted.hours, lang);
      const liveStatus = isOfficeHourActive(extracted.hours);

      const detection = detectCollegeCategory(rawCollege, rawTitle, rawCat);
      const catCode = detection.code;
      const badgeColor = detection.badgeColor;

      const defaultRole = catCode === 'admin' ? t('faculty.roleAdmin') : t('faculty.roleFaculty');
      const rawRole = item['الصفة الوظيفية'] || defaultRole;
      const roleTag = localizeFacultyRole(rawRole, catCode, lang);
      const name = localizeFacultyName(rawName, lang);
      const college = getLocalizedCollege(catCode, rawCollege, lang, t);
      const title = localizeFacultyTitle(rawTitle, lang);

      const safeMailto = rawEmail
        ? sanitizeUrl(`mailto:${rawEmail}`, { allowInternal: false, allowMailto: true })
        : null;

      const searchKeywords = `${rawName} ${rawTitle} ${name} ${title} ${college} ${roleTag} ${rawEmail} ${officeRoom} ${officeHours}`.toLowerCase();

      return {
        idx,
        name,
        college,
        title,
        roleTag,
        rawEmail,
        safeMailto,
        officeRoom,
        officeHours,
        liveStatus,
        catCode,
        badgeColor,
        searchKeywords,
      };
    });
  }, [faculty, lang, t]);

  const filteredFaculty = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return enrichedFaculty.filter((item) => {
      const matchesCat = categoryFilter === 'all' || item.catCode === categoryFilter;
      const matchesQuery = !query || item.searchKeywords.includes(query);
      return matchesCat && matchesQuery;
    });
  }, [enrichedFaculty, categoryFilter, searchQuery]);

  async function handleCopyEmail(email, cardId) {
    if (!email) {
      showToast(t('faculty.noEmail'), 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(email);
      showToast(t('faculty.emailCopied'), 'success');
      setCopiedId(cardId);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedId(null), 1800);
    } catch {
      showToast(t('faculty.copyFailed'), 'error');
    }
  }

  useCardStagger(scopeRef, '.js-faculty-card', [loading, categoryFilter]);

  return (
    <Layout footerKey="faculty.footer">
      <div ref={scopeRef} className="space-y-6">
        {/* Header, Search & Faculty Filter Bar */}
        <div className="p-6 sm:p-8 rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)] space-y-4">
          <div className="space-y-1 mb-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100">
              <BlurTextReveal text={t('faculty.title')} delay={0.04} stagger={0.04} />
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('faculty.desc')}
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-3.5 sm:gap-4 justify-between items-center pt-2">
            <div className="relative w-full md:w-80">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('faculty.searchPlaceholder')}
                className="w-full text-xs p-3 rtl:pr-10 ltr:pl-10 rounded-full border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-gold-500 transition"
              />
              <Search className="w-4 h-4 text-slate-400 absolute top-3.5 rtl:right-3.5 ltr:left-3.5 pointer-events-none" />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 custom-scrollbar">
              {FILTER_CATEGORIES.map((cat) => {
                const isActive = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`shrink-0 px-4 py-1.5 rounded-full text-xs transition cursor-pointer ${
                      isActive
                        ? 'font-bold bg-gold-500 text-white shadow-sm'
                        : 'font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-gold-500'
                    }`}
                  >
                    {t(cat.labelKey)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Faculty Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 min-h-[200px]">
          {loading && faculty.length === 0 ? (
            Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="p-6 rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-[#0a0f1d] h-52 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="h-5 w-28 rounded-full skeleton-shimmer" />
                    <div className="h-3 w-20 rounded skeleton-shimmer" />
                  </div>
                  <div className="h-4 w-3/4 rounded skeleton-shimmer" />
                  <div className="h-3 w-full rounded skeleton-shimmer" />
                  <div className="h-3 w-2/3 rounded skeleton-shimmer" />
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="h-3 w-28 rounded skeleton-shimmer" />
                  <div className="flex gap-1.5">
                    <div className="h-7 w-16 rounded-full skeleton-shimmer" />
                    <div className="h-7 w-14 rounded-full skeleton-shimmer" />
                  </div>
                </div>
              </div>
            ))
          ) : faculty.length === 0 ? (
            <div className="col-span-full py-16 text-center text-xs text-slate-400">
              {t('faculty.empty')}
            </div>
          ) : (
            filteredFaculty.map((item) => {
              const hasOfficeDetails = item.officeRoom !== '' || item.officeHours !== '';
              const isCopied = copiedId === item.idx;

              return (
                <SpotlightCard
                  key={`${item.idx}-${item.name}`}
                  className="js-faculty-card rounded-3xl h-full"
                >
                  <div className="h-full p-6 rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md flex flex-col justify-between hover:border-gold-500/50 dark:hover:border-blue-500/40 hover:shadow-lg dark:hover:shadow-[0_12px_36px_rgba(0,0,0,0.5)] transition duration-200 shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)]">
                  <div>
                    <div className="flex items-center justify-between mb-2 gap-2">
                      <span className={`px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold ${item.badgeColor}`}>
                        {item.college}
                      </span>
                      <span className="text-xs text-slate-400 font-medium truncate">
                        {item.roleTag}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 line-clamp-1">
                      {item.name}
                    </h3>

                    <MarqueeText text={item.title} isRtl={isRtl} />

                    {hasOfficeDetails && (
                      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                        {item.officeRoom && (
                          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                            <MapPin className="w-3.5 h-3.5 text-gold-500 shrink-0" />
                            <span className="font-medium">{item.officeRoom}</span>
                          </div>
                        )}
                        {item.officeHours && (
                          <div className="flex items-center justify-between gap-1 text-slate-500 dark:text-slate-400 flex-wrap">
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-gold-500 shrink-0" />
                              <span>
                                {t('faculty.lblHours')}{' '}
                                <strong className="text-slate-700 dark:text-slate-200 font-medium">
                                  {item.officeHours}
                                </strong>
                              </span>
                            </div>
                            {item.liveStatus === true ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 shadow-sm shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                <span>{t('faculty.statusInOffice')}</span>
                              </span>
                            ) : item.liveStatus === false ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                                {t('faculty.statusOutsideHours')}
                              </span>
                            ) : null}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-600 dark:text-slate-300 font-mono truncate" dir="ltr">
                      {item.rawEmail}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.safeMailto && (
                        <a
                          href={item.safeMailto}
                          title={t('faculty.mailTitle')}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] hover:border-gold-500 hover:text-gold-500 text-xs font-bold text-slate-700 dark:text-slate-200 transition shadow-sm"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>{t('faculty.btnMail')}</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCopyEmail(item.rawEmail, item.idx)}
                        title={t('faculty.copyTitle')}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-full border bg-slate-50 dark:bg-[#0b1222] hover:border-gold-500 text-xs font-bold text-slate-700 dark:text-slate-200 transition shadow-sm cursor-pointer ${
                          isCopied
                            ? 'border-emerald-500/50 text-emerald-500'
                            : 'border-slate-200 dark:border-[#152033]'
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                            <span className="text-emerald-500">{t('faculty.btnCopied')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{t('faculty.btnCopy')}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
                </SpotlightCard>
              );
            })
          )}
        </div>

        {!loading && faculty.length > 0 && filteredFaculty.length === 0 && (
          <div className="text-center py-16">
            <UserX className="w-12 h-12 mx-auto text-slate-400 mb-3 opacity-60" />
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
              {t('faculty.noResults')}
            </h3>
            <p className="text-xs text-slate-400 mt-1">{t('faculty.noResultsDesc')}</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
