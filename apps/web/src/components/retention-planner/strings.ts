/**
 * EN and AR strings for the retention planner page (#3147). Kept beside the component, the way the
 * practice studio keeps its own, so the page adds no line to a file other work also edits.
 * `retentionPlannerTranslator` layers these over the shared catalogs, so a shared key still resolves
 * and an Arabic miss falls back to English.
 *
 * The Arabic here is Egyptian, per the standing dialect decision (#6806), not the MSA the older lane
 * catalogs were written in. It joins the conversion rather than inventing a register of its own.
 */
import { layerCatalogs } from '@learning-hub/core/i18n/catalogs/registry'
import { type Translator } from '@learning-hub/core/i18n'
import { createAppTranslator } from '@/lib/app-translator'

export const retentionPlannerEn: Record<string, string> = {
  'rp.title': 'Your daily time budget',
  'rp.budget': 'Minutes per day for reviews',
  'rp.budgetInvalid': 'Enter 1 to 600.',
  'rp.horizon': 'Look ahead',
  'rp.horizonDays': '{h} days',
  'rp.run': 'Model my cards',
  'rp.running': 'Modeling...',
  'rp.readOnly': 'Read-only. Nothing is changed until you apply a value yourself below.',
  'rp.resultTitle': 'Modeled cost by retention',
  'rp.emptyTitle': 'Nothing to model yet',
  'rp.emptyBody': 'Cards need to be in Review state before their future load can be modeled.',
  'rp.tableCaption': 'Modeled load by desired retention',
  'rp.colRetention': 'Retention',
  'rp.colMean': 'Mean per day',
  'rp.colPeak': 'Peak day',
  'rp.colReviews': 'Reviews/day',
  'rp.colFits': 'Within budget',
  'rp.yes': 'Yes',
  'rp.no': 'No',
  'rp.tableNote': 'Minutes are shown to two decimals. Within budget compares the unrounded value.',
  'rp.bestRest': 'is the highest tested retention within your {budget} min/day budget. {basis}',
  'rp.none':
    'None of the tested retentions fit {budget} min/day under this model. The lowest tested load is {min}/day.',
  'rp.unfinished': 'No budget recommendation is given for an unfinished run.',
  'rp.intro':
    'Pick a daily budget and model your cards. The page then shows its assumptions next to the numbers.',
}

export const retentionPlannerAr: Record<string, string> = {
  'rp.title': 'ميزانيتك اليومية من الوقت',
  'rp.budget': 'دقايق المراجعة في اليوم',
  'rp.budgetInvalid': 'اكتب من 1 لـ 600.',
  'rp.horizon': 'بُصّ لِقُدّام لحد فين',
  'rp.horizonDays': '{h} يوم',
  'rp.run': 'احسب بطاقاتي',
  'rp.running': 'بنحسب...',
  'rp.readOnly': 'قراية بس. مفيش حاجة بتتغيّر لحد ما تطبّق رقم بنفسك تحت.',
  'rp.resultTitle': 'التكلفة المتوقّعة حسب نسبة التذكّر',
  'rp.emptyTitle': 'لسه مفيش حاجة نحسبها',
  'rp.emptyBody': 'البطاقات لازم تكون في حالة المراجعة قبل ما نقدر نحسب الحمل اللي جاي.',
  'rp.tableCaption': 'الحمل المتوقّع حسب نسبة التذكّر اللي تختارها',
  'rp.colRetention': 'التذكّر',
  'rp.colMean': 'المتوسط في اليوم',
  'rp.colPeak': 'أعلى يوم',
  'rp.colReviews': 'مراجعات في اليوم',
  'rp.colFits': 'جوّه الميزانية',
  'rp.yes': 'أيوه',
  'rp.no': 'لأ',
  'rp.tableNote': 'الدقايق بتتعرض برقمين عشريين، و«جوّه الميزانية» بتقارن الرقم قبل التقريب.',
  'rp.bestRest': 'هي أعلى نسبة تذكّر اتجرّبت وجوّه ميزانيتك ({budget} دقيقة في اليوم). {basis}',
  'rp.none':
    'مفيش نسبة تذكّر من اللي اتجرّبت بتدخل في {budget} دقيقة في اليوم بالموديل ده. أقل حمل اتجرّب هو {min} في اليوم.',
  'rp.unfinished': 'مفيش توصية ميزانية لسِتّة لسه ما خلصتش.',
  'rp.intro': 'اختار ميزانية يومية واحسب بطاقاتك. الصفحة بعدها بتعرض افتراضاتها جنب الأرقام.',
}

/** A translator for the page: its own keys over the shared catalogs, English as the fallback. */
export function retentionPlannerTranslator(locale: string, numerals: string): Translator {
  return createAppTranslator(locale, numerals, {
    catalogs: layerCatalogs({ en: retentionPlannerEn, ar: retentionPlannerAr }),
  })
}
