/**
 * Message keys owned by lane A16 for the private vault with no service (spec 27.44 and its
 * neighbours). Add this lane's keys here, in both locales, and nowhere else. Keys must be
 * unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'privatevault.offline.state': 'You are offline. Last synced {when}.',
  'privatevault.offline.dayLong': 'This device has not synced in a day. Last synced {when}.',
  'privatevault.offline.mayHaveChanged': 'This may have changed since {when}.',
  'privatevault.offline.rotationPending': 'This item is waiting on a key rotation.',
  'privatevault.offline.needsConnection': 'Connect to open this item.',
  'privatevault.offline.deviceStatusUnknown':
    'This device is unknown to the vault until it reconnects.',
  'privatevault.queue.unsent': 'Not sent yet.',
  'privatevault.error.network': 'No connection. Your changes are safe on this device.',
  'privatevault.error.service': 'The service is not responding. Try again in a moment.',
  'privatevault.error.refused': 'The service refused this request. Contact support.',
  'privatevault.status.serviceTrouble': 'Some vault features may be slow right now.',
  'privatevault.resume.done': 'Back online. Everything is synced.',
  'privatevault.ceremony.incomplete': 'Setting up your vault was interrupted. Try again.',
}

export const ar: Record<string, string> = {
  'privatevault.offline.state': 'أنت غير متصل. آخر مزامنة {when}.',
  'privatevault.offline.dayLong': 'لم تتم مزامنة هذا الجهاز منذ يوم. آخر مزامنة {when}.',
  'privatevault.offline.mayHaveChanged': 'قد يكون هذا قد تغيّر منذ {when}.',
  'privatevault.offline.rotationPending': 'هذا العنصر بانتظار تدوير المفتاح.',
  'privatevault.offline.needsConnection': 'اتصل بالشبكة لفتح هذا العنصر.',
  'privatevault.offline.deviceStatusUnknown': 'هذا الجهاز غير معروف للخزانة حتى يعيد الاتصال.',
  'privatevault.queue.unsent': 'لم يُرسل بعد.',
  'privatevault.error.network': 'لا يوجد اتصال. تعديلاتك محفوظة على هذا الجهاز.',
  'privatevault.error.service': 'الخدمة لا تستجيب. حاول مرة أخرى بعد قليل.',
  'privatevault.error.refused': 'رفضت الخدمة هذا الطلب. تواصل مع الدعم.',
  'privatevault.status.serviceTrouble': 'قد تكون بعض ميزات الخزانة بطيئة الآن.',
  'privatevault.resume.done': 'عاد الاتصال. تمت مزامنة كل شيء.',
  'privatevault.ceremony.incomplete': 'توقف إعداد خزنتك. حاول مرة أخرى.',
}
