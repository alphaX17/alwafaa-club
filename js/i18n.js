/**
 * =========================================================================
 * منصة نادي الوفاء - محرك اللغات والترجمة الشامل (i18n Engine)
 * الجامعة اللبنانية الدولية (LIU) - فرع صور
 * =========================================================================
 * يدير هذا الملف الترجمة الثلاثية المعتمدة:
 * - العربية (AR - Arabic - Default RTL)
 * - الإنجليزية (EN - English - LTR)
 * - الفرنسية (FR - Français - LTR)
 *
 * يشمل: ضبط الاتجاه (dir="rtl"/"ltr")، تبديل الخطوط، وتحديث جميع النصوص الحية.
 * =========================================================================
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'clubLang';
  const DEFAULT_LANG = 'ar';

  // ==================== قاموس الترجمة الأكاديمي المعتمد ====================
  const translations = {
    ar: {
      // شريط التنقل والقائمة
      "nav.clubName": "نادي الوفاء",
      "nav.campusSubtitle": "الجامعة اللبنانية الدولية — صور",
      "nav.examBank": "بنك الامتحانات",
      "nav.books": "الكتب",
      "nav.scholarship": "المنحة",
      "nav.faculty": "الأساتذة",
      "nav.guidance": "التوجيه",
      "nav.archive": "الأرشيف",
      "nav.themeLight": "النهاري",
      "nav.themeDark": "الليلي",
      "nav.selectLang": "اللغة",
      "nav.openMenu": "فتح القائمة",
      "nav.closeMenu": "إغلاق القائمة",
      "nav.sidebarTitle": "أقسام المنصة",
      "nav.sidebarSubtitle": "الوصول السريع لكافة الخدمات",
      "nav.homeLink": "الرئيسية (الأنشطة والخدمات)",
      "nav.resourcesLink": "بنك الامتحانات والموارد",
      "nav.booksLink": "إعارة واستعارة الكتب الورقية",
      "nav.scholarshipLink": "المنحة الطلابية السنوية",
      "nav.facultyLink": "دليل الأساتذة والساعات المكتبية",
      "nav.guidanceLink": "شبكة التوجيه الأكاديمي",
      "nav.archiveLink": "أرشيف الفعاليات والأنشطة",

      // قسم الإعلانات والـ Hero
      "announcement.badge": "إعلان",
      "announcement.defaultText": "تم فتح باب التقديم للمنحة الطلابية السنوية التابعة لنادي الوفاء.",
      "announcement.btn": "قدّم الآن",
      "hero.tagline": "— من الطلاب، للطلاب • فرع صور",
      "hero.titleLine1": "كل ما تحتاجه لفصلك",
      "hero.titleLine2": "القادم",
      "hero.titleHighlight": "في مكان واحد.",
      "hero.description": "مرجع شامل لطلاب الجامعة اللبنانية الدولية في صور: بنك الموارد الأكاديمية ونماذج الامتحانات، استعارة وتبادل المراجع الدراسية، وشبكة التوجيه الأكاديمي المباشر.",
      "hero.activitiesBtn": "الأنشطة والفعاليات الجامعية",

      // قسم ماذا يقدم النادي
      "services.subtitle": "الخدمات الطلابية",
      "services.title": "ماذا يقدّم النادي",
      "services.books.title": "استعارة الكتب الورقية",
      "services.books.desc": "استعارة نسخ ورقية مطبوعة من مراجع ومقررات الجامعة بفرع صور أو تقديم كتبك ليستفيد منها زملاؤك.",
      "services.books.link": "طلب واستعارة كتاب",
      "services.resources.title": "بنك الامتحانات والموارد",
      "services.resources.desc": "نماذج امتحانات سابقة نصفية ونهائية، ملخصات دراسية معتمدة، وسلايدات المقررات لكافة الكليات.",
      "services.resources.link": "تصفح الملفات",
      "services.scholarship.title": "المنحة الطلابية",
      "services.scholarship.desc": "مبادرة نادي الوفاء السنوية لتخفيف الأعباء الجامعية ومساعدة الطلاب المستحقين في مسيرتهم.",
      "services.scholarship.link": "تفاصيل وتقديم المنحة",
      "services.faculty.title": "دليل الأساتذة",
      "services.faculty.desc": "وسائل التواصل والبريد الجامعي لأساتذة الكليات، أماكن المكاتب، ومتابعة الساعات المكتبية لحظياً.",
      "services.faculty.link": "دليل الأساتذة",
      "services.guidance.title": "شبكة التوجيه وممثلو الاختصاصات",
      "services.guidance.desc": "ممثلو الاختصاصات ومجموعات الواتساب الرسمية للإرشاد الأكاديمي والإجابة عن استفسارات المواد.",
      "services.guidance.link": "التواصل مع الممثلين",
      "services.archive.title": "أرشيف الفعاليات والأنشطة",
      "services.archive.desc": "سجل الأنشطة والورش التخصصية، الدورات التدريبية، والمبادرات الطلابية التي ينظمها النادي.",
      "services.archive.link": "سجل الفعاليات",

      // مقولة وفلسفة النادي
      "quote.text": "\"نادي الوفاء جمعية طلابية يديرها طلاب فرع صور، تجمع ما تعلّمناه في فصولنا ليجده من يأتي بعدنا جاهزاً: الامتحانات، الكتب، والأشخاص الذين يعرفون الطريق.\"",
      "quote.author": "— الهيئة الإدارية، نادي الوفاء صور",

      // قسم الأنشطة
      "activities.subtitle": "الميدان الجامعي",
      "activities.title": "الأنشطة والفعاليات الجامعية",
      "activities.archiveBtn": "أرشيف الفعاليات",
      "activities.empty": "لا توجد فعاليات معروضة حالياً في الصفحة الرئيسية.",
      "activities.details": "التفاصيل",
      "activities.recent": "فعالية حديثة",
      "activities.photos": "صور",

      // المساعد الذكي AI
      "ai.floatingBtn": "مساعد AI",
      "ai.windowTitle": "مساعد AI الذكي",
      "ai.badgeModel": "Gemini Flash",
      "ai.statusConnected": "متصل",
      "ai.quotaRemaining": "{count} أسئلة متبقية",
      "ai.quotaReset": "يتجدد بعد {mins} د",
      "ai.quotaExhausted": "انتهى رصيد الجلسة (يتجدد بعد {mins} دقيقة)",
      "ai.greeting": "مرحباً بك زميلي الطالب! أنا مساعد AI الأكاديمي لنادي الوفاء في فرع صور. يمكنك سؤالي عن كل ما يخص الجامعة: اللوائح الأكاديمية ونظام الـ GPA، خدمات الموقع (الامتحانات، الكتب، المنح، والأساتذة)، أو حتى الاستفسار والشرح في مقرراتك الدراسية ونصائح التفوق.",
      "ai.inputPlaceholder": "اسأل الـ AI عن أي شيء تحتاجه...",
      "ai.listening": "جارٍ الاستماع إليك... تحدث براحتك دون استعجال",
      "ai.voiceTooltip": "تحدث صوتياً",
      "ai.sendTooltip": "إرسال",
      "ai.loading": "مساعد AI يحلل الاستفسار الأكاديمي...",

      // الفوتر
      "footer.tagline": "نادي الوفاء — الجامعة اللبنانية الدولية في صور • المنصة الطلابية الرسمية",
      "footer.quickLinks": "روابط سريعة",
      "footer.about": "عن النادي والجامعة",
      "footer.campus": "الجامعة اللبنانية الدولية — فرع صور",
      "footer.portal": "بوابة UMS الطلابية",
      "footer.rights": "جميع الحقوق محفوظة © {year} نادي الوفاء — فرع صور.",

      // مفاتيح الصفحات الفرعية
      "nav.theme": "المظهر",
      "resources.badge": "تحميل مجاني مباشر دون تسجيل",
      "resources.title": "امتحانات سابقة، ملخصات، وكتب. مجاناً.",
      "resources.desc": "ابحث باسم المادة، الرمز (Course Code)، أو الكلية للوصول المباشر إلى النماذج النصفية والنهائية السابقة، الكتب الرقمية، والملخصات المعتمدة.",
      "resources.searchPlaceholder": "ابحث باسم المادة أو الرمز (مثال: MATH 200, MECH, CSC, BIO, FIN)...",
      "resources.filterCategory": "التصنيف:",
      "resources.filterAll": "الكل",
      "resources.filterExam": "امتحانات سابقة",
      "resources.filterSummary": "ملخصات وسلايدات",
      "resources.filterBook": "كتب ومراجع",
      "resources.filterAssignment": "واجبات واختبارات",
      "resources.facultyEngineering": "الهندسة",
      "resources.facultyScience": "العلوم والحاسوب",
      "resources.facultyBusiness": "إدارة الأعمال",
      "resources.facultyPharmacy": "الصيدلة والطب",
      "resources.facultyEducation": "التربية واللغات",
      "resources.filterTerm": "الفصل:",
      "resources.termAll": "جميع الفصول",
      "resources.termFall": "خريف Fall",
      "resources.termSpring": "ربيع Spring",
      "resources.termSummer": "صيف Summer",
      "resources.fileBook": "كتاب / مرجع",
      "resources.filePdf": "PDF مستند",
      "resources.btnDownload": "تحميل",
      "resources.tooltipCopy": "نسخ رابط التحميل",
      "resources.noResultsTitle": "لم يتم العثور على أي ملفات مطابقة",
      "resources.noResultsDesc": "تأكد من كتابة اسم المادة أو رمزها بشكل صحيح، أو تواصل مع شبكة التوجيه لتوفيرها.",
      "resources.footer": "نادي الوفاء — الجامعة اللبنانية الدولية في صور • بنك الموارد الرقمية والامتحانات",

      "books.tabBorrow": "استعارة الكتب",
      "books.tabDonate": "التبرع بالكتب",
      "books.borrowTitle": "كتاب واحد، يمرّ على طلاب كثيرين.",
      "books.borrowDesc": "اختر الكتاب الذي تحتاجه واضغط على طلب استعارة، ثم أدخل بياناتك لتأكيد الحجز والاستلام داخل حرم الجامعة بفرع صور.",
      "books.searchPlaceholder": "ابحث بعنوان الكتاب، اسم المقرر، أو الكلية...",
      "books.availableBadge": "متوفر للاستعارة",
      "books.borrowedBadge": "تمت استعارته حالياً",
      "books.unavailableBtn": "غير متاح",
      "books.copiesAvailable": "النسخ المتاحة: {copies}",
      "books.returnsSoon": "يعود قريباً",
      "books.btnRequest": "طلب استعارة",
      "books.emptyLib": "لا توجد كتب متوفرة حالياً في المكتبة.",
      "books.noResultsTitle": "لم يتم العثور على أي كتاب مطابق",
      "books.noResultsDesc": "تأكد من كتابة الاسم بدقة أو اختر كلية أخرى من الأعلى.",
      "books.donateTitle": "تبرع بكتبك ودع زملاءك يستفيدون.",
      "books.donateDesc": "يمكنك التبرع بأي مراجع أو كتب مقررات انتهيت من دراستها ليقوم النادي بفهرستها وإعارتها للطلاب المحتاجين.",
      "books.donateBadge": "مبادرة تبادل المراجع الجامعية",
      "books.donateHeading": "تقديم أو تبرع بكتاب لمكتبة النادي",
      "books.donateSubdesc": "شارك مراجعك القديمة مع زملائك لدعم مسيرتهم الدراسية. املأ بيانات الكتاب وسيتواصل معك فريق النادي لاستلام النسخة في حرم الجامعة بفرع صور.",
      "books.formFullName": "الاسم الثلاثي الكامل *",
      "books.phFullName": "اسمك الثلاثي الكامل",
      "books.formStudentId": "رقم الملف الجامعي (Student ID) *",
      "books.phStudentId": "مثال: 42130000",
      "books.formPhone": "رقم الهاتف (واتساب) *",
      "books.phPhone": "مثال: 70xxxxxx أو 03xxxxxx",
      "books.formBookTitle": "عنوان الكتاب أو المرجع الأكاديمي *",
      "books.phBookTitle": "مثال: University Physics with Modern Physics أو مبادئ المحاسبة",
      "books.formCourseName": "اسم المادة أو المقرر الدراسي *",
      "books.phCourseName": "مثال: فيزياء 1 أو تفاضل وتكامل 2",
      "books.formCourseCode": "رمز أو كود المادة (Course Code) *",
      "books.phCourseCode": "مثال: PHY 200, MATH 200",
      "books.formFaculty": "الكلية التابع لها الكتاب *",
      "books.optEngineering": "كلية الهندسة (Engineering)",
      "books.optBusiness": "كلية إدارة الأعمال (Business)",
      "books.optScience": "كلية الفنون والعلوم (Arts & Sciences)",
      "books.optEducation": "كلية التربية واللغات (Education)",
      "books.optPharmacy": "كلية الصيدلة (Pharmacy)",
      "books.optGeneral": "عام لكافة الكليات (General)",
      "books.formEdition": "الوصف أو الطبعة المعتمدة (اختياري)",
      "books.phEdition": "مثال: الطبعة الثالثة عشر، بحالة ممتازة",
      "books.btnSubmitDonate": "تأكيد تسجيل التبرع بالكتاب",
      "books.msgDonateSuccess": "تم تسجيل بيانات الكتاب بنجاح، شكراً لمبادرتك الكريمة! سنتواصل معك عبر واتساب قريباً.",
      "books.modalTitle": "تأكيد حجز استعارة كتاب",
      "books.btnConfirmBorrow": "تأكيد الحجز المباشر",
      "books.msgBorrowSuccess": "تم حجز نسختك بنجاح! سيتم التواصل معك عبر الواتساب لتسليمك الكتاب داخل فرع صور.",
      "books.submittingDonate": "جاري تسجيل التبرع...",
      "books.toastDonateSuccess": "تم تسجيل بيانات التبرع بنجاح، شكراً لمساهمتك",
      "books.toastDonateError": "تعذر تسجيل التبرع حالياً، يرجى المحاولة لاحقاً",
      "books.toastBorrowSuccess": "تم تسجيل طلب الاستعارة بنجاح",
      "books.toastBorrowError": "تعذر تسجيل الحجز، يرجى المحاولة لاحقاً",
      "books.footer": "نادي الوفاء — الجامعة اللبنانية الدولية في صور • منصة استعارة وتبادل الكتب",

      "scholarship.badge": "المنحة الطلابية السنوية",
      "scholarship.title": "نموذج التقديم الإلكتروني المباشر.",
      "scholarship.desc": "تعبئة الاستمارة مخصصة لطلاب الجامعة اللبنانية الدولية في صور للاستفادة من الحسومات والمنح الطلابية المتاحة للفصل الدراسي.",
      "scholarship.statusOpen": "باب التسجيل مفتوح",
      "scholarship.statusClosed": "باب التسجيل مغلق حالياً",
      "scholarship.closedAlertTitle": "باب استقبال طلبات المنح مغلق حالياً",
      "scholarship.closedAlertDesc": "نود إعلامكم بأنه تم إغلاق باب استقبال طلبات المنح لهذا الفصل الدراسي من قبل إدارة النادي. نشكر اهتمامكم ونتمنى لكم دوام التوفيق والنجاح.",
      "scholarship.overlayTitle": "الاستمارة مقفلة حالياً",
      "scholarship.overlayDesc": "تم إيقاف التسجيل في المنحة مؤقتاً من قبل إدارة النادي، ولا يمكن تعبئة أو إرسال النموذج في الوقت الحالي.",
      "scholarship.secPersonal": "البيانات الشخصية والعائلية",
      "scholarship.lblFirstName": "الاسم *",
      "scholarship.phFirstName": "اسمك الشخصي",
      "scholarship.lblFatherName": "اسم الأب *",
      "scholarship.phFatherName": "اسم الأب",
      "scholarship.lblLastName": "الشهرة (العائلة) *",
      "scholarship.phLastName": "اسم العائلة",
      "scholarship.lblMotherName": "اسم الأم وشهرتها *",
      "scholarship.phMotherName": "اسم الأم وشهرتها",
      "scholarship.lblHometown": "البلدة الأساسية *",
      "scholarship.phHometown": "البلدة أو السجل",
      "scholarship.lblResidence": "مكان السكن الحالي *",
      "scholarship.phResidence": "المدينة / المنطقة / الحي",
      "scholarship.lblGender": "الجنس *",
      "scholarship.optMale": "ذكر",
      "scholarship.optFemale": "أنثى",
      "scholarship.lblBirthDate": "تاريخ الولادة حسب الهوية *",
      "scholarship.lblPhone": "رقم هاتف الطالب (واتساب فعال) *",
      "scholarship.phPhone": "03xxxxxx / 70xxxxxx",
      "scholarship.secFatherJob": "ما هو عمل ربّ الأسرة؟ *",
      "scholarship.jobOfficialTeacher": "أستاذ رسمي (ملاك)",
      "scholarship.jobContractTeacher": "أستاذ رسمي متعاقد",
      "scholarship.jobPrivateTeacher": "أستاذ (قطاع خاص)",
      "scholarship.jobSecurity": "قوى أمن (جيش/درك/أمن عام..)",
      "scholarship.jobPublicEmployee": "موظف (قطاع عام)",
      "scholarship.jobPrivateEmployee": "موظف (قطاع خاص)",
      "scholarship.jobFreelance": "عمل حرّ (تجارة..)",
      "scholarship.jobProfessional": "مهن حرّة (مهندس/طبيب/محامي..)",
      "scholarship.jobCraftsman": "مهني أو حرفي (ميكانيكي/نجار/كهربائي..)",
      "scholarship.jobFarmer": "مزارع",
      "scholarship.jobDailyWorker": "عامل يومي",
      "scholarship.jobRetiredPublic": "متقاعد (قطاع عام)",
      "scholarship.jobRetiredMilitary": "متقاعد (قوى أمنية)",
      "scholarship.jobUnemployed": "لا يعمل",
      "scholarship.jobOther": "غير ذلك",
      "scholarship.secAcademic": "البيانات الجامعية والأكاديمية",
      "scholarship.lblUniversity": "اسم الجامعة الحالية أو المراد التسجيل فيها *",
      "scholarship.phUniversity": "مثال: الجامعة اللبنانية الدولية",
      "scholarship.lblMajor": "الاختصاص *",
      "scholarship.phMajor": "مثال: هندسة معلوماتية / إدارة أعمال",
      "scholarship.lblYear": "السنة الدراسية *",
      "scholarship.year1": "الأولى",
      "scholarship.year2": "الثانية",
      "scholarship.year3": "الثالثة",
      "scholarship.yearM1": "ماستر 1",
      "scholarship.yearM2": "ماستر 2",
      "scholarship.yearOther": "أخرى",
      "scholarship.lblStudentId": "رقم الملف الجامعي (ID) إن وجد",
      "scholarship.phStudentId": "مثال: 42130000",
      "scholarship.lblHighSchoolGrade": "معدل النجاح بالثالث ثانوي من 20 *",
      "scholarship.phHighSchoolGrade": "مثال: 14.5",
      "scholarship.lblCurrentScholarship": "هل تستفيد من منحة جامعية حالياً؟ أذكر الجهة إن وجد *",
      "scholarship.phCurrentScholarship": "مثال: لا يوجد / أو اذكر اسم الجهة ونسبة الحسم",
      "scholarship.lblWhyMajor": "سبب اختيارك للاختصاص الجامعي",
      "scholarship.phWhyMajor": "أخبرنا باختصار عن شغفك وتطلعاتك المهنية...",
      "scholarship.disclaimer": "تختلف نسبة الحسم بحسب الجامعة والاتفاقيات المتاحة، كما أن تقديم الطلب لا يعني الحصول على الحسم تلقائياً.",
      "scholarship.btnSubmit": "إرسال الطلب",
      "scholarship.submitting": "جاري إرسال الطلب بأمان...",
      "scholarship.successTitle": "تم استلام طلبك بنجاح!",
      "scholarship.successDesc": "تم تسجيل كامل بياناتك في استمارة منحة نادي الوفاء، وسيتم التواصل معك على رقم الهاتف المحدد.",
      "scholarship.cooldownToast": "يرجى الانتظار {seconds} ثانية قبل محاولة إرسال استمارة أخرى.",
      "scholarship.closedToast": "عذراً، باب التقديم للمنحة مغلق حالياً.",
      "scholarship.successToast": "تم إرسال طلبك بنجاح!",
      "scholarship.errorToast": "تعذر إرسال الطلب، يرجى التأكد من الاتصال بالإنترنت.",
      "scholarship.footer": "نادي الوفاء — الجامعة اللبنانية الدولية في صور • المنحة الطلابية السنوية",

      "faculty.badge": "الهيئة التعليمية والأكاديمية",
      "faculty.title": "دليل الأساتذة والساعات المكتبية.",
      "faculty.desc": "بيانات التواصل، البريد الإلكتروني الجامعي، أماكن المكاتب، ومتابعة فورية للساعات المكتبية لأساتذة الكليات بفرع صور.",
      "faculty.searchPlaceholder": "ابحث باسم الدكتور، الكلية، أو التخصص...",
      "faculty.filterScience": "الفنون والعلوم",
      "faculty.filterAdmin": "الجهاز الإداري",
      "faculty.empty": "لا توجد بيانات مسجلة حالياً للأساتذة في قاعدة البيانات.",
      "faculty.statusInOffice": "متواجد الآن في المكتب",
      "faculty.statusOutsideHours": "خارج الساعات المكتبية",
      "faculty.roleAdmin": "الجهاز الإداري",
      "faculty.roleFaculty": "عضو هيئة تعليمية",
      "faculty.lblHours": "الساعات:",
      "faculty.btnMail": "مراسلة",
      "faculty.mailTitle": "مراسلة الأستاذ مباشرة",
      "faculty.btnCopy": "نسخ",
      "faculty.copyTitle": "نسخ البريد الإلكتروني",
      "faculty.btnCopied": "تم",
      "faculty.noEmail": "البريد الإلكتروني غير متوفر حالياً",
      "faculty.emailCopied": "تم نسخ البريد الإلكتروني للأستاذ بنجاح",
      "faculty.copyFailed": "تعذر نسخ البريد الإلكتروني",
      "faculty.noResults": "لم يتم العثور على أي نتيجة مطابقة",
      "faculty.noResultsDesc": "تأكد من كتابة الاسم بدقة أو اختر كلية أخرى من الأعلى.",
      "faculty.footer": "نادي الوفاء — الجامعة اللبنانية الدولية في صور • دليل الأساتذة والساعات المكتبية",

      "guidance.badge": "الإرشاد والتوجيه الطلابي",
      "guidance.title": "شبكة التوجيه وممثلو الاختصاصات.",
      "guidance.desc": "تواصل مباشر مع ممثلي الكليات والاختصاصات ومجموعات الواتساب الرسمية للإرشاد وحل الاستفسارات الدراسية.",
      "guidance.groupsTitle": "مجموعات الدعم والإعلانات المركزية",
      "guidance.officialWhatsapp": "واتساب الرسمي",
      "guidance.loadingGroups": "جاري تحميل المجموعات...",
      "guidance.repsTitle": "ممثلو الاختصاصات للتواصل المباشر (واتساب)",
      "guidance.tyreCampus": "فرع صور",
      "guidance.loadingReps": "جاري تحميل شبكة التوجيه...",
      "guidance.btnJoinGroup": "انضمام للمجموعة",
      "guidance.copyGroupLink": "نسخ رابط المجموعة",
      "guidance.linkCopied": "تم نسخ رابط المجموعة إلى الحافظة بنجاح",
      "guidance.copyFailed": "تعذر نسخ الرابط",
      "guidance.linkUpdating": "الرابط قيد التحديث قريباً",
      "guidance.emptyGroups": "لا توجد مجموعات مسجلة حالياً.",
      "guidance.btnChatWhatsapp": "مراسلة عبر واتساب",
      "guidance.phoneSoon": "الرقم قريباً",
      "guidance.directContactAvailable": "تواصل مباشر متاح",
      "guidance.updating": "قيد التحديث",
      "guidance.emptyReps": "لا يوجد ممثلو اختصاصات مسجلون حالياً.",
      "guidance.linkNotAvailable": "رابط المجموعة قيد التحديث",
      "guidance.footer": "نادي الوفاء — الجامعة اللبنانية الدولية في صور • شبكة التوجيه الأكاديمي",

      "archive.badge": "الميدان الجامعي والأنشطة",
      "archive.badgePhoto": "معرض الصور والتوثيق الميداني",
      "archive.title": "سجل المحطات الطلابية والأكاديمية.",
      "archive.desc": "هنا نخلد ذكريات وإنجازات نادي الوفاء في الجامعة اللبنانية الدولية - فرع صور.",
      "archive.searchPlaceholder": "ابحث باسم الفعالية، المكان أو الموضوع...",
      "archive.filterWorkshop": "ورش وتدريب",
      "archive.filterScientific": "معارض وندوات",
      "archive.filterService": "مبادرات وتطوع",
      "archive.filterHonoring": "ثقافي وتكريم",
      "archive.noResults": "لم يتم العثور على أي نشاط مطابق",
      "archive.noResultsDesc": "جرب البحث بكلمة أخرى أو اختر تصنيفاً مختلفاً من الأعلى.",
      "archive.footer": "نادي الوفاء — الجامعة اللبنانية الدولية في صور • أرشيف الفعاليات والأنشطة"
    },

    en: {
      // Navigation & Menu
      "nav.clubName": "Al-Wafaa Club",
      "nav.campusSubtitle": "Lebanese International University — Tyre",
      "nav.examBank": "Exams Bank",
      "nav.books": "Books",
      "nav.scholarship": "Scholarship",
      "nav.faculty": "Faculty",
      "nav.guidance": "Guidance",
      "nav.archive": "Archive",
      "nav.themeLight": "Light",
      "nav.themeDark": "Dark",
      "nav.selectLang": "Language",
      "nav.openMenu": "Open Menu",
      "nav.closeMenu": "Close Menu",
      "nav.sidebarTitle": "Platform Sections",
      "nav.sidebarSubtitle": "Quick access to all campus services",
      "nav.homeLink": "Home (Activities & Services)",
      "nav.resourcesLink": "Exam Bank & Study Resources",
      "nav.booksLink": "Peer Book Lending & Exchange",
      "nav.scholarshipLink": "Annual Student Scholarship",
      "nav.facultyLink": "Faculty Directory & Office Hours",
      "nav.guidanceLink": "Academic Guidance Network",
      "nav.archiveLink": "Campus Events & Activities Archive",

      // Announcement & Hero
      "announcement.badge": "Announcement",
      "announcement.defaultText": "Applications are now open for the Al-Wafaa Club Annual Student Scholarship.",
      "announcement.btn": "Apply Now",
      "hero.tagline": "— By Students, For Students • Tyre Campus",
      "hero.titleLine1": "Everything You Need for Your Next",
      "hero.titleLine2": "Semester",
      "hero.titleHighlight": "in One Place.",
      "hero.description": "A comprehensive reference for LIU Tyre students: academic exam banks, peer book exchange, official faculty contacts, and direct academic mentoring.",
      "hero.activitiesBtn": "Campus Events & Activities",

      // Services Section
      "services.subtitle": "Student Services",
      "services.title": "What the Club Offers",
      "services.books.title": "Peer Book Lending",
      "services.books.desc": "A free exchange library for university textbooks and syllabi, with options to borrow or donate past semester materials on campus.",
      "services.books.link": "Request or Donate Books",
      "services.resources.title": "Exam Bank & Resources",
      "services.resources.desc": "A comprehensive and up-to-date repository of midterm and final exams, lecture slides, and course study summaries.",
      "services.resources.link": "Browse Academic Resources",
      "services.scholarship.title": "Student Scholarship",
      "services.scholarship.desc": "Al-Wafaa Club's annual initiative designed to ease university financial burdens and support deserving students.",
      "services.scholarship.link": "Scholarship Details & Form",
      "services.faculty.title": "Faculty Directory",
      "services.faculty.desc": "University emails, office locations, and real-time office hours tracker for all campus faculty members.",
      "services.faculty.link": "Explore Faculty Directory",
      "services.guidance.title": "Academic Mentors & Reps",
      "services.guidance.desc": "Major representatives and official WhatsApp academic groups offering course guidance and student advising.",
      "services.guidance.link": "Connect with Representatives",
      "services.archive.title": "Events & Activities Archive",
      "services.archive.desc": "Chronicles of professional workshops, specialized seminars, competitions, and student initiatives.",
      "services.archive.link": "View Events Log",

      // Philosophy & Quote
      "quote.text": "\"Al-Wafaa Club is a student-led organization at the Tyre Campus, bringing together our collective academic experience for future students: exams, books, and mentors who know the way.\"",
      "quote.author": "— Administrative Board, Al-Wafaa Club Tyre",

      // Activities Section
      "activities.subtitle": "Campus Life",
      "activities.title": "Campus Events & Activities",
      "activities.archiveBtn": "Full Activities Archive",
      "activities.empty": "No activities currently featured on the homepage.",
      "activities.details": "Details",
      "activities.recent": "Recent Event",
      "activities.photos": "Photos",

      // AI Assistant
      "ai.floatingBtn": "AI Assistant",
      "ai.windowTitle": "AI Academic Advisor",
      "ai.badgeModel": "Gemini Flash",
      "ai.statusConnected": "Online",
      "ai.quotaRemaining": "{count} questions remaining",
      "ai.quotaReset": "Renews in {mins}m",
      "ai.quotaExhausted": "Session quota exhausted (renews in {mins}m)",
      "ai.greeting": "Welcome, fellow student! I am the official Al-Wafaa AI Academic Advisor for LIU Tyre Campus. Feel free to ask me anything about university regulations, GPA rules, campus services (exams, books, scholarships, professors), course explanations, or academic success tips.",
      "ai.inputPlaceholder": "Ask AI anything you need...",
      "ai.listening": "Listening... Speak at your own pace without rushing",
      "ai.voiceTooltip": "Voice Input",
      "ai.sendTooltip": "Send Query",
      "ai.loading": "AI Assistant is analyzing your academic query...",

      // Footer
      "footer.tagline": "The official student and academic platform for LIU Tyre Campus. A hub for activities, resources, advising, and book exchange.",
      "footer.quickLinks": "Quick Links",
      "footer.about": "About Club & Campus",
      "footer.campus": "Lebanese International University — Tyre Campus",
      "footer.portal": "UMS Student Portal",
      "footer.rights": "All rights reserved © {year} Al-Wafaa Club — Tyre Campus.",

      // Secondary Pages Keys
      "nav.theme": "Theme",
      "resources.badge": "Direct Free Download • No Login Required",
      "resources.title": "Past Exams, Summaries & Books. Free.",
      "resources.desc": "Search by course title, code (e.g. MATH 200, MECH, CSC), or faculty for instant access to past exams, textbooks, and verified notes.",
      "resources.searchPlaceholder": "Search by course name or code (e.g., MATH 200, MECH, CSC, BIO, FIN)...",
      "resources.filterCategory": "Category:",
      "resources.filterAll": "All",
      "resources.filterExam": "Past Exams",
      "resources.filterSummary": "Summaries & Slides",
      "resources.filterBook": "Books & References",
      "resources.filterAssignment": "Assignments & Quizzes",
      "resources.facultyEngineering": "Engineering",
      "resources.facultyScience": "Arts & Sciences",
      "resources.facultyBusiness": "Business",
      "resources.facultyPharmacy": "Pharmacy & Medicine",
      "resources.facultyEducation": "Education & Languages",
      "resources.filterTerm": "Semester:",
      "resources.termAll": "All Semesters",
      "resources.termFall": "Fall Semester",
      "resources.termSpring": "Spring Semester",
      "resources.termSummer": "Summer Semester",
      "resources.fileBook": "Book / Reference",
      "resources.filePdf": "PDF Document",
      "resources.btnDownload": "Download",
      "resources.tooltipCopy": "Copy download link",
      "resources.noResultsTitle": "No Matching Files Found",
      "resources.noResultsDesc": "Make sure course title or code is typed correctly, or contact our student mentors to request the file.",
      "resources.footer": "Al-Wafaa Club — LIU Tyre Campus • Digital Resources & Exams Bank",

      "books.tabBorrow": "Borrow Books",
      "books.tabDonate": "Donate Books",
      "books.borrowTitle": "One Book, Passed Through Many Hands.",
      "books.borrowDesc": "Choose the textbook you need and click Request Book, then fill in your details to confirm pickup inside LIU Tyre campus.",
      "books.searchPlaceholder": "Search by book title, course, or faculty...",
      "books.availableBadge": "Available to Borrow",
      "books.borrowedBadge": "Currently Borrowed",
      "books.unavailableBtn": "Unavailable",
      "books.copiesAvailable": "Available copies: {copies}",
      "books.returnsSoon": "Returning soon",
      "books.btnRequest": "Request Book",
      "books.emptyLib": "No books currently available in the library.",
      "books.noResultsTitle": "No matching books found",
      "books.noResultsDesc": "Make sure the title is typed correctly or select another faculty above.",
      "books.donateTitle": "Donate Your Books and Support Your Peers.",
      "books.donateDesc": "Donate any textbooks or course materials you completed so the club can catalog and lend them to fellow students in need.",
      "books.donateBadge": "Peer Textbook Exchange Initiative",
      "books.donateHeading": "Offer or Donate a Book to Club Library",
      "books.donateSubdesc": "Share your completed textbooks with peers to support their academic journey. Submit book details and our team will coordinate pickup at LIU Tyre campus.",
      "books.formFullName": "Full Legal Name *",
      "books.phFullName": "Your full legal name",
      "books.formStudentId": "Student ID Number *",
      "books.phStudentId": "e.g., 42130000",
      "books.formPhone": "WhatsApp Phone Number *",
      "books.phPhone": "e.g., 70xxxxxx or 03xxxxxx",
      "books.formBookTitle": "Book Title or Academic Reference *",
      "books.phBookTitle": "e.g., University Physics with Modern Physics or Accounting Principles",
      "books.formCourseName": "Course Name *",
      "books.phCourseName": "e.g., Physics I or Calculus II",
      "books.formCourseCode": "Course Code *",
      "books.phCourseCode": "e.g., PHY 200, MATH 200",
      "books.formFaculty": "Associated Faculty / School *",
      "books.optEngineering": "School of Engineering",
      "books.optBusiness": "School of Business",
      "books.optScience": "School of Arts & Sciences",
      "books.optEducation": "School of Education & Languages",
      "books.optPharmacy": "School of Pharmacy",
      "books.optGeneral": "General / All Faculties",
      "books.formEdition": "Edition or Condition Notes (Optional)",
      "books.phEdition": "e.g., 13th Edition, excellent condition",
      "books.btnSubmitDonate": "Confirm Book Donation",
      "books.msgDonateSuccess": "Book details submitted successfully. Thank you for your generosity! We will contact you via WhatsApp soon.",
      "books.modalTitle": "Confirm Book Borrow Request",
      "books.btnConfirmBorrow": "Confirm Instant Booking",
      "books.msgBorrowSuccess": "Your copy has been reserved successfully! We will contact you via WhatsApp for pickup at LIU Tyre campus.",
      "books.submittingDonate": "Submitting donation...",
      "books.toastDonateSuccess": "Book donation details submitted successfully, thank you!",
      "books.toastDonateError": "Failed to submit donation, please try again later",
      "books.toastBorrowSuccess": "Borrow request submitted successfully",
      "books.toastBorrowError": "Failed to submit borrow request, please try again later",
      "books.footer": "Al-Wafaa Club — LIU Tyre Campus • Peer Book Lending & Exchange",

      "scholarship.badge": "Annual Student Scholarship",
      "scholarship.title": "Direct Online Application Form.",
      "scholarship.desc": "This application is for Lebanese International University students in Tyre seeking university scholarship discounts for this academic semester.",
      "scholarship.statusOpen": "Applications Open",
      "scholarship.statusClosed": "Applications Closed",
      "scholarship.closedAlertTitle": "Scholarship Applications Are Currently Closed",
      "scholarship.closedAlertDesc": "Please note that scholarship applications for this semester have been closed by club administration. We thank you for your interest and wish you the best of luck.",
      "scholarship.overlayTitle": "Application Closed",
      "scholarship.overlayDesc": "Registration has been temporarily paused by club administration. The application form cannot be submitted at this time.",
      "scholarship.secPersonal": "Personal & Family Information",
      "scholarship.lblFirstName": "First Name *",
      "scholarship.phFirstName": "Your first name",
      "scholarship.lblFatherName": "Father's Name *",
      "scholarship.phFatherName": "Father's full name",
      "scholarship.lblLastName": "Family Name (Surname) *",
      "scholarship.phLastName": "Family surname",
      "scholarship.lblMotherName": "Mother's Full Name *",
      "scholarship.phMotherName": "Mother's full name & maiden name",
      "scholarship.lblHometown": "Hometown / Registry *",
      "scholarship.phHometown": "Hometown or civil registry",
      "scholarship.lblResidence": "Current Residence *",
      "scholarship.phResidence": "City / Area / District",
      "scholarship.lblGender": "Gender *",
      "scholarship.optMale": "Male",
      "scholarship.optFemale": "Female",
      "scholarship.lblBirthDate": "Date of Birth (as per ID) *",
      "scholarship.lblPhone": "Student Phone (Active WhatsApp) *",
      "scholarship.phPhone": "03xxxxxx / 70xxxxxx",
      "scholarship.secFatherJob": "What is the head of household's occupation? *",
      "scholarship.jobOfficialTeacher": "Public School Teacher (Tenured)",
      "scholarship.jobContractTeacher": "Public School Contract Teacher",
      "scholarship.jobPrivateTeacher": "Private School Teacher",
      "scholarship.jobSecurity": "Security / Armed Forces (Army, ISF, etc.)",
      "scholarship.jobPublicEmployee": "Public Sector Employee",
      "scholarship.jobPrivateEmployee": "Private Sector Employee",
      "scholarship.jobFreelance": "Self-Employed / Business / Trade",
      "scholarship.jobProfessional": "Liberal Profession (Engineer, Doctor, Lawyer)",
      "scholarship.jobCraftsman": "Craftsman / Technician (Mechanic, Electrician..)",
      "scholarship.jobFarmer": "Farmer / Agriculture",
      "scholarship.jobDailyWorker": "Daily Wage Worker",
      "scholarship.jobRetiredPublic": "Retired (Public Sector)",
      "scholarship.jobRetiredMilitary": "Retired (Security / Military)",
      "scholarship.jobUnemployed": "Unemployed",
      "scholarship.jobOther": "Other",
      "scholarship.secAcademic": "Academic & University Information",
      "scholarship.lblUniversity": "Current or Intended University *",
      "scholarship.phUniversity": "e.g., Lebanese International University",
      "scholarship.lblMajor": "Major / Field of Study *",
      "scholarship.phMajor": "e.g., Computer Engineering / Business Admin",
      "scholarship.lblYear": "Academic Year *",
      "scholarship.year1": "1st Year",
      "scholarship.year2": "2nd Year",
      "scholarship.year3": "3rd Year",
      "scholarship.yearM1": "Master 1",
      "scholarship.yearM2": "Master 2",
      "scholarship.yearOther": "Other",
      "scholarship.lblStudentId": "University Student ID (if available)",
      "scholarship.phStudentId": "e.g., 42130000",
      "scholarship.lblHighSchoolGrade": "High School Baccalaureate Grade (out of 20) *",
      "scholarship.phHighSchoolGrade": "e.g., 14.5",
      "scholarship.lblCurrentScholarship": "Do you currently benefit from any scholarship? Mention source *",
      "scholarship.phCurrentScholarship": "e.g., None / or name institution & discount rate",
      "scholarship.lblWhyMajor": "Reason for Choosing Your Major",
      "scholarship.phWhyMajor": "Tell us briefly about your passion and career goals...",
      "scholarship.disclaimer": "Discount rates vary based on university agreements, and submitting an application does not guarantee automatic discount approval.",
      "scholarship.btnSubmit": "Submit Application",
      "scholarship.submitting": "Submitting application securely...",
      "scholarship.successTitle": "Application Received Successfully!",
      "scholarship.successDesc": "Your details have been registered in Al-Wafaa Club scholarship records. You will be contacted via WhatsApp at the provided number.",
      "scholarship.cooldownToast": "Please wait {seconds} seconds before submitting another form.",
      "scholarship.closedToast": "Sorry, scholarship applications are currently closed.",
      "scholarship.successToast": "Your application has been submitted successfully!",
      "scholarship.errorToast": "Failed to submit application. Please check your internet connection.",
      "scholarship.footer": "Al-Wafaa Club — LIU Tyre Campus • Annual Student Scholarship",

      "faculty.badge": "Faculty & Academic Staff",
      "faculty.title": "Faculty Directory & Office Hours.",
      "faculty.desc": "Contact info, official university emails, office locations, and real-time office hours tracking for LIU Tyre professors.",
      "faculty.searchPlaceholder": "Search by professor name, faculty, or major...",
      "faculty.filterScience": "Arts & Sciences",
      "faculty.filterAdmin": "Administration",
      "faculty.empty": "No faculty data currently recorded in the database.",
      "faculty.statusInOffice": "In Office Now",
      "faculty.statusOutsideHours": "Outside Office Hours",
      "faculty.roleAdmin": "Administrative Staff",
      "faculty.roleFaculty": "Faculty Member",
      "faculty.lblHours": "Hours:",
      "faculty.btnMail": "Email",
      "faculty.mailTitle": "Email professor directly",
      "faculty.btnCopy": "Copy",
      "faculty.copyTitle": "Copy email address",
      "faculty.btnCopied": "Copied",
      "faculty.noEmail": "Email is currently unavailable",
      "faculty.emailCopied": "Professor's email copied successfully",
      "faculty.copyFailed": "Failed to copy email",
      "faculty.noResults": "No matching faculty found",
      "faculty.noResultsDesc": "Please check the spelling or select another faculty above.",
      "faculty.footer": "Al-Wafaa Club — LIU Tyre Campus • Faculty Directory & Office Hours",

      "guidance.badge": "Student Academic Advising",
      "guidance.title": "Academic Mentors & Major Representatives.",
      "guidance.desc": "Direct connection with student major representatives and official WhatsApp academic mentoring groups.",
      "guidance.groupsTitle": "Central Announcements & Support Groups",
      "guidance.officialWhatsapp": "Official WhatsApp",
      "guidance.loadingGroups": "Loading support groups...",
      "guidance.repsTitle": "Major Representatives for Direct Contact",
      "guidance.tyreCampus": "Tyre Campus",
      "guidance.loadingReps": "Loading guidance network...",
      "guidance.btnJoinGroup": "Join WhatsApp Group",
      "guidance.copyGroupLink": "Copy Group Link",
      "guidance.linkCopied": "Group link copied to clipboard",
      "guidance.copyFailed": "Failed to copy link",
      "guidance.linkUpdating": "Link updating soon",
      "guidance.emptyGroups": "No support groups currently registered.",
      "guidance.btnChatWhatsapp": "Chat on WhatsApp",
      "guidance.phoneSoon": "Contact coming soon",
      "guidance.directContactAvailable": "Direct contact available",
      "guidance.updating": "Updating",
      "guidance.emptyReps": "No representatives currently registered.",
      "guidance.linkNotAvailable": "Group link currently updating",
      "guidance.footer": "Al-Wafaa Club — LIU Tyre Campus • Academic Guidance Network",

      "archive.badge": "Campus Life & Activities",
      "archive.badgePhoto": "Photo Gallery & Field Documentation",
      "archive.title": "Campus Events & Student Activities Archive.",
      "archive.desc": "Documenting student memories and achievements of Al-Wafaa Club at LIU Tyre.",
      "archive.searchPlaceholder": "Search by event title, venue, or topic...",
      "archive.filterWorkshop": "Workshops & Training",
      "archive.filterScientific": "Exhibitions & Seminars",
      "archive.filterService": "Volunteer & Initiatives",
      "archive.filterHonoring": "Cultural & Honors",
      "archive.noResults": "No matching events found",
      "archive.noResultsDesc": "Try another search term or choose a different category above.",
      "archive.footer": "Al-Wafaa Club — LIU Tyre Campus • Events & Activities Archive"
    },

    fr: {
      // Navigation et Menu
      "nav.clubName": "Club Al-Wafaa",
      "nav.campusSubtitle": "Université Internationale Libanaise — Tyr",
      "nav.examBank": "Examens",
      "nav.books": "Livres",
      "nav.scholarship": "Bourse",
      "nav.faculty": "Professeurs",
      "nav.guidance": "Orientation",
      "nav.archive": "Archives",
      "nav.themeLight": "Clair",
      "nav.themeDark": "Sombre",
      "nav.selectLang": "Langue",
      "nav.openMenu": "Ouvrir le menu",
      "nav.closeMenu": "Fermer le menu",
      "nav.sidebarTitle": "Sections de la plateforme",
      "nav.sidebarSubtitle": "Accès rapide à tous les services du campus",
      "nav.homeLink": "Accueil (Activités & Services)",
      "nav.resourcesLink": "Banque d'Examens & Ressources",
      "nav.booksLink": "Prêt & Échange de Livres Étudiants",
      "nav.scholarshipLink": "Bourse Étudiante Annuelle",
      "nav.facultyLink": "Répertoire des Professeurs & Permanences",
      "nav.guidanceLink": "Réseau d'Orientation Académique",
      "nav.archiveLink": "Archives des Activités du Campus",

      // Annonce & Hero
      "announcement.badge": "Annonce",
      "announcement.defaultText": "Les candidatures sont ouvertes pour la bourse annuelle du Club Al-Wafaa.",
      "announcement.btn": "Postuler",
      "hero.tagline": "— Par les étudiants, pour les étudiants • Campus de Tyr",
      "hero.titleLine1": "Tout ce dont vous avez besoin pour",
      "hero.titleLine2": "votre prochain semestre",
      "hero.titleHighlight": "en un seul endroit.",
      "hero.description": "Une référence complète pour les étudiants de l'LIU Tyr : banque d'examens, échange de manuels scolaires, contacts des professeurs et mentorat académique direct.",
      "hero.activitiesBtn": "Événements & Activités du Campus",

      // Services du Club
      "services.subtitle": "Services aux Étudiants",
      "services.title": "Ce que le Club Propose",
      "services.books.title": "Prêt de Livres Papier",
      "services.books.desc": "Une bibliothèque d'échange gratuite de manuels scolaires et de références universitaires, avec possibilité d'emprunter ou de faire un don sur le campus.",
      "services.books.link": "Demander ou Donner un Livre",
      "services.resources.title": "Banque d'Examens & Ressources",
      "services.resources.desc": "Un recueil complet et actualisé des examens partiels et finaux, des diapositives de cours et des résumés académiques.",
      "services.resources.link": "Explorer les Ressources",
      "services.scholarship.title": "Bourse Étudiante",
      "services.scholarship.desc": "Initiative annuelle du Club Al-Wafaa pour alléger les charges universitaires et soutenir les étudiants méritants.",
      "services.scholarship.link": "Détails & Candidature",
      "services.faculty.title": "Répertoire des Professeurs",
      "services.faculty.desc": "Courriels universitaires, bureaux et suivi en direct des heures de permanence pour l'ensemble du corps professoral.",
      "services.faculty.link": "Consulter le Répertoire",
      "services.guidance.title": "Délégués & Orientation",
      "services.guidance.desc": "Délégués de spécialités et groupes WhatsApp officiels pour l'orientation académique et l'entraide pour les cours.",
      "services.guidance.link": "Contacter les Délégués",
      "services.archive.title": "Archives des Activités",
      "services.archive.desc": "Historique des ateliers spécialisés, séminaires de formation, concours et initiatives étudiantes organisés par le club.",
      "services.archive.link": "Consulter les Archives",

      // Philosophie & Citation
      "quote.text": "\"Le Club Al-Wafaa est une organisation étudiante dirigée par les étudiants du campus de Tyr, rassemblant nos acquis académiques pour les générations futures : examens, livres et mentors qui connaissent la voie.\"",
      "quote.author": "— Bureau Administratif, Club Al-Wafaa Tyr",

      // Activités
      "activities.subtitle": "Vie Universitaire",
      "activities.title": "Événements & Activités du Campus",
      "activities.archiveBtn": "Toutes les Activités",
      "activities.empty": "Aucune activité n'est affichée sur la page d'accueil pour le moment.",
      "activities.details": "Détails",
      "activities.recent": "Événement Récent",
      "activities.photos": "Photos",

      // Assistant IA
      "ai.floatingBtn": "Assistant IA",
      "ai.windowTitle": "Conseiller IA Académique",
      "ai.badgeModel": "Gemini Flash",
      "ai.statusConnected": "En ligne",
      "ai.quotaRemaining": "{count} requêtes restantes",
      "ai.quotaReset": "Renouvellement dans {mins}m",
      "ai.quotaExhausted": "Quota épuisé (renouvellement dans {mins}m)",
      "ai.greeting": "Bienvenue cher étudiant ! Je suis le conseiller académique IA officiel du Club Al-Wafaa à Tyr. Posez-moi vos questions sur les règlements universitaires, le calcul du GPA, les services de la plateforme (examens, livres, bourses, professeurs) ou des explications académiques.",
      "ai.inputPlaceholder": "Demandez à l'IA tout ce dont vous avez besoin...",
      "ai.listening": "Écoute en cours... Parlez à votre rythme sans vous presser",
      "ai.voiceTooltip": "Parler au micro",
      "ai.sendTooltip": "Envoyer la question",
      "ai.loading": "L'assistant IA analyse votre demande académique...",

      // Pied de page
      "footer.tagline": "La plateforme étudiante et académique officielle du campus de Tyr. Carrefour d'activités, de ressources, d'orientation et d'échange de livres.",
      "footer.quickLinks": "Liens Rapides",
      "footer.about": "À Propos du Club",
      "footer.campus": "Université Internationale Libanaise — Campus de Tyr",
      "footer.portal": "Portail Étudiant UMS",
      "footer.rights": "Tous droits réservés © {year} Club Al-Wafaa — Campus de Tyr.",

      // Clés des Pages Secondaires
      "nav.theme": "Thème",
      "resources.badge": "Téléchargement Direct Gratuit • Sans Inscription",
      "resources.title": "Anciens Examens, Résumés & Livres. Gratuit.",
      "resources.desc": "Recherchez par nom de cours, code (ex: MATH 200, MECH, CSC) ou faculté pour un accès direct aux examens, manuels et résumés vérifiés.",
      "resources.searchPlaceholder": "Rechercher par cours ou code (ex: MATH 200, MECH, CSC, BIO, FIN)...",
      "resources.filterCategory": "Catégorie :",
      "resources.filterAll": "Tous",
      "resources.filterExam": "Anciens Examens",
      "resources.filterSummary": "Résumés & Diapositives",
      "resources.filterBook": "Livres & Références",
      "resources.filterAssignment": "Devoirs & Quiz",
      "resources.facultyEngineering": "Ingénierie",
      "resources.facultyScience": "Arts & Sciences",
      "resources.facultyBusiness": "Gestion & Affaires",
      "resources.facultyPharmacy": "Pharmacie & Santé",
      "resources.facultyEducation": "Éducation & Langues",
      "resources.filterTerm": "Semestre :",
      "resources.termAll": "Tous les Semestres",
      "resources.termFall": "Semestre d'Automne",
      "resources.termSpring": "Semestre de Printemps",
      "resources.termSummer": "Semestre d'Été",
      "resources.fileBook": "Livre / Référence",
      "resources.filePdf": "Document PDF",
      "resources.btnDownload": "Télécharger",
      "resources.tooltipCopy": "Copier le lien de téléchargement",
      "resources.noResultsTitle": "Aucun Fichier Correspondant",
      "resources.noResultsDesc": "Vérifiez l'orthographe du titre ou du code, ou contactez notre réseau d'orientation étudiante.",
      "resources.footer": "Club Al-Wafaa — LIU Tyr • Banque de Ressources Numériques & Examens",

      "books.tabBorrow": "Emprunter des livres",
      "books.tabDonate": "Donner des livres",
      "books.borrowTitle": "Un Livre, Partagé Entre de Nombreux Étudiants.",
      "books.borrowDesc": "Choisissez le manuel scolaire nécessaire et cliquez sur Demander le Livre pour confirmer le retrait au campus de Tyr.",
      "books.searchPlaceholder": "Rechercher par titre de livre, cours ou faculté...",
      "books.availableBadge": "Disponible à l'Emprunt",
      "books.borrowedBadge": "Actuellement Emprunté",
      "books.unavailableBtn": "Indisponible",
      "books.copiesAvailable": "Exemplaires dispo: {copies}",
      "books.returnsSoon": "Bientôt disponible",
      "books.btnRequest": "Demander l'Emprunt",
      "books.emptyLib": "Aucun livre actuellement disponible dans la bibliothèque.",
      "books.noResultsTitle": "Aucun livre correspondant trouvé",
      "books.noResultsDesc": "Vérifiez l'orthographe du titre ou sélectionnez une autre faculté ci-dessus.",
      "books.donateTitle": "Donnez Vos Livres et Soutenez Vos Camarades.",
      "books.donateDesc": "Faites don des manuels scolaires que vous avez terminés afin que le club puisse les répertorier et les prêter aux étudiants.",
      "books.donateBadge": "Initiative d'Échange de Manuels",
      "books.donateHeading": "Offrir ou Faire Don d'un Livre au Club",
      "books.donateSubdesc": "Partagez vos anciens manuels scolaires avec vos camarades. Remplissez les détails et notre équipe coordonnera la remise au campus de Tyr.",
      "books.formFullName": "Nom et Prénom Complets *",
      "books.phFullName": "Votre nom et prénom",
      "books.formStudentId": "Numéro d'Étudiant (ID) *",
      "books.phStudentId": "ex: 42130000",
      "books.formPhone": "Numéro de Téléphone (WhatsApp) *",
      "books.phPhone": "ex: 70xxxxxx ou 03xxxxxx",
      "books.formBookTitle": "Titre du Livre ou Référence *",
      "books.phBookTitle": "ex: University Physics with Modern Physics",
      "books.formCourseName": "Nom du Cours *",
      "books.phCourseName": "ex: Physique I ou Calcul II",
      "books.formCourseCode": "Code du Cours *",
      "books.phCourseCode": "ex: PHY 200, MATH 200",
      "books.formFaculty": "Faculté Rattachée *",
      "books.optEngineering": "Faculté d'Ingénierie",
      "books.optBusiness": "Faculté de Gestion & Affaires",
      "books.optScience": "Faculté des Arts & Sciences",
      "books.optEducation": "Faculté d'Éducation & Langues",
      "books.optPharmacy": "Faculté de Pharmacie",
      "books.optGeneral": "Général / Toutes Facultés",
      "books.formEdition": "Édition ou État du Livre (Optionnel)",
      "books.phEdition": "ex: 13ème Édition, très bon état",
      "books.btnSubmitDonate": "Confirmer le Don du Livre",
      "books.msgDonateSuccess": "Détails du livre enregistrés avec succès. Merci pour votre générosité ! Nous vous contacterons sur WhatsApp.",
      "books.modalTitle": "Confirmer la Réservation d'Emprunt",
      "books.btnConfirmBorrow": "Confirmer la Réservation Immédiate",
      "books.msgBorrowSuccess": "Votre exemplaire est réservé avec succès ! Contact via WhatsApp pour le retrait sur le campus de Tyr.",
      "books.submittingDonate": "Enregistrement du don...",
      "books.toastDonateSuccess": "Détails du don enregistrés avec succès, merci !",
      "books.toastDonateError": "Impossible d'enregistrer le don, veuillez réessayer plus tard",
      "books.toastBorrowSuccess": "Demande d'emprunt enregistrée avec succès",
      "books.toastBorrowError": "Impossible d'enregistrer la demande, veuillez réessayer plus tard",
      "books.footer": "Club Al-Wafaa — LIU Tyr • Prêt & Échange de Livres Étudiants",

      "scholarship.badge": "Bourse Étudiante Annuelle",
      "scholarship.title": "Formulaire de Candidature en Ligne Direct.",
      "scholarship.desc": "Ce formulaire s'adresse aux étudiants de l'Université Internationale Libanaise à Tyr pour bénéficier des réductions et bourses disponibles ce semestre.",
      "scholarship.statusOpen": "Inscriptions Ouvertes",
      "scholarship.statusClosed": "Inscriptions Fermées",
      "scholarship.closedAlertTitle": "Les candidatures aux bourses sont actuellement fermées",
      "scholarship.closedAlertDesc": "Nous vous informons que les candidatures aux bourses pour ce semestre ont été clôturées par l'administration du club. Merci pour votre intérêt et nous vous souhaitons plein succès.",
      "scholarship.overlayTitle": "Formulaire Actuellement Fermé",
      "scholarship.overlayDesc": "L'inscription a été temporairement suspendue par l'administration du club. Le formulaire ne peut être soumis pour le moment.",
      "scholarship.secPersonal": "Informations Personnelles & Familiales",
      "scholarship.lblFirstName": "Prénom *",
      "scholarship.phFirstName": "Votre prénom",
      "scholarship.lblFatherName": "Nom du Père *",
      "scholarship.phFatherName": "Nom du père",
      "scholarship.lblLastName": "Nom de Famille *",
      "scholarship.phLastName": "Nom de famille",
      "scholarship.lblMotherName": "Nom et Prénom de la Mère *",
      "scholarship.phMotherName": "Nom et prénom de la mère",
      "scholarship.lblHometown": "Ville d'Origine / Registre *",
      "scholarship.phHometown": "Ville d'origine ou registre",
      "scholarship.lblResidence": "Lieu de Résidence Actuel *",
      "scholarship.phResidence": "Ville / Quartier / Région",
      "scholarship.lblGender": "Genre *",
      "scholarship.optMale": "Masculin",
      "scholarship.optFemale": "Féminin",
      "scholarship.lblBirthDate": "Date de Naissance (selon la carte d'identité) *",
      "scholarship.lblPhone": "Numéro de Téléphone (WhatsApp actif) *",
      "scholarship.phPhone": "03xxxxxx / 70xxxxxx",
      "scholarship.secFatherJob": "Quelle est la profession du chef de famille ? *",
      "scholarship.jobOfficialTeacher": "Enseignant Officiel (Titulaire)",
      "scholarship.jobContractTeacher": "Enseignant Contractuel Public",
      "scholarship.jobPrivateTeacher": "Enseignant (Secteur Privé)",
      "scholarship.jobSecurity": "Forces de Sécurité / Armée",
      "scholarship.jobPublicEmployee": "Fonctionnaire (Secteur Public)",
      "scholarship.jobPrivateEmployee": "Employé (Secteur Privé)",
      "scholarship.jobFreelance": "Travailleur Indépendant / Commerce",
      "scholarship.jobProfessional": "Profession Libérale (Ingénieur, Médecin, Avocat)",
      "scholarship.jobCraftsman": "Artisan / Technicien (Mécanicien, Électricien..)",
      "scholarship.jobFarmer": "Agriculteur",
      "scholarship.jobDailyWorker": "Ouvrier Journalier",
      "scholarship.jobRetiredPublic": "Retraité (Secteur Public)",
      "scholarship.jobRetiredMilitary": "Retraité (Forces de Sécurité / Militaire)",
      "scholarship.jobUnemployed": "Sans Emploi",
      "scholarship.jobOther": "Autre",
      "scholarship.secAcademic": "Informations Universitaires & Académiques",
      "scholarship.lblUniversity": "Nom de l'Université Actuelle ou Souhaitée *",
      "scholarship.phUniversity": "ex: Université Internationale Libanaise",
      "scholarship.lblMajor": "Filière / Spécialisation *",
      "scholarship.phMajor": "ex: Génie Informatique / Gestion des Affaires",
      "scholarship.lblYear": "Année Universitaire *",
      "scholarship.year1": "1ère Année",
      "scholarship.year2": "2ème Année",
      "scholarship.year3": "3ème Année",
      "scholarship.yearM1": "Master 1",
      "scholarship.yearM2": "Master 2",
      "scholarship.yearOther": "Autre",
      "scholarship.lblStudentId": "Numéro d'Étudiant (ID) si disponible",
      "scholarship.phStudentId": "ex: 42130000",
      "scholarship.lblHighSchoolGrade": "Moyenne au Baccalauréat (sur 20) *",
      "scholarship.phHighSchoolGrade": "ex: 14.5",
      "scholarship.lblCurrentScholarship": "Bénéficiez-vous actuellement d'une bourse ? Précisez *",
      "scholarship.phCurrentScholarship": "ex: Aucune / ou nom de l'organisme et taux",
      "scholarship.lblWhyMajor": "Raison du Choix de la Spécialisation",
      "scholarship.phWhyMajor": "Parlez-nous brièvement de votre passion et ambitions...",
      "scholarship.disclaimer": "Le pourcentage de réduction varie selon les accords avec l'université, et soumettre une demande ne garantit pas automatiquement l'obtention de la bourse.",
      "scholarship.btnSubmit": "Soumettre la Candidature",
      "scholarship.submitting": "Envoi sécurisé en cours...",
      "scholarship.successTitle": "Candidature Reçue avec Succès !",
      "scholarship.successDesc": "Toutes vos données ont été enregistrées. Vous serez contacté via WhatsApp sur le numéro indiqué.",
      "scholarship.cooldownToast": "Veuillez patienter {seconds} secondes avant de soumettre un autre formulaire.",
      "scholarship.closedToast": "Désolé, les candidatures aux bourses sont actuellement fermées.",
      "scholarship.successToast": "Votre candidature a été envoyée avec succès !",
      "scholarship.errorToast": "Échec de l'envoi, veuillez vérifier votre connexion Internet.",
      "scholarship.footer": "Club Al-Wafaa — LIU Tyr • Bourse Étudiante Annuelle",

      "faculty.badge": "Corps Professoral & Académique",
      "faculty.title": "Annuaire des Professeurs & Permanences.",
      "faculty.desc": "Coordonnées, courriels universitaires, bureaux et suivi en direct des heures de permanence des professeurs de Tyr.",
      "faculty.searchPlaceholder": "Rechercher par nom de professeur, faculté ou filière...",
      "faculty.filterScience": "Arts & Sciences",
      "faculty.filterAdmin": "Administration",
      "faculty.empty": "Aucune donnée de professeur actuellement enregistrée.",
      "faculty.statusInOffice": "Présent au Bureau",
      "faculty.statusOutsideHours": "Hors Permanences",
      "faculty.roleAdmin": "Personnel Administratif",
      "faculty.roleFaculty": "Membre du Corps Professoral",
      "faculty.lblHours": "Permanences :",
      "faculty.btnMail": "Courriel",
      "faculty.mailTitle": "Contacter directement",
      "faculty.btnCopy": "Copier",
      "faculty.copyTitle": "Copier le courriel",
      "faculty.btnCopied": "Copié",
      "faculty.noEmail": "Courriel actuellement indisponible",
      "faculty.emailCopied": "Courriel du professeur copié avec succès",
      "faculty.copyFailed": "Impossible de copier le courriel",
      "faculty.noResults": "Aucun résultat correspondant trouvé",
      "faculty.noResultsDesc": "Veuillez vérifier l'orthographe ou sélectionner une autre faculté ci-dessus.",
      "faculty.footer": "Club Al-Wafaa — LIU Tyr • Annuaire des Professeurs & Permanences",

      "guidance.badge": "Orientation & Conseil Étudiant",
      "guidance.title": "Réseau d'Orientation & Délégués de Filières.",
      "guidance.desc": "Contact direct avec les délégués étudiants de filières et groupes WhatsApp officiels d'orientation académique.",
      "guidance.groupsTitle": "Groupes de Soutien & Annonces Centrales",
      "guidance.officialWhatsapp": "WhatsApp Officiel",
      "guidance.loadingGroups": "Chargement des groupes...",
      "guidance.repsTitle": "Délégués de Filières pour Contact Direct",
      "guidance.tyreCampus": "Campus de Tyr",
      "guidance.loadingReps": "Chargement du réseau d'orientation...",
      "guidance.btnJoinGroup": "Rejoindre le Groupe",
      "guidance.copyGroupLink": "Copier le Lien",
      "guidance.linkCopied": "Lien du groupe copié dans le presse-papier",
      "guidance.copyFailed": "Échec de la copie du lien",
      "guidance.linkUpdating": "Lien bientôt mis à jour",
      "guidance.emptyGroups": "Aucun groupe de soutien actuellement enregistré.",
      "guidance.btnChatWhatsapp": "Discuter sur WhatsApp",
      "guidance.phoneSoon": "Numéro bientôt disponible",
      "guidance.directContactAvailable": "Contact direct disponible",
      "guidance.updating": "En cours de mise à jour",
      "guidance.emptyReps": "Aucun délégué actuellement enregistré.",
      "guidance.linkNotAvailable": "Lien du groupe en cours de mise à jour",
      "guidance.footer": "Club Al-Wafaa — LIU Tyr • Réseau d'Orientation Académique",

      "archive.badge": "Vie Étudiante & Événements",
      "archive.badgePhoto": "Galerie Photos & Documentation de Terrain",
      "archive.title": "Archives des Événements & Activités Étudiantes.",
      "archive.desc": "Préservation des souvenirs et réalisations du Club Al-Wafaa à l'LIU Tyr.",
      "archive.searchPlaceholder": "Rechercher par titre, lieu ou sujet...",
      "archive.filterWorkshop": "Ateliers & Formations",
      "archive.filterScientific": "Expositions & Séminaires",
      "archive.filterService": "Initiatives & Bénévolat",
      "archive.filterHonoring": "Culture & Hommages",
      "archive.noResults": "Aucun événement correspondant trouvé",
      "archive.noResultsDesc": "Essayez un autre mot-clé ou sélectionnez une catégorie différente ci-dessus.",
      "archive.footer": "Club Al-Wafaa — LIU Tyr • Archives des Événements & Activités"
    }
  };

  // ==================== وظائف المحرك الأساسية ====================

  function getCurrentLang() {
    return localStorage.getItem(STORAGE_KEY) || DEFAULT_LANG;
  }

  function t(key, arg2 = null, arg3 = {}) {
    let lang = null;
    let params = {};
    if (typeof arg2 === 'string') {
      lang = arg2;
      params = (typeof arg3 === 'object' && arg3 !== null) ? arg3 : {};
    } else if (typeof arg2 === 'object' && arg2 !== null) {
      params = arg2;
      lang = (typeof arg3 === 'string') ? arg3 : null;
    }
    const activeLang = (lang && translations[lang]) ? lang : getCurrentLang();
    const dict = translations[activeLang] || translations[DEFAULT_LANG];
    let val = dict[key] !== undefined ? dict[key] : (translations[DEFAULT_LANG][key] !== undefined ? translations[DEFAULT_LANG][key] : key);

    for (const p in params) {
      val = val.replace(new RegExp(`\\{${p}\\}`, 'g'), params[p]);
    }
    return val;
  }

  function setLanguage(lang) {
    if (!translations[lang]) lang = DEFAULT_LANG;
    localStorage.setItem(STORAGE_KEY, lang);

    const isRTL = (lang === 'ar');
    const html = document.documentElement;

    html.setAttribute('lang', lang);
    html.setAttribute('dir', isRTL ? 'rtl' : 'ltr');

    // تعديل الخط المعتمد
    if (isRTL) {
      document.body.style.fontFamily = "'Tajawal', sans-serif";
    } else {
      document.body.style.fontFamily = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    }

    // ترجمة جميع العناصر الحاملة لسمة data-i18n (مع الحماية من عرض أسماء المفاتيح الخام)
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const translated = t(key, lang);
      if (translated && translated !== key) {
        el.innerHTML = translated;
      }
    });

    // ترجمة سمات الـ placeholder (مع الحماية من عرض أسماء المفاتيح الخام)
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      const translated = t(key, lang);
      if (translated && translated !== key) {
        el.setAttribute('placeholder', translated);
      }
    });

    // ترجمة سمات الـ title
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      const translated = t(key, lang);
      if (translated && translated !== key) {
        el.setAttribute('title', translated);
      }
    });

    // تحديث أزرار عرض اللغة في الواجهة
    updateLanguageUI(lang);

    const langMenu = document.getElementById('langDropdownMenu');
    if (langMenu) langMenu.classList.add('hidden');

    // إزالة فئة الحماية من الوميض لإظهار المحتوى المترجم فوراً
    document.documentElement.classList.remove('i18n-loading');

    // تحديث الأيقونات
    if (window.lucide) {
      lucide.createIcons();
    }

    // إرسال حدث عام لتحديث أي مكونات ديناميكية أخرى
    window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang } }));
  }

  function updateLanguageUI(lang) {
    const currentLangLabel = document.getElementById('currentLangLabel');
    if (currentLangLabel) {
      currentLangLabel.textContent = lang === 'ar' ? 'العربية' : lang === 'en' ? 'English' : 'Français';
    }

    const currentLangCode = document.getElementById('currentLangCode');
    if (currentLangCode) {
      currentLangCode.textContent = lang.toUpperCase();
    }

    // تمييز اللغة المحددة في القوائم المنسدلة والقوائم الجانبية
    document.querySelectorAll('[data-set-lang]').forEach((btn) => {
      const targetLang = btn.getAttribute('data-set-lang');
      if (targetLang === lang) {
        btn.classList.add('bg-gold-500/15', 'text-gold-500', 'font-extrabold');
      } else {
        btn.classList.remove('bg-gold-500/15', 'text-gold-500', 'font-extrabold');
      }
    });
  }

  // الاستماع التلقائي للنقر على أي زر لاختيار اللغة
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-set-lang]');
    if (btn) {
      const targetLang = btn.getAttribute('data-set-lang');
      if (targetLang) {
        setLanguage(targetLang);
      }
    }
  });

  // إدارة فتح وإغلاق القائمة المنسدلة لاختيار اللغة بشكل موحد وموثوق
  function setupLangDropdown() {
    const btn = document.getElementById('langDropdownBtn');
    const menu = document.getElementById('langDropdownMenu');
    if (!btn || !menu) return;

    btn.onclick = function(e) {
      e.preventDefault();
      e.stopPropagation();
      menu.classList.toggle('hidden');
    };
  }

  // إغلاق قائمة اللغات المنسدلة تلقائياً عند النقر في أي مكان خارجها
  document.addEventListener('click', (e) => {
    const menu = document.getElementById('langDropdownMenu');
    const btn = document.getElementById('langDropdownBtn');
    if (!menu || menu.classList.contains('hidden')) return;

    if (btn && btn.contains(e.target)) return;
    if (menu.contains(e.target)) return;

    menu.classList.add('hidden');
  });

  // ==================== إتاحة الدوال للبيئة العامة ====================
  window.i18n = {
    t: t,
    setLanguage: setLanguage,
    getCurrentLang: getCurrentLang,
    translations: translations
  };

  window.t = t;
  window.getCurrentLang = getCurrentLang;

  // تهيئة اللغة مباشرة عند بدء تحميل الـ DOM
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setLanguage(getCurrentLang());
      setupLangDropdown();
    });
  } else {
    setLanguage(getCurrentLang());
    setupLangDropdown();
  }

})();
