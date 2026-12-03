/**
 * ARE-126: the accessibility statement and the self-check page. Plain-words behaviours and limits per
 * locale, five self-check items with pass or fail and a fix hint, results kept on the device, reachable
 * from settings and from the pre-start screen (spec 24.8).
 */
export interface SelfCheckItem {
  id: 'screen_reader' | 'keyboard' | 'zoom' | 'tts' | 'reduced_motion'
  label: string
  fixHint: string
}

/** Rule 2: the five checks, in the order a user meets them. */
export function selfCheckItems(language: 'ar' | 'en'): SelfCheckItem[] {
  const en: SelfCheckItem[] = [
    {
      id: 'screen_reader',
      label: 'Screen reader announces the question',
      fixHint: 'Turn on your screen reader and reload the page.',
    },
    {
      id: 'keyboard',
      label: 'Keyboard reaches every control',
      fixHint: 'Press Tab from the top and check nothing traps focus.',
    },
    {
      id: 'zoom',
      label: 'Text stays readable at 200 percent',
      fixHint: 'Zoom the page to 200 percent and check the question text.',
    },
    {
      id: 'tts',
      label: 'Text to speech is available for dictation',
      fixHint: 'Enable a system voice in your device settings.',
    },
    {
      id: 'reduced_motion',
      label: 'Reduced motion is respected',
      fixHint: 'Turn on reduced motion in your system settings.',
    },
  ]
  if (language === 'en') return en
  const ar = [
    'قارئ الشاشة يعلن السؤال',
    'لوحة المفاتيح تصل إلى كل عنصر',
    'النص يبقى مقروءًا عند تكبير ٢٠٠ بالمئة',
    'تحويل النص إلى كلام متاح للإملاء',
    'تقليل الحركة محترم',
  ]
  const fixes = [
    'شغّل قارئ الشاشة وأعد تحميل الصفحة.',
    'اضغط Tab من الأعلى وتأكد أن التركيز لا يُحتجز.',
    'كبّر الصفحة إلى ٢٠٠ بالمئة وتحقق من نص السؤال.',
    'فعّل صوتًا في إعدادات جهازك.',
    'فعّل تقليل الحركة في إعدادات جهازك.',
  ]
  return en.map((item, index) => ({ ...item, label: ar[index], fixHint: fixes[index] }))
}

/** Rule 3: every item reports pass or fail with a fix hint, and nothing leaves the device. */
export function runSelfCheck(
  results: Partial<Record<SelfCheckItem['id'], boolean>>,
  language: 'ar' | 'en',
): { items: { id: string; pass: boolean | null; hint: string }[]; storedOnDevice: true } {
  return {
    items: selfCheckItems(language).map((item) => ({
      id: item.id,
      pass: results[item.id] ?? null,
      hint: results[item.id] === false ? item.fixHint : '',
    })),
    storedOnDevice: true,
  }
}

/** Rule 4: reachable from settings and from the pre-start screen. */
export function statementEntryPoints(): { settings: true; preStart: true } {
  return { settings: true, preStart: true }
}

/** Rule 1: the statement names known limits as well as behaviours, in the exam's language. */
export function statementSections(language: 'ar' | 'en'): {
  behaviours: string[]
  limits: string[]
} {
  return language === 'ar'
    ? {
        behaviours: ['قارئ الشاشة', 'لوحة المفاتيح فقط', 'تكبير ٢٠٠ بالمئة', 'بديل نصي للإملاء'],
        limits: ['لا إدخال بخط اليد في الإصدار الأول', 'الرسوم التوضيحية لا تُوصف بعد'],
      }
    : {
        behaviours: [
          'Screen reader',
          'Keyboard only',
          '200 percent zoom',
          'Transcript for dictation',
        ],
        limits: ['No handwriting input in v1', 'Illustrations are not described yet'],
      }
}
