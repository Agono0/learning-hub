import { formatNumber } from '@learning-hub/core/i18n/index'

/**
 * Copy for the three reading directions under review (`/reading?direction=a|b|c`).
 *
 * It lives here rather than in the lane catalogs on purpose: a direction is a proposal, not shipped
 * copy, and the lane catalogs are the shipped surface's own words. Both languages are carried so the
 * Arabic sheets show real Arabic rather than English inside an RTL frame.
 *
 * Reviewed 2026-12-08 against a proposal to move it onto a lane, and kept: the reason above is the
 * standing one. Both sheets are at parity (31 keys each, 41 for the resurface sheet), so the move was
 * possible and the only thing keeping it here is that a proposal is not shipped copy.
 */
export type DirectionLang = 'en' | 'ar'

export const READING_DIRECTION_COPY = {
  en: {
    'a.title': 'Reading',
    'a.subtitle': 'One source at a time, from where you stopped.',
    'a.continue': 'Continue reading',
    'a.atEnd': 'Finish this source',
    'a.shelf': 'Shelf',
    'a.sources': '{count} sources',
    'a.progress': '{percent} read',
    'a.words': '{count} words in this passage',
    'a.toolsLine': 'Progress, deleted sources and privacy live in Tools.',
    'a.emptyTitle': 'Nothing on the shelf yet',
    'a.emptyBody': 'Add a file, a link or a page of notes, and it opens here.',
    'a.add': 'Add source',
    'b.title': 'Reading workspace',
    'b.subtitle': 'The passage owns the screen; the shelf is one rail at the bottom.',
    'b.mode': 'Reading mode',
    'b.shelfRail': 'Shelf',
    'b.add': 'Add',
    'b.noSignal': 'No pace estimate yet: this source has fewer than three reading sessions.',
    'c.title': 'Reading library',
    'c.subtitle': 'Every source, how far you got, and the one you were reading.',
    'c.continueCard': 'You were reading',
    'c.continue': 'Continue',
    'c.open': 'Open',
    'c.progress': 'Progress',
    'c.lastOpened': 'Last opened',
    'c.never': 'never',
    'c.add': 'Add source',
    'c.sort': 'Sort',
    'c.emptyTitle': 'The shelf is empty',
    'c.emptyBody': 'The list stays here. Add a source and it appears in it.',
    'c.toolsLine': 'Progress export, deleted sources and privacy: Tools.',
  },
  ar: {
    'a.title': 'القراءة',
    'a.subtitle': 'مصدر واحد في المرة، من حيث توقفت.',
    'a.continue': 'أكمل القراءة',
    'a.atEnd': 'أنهِ هذا المصدر',
    'a.shelf': 'الرف',
    'a.sources': '{count} مصادر',
    'a.progress': 'قُرئ {percent}',
    'a.words': '{count} كلمة في هذا المقطع',
    'a.toolsLine': 'التقدم والمصادر المحذوفة والخصوصية موجودة في الأدوات.',
    'a.emptyTitle': 'لا شيء على الرف بعد',
    'a.emptyBody': 'أضف ملفاً أو رابطاً أو صفحة ملاحظات، وسيُفتح هنا.',
    'a.add': 'أضف مصدراً',
    'b.title': 'مساحة القراءة',
    'b.subtitle': 'المقطع يملك الشاشة، والرف شريط واحد في الأسفل.',
    'b.mode': 'نمط القراءة',
    'b.shelfRail': 'الرف',
    'b.add': 'أضف',
    'b.noSignal': 'لا تقدير للسرعة بعد: هذا المصدر له أقل من ثلاث جلسات قراءة.',
    'c.title': 'مكتبة القراءة',
    'c.subtitle': 'كل مصدر، ومقدار ما وصلت إليه، والمصدر الذي كنت تقرأه.',
    'c.continueCard': 'كنت تقرأ',
    'c.continue': 'أكمل',
    'c.open': 'افتح',
    'c.progress': 'التقدم',
    'c.lastOpened': 'آخر فتح',
    'c.never': 'أبداً',
    'c.add': 'أضف مصدراً',
    'c.sort': 'الترتيب',
    'c.emptyTitle': 'الرف فارغ',
    'c.emptyBody': 'القائمة تبقى هنا. أضف مصدراً وسيظهر فيها.',
    'c.toolsLine': 'تصدير التقدم والمحذوفات والخصوصية: الأدوات.',
  },
} as const

export const RESURFACE_DIRECTION_COPY = {
  en: {
    'a.title': 'Resurface',
    'a.subtitle': "Today's queue, one excerpt at a time.",
    'a.position': '{index} of {total} today',
    'a.keep': 'Keep',
    'a.discard': 'Discard',
    'a.more': 'More tools',
    'a.less': 'Hide tools',
    'a.addLine': 'Add an excerpt',
    'a.add': 'Add',
    'a.notMeasured': 'Not measured yet: this excerpt has not been through a review.',
    'a.lastSeen': 'Last kept {date}',
    'a.firstTime': 'First time shown',
    'a.emptyTitle': 'The queue is empty today',
    'a.emptyBody':
      'The queue is built once a day from what you kept. Add an excerpt and tomorrow it can appear.',
    'a.queueShape': 'Queue shape',
    'a.library': '{count} in the library',
    'b.title': 'Resurface',
    'b.subtitle': 'The day as a strip: what is left, and the one in front of you.',
    'b.stripLabel': "Today's queue",
    'b.done': 'decided',
    'b.now': 'now',
    'b.waiting': 'later today',
    'b.tools': 'Tools for this excerpt',
    'b.suggest': 'Sentences',
    'b.cloze': 'Cloze',
    'b.keep': 'Keep',
    'b.discard': 'Discard',
    'b.emptyTitle': 'Nothing queued for today',
    'b.emptyBody':
      'The strip fills when the day is built. What you keep today is what can come back tomorrow.',
    'c.title': 'Resurface',
    'c.subtitle': 'The excerpt as a page, with your decisions in the margin.',
    'c.margin': 'Your call',
    'c.keep': 'Keep',
    'c.discard': 'Discard',
    'c.sentences': 'Worth keeping',
    'c.cloze': 'Blank a word',
    'c.queue': '{left} left today',
    'c.emptyTitle': 'No page to turn to today',
    'c.emptyBody':
      'Kept excerpts come back here one day at a time. Today there is nothing waiting. To give it something to bring back, keep an excerpt while you read.',
    'c.firstTime': 'First time shown',
    'c.lastSeen': 'Last kept {date}',
  },
  ar: {
    'a.title': 'إعادة الإظهار',
    'a.subtitle': 'قائمة اليوم، مقتطف واحد في المرة.',
    'a.position': '{index} من {total} اليوم',
    'a.keep': 'احتفظ',
    'a.discard': 'استبعد',
    'a.more': 'أدوات أخرى',
    'a.less': 'أخفِ الأدوات',
    'a.addLine': 'أضف مقتطفاً',
    'a.add': 'أضف',
    'a.notMeasured': 'لم يُقس بعد: هذا المقتطف لم يمرّ بمراجعة.',
    'a.lastSeen': 'آخر احتفاظ {date}',
    'a.firstTime': 'أول مرة يُعرض',
    'a.emptyTitle': 'القائمة فارغة اليوم',
    'a.emptyBody': 'تُبنى القائمة مرة واحدة كل يوم مما احتفظت به. أضف مقتطفاً وقد يظهر غداً.',
    'a.queueShape': 'شكل القائمة',
    'a.library': '{count} في المكتبة',
    'b.title': 'إعادة الإظهار',
    'b.subtitle': 'اليوم كشريط: ما بقي، وما هو أمامك.',
    'b.stripLabel': 'قائمة اليوم',
    'b.done': 'مقرَّر',
    'b.now': 'الآن',
    'b.waiting': 'لاحقاً اليوم',
    'b.tools': 'أدوات هذا المقتطف',
    'b.suggest': 'جُمل',
    'b.cloze': 'فراغ',
    'b.keep': 'احتفظ',
    'b.discard': 'استبعد',
    'b.emptyTitle': 'لا شيء في قائمة اليوم',
    'b.emptyBody': 'يمتلئ الشريط عندما يُبنى اليوم. ما تحتفظ به اليوم قد يعود غداً.',
    'c.title': 'إعادة الإظهار',
    'c.subtitle': 'المقتطف كصفحة، وقراراتك في الهامش.',
    'c.margin': 'قرارك',
    'c.keep': 'احتفظ',
    'c.discard': 'استبعد',
    'c.sentences': 'يستحق البقاء',
    'c.cloze': 'أخفِ كلمة',
    'c.queue': 'بقي {left} اليوم',
    'c.emptyTitle': 'لا صفحة اليوم',
    'c.emptyBody':
      'المقتطفات المحفوظة تعود هنا يوماً بيوم. اليوم لا شيء ينتظر. ليكون له ما يعود به، احفظ مقتطفاً أثناء القراءة.',
    'c.firstTime': 'أول مرة يُعرض',
    'c.lastSeen': 'آخر احتفاظ {date}',
  },
} as const

export function directionCopy(
  table: { en: Record<string, string>; ar: Record<string, string> },
  lang: DirectionLang,
  numerals?: string | null,
) {
  const dict = table[lang] ?? table.en
  const locale = lang === 'ar' ? 'ar' : 'en'
  return (key: string, params?: Record<string, string | number>) => {
    const raw = dict[key] ?? table.en[key] ?? key
    if (!params) return raw
    return raw.replace(/\{(\w+)\}/g, (_, name: string) => {
      const value = params[name]
      if (value === undefined) return `{${name}}`
      // A count is a number on screen like any other, so it takes its digits from the stored
      // `language.numerals` preference instead of always arriving in Latin.
      return typeof value === 'number'
        ? formatNumber(value, locale, undefined, numerals)
        : String(value)
    })
  }
}
