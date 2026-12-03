/**
 * Message keys owned by lane 11b for taking a published channel down
 * (spec 10.109 WDN-001). Add this lane's keys here, in both locales, and
 * nowhere else.
 */
export const en: Record<string, string> = {
  'l11b.close.action': 'Close this share',
  'l11b.close.linkDies': 'The link stops working for new people.',
  'l11b.close.copiesStay':
    'Everyone already subscribed keeps their copy exactly as it is. Nothing is recalled.',
  'l11b.close.oneWay': 'This cannot be undone. Publishing again means a new share with a new link.',
  'l11b.close.confirm': 'Close the share',
  'l11b.close.count':
    '{count, plural, =0 {Nobody is subscribed right now.} one {1 person is subscribed.} other {# people are subscribed.}}',
  'l11b.close.countAsOf': 'Counted just now, not from a cache.',
  'l11b.close.closed': 'Closed',
  'l11b.close.mark': 'The publisher ended this share.',
  'l11b.close.deadTitle': 'This deck is no longer shared.',
  'l11b.close.deadBody':
    'The publisher closed it. If you were subscribed, your copy is still in your library.',
}

export const ar: Record<string, string> = {
  'l11b.close.action': 'إغلاق هذه المشاركة',
  'l11b.close.linkDies': 'يتوقف الرابط عن العمل للأشخاص الجدد.',
  'l11b.close.copiesStay': 'كل من مشترك بالفعل يحتفظ بنسخته كما هي. لا يُستعاد شيء.',
  'l11b.close.oneWay': 'لا يمكن التراجع عن هذا. النشر مجددًا يعني مشاركة جديدة برابط جديد.',
  'l11b.close.confirm': 'أغلق المشاركة',
  'l11b.close.count':
    '{count, plural, zero {لا أحد مشترك الآن.} one {شخص واحد مشترك.} two {شخصان مشتركان.} few {# أشخاص مشتركون.} many {# شخصًا مشتركًا.} other {# شخص مشترك.}}',
  'l11b.close.countAsOf': 'حُسب الآن، لا من ذاكرة مخبأة.',
  'l11b.close.closed': 'مغلقة',
  'l11b.close.mark': 'أنهى الناشر هذه المشاركة.',
  'l11b.close.deadTitle': 'لم تعد هذه المجموعة مشارَكة.',
  'l11b.close.deadBody': 'أغلقها الناشر. إن كنت مشتركًا فنسختك ما زالت في مكتبتك.',
}
