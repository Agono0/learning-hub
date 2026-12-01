/**
 * Message keys owned by lane A3 (spec 04, pages and workspace). Add this lane's keys here, in both
 * locales, and nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'pagesWs.crumbs.label': 'Page path',
  'pagesWs.crumbs.untitled': 'Untitled',
  'pagesWs.crumbs.overflow': 'Show {count} hidden levels',
  'pagesWs.crumbs.overflowMenu': 'Hidden levels',
  'pagesWs.crumbs.trashed': '{title} (in trash)',
  'pagesWs.crumbs.locked': 'A page you cannot open',
  'pagesWs.crumbs.gap': 'A page in this path is missing',
  'pagesWs.crumbs.shared': 'Shared with you',
  'pagesWs.crumbs.current': '{title} (current page)',
}
export const ar: Record<string, string> = {
  'pagesWs.crumbs.label': 'مسار الصفحة',
  'pagesWs.crumbs.untitled': 'بلا عنوان',
  'pagesWs.crumbs.overflow': 'عرض {count} مستويات مخفية',
  'pagesWs.crumbs.overflowMenu': 'المستويات المخفية',
  'pagesWs.crumbs.trashed': '{title} (في المحذوفات)',
  'pagesWs.crumbs.locked': 'صفحة لا يمكنك فتحها',
  'pagesWs.crumbs.gap': 'صفحة في هذا المسار غير موجودة',
  'pagesWs.crumbs.shared': 'تمت مشاركتها معك',
  'pagesWs.crumbs.current': '{title} (الصفحة الحالية)',
}
