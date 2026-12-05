/**
 * Message keys for the home-screen widget surface (settings page + widget copy).
 *
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the
 * whole catalog (tests/i18n-lanes.test.ts). The widget's own on-screen strings are Android
 * resources (`gen/android/.../res/values/strings.xml` and `values-ar`), because a `RemoteViews`
 * renderer runs outside the webview and never sees this catalog.
 */
export const en: Record<string, string> = {
  'shell.nav.settings-widgets': 'Home screen widgets',
  'shell.navShort.settings-widgets': 'Widgets',

  'widgets.title': 'Home screen widgets',
  'widgets.description':
    'Put today on your home screen: what is due, your streak, and what to do next. You choose what a widget shows and how it looks on this page.',

  'widgets.content.title': 'What the widget shows',
  'widgets.content.hint': 'Choose up to {max}. Rows appear in the order below.',
  'widgets.content.due': 'Reviews due',
  'widgets.content.dueHint': 'Cards due now, and how many you have reviewed today.',
  'widgets.content.streak': 'Streak and XP',
  'widgets.content.streakHint': 'Your current streak and the XP you earned today.',
  'widgets.content.next': 'Next up',
  'widgets.content.nextHint': 'The first thing on today’s agenda.',
  'widgets.content.focus': 'Focus today',
  'widgets.content.focusHint': 'Minutes of focus you have completed today.',
  'widgets.content.limit': 'A widget shows {max} rows at most. Turn one off to turn another on.',

  'widgets.look.title': 'How it looks',
  'widgets.look.accent': 'Accent',
  'widgets.look.accent.indigo': 'Indigo',
  'widgets.look.accent.violet': 'Violet',
  'widgets.look.accent.emerald': 'Emerald',
  'widgets.look.accent.amber': 'Amber',
  'widgets.look.accent.rose': 'Rose',
  'widgets.look.theme': 'Theme',
  'widgets.look.theme.system': 'Match system',
  'widgets.look.theme.dark': 'Dark',
  'widgets.look.theme.light': 'Light',
  'widgets.look.density': 'Density',
  'widgets.look.density.compact': 'Compact',
  'widgets.look.density.comfortable': 'Comfortable',
  'widgets.look.refresh': 'Refresh',
  'widgets.look.refresh.every': 'Every {minutes} min',

  'widgets.preview.title': 'Preview',
  'widgets.preview.due': 'Due now',
  'widgets.preview.reviewed': '{done} of {target} reviewed today',
  'widgets.preview.streak': '{days}-day streak',
  'widgets.preview.xp': '{xp} XP today',
  'widgets.preview.next': 'Next up',
  'widgets.preview.focus': 'Focus today',
  'widgets.preview.minutes': '{minutes} min',
  'widgets.preview.unavailable': 'Could not load',
  'widgets.preview.notSynced': 'Open Learning HUB to sync',
  'widgets.preview.empty':
    'Nothing selected yet. The widget will say so in words instead of showing an empty card.',

  'widgets.action.save': 'Save',
  'widgets.action.saved': 'Saved. Your widgets updated.',
  'widgets.action.saveFailed': 'Could not save. The widget kept its previous settings.',
  'widgets.action.add': 'Add to home screen',
  'widgets.action.addRequested':
    'Check your home screen: the launcher is asking where to place the widget.',
  'widgets.action.addUnavailable':
    'This launcher does not let an app place a widget. Add it from the home screen instead.',
  'widgets.action.addFailed':
    'Could not ask the launcher. Add the widget from the home screen instead.',

  'widgets.status.placed': '{count} on this home screen',
  'widgets.status.placedNone': 'Not on the home screen yet',
  'widgets.status.lastSynced': 'Last synced {when}',
  'widgets.status.neverSynced': 'Never synced',

  'widgets.unsupported.title': 'Home screen widgets need the Android app',
  'widgets.unsupported.windows':
    'The Learning HUB widget is not available on Windows yet, so this computer cannot show one. Nothing on this page adds a widget to this device.',
  'widgets.unsupported.ios':
    'The iPhone widget is not in this version yet, so it cannot be added to an iPhone home screen. Nothing on this page adds a widget to your phone.',
  'widgets.unsupported.web':
    'Home screen widgets only work in the Learning HUB Android app. This browser cannot place one.',
  'widgets.unsupported.next':
    'Open Learning HUB on an Android phone to set up a widget and add it to the home screen.',
  'widgets.unsupported.works': 'Works today: the Learning HUB Android app.',

  'widgets.steps.title': 'How to add a widget',
  'widgets.steps.one': 'Save the settings above.',
  'widgets.steps.two':
    'Tap Add to home screen, or long-press an empty spot on the home screen and choose Widgets.',
  'widgets.steps.three': 'Find Learning HUB and drag the widget where you want it.',
  'widgets.steps.four': 'Resize it to show more rows. It follows what you chose here.',

  'widgets.limits.title': 'What it shows, and what it will not do',
  'widgets.limits.data':
    'A widget shows the numbers from the last time the app synced, then refreshes on its own schedule. It never invents a number: if a section could not load, that row shows a dash instead of a zero.',
  'widgets.limits.tap': 'Tapping a widget opens Learning HUB on Today.',
}
