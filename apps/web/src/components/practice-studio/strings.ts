/**
 * EN and AR strings for the practice studio page (specs 42 and 43). Kept beside the component, not in the
 * shared catalogs, so the page adds no line to a file other work also edits. `studioTranslator` layers these
 * over the shared catalogs, so a shared key still resolves and an Arabic miss falls back to English.
 * A parity test keeps both maps on the same keys.
 */
import { layerCatalogs } from '@learning-hub/core/i18n/catalogs/registry'
import { type Translator } from '@learning-hub/core/i18n'
import { createAppTranslator } from '@/lib/app-translator'

export const practiceStudioEn: Record<string, string> = {
  'practiceStudio.title': 'Practice studio',
  'practiceStudio.subtitle':
    'Run a sitting of retrieval practice with the load and support you choose, then see the next step.',
  'practiceStudio.setup': 'Set up a sitting',
  'practiceStudio.studio': 'Studio',
  'practiceStudio.studio.free-recall': 'Free recall',
  'practiceStudio.studio.pretest': 'Pretest',
  'practiceStudio.studio.interference': 'Interference',
  'practiceStudio.topic': 'Topic',
  'practiceStudio.topicHint': 'What you are practising, in a few words.',
  'practiceStudio.stage': 'Support stage',
  'practiceStudio.stage.1': '1. Worked example',
  'practiceStudio.stage.2': '2. Completion',
  'practiceStudio.stage.3': '3. Mostly faded',
  'practiceStudio.stage.4': '4. Full problem',
  'practiceStudio.loadBudget': 'Load budget (chunks)',
  'practiceStudio.loadBudgetHint': 'About four chunks fit in working memory at once.',
  'practiceStudio.hintBudget': 'Hint budget',
  'practiceStudio.expertise': 'Expertise (-2 to 2)',
  'practiceStudio.itemCount': 'Items in this sitting',
  'practiceStudio.start': 'Start sitting',
  'practiceStudio.running': 'Item {n} of {total}',
  'practiceStudio.itemKey': 'Item label',
  'practiceStudio.score': 'How much did you recall? (0 to 100)',
  'practiceStudio.hints': 'Hints used',
  'practiceStudio.confidence': 'Confidence before answering (0 to 100, optional)',
  'practiceStudio.record': 'Record answer',
  'practiceStudio.finish': 'Finish and evaluate',
  'practiceStudio.full': 'All items are recorded. Finish to see the evaluation.',
  'practiceStudio.effective': 'Running with stage {stage}, {items} items.',
  'practiceStudio.result': 'Evaluation',
  'practiceStudio.accuracy': 'Correct',
  'practiceStudio.hintShare': 'Hint budget used',
  'practiceStudio.load': 'Load',
  'practiceStudio.load.underload': 'Too easy',
  'practiceStudio.load.optimal': 'In the working band',
  'practiceStudio.load.overload': 'Too heavy',
  'practiceStudio.move': 'Next step',
  'practiceStudio.move.fade': 'Move to stage {stage}: less support.',
  'practiceStudio.move.hold': 'Stay at stage {stage}.',
  'practiceStudio.move.rescaffold': 'Move back to stage {stage}: more support.',
  'practiceStudio.reason.too_few_attempts': 'Too few answers to move the stage.',
  'practiceStudio.reason.overload': 'Errors, hints and slowness all point to overload.',
  'practiceStudio.reason.low_accuracy': 'Fewer than half of the answers were correct.',
  'practiceStudio.reason.succeeding': 'You are succeeding with little help.',
  'practiceStudio.reason.in_range': 'Accuracy and help use are inside the working band.',
  'practiceStudio.reason.overconfident':
    'Confidence ran ahead of recall. A retrieval check beats rereading.',
  'practiceStudio.adjust.expertise_reversal':
    'Worked-example stages are skipped for an experienced learner.',
  'practiceStudio.adjust.load_cap': 'A full-problem sitting is capped at twice the load budget.',
  'practiceStudio.history': 'Recent sittings',
  'practiceStudio.historyEmpty': 'No sittings yet.',
  'practiceStudio.status.active': 'Open',
  'practiceStudio.status.completed': 'Done',
  'practiceStudio.error': 'Something went wrong. Your answers so far are kept.',
  'practiceStudio.loading': 'Loading',
}

export const practiceStudioAr: Record<string, string> = {
  'practiceStudio.title': 'استوديو التدريب',
  'practiceStudio.subtitle': 'نفّذ جلسة استرجاع بالحمل والدعم الذي تختاره، ثم شاهد الخطوة التالية.',
  'practiceStudio.setup': 'إعداد جلسة',
  'practiceStudio.studio': 'الاستوديو',
  'practiceStudio.studio.free-recall': 'الاسترجاع الحر',
  'practiceStudio.studio.pretest': 'الاختبار القبلي',
  'practiceStudio.studio.interference': 'التداخل',
  'practiceStudio.topic': 'الموضوع',
  'practiceStudio.topicHint': 'ما الذي تتدرب عليه، في بضع كلمات.',
  'practiceStudio.stage': 'مرحلة الدعم',
  'practiceStudio.stage.1': '١. مثال محلول',
  'practiceStudio.stage.2': '٢. إكمال',
  'practiceStudio.stage.3': '٣. دعم مخفّف',
  'practiceStudio.stage.4': '٤. مسألة كاملة',
  'practiceStudio.loadBudget': 'ميزانية الحمل (وحدات)',
  'practiceStudio.loadBudgetHint': 'تتسع الذاكرة العاملة لنحو أربع وحدات في آن واحد.',
  'practiceStudio.hintBudget': 'ميزانية التلميحات',
  'practiceStudio.expertise': 'الخبرة (من -٢ إلى ٢)',
  'practiceStudio.itemCount': 'عدد العناصر في الجلسة',
  'practiceStudio.start': 'ابدأ الجلسة',
  'practiceStudio.running': 'العنصر {n} من {total}',
  'practiceStudio.itemKey': 'اسم العنصر',
  'practiceStudio.score': 'كم استرجعت؟ (من 0 إلى 100)',
  'practiceStudio.hints': 'التلميحات المستخدمة',
  'practiceStudio.confidence': 'الثقة قبل الإجابة (من 0 إلى 100، اختياري)',
  'practiceStudio.record': 'سجّل الإجابة',
  'practiceStudio.finish': 'أنهِ وقيّم',
  'practiceStudio.full': 'سُجّلت كل العناصر. أنهِ الجلسة لترى التقييم.',
  'practiceStudio.effective': 'تعمل الجلسة بالمرحلة {stage} و{items} عناصر.',
  'practiceStudio.result': 'التقييم',
  'practiceStudio.accuracy': 'الصحيح',
  'practiceStudio.hintShare': 'المستخدم من ميزانية التلميحات',
  'practiceStudio.load': 'الحمل',
  'practiceStudio.load.underload': 'سهل أكثر من اللازم',
  'practiceStudio.load.optimal': 'ضمن النطاق المناسب',
  'practiceStudio.load.overload': 'ثقيل أكثر من اللازم',
  'practiceStudio.move': 'الخطوة التالية',
  'practiceStudio.move.fade': 'انتقل إلى المرحلة {stage}: دعم أقل.',
  'practiceStudio.move.hold': 'ابقَ في المرحلة {stage}.',
  'practiceStudio.move.rescaffold': 'ارجع إلى المرحلة {stage}: دعم أكثر.',
  'practiceStudio.reason.too_few_attempts': 'الإجابات قليلة جدًا لتغيير المرحلة.',
  'practiceStudio.reason.overload': 'الأخطاء والتلميحات والبطء كلها تشير إلى حمل زائد.',
  'practiceStudio.reason.low_accuracy': 'أقل من نصف الإجابات كانت صحيحة.',
  'practiceStudio.reason.succeeding': 'تنجح بقليل من المساعدة.',
  'practiceStudio.reason.in_range': 'الدقة واستخدام المساعدة ضمن النطاق المناسب.',
  'practiceStudio.reason.overconfident':
    'سبقت الثقة الاسترجاع. اختبار الاسترجاع أفضل من إعادة القراءة.',
  'practiceStudio.adjust.expertise_reversal': 'تُتجاوز مراحل الأمثلة المحلولة للمتعلم ذي الخبرة.',
  'practiceStudio.adjust.load_cap': 'جلسة المسألة الكاملة محدودة بضعف ميزانية الحمل.',
  'practiceStudio.history': 'الجلسات الأخيرة',
  'practiceStudio.historyEmpty': 'لا توجد جلسات بعد.',
  'practiceStudio.status.active': 'مفتوحة',
  'practiceStudio.status.completed': 'منتهية',
  'practiceStudio.error': 'حدث خطأ. إجاباتك حتى الآن محفوظة.',
  'practiceStudio.loading': 'جارٍ التحميل',
}

/** A translator for the studio: its own keys over the shared catalogs, English as the fallback. */
export function studioTranslator(locale: string, numerals: string): Translator {
  return createAppTranslator(locale, numerals, {
    catalogs: layerCatalogs({ en: practiceStudioEn, ar: practiceStudioAr }),
  })
}

/** The code in front of a core reason or adjustment string: "overload: errors..." gives "overload". */
export function reasonCode(text: string): string {
  const i = text.indexOf(':')
  return i === -1 ? text : text.slice(0, i)
}
