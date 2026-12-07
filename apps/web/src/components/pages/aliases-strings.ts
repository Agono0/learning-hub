/**
 * Words for the page alias screen (KNW-282). Local to this surface so no shared catalog changes.
 *
 * The refusal keys are the core module's own names (`AliasCheck.refused`), so a new rule shows up
 * here as a missing key instead of a sentence that quietly says the wrong thing.
 */
export type AliasLocale = 'en' | 'ar'

export const ALIAS_STRINGS: Record<AliasLocale, Record<string, string>> = {
  en: {
    title: 'Other names for this page',
    subtitle:
      'Type one inside [[ ]] on any page and it opens this page. A page takes up to 20 other names.',
    loading: 'Loading the other names',
    failed: 'That did not go through. Try again.',
    empty: 'No other names yet. Add the name you keep typing instead of the title.',
    pickPage: 'Page',
    pickPageHint: 'Choose the page you want to give another name.',
    workspaceLabel: 'Workspace',
    untitled: 'Untitled',
    noPages: 'There are no pages in this workspace yet.',
    placeholder: 'Another name, for example the yearly plan',
    add: 'Add this name',
    remove: 'Remove',
    working: 'Saving',
    limit: 'Up to {n} other names for one page.',
    count: '{n} of {max} names',
    added: 'The name was added.',
    refreshFailed:
      'The change went through, but the list could not be refreshed, so it may be out of date.',
    removed: 'The name was removed.',
    pending: '{n} typed link(s) still use that name and have no page.',
    keptLinks: 'Links already pointing at this page are untouched.',
    hint: 'A name never changes the title, and removing one never breaks a link that was stored.',
    'refused.empty': 'Type a name first.',
    'refused.too-long': 'That name is longer than 120 characters.',
    'refused.too-many': 'This page already has 20 other names.',
    'refused.title-clash': 'That is another page\u2019s title: {title}.',
    'refused.alias-clash': 'Another page already answers to that name: {title}.',
    'refused.duplicate': 'This page already has that name.',
  },
  ar: {
    title: 'أسماء أخرى لهذه الصفحة',
    subtitle: 'اكتب أحدها داخل [[ ]] في أي صفحة ليصل إلى هذه الصفحة. تقبل الصفحة حتى 20 اسماً آخر.',
    loading: 'جارٍ تحميل الأسماء الأخرى',
    failed: 'لم تكتمل العملية. حاول مرة أخرى.',
    empty: 'لا توجد أسماء أخرى بعد. أضف الاسم الذي تكتبه دائماً بدل العنوان.',
    pickPage: 'الصفحة',
    pickPageHint: 'اختر الصفحة التي تريد أن تعطيها اسماً آخر.',
    workspaceLabel: 'مساحة العمل',
    untitled: 'بلا عنوان',
    noPages: 'لا توجد صفحات في مساحة العمل هذه بعد.',
    placeholder: 'اسم آخر، مثل خطة السنة',
    add: 'أضف هذا الاسم',
    remove: 'احذف',
    working: 'جارٍ الحفظ',
    limit: 'حتى {n} اسماً آخر للصفحة الواحدة.',
    count: '{n} من {max} اسماً',
    added: 'أُضيف الاسم.',
    refreshFailed: 'نُفِّذ التغيير، لكن تعذّر تحديث القائمة، فقد تكون قديمة.',
    removed: 'حُذف الاسم.',
    pending: 'لا يزال {n} رابطاً مكتوباً بهذا الاسم بلا صفحة.',
    keptLinks: 'الروابط التي تشير إلى هذه الصفحة لا تتأثر.',
    hint: 'الاسم لا يغيّر العنوان، وحذفه لا يكسر رابطاً محفوظاً.',
    'refused.empty': 'اكتب اسماً أولاً.',
    'refused.too-long': 'الاسم أطول من 120 حرفاً.',
    'refused.too-many': 'لهذه الصفحة 20 اسماً آخر بالفعل.',
    'refused.title-clash': 'هذا عنوان صفحة أخرى: {title}.',
    'refused.alias-clash': 'صفحة أخرى تستجيب لهذا الاسم بالفعل: {title}.',
    'refused.duplicate': 'هذه الصفحة تملك هذا الاسم بالفعل.',
  },
}

/** `{n}` and `{title}` style fill, without a formatter dependency. */
export function aliasFill(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template,
  )
}

/** The sentence for a refusal, with the owning page named when the rule supplies one. */
export function refusalText(
  locale: AliasLocale,
  refused: string,
  ownerTitle?: string | null,
): string {
  const s = ALIAS_STRINGS[locale]
  const known = s[`refused.${refused}`]
  if (known === undefined) return s['refused.duplicate'] ?? refused
  return aliasFill(known, { title: ownerTitle ?? '' })
}
