/**
 * Message keys owned by lane L4c for shared search result links (spec 09 COL-125).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'collab.search.link.page': 'Opened from a shared search result.',
  'collab.search.link.block': 'Opened at the matching block.',
  'collab.search.link.block-gone':
    'That part of the page was removed since the result was indexed. The page opens where it now ends.',
  'collab.search.link.gone': 'This result no longer exists.',
  'collab.search.link.gone.search': 'Search again',
  'collab.search.link.revoked': 'You no longer have access to "{title}".',
  'collab.search.link.revoked.request': 'Request access',
  'collab.search.link.revoked.requestSent': 'Request sent. An owner of the page decides.',
}

export const ar: Record<string, string> = {
  'collab.search.link.page': 'فُتحت من نتيجة بحث مُشاركة.',
  'collab.search.link.block': 'فُتحت عند المقطع المطابق.',
  'collab.search.link.block-gone':
    'أُزيل هذا الجزء من الصفحة بعد فهرسة النتيجة. تُفتح الصفحة عند آخر موضع باقٍ منها.',
  'collab.search.link.gone': 'لم تعد هذه النتيجة موجودة.',
  'collab.search.link.gone.search': 'ابحث مرة أخرى',
  'collab.search.link.revoked': 'لم يعد لديك وصول إلى «{title}».',
  'collab.search.link.revoked.request': 'اطلب الوصول',
  'collab.search.link.revoked.requestSent': 'أُرسل الطلب. يقرّر أحد مالكي الصفحة.',
}
