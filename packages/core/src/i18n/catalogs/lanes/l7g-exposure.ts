/**
 * Message keys owned by lane 7g for the ambient exposure ledger (spec 18.76 EXL-001 to EXL-003).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l7g.exposure.unsplit':
    'This text is in a script that is not split into words, so coverage is not shown',
  'l7g.exposure.tooShort': 'Coverage needs at least {n} words. This text has {have}.',
  'l7g.exposure.zoneWithPercent': '{zone} at {percent} percent known',
  'l7g.exposure.knownSeen': 'Met often enough to count as seen',
  'l7g.exposure.knownLearned': 'Learned as a card',
}

export const ar: Record<string, string> = {
  'l7g.exposure.unsplit': 'هذا النص بخط لا يُقسَّم إلى كلمات، لذلك لا تُعرض التغطية',
  'l7g.exposure.tooShort': 'تحتاج التغطية إلى {n} كلمة على الأقل. هذا النص فيه {have}.',
  'l7g.exposure.zoneWithPercent': '{zone} بنسبة {percent} بالمئة كلمات معروفة',
  'l7g.exposure.knownSeen': 'قُوبل بما يكفي ليُعدّ مألوفًا',
  'l7g.exposure.knownLearned': 'مُتعلَّم كبطاقة',
}
