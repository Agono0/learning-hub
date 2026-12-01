/**
 * Message keys owned by lane 11b for a card's content history (spec 10.106 CVH-001, CVH-002).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l11b.versions.toggle': 'History',
  'l11b.versions.cap': 'The last {cap} versions are kept. Older ones drop off.',
  'l11b.versions.none': 'No earlier versions yet. This card has not been edited.',
  'l11b.versions.meta': '{source} · {format} · {when}',
  'l11b.versions.restore': 'Restore',
  'l11b.versions.restoreNote':
    'Restoring changes the words only. Your schedule, stability and due date stay exactly as they are.',
  'l11b.versions.err': 'The restore did not run. The card is unchanged.',
  'l11b.versions.source.edit': 'edited',
  'l11b.versions.source.bulk': 'find and replace',
  'l11b.versions.source.restore': 'restored',
  'l11b.versions.source.channel': 'from the publisher',
}

export const ar: Record<string, string> = {
  'l11b.versions.toggle': 'السجل',
  'l11b.versions.cap': 'يُحفظ آخر {cap} إصدارًا. الأقدم يسقط.',
  'l11b.versions.none': 'لا إصدارات سابقة بعد. لم تُحرَّر هذه البطاقة.',
  'l11b.versions.meta': '{source} · {format} · {when}',
  'l11b.versions.restore': 'استعادة',
  'l11b.versions.restoreNote':
    'الاستعادة تغيّر الكلمات فقط. جدولتك وثباتك وتاريخ استحقاقك تبقى كما هي تمامًا.',
  'l11b.versions.err': 'لم تُنفَّذ الاستعادة. البطاقة كما هي.',
  'l11b.versions.source.edit': 'تحرير',
  'l11b.versions.source.bulk': 'بحث واستبدال',
  'l11b.versions.source.restore': 'استعادة',
  'l11b.versions.source.channel': 'من الناشر',
}
