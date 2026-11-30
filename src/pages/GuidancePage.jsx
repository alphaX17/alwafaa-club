import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  MessageCircle,
  MessageSquare,
  UserCheck,
} from 'lucide-react';
import { fetchGet } from '../api/client';
import Layout from '../components/Layout';
import {
  BlurTextReveal,
  SpotlightCard,
  useCardStagger,
} from '../components/motion/ReactBits';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { getDirectWhatsAppUrl, sanitizeExternalUrl } from '../utils/security';

const GUIDANCE_CACHE_KEY = 'nadi_guidance_cache';

function localizeGuidanceMajor(major, lang) {
  if (!major) return '';
  const m = String(major).trim();
  if (lang === 'ar') return m;

  const low = m.toLowerCase();
  if (low.includes('هندسة الكومبيوتر') || low.includes('كمبيوتر') || low.includes('computer engineering')) {
    return lang === 'fr' ? 'Génie Informatique' : 'Computer Engineering';
  }
  if (low.includes('هندسة الكهرباء') || low.includes('كهربائ') || low.includes('كهرباء') || low.includes('electrical')) {
    return lang === 'fr' ? 'Génie Électrique' : 'Electrical Engineering';
  }
  if (low.includes('هندسة الاتصالات') || low.includes('اتصالات') || low.includes('telecomm') || low.includes('communication')) {
    return lang === 'fr' ? 'Génie des Télécommunications' : 'Communications Engineering';
  }
  if (low.includes('هندسة الميكانيك') || low.includes('ميكانيك') || low.includes('mechanical')) {
    return lang === 'fr' ? 'Génie Mécanique' : 'Mechanical Engineering';
  }
  if (low.includes('علوم الحاسوب') || low.includes('علوم الكومبيوتر') || low.includes('حاسوب') || low.includes('computer science') || low === 'cs') {
    return lang === 'fr' ? 'Informatique (CS)' : 'Computer Science (CS)';
  }
  if (low.includes('إذاعة') || low.includes('إعلام') || low.includes('radio') || low.includes('media') || low.includes('journalism')) {
    return lang === 'fr' ? 'Radio, TV & Médias' : 'Radio, TV & Media';
  }
  if (low === 'عام' || low.includes('general')) {
    return lang === 'fr' ? 'Général / Toutes Filières' : 'General / All Majors';
  }
  if (low.includes('كلية الهندسة') || low === 'هندسة' || low.includes('engineering')) {
    return lang === 'fr' ? 'Faculté de Génie' : 'College of Engineering';
  }
  if (low.includes('علوم طبية') || low.includes('مخبرية') || low.includes('biomedical') || low.includes('lab')) {
    return lang === 'fr' ? 'Sciences Médicales & Labo' : 'Medical Laboratory Sciences';
  }
  if (low.includes('كلية الصيدلة') || low.includes('صيدل') || low.includes('pharmacy')) {
    return lang === 'fr' ? 'Faculté de Pharmacie' : 'School of Pharmacy';
  }
  if (low.includes('إدارة الأعمال') || low.includes('اعمال') || low.includes('business')) {
    return lang === 'fr' ? 'Faculté de Gestion' : 'School of Business';
  }
  if (low.includes('محاسبة') || low.includes('accounting')) {
    return lang === 'fr' ? 'Comptabilité' : 'Accounting';
  }
  if (low.includes('تمويل') || low.includes('مصارف') || low.includes('finance')) {
    return lang === 'fr' ? 'Banque & Finance' : 'Banking & Finance';
  }
  if (low.includes('تسويق') || low.includes('marketing')) {
    return 'Marketing';
  }
  if (low.includes('تربية') || low.includes('لغات') || low.includes('education')) {
    return lang === 'fr' ? "Faculté d'Éducation" : 'School of Education';
  }
  if (low.includes('ترجمة') || low.includes('translation')) {
    return lang === 'fr' ? 'Traduction & Langues' : 'Translation & Languages';
  }
  if (low.includes('فنون') || low.includes('arts')) {
    return 'Arts & Sciences';
  }
  if (low.includes('جرافيك') || low.includes('graphic')) {
    return lang === 'fr' ? 'Design Graphique' : 'Graphic Design';
  }
  if (low.includes('تغذية') || low.includes('nutrition')) {
    return lang === 'fr' ? 'Nutrition & Diététique' : 'Nutrition & Dietetics';
  }
  return m;
}

function localizeGuidanceGroup(name, tag, desc, lang) {
  const n = String(name || '').trim();
  const tagStr = String(tag || '').trim();
  const d = String(desc || '').trim();

  if (lang === 'ar') {
    return { name: n, tag: tagStr, desc: d };
  }

  let locName = n;
  let locTag = tagStr;
  let locDesc = d;

  if (n.includes('إخوة') || n.includes('طلاب')) {
    locName =
      lang === 'fr'
        ? 'Groupe des Annonces Officielles (Frères)'
        : 'Official Announcements Group (Brothers)';
  } else if (n.includes('أخوات') || n.includes('طالبات')) {
    locName =
      lang === 'fr'
        ? 'Groupe des Annonces Officielles (Sœurs)'
        : 'Official Announcements Group (Sisters)';
  } else if (n.includes('توجيه') || n.includes('إرشاد') || n.includes('استفسارات')) {
    locName =
      lang === 'fr'
        ? "Groupe d'Orientation Académique & Entraide"
        : 'Academic Mentoring & Advising Group';
  }

  if (tagStr.includes('إخوة') || tagStr.includes('طلاب')) {
    locTag = lang === 'fr' ? 'Étudiants (Frères)' : 'Students (Brothers)';
  } else if (tagStr.includes('أخوات') || tagStr.includes('طالبات')) {
    locTag = lang === 'fr' ? 'Étudiantes (Sœurs)' : 'Students (Sisters)';
  } else if (tagStr.includes('قناة إعلانية') || tagStr.includes('إعلانات')) {
    locTag = lang === 'fr' ? 'Canal Officiel' : 'Official Channel';
  } else {
    locTag = localizeGuidanceMajor(tagStr, lang);
  }

  if (d.includes('القناة الرسمية المخصصة للتواصل، الإعلانات الأكاديمية ومساعدة الطلاب في حرم الجامعة')) {
    locDesc =
      lang === 'fr'
        ? "Canal officiel dédié aux communications académiques, annonces et entraide étudiante sur le campus de Tyr."
        : 'Official channel for university academic announcements, schedule updates, and student peer support on LIU Tyre campus.';
  }

  return { name: locName, tag: locTag, desc: locDesc };
}

function localizeRepName(name, lang) {
  if (!name) return '';
  const n = String(name).trim();
  if (lang === 'ar') return n;
  if (n === 'مسؤول اختصاص' || n === 'ممثل الاختصاص') {
    return lang === 'fr' ? 'Délégué de Filière' : 'Major Representative';
  }
  return n;
}

function readCachedGuidance() {
  try {
    const raw = localStorage.getItem(GUIDANCE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export default function GuidancePage() {
  const { lang, t } = useLanguage();
  const { showToast } = useToast();

  const [guidanceList, setGuidanceList] = useState(() => readCachedGuidance() || []);
  const [loading, setLoading] = useState(() => !readCachedGuidance());
  const [copiedGroupIdx, setCopiedGroupIdx] = useState(null);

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

    async function loadGuidance() {
      try {
        const data = await fetchGet();
        const elapsed = Date.now() - startTime;
        if (elapsed < 250) {
          await new Promise((resolve) => setTimeout(resolve, 250 - elapsed));
        }

        if (!active) return;
        if (data?.guidance && Array.isArray(data.guidance)) {
          setGuidanceList(data.guidance);
          try {
            localStorage.setItem(GUIDANCE_CACHE_KEY, JSON.stringify(data.guidance));
          } catch {}
        }
      } catch {
        // Retain cached data if network fails
      } finally {
        if (active) setLoading(false);
      }
    }

    loadGuidance();
    return () => {
      active = false;
    };
  }, []);

  const { groups, reps } = useMemo(() => {
    const grpList = [];
    const repList = [];

    guidanceList.forEach((item) => {
      const type = String(item['النوع'] || '').trim().toLowerCase();
      if (type.includes('مجموعة') || type.includes('قناة') || type.includes('إعلان')) {
        grpList.push(item);
      } else {
        repList.push(item);
      }
    });

    const mappedGroups = grpList.map((g, idx) => {
      const rawName = g['الاسم أو الصفة'] || 'مجموعة رسمية';
      const rawTag = g['الكلية أو الاختصاص'] || 'قناة إعلانية';
      const rawDesc =
        g['الوصف'] ||
        'القناة الرسمية المخصصة للتواصل، الإعلانات الأكاديمية ومساعدة الطلاب في حرم الجامعة.';
      const rawLink = String(g['رابط الواتساب'] || '').trim();
      const status = String(g['الحالة'] || '').trim();
      const isClosed = status.includes('ممتلئ') || status.includes('مغلق') || status.includes('تحديث');
      const safeLink = sanitizeExternalUrl(rawLink);
      const isActive = !isClosed && Boolean(safeLink);

      const localized = localizeGuidanceGroup(rawName, rawTag, rawDesc, lang);

      let badgeBg = 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
      if (rawName.includes('إخوة') || rawTag.includes('إخوة')) {
        badgeBg = 'bg-blue-500/10 text-blue-600 dark:text-blue-400';
      }
      if (rawName.includes('أخوات') || rawTag.includes('أخوات')) {
        badgeBg = 'bg-purple-500/10 text-purple-600 dark:text-purple-400';
      }

      return {
        idx,
        name: localized.name,
        tag: localized.tag,
        desc: localized.desc,
        safeLink,
        isActive,
        badgeBg,
      };
    });

    const mappedReps = repList.map((r, idx) => {
      const rawName = r['الاسم أو الصفة'] || 'مسؤول اختصاص';
      const rawFaculty = r['الكلية أو الاختصاص'] || 'كلية الهندسة';
      const rawPhone = String(r['رقم الهاتف'] || '').trim();
      const rawLink = String(r['رابط الواتساب'] || '').trim();
      const status = String(r['الحالة'] || '').trim();
      const isClosed = status.includes('ممتلئ') || status.includes('مغلق') || status.includes('تحديث');

      const localizedFaculty = localizeGuidanceMajor(rawFaculty, lang);
      const localizedName = localizeRepName(rawName, lang);

      const promptMsg =
        lang === 'ar'
          ? `السلام عليكم زميلي ممثل اختصاص ${localizedFaculty} (${localizedName})، أود الاستفسار حول المقررات والتسجيل الأكاديمي.`
          : lang === 'fr'
            ? `Bonjour cher délégué de ${localizedFaculty} (${localizedName}), je souhaite me renseigner sur les cours et les inscriptions académiques.`
            : `Hello fellow ${localizedFaculty} representative (${localizedName}), I would like to inquire about academic courses and registration.`;

      const safeWaLink =
        sanitizeExternalUrl(rawLink) || getDirectWhatsAppUrl(rawPhone, promptMsg) || '';
      const isActive = !isClosed && Boolean(safeWaLink);

      let tagColor = 'text-gold-600 dark:text-gold-400';
      const lowerFac = rawFaculty.toLowerCase();
      const lowerName = rawName.toLowerCase();
      if (lowerFac.includes('علوم') || lowerName.includes('حاسوب') || lowerName.includes('cs')) {
        tagColor = 'text-blue-600 dark:text-blue-400';
      }
      if (lowerFac.includes('صيدلة')) tagColor = 'text-teal-600 dark:text-teal-400';
      if (lowerName.includes('طبي') || lowerName.includes('biomedical')) {
        tagColor = 'text-rose-600 dark:text-rose-400';
      }
      if (lowerFac.includes('هندس')) tagColor = 'text-blue-600 dark:text-blue-400';
      if (
        lowerFac.includes('إدار') ||
        lowerFac.includes('اعمال') ||
        lowerFac.includes('أعمال') ||
        lowerFac.includes('business')
      ) {
        tagColor = 'text-amber-600 dark:text-amber-400';
      }
      if (
        lowerFac.includes('تربي') ||
        lowerFac.includes('لغات') ||
        lowerFac.includes('education')
      ) {
        tagColor = 'text-purple-600 dark:text-purple-400';
      }

      return {
        idx,
        name: localizedName,
        faculty: localizedFaculty,
        rawPhone,
        safeWaLink,
        isActive,
        tagColor,
      };
    });

    return { groups: mappedGroups, reps: mappedReps };
  }, [guidanceList, lang]);

  async function handleCopyGroupLink(link, groupIdx) {
    if (!link) {
      showToast(t('guidance.linkNotAvailable'), 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      showToast(t('guidance.linkCopied'), 'success');
      setCopiedGroupIdx(groupIdx);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedGroupIdx(null), 1800);
    } catch {
      showToast(t('guidance.copyFailed'), 'error');
    }
  }

  useCardStagger(scopeRef, '.js-guidance-card', [loading, groups.length, reps.length]);

  return (
    <Layout footerKey="guidance.footer">
      <div ref={scopeRef} className="space-y-8 sm:space-y-10">
        {/* Hero Intro */}
        <div className="p-6 sm:p-8 rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)] space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-gold-500/10 text-gold-600 dark:text-gold-400 border border-gold-500/20 shadow-sm shadow-amber-500/10">
            <Compass className="w-3.5 h-3.5" />
            <span>{t('guidance.badge')}</span>
          </span>
          <h1 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 leading-tight">
            <BlurTextReveal text={t('guidance.title')} delay={0.04} stagger={0.04} />
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            {t('guidance.desc')}
          </p>
        </div>

        {/* Section 1: Support & Announcement Groups */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>{t('guidance.groupsTitle')}</span>
            </h2>
            <span className="text-[11px] text-slate-400 font-medium shrink-0">
              {t('guidance.officialWhatsapp')}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 min-h-[160px]">
            {loading && guidanceList.length === 0 ? (
              <div className="col-span-full py-8 text-center text-xs text-slate-400">
                {t('guidance.loadingGroups')}
              </div>
            ) : groups.length === 0 ? (
              <div className="col-span-full py-8 text-center text-xs text-slate-400">
                {t('guidance.emptyGroups')}
              </div>
            ) : (
              groups.map((g) => {
                const isCopied = copiedGroupIdx === g.idx;
                return (
                  <SpotlightCard
                    key={`${g.idx}-${g.name}`}
                    className="js-guidance-card rounded-3xl h-full"
                  >
                    <div className="h-full p-6 rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md flex flex-col justify-between hover:border-gold-500/50 dark:hover:border-blue-500/40 hover:shadow-lg dark:hover:shadow-[0_12px_36px_rgba(0,0,0,0.5)] transition duration-200 shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)]">
                    <div className="space-y-2">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${g.badgeBg}`}>
                        {g.tag}
                      </span>
                      <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 line-clamp-1">
                        {g.name}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                        {g.desc}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                      {g.isActive ? (
                        <div className="flex items-center gap-2 w-full">
                          <a
                            href={g.safeLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm"
                          >
                            <ExternalLink className="w-4 h-4" />
                            <span>{t('guidance.btnJoinGroup')}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyGroupLink(g.safeLink, g.idx)}
                            title={t('guidance.copyGroupLink')}
                            className="p-2.5 rounded-full border border-slate-200 dark:border-[#152033] bg-slate-50 dark:bg-[#0b1222] hover:border-gold-500 text-slate-600 dark:text-slate-300 transition shadow-sm cursor-pointer"
                          >
                            {isCopied ? (
                              <Check className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 rounded-full bg-slate-200 dark:bg-[#0b1222] border border-transparent dark:border-[#152033] text-slate-400 dark:text-slate-500 font-bold text-xs flex items-center justify-center gap-2 cursor-not-allowed"
                        >
                          <Clock className="w-4 h-4" />
                          <span>{t('guidance.linkUpdating')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                  </SpotlightCard>
                );
              })
            )}
          </div>
        </section>

        {/* Section 2: Major Representatives */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-gold-500 shrink-0" />
              <span>{t('guidance.repsTitle')}</span>
            </h2>
            <span className="text-[11px] text-slate-400 font-medium shrink-0">
              {t('guidance.tyreCampus')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4 min-h-[180px]">
            {loading && guidanceList.length === 0 ? (
              <div className="col-span-full py-8 text-center text-xs text-slate-400">
                {t('guidance.loadingReps')}
              </div>
            ) : reps.length === 0 ? (
              <div className="col-span-full py-8 text-center text-xs text-slate-400">
                {t('guidance.emptyReps')}
              </div>
            ) : (
              reps.map((r) => (
                <SpotlightCard
                  key={`${r.idx}-${r.name}`}
                  className="js-guidance-card rounded-3xl h-full"
                >
                  <div className="h-full p-5 rounded-3xl border border-amber-900/10 dark:border-[#152033] bg-white/85 dark:bg-gradient-to-b dark:from-[#0a0f1d] dark:to-[#050811] backdrop-blur-md flex flex-col justify-between hover:border-gold-500/50 dark:hover:border-blue-500/40 hover:shadow-lg dark:hover:shadow-[0_12px_36px_rgba(0,0,0,0.5)] transition duration-200 shadow-[0_15px_40px_-15px_rgba(15,23,42,0.06)]">
                  <div className="space-y-1">
                    <span className={`text-[10px] font-bold ${r.tagColor}`}>{r.faculty}</span>
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 line-clamp-1">
                      {r.name}
                    </h4>
                    {r.rawPhone ? (
                      <p className="text-xs font-mono text-slate-600 dark:text-slate-300" dir="ltr">
                        {r.rawPhone}
                      </p>
                    ) : r.isActive ? (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400">
                        {t('guidance.directContactAvailable')}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400">{t('guidance.updating')}</p>
                    )}
                  </div>
                  <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                    {r.isActive ? (
                      <a
                        href={r.safeWaLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 rounded-full bg-emerald-600/10 hover:bg-emerald-600 hover:text-white text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{t('guidance.btnChatWhatsapp')}</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full py-2.5 rounded-full bg-slate-100 dark:bg-[#0b1222] border border-transparent dark:border-[#152033] text-slate-400 text-xs font-bold flex items-center justify-center gap-1.5 cursor-not-allowed"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>{t('guidance.phoneSoon')}</span>
                      </button>
                    )}
                  </div>
                </div>
                </SpotlightCard>
              ))
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
