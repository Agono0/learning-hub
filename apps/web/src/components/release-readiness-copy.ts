/**
 * Words for the release readiness panel, in both languages. This file is the panel's own catalog:
 * the shared catalogs are not edited by a wiring lane, and every sentence here has an Arabic twin.
 */
export type ReleaseCopyKey =
  | 'title'
  | 'intro'
  | 'channel'
  | 'channelAllows'
  | 'channelDenies'
  | 'selfUpdateOn'
  | 'selfUpdateOff'
  | 'readiness.platform'
  | 'installed'
  | 'latest'
  | 'invalidVersion'
  | 'newerOffered'
  | 'upToDate'
  | 'version.supported'
  | 'version.update-available'
  | 'version.unsupported'
  | 'version.unknown-platform'
  | 'moveTo'
  | 'rolloutHeading'
  | 'installId'
  | 'stages'
  | 'stagesHint'
  | 'bucket'
  | 'inRollout'
  | 'outOfRollout'
  | 'planOk'
  | 'notesHeading'
  | 'notesHint'
  | 'notesOk'
  | 'notesMissing'
  | 'storeHeading'
  | 'storeEvidence'
  | 'storeReady'
  | 'storeBlocked'
  | 'storeWarnings'
  | 'blocking'
  | 'advisory'
  | 'capability.self-update'
  | 'capability.crash-upload'
  | 'capability.telemetry'
  | 'capability.experiments'
  | 'capability.debug-menu'
  | 'capability.store-submission'

export const RELEASE_COPY: Record<'en' | 'ar', Record<ReleaseCopyKey, string>> = {
  en: {
    title: 'Release readiness',
    intro:
      'Check a build against the release rules before it ships: what its channel may do, whether an installed version is still supported, who is inside a staged rollout, whether the notes name what is not done, and whether a store submission has its evidence. Nothing here is stored or sent.',
    channel: 'Build channel',
    channelAllows: 'This channel may',
    channelDenies: 'This channel may not',
    selfUpdateOn: 'The in-app updater is on for this channel.',
    selfUpdateOff: 'The in-app updater is off for this channel; the store delivers updates.',
    'readiness.platform': 'Platform',
    installed: 'Installed version',
    latest: 'Latest version (optional)',
    invalidVersion: 'Write a version as MAJOR.MINOR.PATCH, for example 0.1.0.',
    newerOffered: 'A newer version is on offer.',
    upToDate: 'Nothing newer is on offer.',
    'version.supported': 'This version is supported.',
    'version.update-available': 'This version works, and an update is available.',
    'version.unsupported': 'This version is too old to work with current data. Update to continue.',
    'version.unknown-platform': 'This platform has no support rule, so nothing is promised for it.',
    moveTo: 'Move to version',
    rolloutHeading: 'Staged rollout',
    installId: 'Install id',
    stages: 'Rollout stages (percent, comma separated)',
    stagesHint: 'Each stage must be larger than the one before and the last must be 100.',
    bucket: 'This install falls in bucket',
    inRollout: 'This install is inside the first stage.',
    outOfRollout: 'This install is not inside the first stage yet.',
    planOk: 'The plan is valid.',
    notesHeading: 'Release notes',
    notesHint: 'Paste the notes. They need Added, Fixed and Not done sections.',
    notesOk: 'The notes name what was added, what was fixed and what is not done.',
    notesMissing: 'Missing from the notes',
    storeHeading: 'Store submission',
    storeEvidence: 'Evidence (a path, a link or a log line)',
    storeReady: 'Every blocking item has evidence. The build may be submitted.',
    storeBlocked: 'Blocked: these items have no evidence yet',
    storeWarnings: 'Advisory items without evidence',
    blocking: 'Blocking',
    advisory: 'Advisory',
    'capability.self-update': 'update itself',
    'capability.crash-upload': 'upload crash reports',
    'capability.telemetry': 'send telemetry',
    'capability.experiments': 'run experiments',
    'capability.debug-menu': 'show the debug menu',
    'capability.store-submission': 'be submitted to a store',
  },
  ar: {
    title: 'جاهزية الإصدار',
    intro:
      'افحص النسخة على قواعد الإصدار قبل نشرها: ماذا تسمح به قناتها، وهل النسخة المثبتة ما زالت مدعومة، ومن داخل الطرح التدريجي، وهل الملاحظات تذكر ما لم يُنجز، وهل لطلب المتجر أدلته. لا يُحفظ شيء هنا ولا يُرسل.',
    channel: 'قناة النسخة',
    channelAllows: 'هذه القناة تسمح بـ',
    channelDenies: 'هذه القناة لا تسمح بـ',
    selfUpdateOn: 'التحديث من داخل التطبيق مفعّل لهذه القناة.',
    selfUpdateOff: 'التحديث من داخل التطبيق متوقف لهذه القناة، والمتجر هو من يوصل التحديثات.',
    'readiness.platform': 'المنصة',
    installed: 'النسخة المثبتة',
    latest: 'آخر نسخة (اختياري)',
    invalidVersion: 'اكتب النسخة بصيغة MAJOR.MINOR.PATCH، مثل 0.1.0.',
    newerOffered: 'توجد نسخة أحدث معروضة.',
    upToDate: 'لا توجد نسخة أحدث معروضة.',
    'version.supported': 'هذه النسخة مدعومة.',
    'version.update-available': 'هذه النسخة تعمل، ويوجد تحديث متاح.',
    'version.unsupported': 'هذه النسخة أقدم من أن تعمل مع البيانات الحالية. حدّث للمتابعة.',
    'version.unknown-platform': 'لا توجد قاعدة دعم لهذه المنصة، فلا وعد لها.',
    moveTo: 'انتقل إلى النسخة',
    rolloutHeading: 'الطرح التدريجي',
    installId: 'معرّف التثبيت',
    stages: 'مراحل الطرح (نسب مئوية مفصولة بفواصل)',
    stagesHint: 'كل مرحلة أكبر من التي قبلها، والأخيرة 100.',
    bucket: 'هذا التثبيت يقع في الشريحة',
    inRollout: 'هذا التثبيت داخل المرحلة الأولى.',
    outOfRollout: 'هذا التثبيت ليس داخل المرحلة الأولى بعد.',
    planOk: 'الخطة صحيحة.',
    notesHeading: 'ملاحظات الإصدار',
    notesHint: 'الصق الملاحظات. يلزمها أقسام Added وFixed وNot done.',
    notesOk: 'الملاحظات تذكر ما أُضيف وما أُصلح وما لم يُنجز.',
    notesMissing: 'ناقص من الملاحظات',
    storeHeading: 'طلب المتجر',
    storeEvidence: 'الدليل (مسار أو رابط أو سطر من سجل)',
    storeReady: 'لكل بند مانع دليل. يمكن تقديم النسخة.',
    storeBlocked: 'متوقف: هذه البنود بلا دليل بعد',
    storeWarnings: 'بنود استشارية بلا دليل',
    blocking: 'مانع',
    advisory: 'استشاري',
    'capability.self-update': 'تحديث نفسها',
    'capability.crash-upload': 'رفع تقارير الأعطال',
    'capability.telemetry': 'إرسال القياسات',
    'capability.experiments': 'تشغيل التجارب',
    'capability.debug-menu': 'إظهار قائمة التصحيح',
    'capability.store-submission': 'التقديم إلى متجر',
  },
}
