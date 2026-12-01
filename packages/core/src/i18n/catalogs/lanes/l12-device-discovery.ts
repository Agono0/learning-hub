/**
 * Message keys owned by the device discovery and pairing lane (spec 26). Add this lane's keys here, in both
 * locales, and nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'devices.title': 'Paired devices',
  'devices.subtitle':
    'Other installs you trusted for sync. A paired device can sync with this one. It has no owner access.',
  'devices.list.title': 'Devices on this account',
  'devices.empty.title': 'No paired devices yet',
  'devices.empty.body':
    'When you pair another install, it shows here with the key you confirmed. Pairing needs both devices open and a short code.',
  'devices.error.title': 'Could not load paired devices',
  'devices.error.body': 'Check this device and try again. Nothing was changed.',
  'devices.row.platform': 'Platform',
  'devices.row.version': 'App version',
  'devices.row.pairedAt': 'Paired',
  'devices.row.lastSeen': 'Last seen',
  'devices.row.neverSeen': 'Not seen yet',
  'devices.row.fingerprint': 'Key fingerprint',
  'devices.revoke': 'Remove device',
  'devices.revoke.confirm': 'Remove this device? It stops syncing until you pair it again.',
  'devices.revoke.failed': 'Could not remove the device.',
  'devices.platform.web': 'Web',
  'devices.platform.windows': 'Windows',
  'devices.platform.android': 'Android',
  'devices.platform.macos': 'macOS',
  'devices.platform.linux': 'Linux',
  'devices.platform.ios': 'iOS',
  'devices.trust.note':
    'Pairing trusts a device for sync only. It never signs anyone in or grants admin rights.',
}

export const ar: Record<string, string> = {
  'devices.title': 'الأجهزة المقترنة',
  'devices.subtitle':
    'نسخ أخرى وثقت بها للمزامنة. الجهاز المقترن يستطيع المزامنة مع هذا الجهاز، لكن ليس له صلاحيات المالك.',
  'devices.list.title': 'الأجهزة على هذا الحساب',
  'devices.empty.title': 'لا توجد أجهزة مقترنة بعد',
  'devices.empty.body':
    'عند اقتران نسخة أخرى تظهر هنا مع المفتاح الذي أكدته. الاقتران يحتاج فتح الجهازين ورمزاً قصيراً.',
  'devices.error.title': 'تعذر تحميل الأجهزة المقترنة',
  'devices.error.body': 'تحقق من هذا الجهاز وحاول مرة أخرى. لم يتغير شيء.',
  'devices.row.platform': 'المنصة',
  'devices.row.version': 'إصدار التطبيق',
  'devices.row.pairedAt': 'تاريخ الاقتران',
  'devices.row.lastSeen': 'آخر ظهور',
  'devices.row.neverSeen': 'لم يظهر بعد',
  'devices.row.fingerprint': 'بصمة المفتاح',
  'devices.revoke': 'إزالة الجهاز',
  'devices.revoke.confirm': 'إزالة هذا الجهاز؟ سيتوقف عن المزامنة حتى تقترن به من جديد.',
  'devices.revoke.failed': 'تعذرت إزالة الجهاز.',
  'devices.platform.web': 'الويب',
  'devices.platform.windows': 'ويندوز',
  'devices.platform.android': 'أندرويد',
  'devices.platform.macos': 'macOS',
  'devices.platform.linux': 'لينكس',
  'devices.platform.ios': 'iOS',
  'devices.trust.note':
    'الاقتران يوثق الجهاز للمزامنة فقط. لا يسجل دخول أحد ولا يمنح صلاحيات الإدارة.',
}
