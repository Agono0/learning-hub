/** Words for the quality checks panel, English and Arabic. The panel's own catalog. */
const en = {
  title: 'Quality checks',
  intro:
    'Run the basic element checks on this page, a contrast check on a colour pair, and the coverage check on the real Arabic catalog. Everything runs in your browser; nothing is sent.',
  pageHeading: 'Basic element checks on this page',
  pageRun: 'Check this page',
  pageNone:
    'No problems found in the five rules (image text, form labels, button names, heading order, positive tab order).',
  pageFound: 'Problems found',
  rule_img_alt: 'image without text alternative',
  rule_form_label: 'field without a label',
  rule_button_name: 'button without a name',
  rule_heading_order: 'heading level skipped',
  rule_tabindex_positive: 'tab order forced above zero',
  contrastHeading: 'Contrast',
  foreground: 'Text colour (hex)',
  background: 'Background colour (hex)',
  contrastIs: 'Contrast is',
  contrastPass: 'meets the target of',
  contrastFail: 'is below the target of',
  contrastBad: 'Write each colour as six hex digits, for example #1a1a1a.',
  coverageHeading: 'Arabic catalog coverage',
  coverageRun: 'Measure coverage',
  coverageBusy: 'Loading the catalogs',
  coverageResult: 'translated',
  coverageMissing: 'Missing keys (first {n})',
  coverageMismatch: 'Keys whose placeholders differ',
  coverageOrphans: 'Arabic keys with no English source',
  coverageFail: 'The catalogs could not be loaded.',
  fixturesHeading: 'Arabic test strings',
  fixturesOk: 'All seven kinds of test string are present and contain Arabic.',
  fixturesProblems: 'Problems with the test strings',
} as const
export type QualityCopyKey = keyof typeof en

const ar: Record<QualityCopyKey, string> = {
  title: 'فحوصات الجودة',
  intro:
    'شغّل فحص العناصر الأساسية على هذه الصفحة، وفحص التباين لزوج ألوان، وفحص تغطية كتالوج العربية الفعلي. كل شيء يعمل في متصفحك ولا يُرسل شيء.',
  pageHeading: 'فحص العناصر الأساسية في هذه الصفحة',
  pageRun: 'افحص هذه الصفحة',
  pageNone:
    'لا مشاكل في القواعد الخمس (نص الصور، تسميات الحقول، أسماء الأزرار، ترتيب العناوين، ترتيب Tab الموجب).',
  pageFound: 'وُجدت مشاكل',
  rule_img_alt: 'صورة بلا نص بديل',
  rule_form_label: 'حقل بلا تسمية',
  rule_button_name: 'زر بلا اسم',
  rule_heading_order: 'تخطٍّ في مستوى العنوان',
  rule_tabindex_positive: 'ترتيب Tab مفروض فوق الصفر',
  contrastHeading: 'التباين',
  foreground: 'لون النص (hex)',
  background: 'لون الخلفية (hex)',
  contrastIs: 'التباين',
  contrastPass: 'يحقق الهدف البالغ',
  contrastFail: 'أقل من الهدف البالغ',
  contrastBad: 'اكتب كل لون بست خانات hex، مثل #1a1a1a.',
  coverageHeading: 'تغطية كتالوج العربية',
  coverageRun: 'قِس التغطية',
  coverageBusy: 'جارٍ تحميل الكتالوجات',
  coverageResult: 'مترجم',
  coverageMissing: 'مفاتيح ناقصة (أول {n})',
  coverageMismatch: 'مفاتيح تختلف فيها المتغيرات',
  coverageOrphans: 'مفاتيح عربية بلا أصل إنجليزي',
  coverageFail: 'تعذّر تحميل الكتالوجات.',
  fixturesHeading: 'نصوص اختبار عربية',
  fixturesOk: 'الأنواع السبعة من نصوص الاختبار موجودة وفيها عربية.',
  fixturesProblems: 'مشاكل في نصوص الاختبار',
}

export const QUALITY_COPY: Record<'en' | 'ar', Record<QualityCopyKey, string>> = { en, ar }

/** How many keys the coverage lists print before they stop. The panel slices with this. */
export const COVERAGE_LIST_LIMIT = 15

/** The missing-keys label, with the limit read from the one place that applies it. */
export function coverageMissingLabel(lang: 'en' | 'ar'): string {
  return QUALITY_COPY[lang].coverageMissing.replace('{n}', String(COVERAGE_LIST_LIMIT))
}
