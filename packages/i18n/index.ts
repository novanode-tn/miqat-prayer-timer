import i18next from "i18next";
export const languages = { en: "English", fr: "Français", ar: "العربية" };
export type Lang = keyof typeof languages;
const strings = {
  brand: ["Miqat", "Miqat", "ميقات"],
  fajr: ["Fajr", "Fajr", "الفجر"],
  sunrise: ["Sunrise", "Lever du soleil", "الشروق"],
  dhuhr: ["Dhuhr", "Dhuhr", "الظهر"],
  asr: ["Asr", "Asr", "العصر"],
  maghrib: ["Maghrib", "Maghrib", "المغرب"],
  isha: ["Isha", "Icha", "العشاء"],
  today: ["Today", "Aujourd’hui", "اليوم"],
  tomorrow: ["Tomorrow", "Demain", "غدًا"],
  until: ["{{name}} in", "{{name}} dans", "بقي على {{name}}"],
  at: [
    "Next prayer at {{time}}",
    "Prochaine prière à {{time}}",
    "الصلاة القادمة الساعة {{time}}",
  ],
  atTime: ["at {{time}}", "à {{time}}", "الساعة {{time}}"],
  hour: ["h", "h", "س"],
  minute: ["m", "m", "د"],
  settings: ["Settings", "Réglages", "الإعدادات"],
  close: ["Close", "Fermer", "إغلاق"],
  theme: ["Theme", "Thème", "المظهر"],
  language: ["Language", "Langue", "اللغة"],
  sky: [
    "Wallpaper by prayer time",
    "Fond selon la prière",
    "خلفية حسب وقت الصلاة",
  ],
  palm: ["Palm", "Palmier", "نخيل"],
  sand: ["Sand", "Sable", "رمال"],
  night: ["Night", "Nuit", "ليل"],
  prayerOptions: ["Prayer times", "Horaires de prière", "مواقيت الصلاة"],
  reminders: ["Reminders", "Rappels", "التذكير"],
  appearance: ["Appearance", "Apparence", "المظهر"],
  badge: [
    "Countdown on the toolbar icon",
    "Compte à rebours sur l’icône",
    "العد التنازلي على الأيقونة",
  ],
  notify: [
    "Notify me at prayer times",
    "M’avertir à l’heure de la prière",
    "تنبيهي عند وقت الصلاة",
  ],
  now: [
    "It’s prayer time in {{city}}",
    "C’est l’heure de la prière à {{city}}",
    "حان وقت الصلاة في {{city}}",
  ],
  auto: ["Automatic", "Automatique", "تلقائي"],
  asrTime: ["Asr", "Asr", "العصر"],
  method: ["Calculation method", "Méthode de calcul", "طريقة الحساب"],
  format: ["Time format", "Format horaire", "تنسيق الوقت"],
  standard: ["Standard", "Standard", "الجمهور"],
  hanafi: ["Hanafi", "Hanafite", "حنفي"],
  MuslimWorldLeague: [
    "Muslim World League",
    "Ligue islamique mondiale",
    "رابطة العالم الإسلامي",
  ],
  Egyptian: [
    "Egyptian authority",
    "Autorité égyptienne",
    "الهيئة المصرية للمساحة",
  ],
  Karachi: ["Karachi", "Karachi", "كراتشي"],
  Dubai: ["Dubai", "Dubaï", "دبي"],
  UmmAlQura: ["Umm al-Qura", "Oumm al-Qoura", "أم القرى"],
  NorthAmerica: ["North America", "Amérique du Nord", "أمريكا الشمالية"],
  Turkey: ["Türkiye", "Turquie", "تركيا"],
  Singapore: ["Singapore", "Singapour", "سنغافورة"],
  Kuwait: ["Kuwait", "Koweït", "الكويت"],
  Qatar: ["Qatar", "Qatar", "قطر"],
  Tunisia: [
    "Tunisian ministry",
    "Ministère tunisien",
    "وزارة الشؤون الدينية بتونس",
  ],
  MoonsightingCommittee: [
    "Moonsighting Committee",
    "Comité d’observation lunaire",
    "لجنة رؤية الهلال",
  ],
  setup: ["Local prayer times", "Horaires locaux", "مواقيت الصلاة المحلية"],
  hint: [
    "Choose a city or use your location.",
    "Choisissez une ville ou utilisez votre position.",
    "اختر مدينة أو استخدم موقعك.",
  ],
  use: ["Use my location", "Utiliser ma position", "استخدام موقعي"],
  suggested: [
    "Suggested from your time zone",
    "Suggérée selon votre fuseau horaire",
    "مقترحة حسب منطقتك الزمنية",
  ],
  useCity: ["Use {{city}}", "Choisir {{city}}", "اختيار {{city}}"],
  another: [
    "Choose another city",
    "Choisir une autre ville",
    "اختيار مدينة أخرى",
  ],
  searchCity: ["Search for a city", "Rechercher une ville", "ابحث عن مدينة"],
  choose: ["Choose a city", "Choisir une ville", "اختر مدينة"],
  denied: [
    "Location unavailable. Choose a city below.",
    "Position indisponible. Choisissez une ville.",
    "الموقع غير متاح. اختر مدينة أدناه.",
  ],
  error: [
    "Couldn’t load cities. Try again.",
    "Chargement impossible. Réessayez.",
    "تعذر تحميل المدن. حاول مرة أخرى.",
  ],
  empty: [
    "No match. Try a nearby city.",
    "Essayez une ville voisine.",
    "جرّب مدينة قريبة.",
  ],
  timer: ["Prayer times", "Horaires", "المواقيت"],
  extension: ["Extension", "Extension", "الإضافة"],
  themes: ["Themes", "Thèmes", "المظاهر"],
  faq: ["FAQ", "FAQ", "الأسئلة"],
  add: ["Add to Chrome", "Ajouter à Chrome", "إضافة إلى Chrome"],
  soon: ["Coming soon", "Bientôt disponible", "قريبًا"],
  chrome: ["Miqat for Chrome", "Miqat pour Chrome", "ميقات لمتصفح Chrome"],
  tag: [
    "Your prayers, always in sight.",
    "Vos prières, toujours en vue.",
    "صلواتك، دائمًا أمامك.",
  ],
  pitch: [
    "Pin Miqat to your toolbar. Check the next prayer and today’s schedule without leaving your tab.",
    "Épinglez Miqat à votre barre d’outils. Consultez la prochaine prière et les horaires du jour sans quitter votre onglet.",
    "ثبّت ميقات في شريط الأدوات لمعرفة الصلاة القادمة ومواقيت اليوم دون مغادرة علامة التبويب.",
  ],
  skies: ["From dawn to night", "De l’aube à la nuit", "من الفجر إلى الليل"],
  desc: [
    "Six skies follow your local prayer times. Choose English, French or Arabic.",
    "Six ciels suivent vos prières locales. Choisissez le français, l’anglais ou l’arabe.",
    "ست سماوات تتغير حسب مواقيت الصلاة المحلية. اختر العربية أو الفرنسية أو الإنجليزية.",
  ],
  questions: ["Questions", "Questions", "الأسئلة الشائعة"],
  q1: [
    "Can I use Miqat without Chrome?",
    "Puis-je utiliser Miqat sans Chrome ?",
    "هل يمكن استخدام ميقات بدون Chrome؟",
  ],
  a1: [
    "Yes. Open this page in your browser to see prayer times.",
    "Oui. Ouvrez cette page dans votre navigateur pour consulter les horaires.",
    "نعم، افتح هذه الصفحة في متصفحك لمعرفة المواقيت.",
  ],
  q2: [
    "Do I need to share my location?",
    "Dois-je partager ma position ?",
    "هل يجب مشاركة موقعي؟",
  ],
  a2: [
    "No. Search for your city instead.",
    "Non. Recherchez votre ville.",
    "لا، يمكنك البحث عن مدينتك.",
  ],
  q3: [
    "Why do local prayer times vary?",
    "Pourquoi les horaires varient-ils ?",
    "لماذا تختلف المواقيت المحلية؟",
  ],
  a3: [
    "Calculation methods and local mosque schedules can differ.",
    "Les méthodes de calcul et les horaires des mosquées peuvent varier.",
    "تختلف طرق الحساب ومواقيت المساجد المحلية.",
  ],
  q4: ["How do I pin Miqat?", "Comment épingler Miqat ?", "كيف أثبّت ميقات؟"],
  a4: [
    "Open Extensions in Chrome and select the pin beside Miqat.",
    "Ouvrez les extensions Chrome et cliquez sur l’épingle à côté de Miqat.",
    "افتح الإضافات في Chrome واضغط على رمز التثبيت بجانب ميقات.",
  ],
  privacy: ["Privacy", "Confidentialité", "الخصوصية"],
  notice: [
    "Your city and preferences stay on this device. Coordinates are used locally to find the nearest listed city. No account or tracking.",
    "Votre ville et vos réglages restent sur cet appareil. Vos coordonnées servent localement à trouver la ville répertoriée la plus proche. Sans compte ni suivi.",
    "تُحفظ المدينة والإعدادات على جهازك. تُستخدم الإحداثيات محليًا لتحديد أقرب مدينة مدرجة. بلا حساب أو تتبع.",
  ],
  top: ["Back to top", "Retour en haut", "العودة للأعلى"],
};
const resources = Object.fromEntries(
  Object.keys(languages).map((lang, i) => [
    lang,
    {
      translation: Object.fromEntries(
        Object.entries(strings).map(([k, v]) => [k, v[i]]),
      ),
    },
  ]),
);
const translator = i18next.createInstance();
void translator.init({
  resources,
  lng: "en",
  initAsync: false,
  interpolation: { escapeValue: false },
  showSupportNotice: false,
});
export function translate(lang: Lang) {
  return translator.getFixedT(lang);
}
