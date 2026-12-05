/**
 * Message keys with the prefix updates, split out of l3-designer-settings so a surface
 * that paints one of these families does not carry the other eleven. Keys are unchanged and keep
 * their original text; the split is proven by packages/core/tests/i18n-lane-split.test.ts, which
 * asserts that the union of the split lanes is exactly the old key set, with no key in two lanes.
 */
export const ar: Record<string, string> = {
  'updates.changelog.title': 'ما الجديد في هذه القناة',
  'updates.changelog.loading': 'جارٍ تحميل سجل التغييرات',
  'updates.changelog.none': 'لا يوجد سجل تغييرات منشور لهذه القناة الآن. عد بعد الإصدار القادم.',
  'updates.changelog.current': 'الحالي: {version}',
  'updates.changelog.published': 'الحالي: {version} · نُشر {date}',
  'updates.changelog.noNotes': 'لا ملاحظات لهذه النسخة.',
  'updates.flavor.nightly': 'ليلية',
  'updates.flavor.beta': 'تجريبية',
  'updates.flavor.stable': 'مستقرة',
  'updates.flavor.play': 'المتجر',
  'updates.flavor.dev': 'تطوير',
  'updates.title': 'التحديثات',
  'updates.intro': 'اختر قناة الإصدارات التي يتبعها تطبيقك. تُحفظ على هذا الجهاز فقط.',
  'updates.version': 'الإصدار {version}',
  'updates.lastCheck': 'آخر فحص {when}',
  'updates.store.title': 'نسخة من متجر التطبيقات',
  'updates.store.body':
    'ثُبّتت هذه النسخة من متجر تطبيقات، لذا تصل التحديثات عبر المتجر والإعدادات أدناه للقراءة فقط.',
  'updates.channel.label': 'قناة الإصدارات',
  'updates.channel.hint': 'القناة الليلية تتبع أحدث النسخ، أما المستقرة فتتغير نادرًا.',
  'updates.channel.nightly': 'ليلية',
  'updates.channel.beta': 'تجريبية',
  'updates.channel.stable': 'مستقرة',
  'updates.interval.label': 'فترة الفحص',
  'updates.interval.hint': 'كم مرة يبحث التطبيق عن نسخة أحدث.',
  'updates.interval.1': 'كل ساعة',
  'updates.interval.6': 'كل 6 ساعات',
  'updates.interval.12': 'كل 12 ساعة',
  'updates.interval.24': 'يوميًا',
  'updates.interval.72': 'كل 3 أيام',
  'updates.interval.168': 'أسبوعيًا',
  'updates.wifi.label': 'نزّل عبر الواي فاي فقط',
  'updates.wifi.description': 'انتظر شبكة غير محدودة الاستهلاك قبل تنزيل التحديثات.',
  'updates.background.label': 'نزّل التحديثات في الخلفية',
  'updates.background.description':
    'فقط عبر الواي فاي أو شبكة غير محدودة الاستهلاك. تُنزَّل التحديثات وتُفحص مسبقًا لتكون جاهزة. لا يُثبَّت شيء دون موافقتك.',
  'updates.checkNow': 'افحص الآن',
  'updates.saved': 'حُفظ على هذا الجهاز',
  'updates.status.checking': 'جارٍ فحص التحديثات…',
  'updates.status.upToDate': 'أنت على أحدث نسخة في هذه القناة.',
  'updates.status.available': 'النسخة {version} متاحة. أعد التشغيل بعد التنزيل لتطبيقها.',
  'updates.status.unavailable': 'تعذّر الوصول إلى مؤشر القناة الآن.',
  'updates.status.idle':
    'تعمل الفحوصات التلقائية أيضًا عند بدء التطبيق وفق الفترة وسياسة الواي فاي أعلاه.',
}
