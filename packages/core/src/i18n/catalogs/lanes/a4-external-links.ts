/**
 * Message keys owned by lane A4 (spec 05 KNW-510 and KNW-511) for external link states. Add keys
 * here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'external.state.ok': 'Reachable',
  'external.state.redirect': 'Moved',
  'external.state.not-found': 'Not found',
  'external.state.error': 'Cannot be reached',
  'external.state.timeout': 'Took too long',
  'external.state.blocked': 'Blocked by the site',
  'external.checkedAt': 'Checked on',
}

export const ar: Record<string, string> = {
  'external.state.ok': 'يعمل',
  'external.state.redirect': 'منقول',
  'external.state.not-found': 'غير موجود',
  'external.state.error': 'لا يمكن الوصول إليه',
  'external.state.timeout': 'استغرق وقتًا طويلًا',
  'external.state.blocked': 'محظور من الموقع',
  'external.checkedAt': 'تم التحقق في',
}
