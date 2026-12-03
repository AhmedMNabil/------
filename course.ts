export const AR_NUM = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export const toArabicDigits = (n: number | string) =>
  String(n).replace(/\d/g, (d) => AR_NUM[Number(d)]);

export interface Lesson {
  id: string;
  title: string;
  /** Path under /public, also the key used in saved progress. */
  path: string;
  /** 1-based position in the whole course. */
  index: number;
  /** Length of the video file, in seconds. */
  duration: number;
  /** What the slides cover. Shown to the learner and used by search. */
  topics: string[];
  /** 1280x720 still from the lesson. */
  poster: string;
  /** 320x180 still for lists. */
  thumb: string;
}

export interface CourseSection {
  id: string;
  title: string;
  hint: string;
  lessons: Lesson[];
}

type LessonMeta = [title: string, duration: number, topics: string[]];

const SECTION_META: { id: string; title: string; hint: string; lessons: LessonMeta[] }[] = [
  {
    id: 'foundation',
    title: 'الأساس',
    hint: 'الفكرة، الشراكة، والبداية الصحيحة',
    lessons: [
      ['البداية والشراكة', 2631, ['تحديد نوع النشاط', 'اختيار الشريك', 'دراسات الجدوى', 'مصادر التمويل']],
      ['الشريك المدير', 1337, ['دور الرئيس التنفيذي', 'القيادة الاستراتيجية', 'مهارات التواصل']],
      ['التخطيط الاستراتيجي', 2967, ['SWOT', 'PESTEL', 'قوى بورتر الخمس', 'مصفوفة BCG', 'تحليل السوق', 'خطة العمل']],
      ['إدارة العمليات', 2476, ['تصميم العمليات', 'التكنولوجيا في العمليات', 'قياس الأداء', 'إدارة المشاريع']],
      ['الموردون والتوريد', 1840, ['إدارة الموردين', 'المشتريات', 'سلسلة التوريد']],
      ['الإنتاج والمخزون', 2379, ['الطاقة الإنتاجية', 'تقليل الهدر', 'إدارة المخزون']],
      ['الجودة ورضا العملاء', 2239, ['ضمان الجودة', 'مراقبة الجودة', 'قياس رضا العملاء']],
    ],
  },
  {
    id: 'build',
    title: 'البناء والتمويل',
    hint: 'الموارد، المال، والتنفيذ',
    lessons: [
      ['تمرين: أنا مين؟', 383, ['حدد مكانك', 'حدد هدفك', 'ازاي توصل له']],
      ['الموارد البشرية', 7915, ['مسؤوليات الموارد البشرية', 'التوظيف والاختيار']],
      ['التدريب والتطوير', 2038, ['أنواع التدريب', 'الاتصال الداخلي', 'العمل عن بعد']],
      ['المالية والمحاسبة', 5125, ['القوائم المالية', 'المحاسبة الإدارية', 'اتخاذ القرارات']],
      ['القانون والتكنولوجيا', 1962, ['الإدارة القانونية', 'الملكية الفكرية', 'الأنظمة والشبكات']],
      ['التعهيد', 509, ['أنواع التعهيد', 'مجالاته', 'تحدياته']],
      ['إدارة المخاطر', 1126, ['المخاطر الداخلية', 'المخاطر الخارجية', 'أسباب فشل المشاريع']],
    ],
  },
  {
    id: 'growth',
    title: 'التسويق والنمو',
    hint: 'الوصول للعملاء والتوسع',
    lessons: [
      ['التسويق', 9257, ['فهم العميل', 'استراتيجيات المنافسة', 'الترويج']],
      ['تسويق بتكلفة قليلة', 636, ['بناء المجتمعات', 'الأفكار الإبداعية']],
      ['علاقات العملاء', 1902, ['أنظمة CRM', 'رحلة العميل', 'دعم العملاء', 'الاحتفاظ بالعملاء']],
      ['المبيعات', 4903, ['عملاء B2B وB2C', 'التعامل مع الاعتراضات', 'نفسية المستهلك']],
      ['استراتيجيات النمو', 2636, ['الاندماج والاستحواذ', 'التوسع الجغرافي', 'تنويع المنتجات', 'الامتياز التجاري']],
      ['تطبيق تواصل', 2273, ['إدارة العلاقات', 'شرح التطبيق خطوة بخطوة']],
    ],
  },
];

let lessonCounter = 0;

export const courseSections: CourseSection[] = SECTION_META.map((meta, sectionIdx) => ({
  id: meta.id,
  title: meta.title,
  hint: meta.hint,
  lessons: meta.lessons.map(([title, duration, topics], i) => {
    lessonCounter += 1;
    const still = `/thumbs/${sectionIdx + 1}-${i + 1}`;
    return {
      id: `${meta.id}-${i + 1}`,
      title,
      path: `videos/section${sectionIdx + 1}/${i + 1}.mp4`,
      index: lessonCounter,
      duration,
      topics,
      poster: `${still}.jpg`,
      thumb: `${still}-sm.jpg`,
    };
  }),
}));

export const allLessons: Lesson[] = courseSections.flatMap((s) => s.lessons);

export const totalLessons = allLessons.length;

export const totalDuration = allLessons.reduce((sum, l) => sum + l.duration, 0);

export function findSectionFor(path: string): CourseSection | undefined {
  return courseSections.find((s) => s.lessons.some((l) => l.path === path));
}

export function lessonByPath(path: string): Lesson | undefined {
  return allLessons.find((l) => l.path === path);
}

export function lessonById(id: string | undefined): Lesson | undefined {
  return id ? allLessons.find((l) => l.id === id) : undefined;
}

export function adjacentLessons(path: string): { prev: Lesson | null; next: Lesson | null } {
  const i = allLessons.findIndex((l) => l.path === path);
  if (i < 0) return { prev: null, next: null };
  return {
    prev: allLessons[i - 1] ?? null,
    next: allLessons[i + 1] ?? null,
  };
}

/** Folds the spelling variants people type interchangeably in Arabic. */
const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/[ً-ٟـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String(AR_NUM.indexOf(d)));

export function searchLessons(query: string): Lesson[] {
  const term = fold(query.trim());
  if (!term) return [];
  if (/^\d+$/.test(term)) return allLessons.filter((l) => String(l.index) === term);

  const inTitle: Lesson[] = [];
  const elsewhere: Lesson[] = [];
  allLessons.forEach((l) => {
    if (fold(l.title).includes(term)) inTitle.push(l);
    else if (
      fold([...l.topics, findSectionFor(l.path)?.title ?? ''].join('\n')).includes(term)
    )
      elsewhere.push(l);
  });
  return [...inTitle, ...elsewhere];
}

export function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return toArabicDigits(h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`);
}

/** "٤٩ دقيقة", "ساعتين و١٢ دقيقة". */
export function formatLength(seconds: number): string {
  const total = Math.round(seconds / 60);
  if (total < 1) return 'أقل من دقيقة';
  const unit = (n: number, one: string, two: string, few: string, many: string) =>
    n === 1 ? one : n === 2 ? two : `${toArabicDigits(n)} ${n <= 10 ? few : many}`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  const hours = h ? unit(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة') : '';
  const minutes = m ? unit(m, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة') : '';
  return hours && minutes ? `${hours} و${minutes}` : hours || minutes;
}

export type CourseProgress = {
  watched: string[];
  lastPath: string;
  lastTime: number;
  autoplay: boolean;
  durations: Record<string, number>;
  /** Where the learner stopped in each lesson, in seconds. */
  positions: Record<string, number>;
};

export const DEFAULT_COURSE_PROGRESS: CourseProgress = {
  watched: [],
  lastPath: allLessons[0]?.path ?? '',
  lastTime: 0,
  autoplay: false,
  durations: {},
  positions: {},
};

export const COURSE_PROGRESS_KEY = 'courseProgress';
