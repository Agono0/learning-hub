/**
 * Copy for the skill graph editor (spec 05.26 KNW-351), English and Arabic side by side. It lives
 * with the screen instead of in a shared catalog so the screen lands whole; folding it into the
 * catalog lanes later is a move of these keys and nothing else. `{n}`, `{title}` style holes are
 * filled by `fill`.
 */
import { formatMessage, hasMessageBlock } from '@learning-hub/core/i18n/plural'

export type SkillGraphCopyKey = keyof typeof EN

const EN = {
  title: 'Skill graph',
  intro:
    'Draw what has to be learned before what. Pick a subject, add skills, and join them: an arrow from A to B means A is needed before B.',
  notDriving:
    'This graph is authored here and does not yet decide what unlocks for learners. Linking it to unlocking is still to come.',
  subjects: 'Subjects',
  subjectName: 'Subject name',
  addSubject: 'Add subject',
  noSubjects: 'No subjects yet. Add one to start drawing.',
  deleteSubject: 'Delete subject',
  confirmDeleteSubject: 'Delete this subject with all its skills and links?',
  pickSubject: 'Pick a subject to edit its graph.',
  skills: 'Skills',
  skillTitle: 'Skill title',
  skillDescription: 'Description (optional)',
  addSkill: 'Add skill',
  saveSkill: 'Save',
  editSkill: 'Edit',
  cancel: 'Cancel',
  deleteSkill: 'Delete',
  noSkills: 'No skills in this subject yet.',
  needsFirst: 'Needed first: {n}',
  leadsTo: 'Leads to: {n}',
  links: 'Links',
  linkFrom: 'Needed first',
  linkTo: 'Needed before',
  addLink: 'Add link',
  noLinks: 'No links yet.',
  removeLink: 'Remove link',
  linkRow: '{from} is needed before {to}',
  redundant: 'Skips a level: a longer path already joins these two, so this link adds nothing new',
  redundantNote: 'This is a note, not an error. You can keep it, and nothing is removed for you.',
  deleteAsk: 'What should happen to the links of "{title}"?',
  reconnect: 'Join its prerequisites to what it leads to',
  remove: 'Remove its links',
  counts:
    '{nodes, plural, one {# skill} other {# skills}}, {edges, plural, one {# link} other {# links}}',
  loading: 'Loading',
  failed: 'That did not work. Try again.',
  'refused.empty-title': 'Give the skill a title.',
  'refused.title-too-long': 'That title is too long.',
  'refused.description-too-long': 'That description is too long.',
  'refused.too-many-nodes': 'This subject has the most skills it can hold.',
  'refused.title-clash': 'Another skill in this subject already has that title.',
  'refused.empty-name': 'Give the subject a name.',
  'refused.name-too-long': 'That name is too long.',
  'refused.name-clash': 'You already have a subject with that name.',
  'refused.too-many-subjects': 'You have the most subjects you can keep.',
  'refused.self-edge': 'A skill cannot be needed before itself.',
  'refused.duplicate': 'That link is already there.',
  'refused.missing-node': 'One of those skills no longer exists.',
  'refused.too-many-edges': 'This subject has the most links it can hold.',
  'refused.cycle': 'That link would make a loop: the second skill already leads back to the first.',
  'refused.subject-not-found': 'That subject is gone.',
  'refused.node-not-found': 'That skill is gone.',
  'refused.edge-not-found': 'That link is gone.',
} as const

const AR: Record<SkillGraphCopyKey, string> = {
  title: 'خريطة المهارات',
  intro:
    'ارسم ما يجب تعلّمه قبل ماذا. اختر موضوعًا وأضف مهارات واربط بينها: السهم من أ إلى ب يعني أن أ مطلوبة قبل ب.',
  notDriving:
    'هذه الخريطة تُكتب هنا ولا تحدد بعد ما يُفتح للمتعلمين. ربطها بالفتح التدريجي ما زال قادمًا.',
  subjects: 'المواضيع',
  subjectName: 'اسم الموضوع',
  addSubject: 'إضافة موضوع',
  noSubjects: 'لا توجد مواضيع بعد. أضف موضوعًا لتبدأ الرسم.',
  deleteSubject: 'حذف الموضوع',
  confirmDeleteSubject: 'هل تريد حذف هذا الموضوع بكل مهاراته وروابطه؟',
  pickSubject: 'اختر موضوعًا لتعديل خريطته.',
  skills: 'المهارات',
  skillTitle: 'عنوان المهارة',
  skillDescription: 'الوصف (اختياري)',
  addSkill: 'إضافة مهارة',
  saveSkill: 'حفظ',
  editSkill: 'تعديل',
  cancel: 'إلغاء',
  deleteSkill: 'حذف',
  noSkills: 'لا توجد مهارات في هذا الموضوع بعد.',
  needsFirst:
    'مطلوب قبلها: {n, plural, zero {لا شيء} one {مهارة واحدة} two {مهارتان} few {# مهارات} many {# مهارة} other {# مهارة}}',
  leadsTo:
    'تؤدي إلى: {n, plural, zero {لا شيء} one {مهارة واحدة} two {مهارتان} few {# مهارات} many {# مهارة} other {# مهارة}}',
  links: 'الروابط',
  linkFrom: 'مطلوبة أولًا',
  linkTo: 'مطلوبة بعدها',
  addLink: 'إضافة رابط',
  noLinks: 'لا توجد روابط بعد.',
  removeLink: 'إزالة الرابط',
  linkRow: '{from} مطلوبة قبل {to}',
  redundant: 'يتخطى مستوى: يوجد مسار أطول يربط بين هاتين المهارتين، فلا يضيف هذا الرابط جديدًا',
  redundantNote: 'هذه ملاحظة وليست خطأ. يمكنك إبقاء الرابط، ولا يُحذف شيء نيابةً عنك.',
  deleteAsk: 'ماذا نفعل بروابط «{title}»؟',
  reconnect: 'ربط متطلباتها بما تؤدي إليه',
  remove: 'إزالة روابطها',
  counts:
    '{nodes, plural, zero {لا مهارات} one {مهارة واحدة} two {مهارتان} few {# مهارات} many {# مهارة} other {# مهارة}}، {edges, plural, zero {لا روابط} one {رابط واحد} two {رابطان} few {# روابط} many {# رابطًا} other {# رابط}}',
  loading: 'جارٍ التحميل',
  failed: 'لم تنجح العملية. حاول مرة أخرى.',
  'refused.empty-title': 'اكتب عنوانًا للمهارة.',
  'refused.title-too-long': 'العنوان أطول من المسموح.',
  'refused.description-too-long': 'الوصف أطول من المسموح.',
  'refused.too-many-nodes': 'وصل هذا الموضوع إلى أقصى عدد من المهارات.',
  'refused.title-clash': 'توجد مهارة أخرى في هذا الموضوع بالعنوان نفسه.',
  'refused.empty-name': 'اكتب اسمًا للموضوع.',
  'refused.name-too-long': 'الاسم أطول من المسموح.',
  'refused.name-clash': 'لديك موضوع بهذا الاسم بالفعل.',
  'refused.too-many-subjects': 'وصلت إلى أقصى عدد من المواضيع.',
  'refused.self-edge': 'لا يمكن أن تكون المهارة مطلوبة قبل نفسها.',
  'refused.duplicate': 'هذا الرابط موجود بالفعل.',
  'refused.missing-node': 'إحدى المهارتين لم تعد موجودة.',
  'refused.too-many-edges': 'وصل هذا الموضوع إلى أقصى عدد من الروابط.',
  'refused.cycle': 'هذا الرابط يصنع حلقة: المهارة الثانية تؤدي أصلًا إلى الأولى.',
  'refused.subject-not-found': 'هذا الموضوع لم يعد موجودًا.',
  'refused.node-not-found': 'هذه المهارة لم تعد موجودة.',
  'refused.edge-not-found': 'هذا الرابط لم يعد موجودًا.',
}

/** Both locales, in the shape `scripts/check-arabic-quality.mjs` reads a copy module in. */
export const SKILL_GRAPH_COPY: Record<SkillGraphLocale, Record<SkillGraphCopyKey, string>> = {
  en: EN,
  ar: AR,
}

/** The arrow for a prerequisite link: it has to point from the needed skill to the one it unlocks. */
export function linkArrow(locale: SkillGraphLocale): string {
  return locale === 'ar' ? '\u2190' : '\u2192'
}

export type SkillGraphLocale = 'en' | 'ar'

export function skillGraphLocale(stored: string | undefined): SkillGraphLocale {
  return stored?.toLowerCase().startsWith('ar') ? 'ar' : 'en'
}

/** The text for a key in a locale, with `{name}` holes filled. */
export function skillGraphText(
  locale: SkillGraphLocale,
  key: SkillGraphCopyKey,
  vars: Record<string, string | number> = {},
): string {
  const text = locale === 'ar' ? AR[key] : EN[key]
  if (hasMessageBlock(text)) return formatMessage(text, vars, locale)
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''))
}

/** The refusal copy for a route error code, or the generic failure line for one the screen does not know. */
export function skillGraphRefusal(locale: SkillGraphLocale, code: string | undefined): string {
  const key = `refused.${code ?? ''}` as SkillGraphCopyKey
  return key in EN ? skillGraphText(locale, key) : skillGraphText(locale, 'failed')
}
