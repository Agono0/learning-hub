/**
 * Message keys owned by the phone layout of the focus screen (board #2065 F24, F25): the page
 * header, the draft panel's own words, the phone protocol checklist and the running panel's labels.
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'focPhone.page.title': 'Focus Studio',
  'focPhone.page.subtitle':
    'Protected deep work, honest leak tracking, and precommitment Ulysses contracts.',
  'focPhone.draft.immersive': 'Immersive scene',
  'focPhone.draft.pacer': 'Breathing pacer',
  'focPhone.draft.taskPlaceholder': 'One task only (task-player mode): what will you finish?',
  'focPhone.summary.seconds': '{seconds} s',

  'focPhone.protocol.title': 'Pre-session phone protocol',
  'focPhone.protocol.phone_away': 'Phone in another room (not just face-down)',
  'focPhone.protocol.notifications_off': 'Notifications off on every visible device',
  'focPhone.protocol.grayscale': 'Screen grayscale to kill the color pull',
  'focPhone.protocol.water': 'Water within reach: hydration breaks stay seated',
  'focPhone.protocol.one_task': 'One task on the desk; everything else closed',

  'focPhone.running.tabSwitches': 'tab switches:',
  'focPhone.running.tabSwitchesNote': '(honest count via Page Visibility)',
  'focPhone.running.endEarly': 'End early → friction gate',
  'focPhone.running.logRelapse': 'Log relapse → friction gate',
  'focPhone.running.forest3d': '3D Forest',
  'focPhone.running.calm2d': '2D Calm',
  'focPhone.running.sanctuary': '3D Sanctuary →',
  // Direction 1, "One block" (docs/renders/focus-directions.md).
  'focPhone.block.title': 'Focus',
  'focPhone.block.subtitle':
    'One block at a time: write what you are working on, pick a length, and this page becomes the clock.',
  'focPhone.block.task': 'What you are working on',
  'focPhone.block.taskPlaceholder': 'e.g. Chapter 4 problem set',
  'focPhone.block.lengths': 'How long',
  'focPhone.block.minutes': '{n} min',
  'focPhone.block.start': 'Start {minutes} minutes',
  'focPhone.block.afterStart':
    'Then this page becomes the clock and tab switches are counted. Leaving early asks you why before it lets you go.',
  'focPhone.block.more': 'Everything else on this page',
  'focPhone.page.tabStandard': 'Standard Focus',
  'focPhone.page.tabMax': 'Max Focus Mode',
  'focPhone.page.hintStandard':
    'Standard: one timed block. Once it starts, this page becomes the clock.',
  'focPhone.page.hintMax':
    'Max: a fixed time where only the sites and apps you allow stay open. Leaving early takes a 60-second wait, a written reason and your PIN.',
  'focPhone.history.title': 'Session history',
  'focPhone.history.errorTitle': "Couldn't load session history",
  'focPhone.history.emptyTitle': 'No sessions yet',
  'focPhone.history.emptyBody':
    'Your finished blocks will show up here, with how many times you switched tabs.',
}
