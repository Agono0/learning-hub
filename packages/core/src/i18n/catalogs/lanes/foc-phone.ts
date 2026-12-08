/**
 * Message keys owned by the phone layout of the focus screen (board #2065 F24, F25): the page
 * header, the draft panel's own words, the phone protocol checklist and the running panel's labels.
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'focPhone.page.title': 'Focus',
  'focPhone.page.titleMax': 'Locked session',
  'focPhone.draft.immersive': 'Immersive scene',
  'focPhone.draft.pacer': 'Breathing pacer',
  'focPhone.draft.taskPlaceholder': 'One task only (task-player mode): what will you finish?',
  'focPhone.summary.seconds': '{seconds} s',
  'focPhone.moved.line': 'This session moved to another device.',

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
  'focPhone.block.task': 'What you are working on (optional)',
  'focPhone.block.taskPlaceholder': 'e.g. Chapter 4 problem set',
  'focPhone.block.lengths': 'How long',
  'focPhone.block.minutes': '{n} min',
  'focPhone.block.start': 'Start {minutes} minutes',
  'focPhone.block.afterStart':
    'Tab switches are counted, and leaving early asks you why before it lets you go.',
  'focPhone.block.endsAt': 'Ends {time}',
  'focPhone.block.more': 'More tools',
  'focPhone.block.moreHint':
    'Scene, sound and session rules, then the device tools: flow readiness, limits, long sessions and the report.',
  'focPhone.tools.title': 'Breaks and tools',
  'focPhone.setup.scene': 'Scene',
  'focPhone.setup.sceneHint': 'What plays behind the block.',
  'focPhone.setup.sound': 'Sound',
  'focPhone.setup.soundHint': 'Background audio while you work.',
  'focPhone.setup.rules': 'Rules',
  'focPhone.setup.rulesHint': 'What the app does when you get interrupted.',
  'focPhone.page.tabStandard': 'Standard Focus',
  'focPhone.page.tabMax': 'Locked mode',
  'focPhone.page.hintStandard': 'One timed block. Once it starts, this page becomes the clock.',
  'focPhone.page.hintMax':
    'Only the sites and apps you allow stay open. Leaving early takes a 60-second wait, a written reason and your PIN.',
  'focPhone.max.heading': 'Locked until the timer ends',
  'focPhone.max.body':
    'Chrome opens only the sites you allow. Windows closes every other desktop app. Leaving early takes a minute, a reason and your PIN.',
  'focPhone.max.duration': 'How long',
  'focPhone.max.engage': 'Lock {minutes} minutes',
  'focPhone.max.engaged': 'Locked in',
  'focPhone.max.engagedBody': 'Locked for {minutes} minutes.',
  'focPhone.max.active': 'Session locked',
  'focPhone.history.emptyBody':
    'Your finished blocks will show up here, with how many times you switched tabs.',
  'focPhone.dialer.open.aria': 'Open the phone dialer',
}
