/**
 * Message keys owned by the asset credits lane (AMB-950): Settings, About and
 * credits. Both locales live here and nowhere else; keys must be unique across
 * the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'about.title': 'About and credits',
  'about.intro':
    'Every image and icon this app ships, and the software it is built on, with the licence of each.',
  'about.back': 'Back to settings',
  'about.assets.title': 'Images and icons',
  'about.assets.count': 'Files credited: {count}',
  'about.assets.empty': 'No images or icons are listed yet.',
  'about.assets.attribution': 'Attribution required',
  'about.assets.author': 'Author',
  'about.assets.source': 'Source',
  'about.assets.origin.commit':
    'Added to this repository in commit {commit}. Origin recorded from the repository history, not a separate clearance.',
  'about.assets.added': 'Added',
  'about.assets.folder': 'Files in this folder: {count}',
  'about.licence.read': 'Read the licence',
  'about.licence.label': 'Licence',
  'about.licence.original': 'Original work',
  'about.notices.title': 'Software this app is built on',
  'about.notices.intro':
    'Packages whose licence asks something of us, such as keeping a notice or letting a library be replaced. The rest are permissive and are not listed one by one. Checked against the lockfile: {count} packages.',
  'about.notices.empty': 'No packages with extra licence terms.',
  'about.notices.scope.prod': 'Ships in the app',
  'about.notices.scope.dev': 'Build and test only',
  'about.notices.version': 'Version {version}',
  'settings.packs.aboutLink': 'Image, icon and software credits',
}

export const ar: Record<string, string> = {
  'about.title': 'حول التطبيق والشكر',
  'about.intro': 'كل صورة وأيقونة يشحنها هذا التطبيق، والبرمجيات التي بُني عليها، مع رخصة كل منها.',
  'about.back': 'العودة إلى الإعدادات',
  'about.assets.title': 'الصور والأيقونات',
  'about.assets.count': 'الملفات المنسوبة: {count}',
  'about.assets.empty': 'لا توجد صور أو أيقونات مدرجة بعد.',
  'about.assets.attribution': 'يلزم ذكر المصدر',
  'about.assets.author': 'المؤلف',
  'about.assets.source': 'المصدر',
  'about.assets.origin.commit':
    'أُضيف إلى هذا المستودع في الالتزام {commit}. المصدر موثّق من تاريخ المستودع، لا بموافقة منفصلة.',
  'about.assets.added': 'تاريخ الإضافة',
  'about.assets.folder': 'عدد الملفات في هذا المجلد: {count}',
  'about.licence.read': 'اقرأ نص الرخصة',
  'about.licence.label': 'الرخصة',
  'about.licence.original': 'عمل أصلي',
  'about.notices.title': 'البرمجيات التي بُني عليها هذا التطبيق',
  'about.notices.intro':
    'حزم تطلب رخصتها منا شيئًا، مثل الإبقاء على إشعار أو السماح باستبدال مكتبة. أما الباقي فرخصه متساهلة ولا يُذكر كل منها على حدة. تمت المطابقة مع ملف القفل: {count} حزمة.',
  'about.notices.empty': 'لا توجد حزم بشروط رخصة إضافية.',
  'about.notices.scope.prod': 'ضمن التطبيق',
  'about.notices.scope.dev': 'للبناء والاختبار فقط',
  'about.notices.version': 'الإصدار {version}',
  'settings.packs.aboutLink': 'شكر الصور والأيقونات والبرمجيات',
}
