/**
 * @file messages.ts
 * @description The sentences the Micro-World engine writes itself: step feedback, the collapse
 * warning, tier descriptions and Dörner pathology texts, in English and Arabic (CPX-101 and
 * CPX-102, "Arabic and RTL"). Scenario content (variable names, policy names, delay
 * descriptions) is authored per scenario in `content.ts` and is not translated here; a line
 * that embeds one keeps that name as authored.
 *
 * Numbers are formatted by the host, so the engine writes digits as Western numerals in both
 * languages and leaves numeral shaping to the surface that shows them.
 */
import type { CognitiveControlTier, DornerPathology } from './complex-problem-solving-engine'

export type CPSLocale = 'en' | 'ar'

export function resolveCPSLocale(raw: string | undefined | null): CPSLocale {
  return raw && raw.toLowerCase().startsWith('ar') ? 'ar' : 'en'
}

export function delayedCascadeLine(locale: CPSLocale, description: string): string {
  return locale === 'ar'
    ? `تحقق أثر مؤجل: ${description}`
    : `Delayed cascade matured: ${description}`
}

export function executedPolicyLine(locale: CPSLocale, name: string, delta: number): string {
  const signed = `${delta > 0 ? '+' : ''}${delta}`
  return locale === 'ar'
    ? `تم تنفيذ ${name}: التغيير ${signed}`
    : `Executed ${name}: delta ${signed}`
}

export function collapseReasonText(
  locale: CPSLocale,
  v: { name: string; id: string; unit: string; minSafe: number; maxSafe: number },
  value: number,
): string {
  return locale === 'ar'
    ? `تجاوز المتغير الحرج '${v.name}' (${v.id}) نطاق التشغيل الآمن (${value} ${v.unit}، الآمن: ${v.minSafe} إلى ${v.maxSafe}).`
    : `Critical variable '${v.name}' (${v.id}) breached safe operating envelope (${value} ${v.unit}, safe: ${v.minSafe}-${v.maxSafe}).`
}

export function collapseLine(locale: CPSLocale, reason: string): string {
  return locale === 'ar' ? `انهيار حرج: ${reason}` : `CRITICAL COLLAPSE: ${reason}`
}

const TIER_AR: Record<CognitiveControlTier, string> = {
  systems_governor:
    'إتقان حل المشكلات المعقدة (دورنر 1996): توازن بين الأهداف المتعددة، وتتوقع الآثار الجانبية المؤجلة من الدرجة الثانية، وتحافظ على تركيز استراتيجي ثابت دون ردود فعل طارئة.',
  strategic_coordinator:
    'تحكم ديناميكي كفؤ: تُبقي معظم المتغيرات ضمن الحدود الآمنة وتراجع التغذية الراجعة بانتظام، مع قابلية لمفاجآت مؤجلة غير خطية في بعض الأحيان.',
  symptom_firefighter:
    'عقلية إصلاح الأعطال: تعالج الطوارئ السطحية واحدة بعد أخرى كأزمات منفصلة، فتقع في التنقل بين المحاور وتترك الآثار الجانبية المؤجلة دون فحص.',
  ballistic_reactive:
    'الفعل الباليستي والانغلاق: تنفذ السياسات دون متابعة التغذية الراجعة أو تنسحب إلى متغيرات هامشية مريحة بينما تنهار المتغيرات الكبرى الحرجة.',
}

export function tierDescriptionAr(tier: CognitiveControlTier): string {
  return TIER_AR[tier]
}

interface PathologyText {
  title: string
  evidence: string
  mitigation: string
}

const PATHOLOGY_AR: Partial<Record<DornerPathology, PathologyText>> = {
  ballistic_action: {
    title: 'الفعل الباليستي (أطلق وانسَ)',
    evidence: 'تم فحص أقل من 50% من المتغيرات القابلة للملاحظة عبر دورات القرار.',
    mitigation: 'راقب تغذية النظام الراجعة بانتظام قبل أن تلتزم بموارد سياسة لا رجعة فيها.',
  },
  encapsulation: {
    title: 'الانغلاق',
    evidence: 'كرّرت تدخلات في محور واحد بينما كانت متغيرات حرجة أخرى تتدهور.',
    mitigation: 'افحص كل متغير حرج في كل دورة ووسّع تدخلاتك لتناسبها.',
  },
  thematic_vagabonding: {
    title: 'التنقل بين المحاور',
    evidence: 'تدخلات متفرقة في محاور متباعدة دون متابعتها حتى النهاية.',
    mitigation: 'حدد أولويات واضحة متعددة الأهداف وحافظ على التركيز حتى تنضج التدخلات المستقرة.',
  },
  repair_service_behavior: {
    title: 'عقلية الإصلاح السريع',
    evidence:
      'تدخلت مرارا لإصلاح الأعراض السطحية العاجلة مع تجاهل الآثار المتتابعة من الدرجة الثانية.',
    mitigation: 'ارسم حلقات التغذية الراجعة المؤجلة وعالج الأسباب الجذرية.',
  },
}

/** The Arabic text for a pathology, or undefined for a pathology with no translation. */
export function pathologyTextAr(pathology: DornerPathology): PathologyText | undefined {
  return PATHOLOGY_AR[pathology]
}
