/**
 * Message keys owned by L4c realtime collaboration: page presence, live cursors and comments
 * (spec 09-collaboration). Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'collab.presence.title': 'People on this page',
  'collab.presence.stack-label': '{count} people on this page',
  'collab.presence.only-you': 'Only you are here.',
  'collab.presence.you': 'You',
  'collab.presence.more': '+{count}',
  'collab.presence.devices': '{count} devices',
  'collab.presence.tabs': '{count} tabs',
  'collab.presence.state.active': 'Active',
  'collab.presence.state.idle': 'Idle',
  'collab.presence.state.away': 'Away',
  'collab.presence.state.viewing': 'Viewing',
  'collab.presence.state.editing': 'Editing',
  'collab.presence.state.offline': 'Offline',
  'collab.presence.hide': 'Do not show me to others on this page',
  'collab.presence.failed': 'Presence is unavailable right now. Your edits are not affected.',
  'collab.presence.loading': 'Checking who is here',
}

export const ar: Record<string, string> = {
  'collab.presence.title': 'الموجودون في هذه الصفحة',
  'collab.presence.stack-label': '{count} أشخاص في هذه الصفحة',
  'collab.presence.only-you': 'أنت وحدك هنا.',
  'collab.presence.you': 'أنت',
  'collab.presence.more': '+{count}',
  'collab.presence.devices': '{count} أجهزة',
  'collab.presence.tabs': '{count} علامات تبويب',
  'collab.presence.state.active': 'نشط',
  'collab.presence.state.idle': 'خامل',
  'collab.presence.state.away': 'بعيد',
  'collab.presence.state.viewing': 'يتصفح',
  'collab.presence.state.editing': 'يحرر',
  'collab.presence.state.offline': 'غير متصل',
  'collab.presence.hide': 'لا تُظهرني للآخرين في هذه الصفحة',
  'collab.presence.failed': 'الحضور غير متاح الآن. تعديلاتك لا تتأثر.',
  'collab.presence.loading': 'جار التحقق من الموجودين',
}
