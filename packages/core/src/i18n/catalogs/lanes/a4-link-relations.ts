/**
 * Message keys owned by lane A4 (spec 05 linking and knowledge graph) for the typed relation words:
 * the type as the writing side says it, the inverse as the reading side says it, and the relation
 * states the panel shows. The resurface and preview keys live in a4-knowledge-links.ts; this file is
 * separate so the two slices never edit the same path. Add keys here, in both locales, and nowhere
 * else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 *
 * A relation reads as its own word from the side that wrote it and as the inverse from the other
 * side (KNW-182 rules 1 and 6), so both directions are here and the panel picks one.
 */
export const en: Record<string, string> = {
  'link.type.related': 'related',
  'link.type.supports': 'supports',
  'link.type.contradicts': 'contradicts',
  'link.type.refines': 'refines',
  'link.type.parent-of': 'parent of',
  'link.type.prereq': 'requires before it',
  'link.inverse.related': 'related',
  'link.inverse.supports': 'supported by',
  'link.inverse.contradicts': 'contradicted by',
  'link.inverse.refines': 'refined by',
  'link.inverse.parent-of': 'child of',
  'link.inverse.prereq': 'requires before',
  'link.relation.mutual': 'Mutual',
  'link.relation.contradiction': 'These two notes disagree',
  'link.relation.cycle': 'This prerequisite loops',
}

export const ar: Record<string, string> = {
  'link.type.related': 'مرتبط بـ',
  'link.type.supports': 'يدعم',
  'link.type.contradicts': 'يناقض',
  'link.type.refines': 'يُحسّن',
  'link.type.parent-of': 'أصل لـ',
  'link.type.prereq': 'يُشترط قبله',
  'link.inverse.related': 'مرتبط بـ',
  'link.inverse.supports': 'مدعوم من',
  'link.inverse.contradicts': 'مناقض من',
  'link.inverse.refines': 'محسَّن بواسطة',
  'link.inverse.parent-of': 'فرع من',
  'link.inverse.prereq': 'يُشترط بعده',
  'link.relation.mutual': 'متبادل',
  'link.relation.contradiction': 'هاتان الملاحظتان متعارضتان',
  'link.relation.cycle': 'هذا الشرط المسبق دائري',
}
