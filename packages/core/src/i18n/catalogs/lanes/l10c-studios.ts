/**
 * Message keys owned by L10c studios and scaffolding (spec 39 to 46, 48). Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'studios.notes.count': '{count} / {max}',
  'studios.notes.left': '{left} characters left',
  'studios.notes.atLimit':
    'Limit reached. A note holds {max} characters, so anything longer is cut.',
  'studios.notes.saving': 'Saving...',
  'studios.spatial.historyFailed':
    'Past attempts could not be loaded. New answers still count in this session.',
  'studios.spatial.saveFailed': 'The last answer was not saved. It still counts in this session.',
  'studios.notes.saved': 'Saved',
  'studios.notes.loading': 'Loading notes...',
  'studios.notes.failed':
    'Could not save. Your text is still here. Check the connection and try again.',
  'studios.notes.tooLong':
    'This note is over {max} characters, so it was not saved. Shorten it and try again.',
  'studios.notes.retry': 'Try again',
  'studios.notes.editFailed': 'The change was not saved. The note is unchanged.',
  'studios.load.banner.title': 'Review page banner',
  'studios.load.banner.intro':
    'Ask the review engine what banner these numbers would show during a review.',
  'studios.load.banner.check': 'Check banner',
  'studios.load.banner.checking': 'Checking...',
  'studios.load.banner.none': 'No banner. The review page stays quiet for these numbers.',
  'studios.load.banner.error': 'The review engine did not answer. Nothing was changed. Try again.',
  'studios.load.banner.worked_example':
    'You have missed several cards in a row. Slow down and study the worked answer before the next one.',
  'studios.load.banner.format_stepdown':
    'This card is taking a lot of editing. Try the multiple-choice or cloze version first.',
  'studios.load.banner.scaffold_hint':
    'This one is taking longer than usual. Use a hint before you commit an answer.',
}

export const ar: Record<string, string> = {
  'studios.notes.count': '{count} / {max}',
  'studios.notes.left': 'متبقي {left} حرفًا',
  'studios.notes.atLimit': 'بلغت الحد. تتسع الملاحظة لـ {max} حرف، وما زاد عنه يُقتطع.',
  'studios.notes.saving': 'جارٍ الحفظ...',
  'studios.spatial.historyFailed':
    'تعذر تحميل المحاولات السابقة. تظل الإجابات الجديدة محسوبة في هذه الجلسة.',
  'studios.spatial.saveFailed': 'لم تُحفظ آخر إجابة. ما زالت محسوبة في هذه الجلسة.',
  'studios.notes.saved': 'تم الحفظ',
  'studios.notes.loading': 'جارٍ تحميل الملاحظات...',
  'studios.notes.failed': 'تعذر الحفظ. نصك ما زال هنا. تحقق من الاتصال وحاول مرة أخرى.',
  'studios.notes.tooLong': 'تتجاوز هذه الملاحظة {max} حرف فلم تُحفظ. اختصرها وحاول مرة أخرى.',
  'studios.notes.retry': 'حاول مرة أخرى',
  'studios.notes.editFailed': 'لم يُحفظ التعديل. الملاحظة كما هي.',
  'studios.load.banner.title': 'شريط صفحة المراجعة',
  'studios.load.banner.intro':
    'اسأل محرك المراجعة عن الشريط الذي ستعرضه هذه الأرقام أثناء المراجعة.',
  'studios.load.banner.check': 'افحص الشريط',
  'studios.load.banner.checking': 'جارٍ الفحص...',
  'studios.load.banner.none': 'لا يوجد شريط. تبقى صفحة المراجعة هادئة مع هذه الأرقام.',
  'studios.load.banner.error': 'لم يستجب محرك المراجعة. لم يتغير شيء. حاول مرة أخرى.',
  'studios.load.banner.worked_example':
    'أخطأت في عدة بطاقات متتالية. خفف السرعة وادرس الإجابة النموذجية قبل البطاقة التالية.',
  'studios.load.banner.format_stepdown':
    'تتطلب هذه البطاقة كثيرًا من التعديل. جرّب نسخة الاختيار من متعدد أو الفراغات أولًا.',
  'studios.load.banner.scaffold_hint':
    'تستغرق هذه البطاقة وقتًا أطول من المعتاد. استخدم تلميحًا قبل تثبيت إجابتك.',
}
