/**
 * Message keys owned by lane 16.71 for offline use across the app (OFS-001 to OFS-007).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'a16.offline.level.full': 'Works offline',
  'a16.offline.level.limited': 'Works offline with limits',
  'a16.offline.level.unavailable': 'Needs a connection',
  'a16.offline.reason.captureQueued':
    'Captures are kept on this device and sent when you are back online.',
  'a16.offline.reason.searchLocalOnly': 'Search covers what is already downloaded on this device.',
  'a16.offline.reason.aiNeedsNetwork': 'The assistant needs a connection to answer.',
  'a16.offline.reason.syncWaitsForNetwork':
    'Changes are kept here and sync when you are back online.',
  'a16.offline.reason.collabNeedsNetwork': 'Studying together needs a connection.',
  'a16.offline.reason.marketplaceNeedsNetwork': 'Browsing the marketplace needs a connection.',
  'a16.offline.index.ready': 'Search index ready, built {builtAt}',
  'a16.offline.index.building': 'Building the search index',
  'a16.offline.index.stale': 'Search index is out of date, built {builtAt}',
  'a16.offline.index.missing': 'No search index on this device yet',
  'a16.offline.downloads.total': '{count} items on this device',
  'a16.offline.downloads.wifiOnly': 'Waiting for Wi Fi, because downloads are set to Wi Fi only.',
  'a16.offline.downloads.open': 'Open',
  'a16.offline.downloads.again': 'Download again',
  'a16.offline.downloads.remove': 'Remove from this device',
  'a16.offline.stale.fresh':
    'Updated {units, plural, =0 {just now} one {# minute ago} other {# minutes ago}}',
  'a16.offline.stale.hours': 'Updated {units, plural, one {# hour ago} other {# hours ago}}',
  'a16.offline.stale.days': 'Updated {units, plural, one {# day ago} other {# days ago}}',
  'a16.offline.stale.weeks': 'Updated {units, plural, one {# week ago} other {# weeks ago}}',
  'a16.offline.stale.unknown': 'Update time unknown',
  'a16.offline.stale.zone': 'Times are shown in {zone}',
  'a16.offline.label.offline': 'Offline',
  'a16.offline.errors.readNeedsNetwork': 'This needs a connection. Nothing was changed.',
  'a16.offline.errors.willSend': 'Saved on this device. It will send when you are back online.',
  'a16.offline.errors.oneWaiting': '1 change waiting to send',
  'a16.offline.errors.manyWaiting': '{count} changes waiting to send',
  'a16.offline.reconnect.lowBattery': 'Syncing waits for a charger, to save the battery.',
  'a16.offline.reconnect.summary': '{sent} sent, {failed} failed',
  'a16.offline.reconnect.summaryConflicts':
    '{sent} sent, {failed} failed, {conflicts} needing your choice',
}

export const ar: Record<string, string> = {
  'a16.offline.level.full': 'يعمل دون اتصال',
  'a16.offline.level.limited': 'يعمل دون اتصال مع قيود',
  'a16.offline.level.unavailable': 'يحتاج اتصالًا',
  'a16.offline.reason.captureQueued': 'تُحفظ الالتقاطات على هذا الجهاز وتُرسل عند عودة الاتصال.',
  'a16.offline.reason.searchLocalOnly': 'البحث يشمل ما نُزّل على هذا الجهاز فقط.',
  'a16.offline.reason.aiNeedsNetwork': 'يحتاج المساعد اتصالًا ليجيب.',
  'a16.offline.reason.syncWaitsForNetwork': 'تُحفظ التغييرات هنا وتتزامن عند عودة الاتصال.',
  'a16.offline.reason.collabNeedsNetwork': 'الدراسة الجماعية تحتاج اتصالًا.',
  'a16.offline.reason.marketplaceNeedsNetwork': 'تصفح المتجر يحتاج اتصالًا.',
  'a16.offline.index.ready': 'فهرس البحث جاهز، بُني {builtAt}',
  'a16.offline.index.building': 'جارٍ بناء فهرس البحث',
  'a16.offline.index.stale': 'فهرس البحث قديم، بُني {builtAt}',
  'a16.offline.index.missing': 'لا يوجد فهرس بحث على هذا الجهاز بعد',
  'a16.offline.downloads.total': '{count} عنصرًا على هذا الجهاز',
  'a16.offline.downloads.wifiOnly': 'بانتظار واي فاي، لأن التنزيلات مضبوطة على واي فاي فقط.',
  'a16.offline.downloads.open': 'فتح',
  'a16.offline.downloads.again': 'تنزيل مرة أخرى',
  'a16.offline.downloads.remove': 'إزالة من هذا الجهاز',
  'a16.offline.stale.fresh':
    'حُدّث {units, plural, zero {الآن} one {قبل دقيقة} two {قبل دقيقتين} few {قبل # دقائق} many {قبل # دقيقة} other {قبل # دقيقة}}',
  'a16.offline.stale.hours':
    'حُدّث {units, plural, zero {قبل # ساعة} one {قبل ساعة} two {قبل ساعتين} few {قبل # ساعات} many {قبل # ساعة} other {قبل # ساعة}}',
  'a16.offline.stale.days':
    'حُدّث {units, plural, zero {قبل # يوم} one {قبل يوم} two {قبل يومين} few {قبل # أيام} many {قبل # يوم} other {قبل # يوم}}',
  'a16.offline.stale.weeks':
    'حُدّث {units, plural, zero {قبل # أسبوع} one {قبل أسبوع} two {قبل أسبوعين} few {قبل # أسابيع} many {قبل # أسبوع} other {قبل # أسبوع}}',
  'a16.offline.stale.unknown': 'وقت التحديث غير معروف',
  'a16.offline.stale.zone': 'تُعرض الأوقات بتوقيت {zone}',
  'a16.offline.label.offline': 'دون اتصال',
  'a16.offline.errors.readNeedsNetwork': 'هذا يحتاج اتصالًا. لم يتغيّر شيء.',
  'a16.offline.errors.willSend': 'حُفظ على هذا الجهاز. سيُرسل عند عودة الاتصال.',
  'a16.offline.errors.oneWaiting': 'تغيير واحد بانتظار الإرسال',
  'a16.offline.errors.manyWaiting': '{count} تغييرات بانتظار الإرسال',
  'a16.offline.reconnect.lowBattery': 'تنتظر المزامنة الشاحن، حفاظًا على البطارية.',
  'a16.offline.reconnect.summary': 'أُرسل {sent}، وفشل {failed}',
  'a16.offline.reconnect.summaryConflicts':
    'أُرسل {sent}، وفشل {failed}، و{conflicts} تحتاج اختيارك',
}
