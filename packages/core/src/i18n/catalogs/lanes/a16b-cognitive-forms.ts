/**
 * Message keys owned by spec 16.67 OBS-004..008 (defaults, distraction, forgiving input, help in
 * context, simple mode). Keys live here, in both locales, and nowhere else. They must stay unique
 * across the whole catalog (tests/i18n-lanes.test.ts); this lane uses the `cognitive.` prefix, and
 * `cognitive.steps.*` belongs to the OBS-001..003 lane file.
 */
export const en: Record<string, string> = {
  'cognitive.forgiving.undo': 'Undo',
  'cognitive.help.focusMode.line': 'Hides banners, toasts and badges while you work.',
  'cognitive.help.simpleMode.line': 'Shows the core features only; search still finds the rest.',
  'cognitive.help.notificationCap.line': 'Caps how many notifications reach you in a day.',
  'cognitive.help.undoWindow.line': 'How long a delete stays undoable before it is final.',
  'cognitive.simple.settingLabel': 'Simple mode',
  'cognitive.simple.settingDescription':
    'Hide advanced settings and controls. Search still finds them.',
}
