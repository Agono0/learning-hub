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
  'focPhone.move.continue': 'Continue on another device',
  'focPhone.move.pending': 'A session is already waiting for your other device.',
  'focPhone.move.failed': 'That did not go through.',
  'focPhone.move.gone': 'That session is no longer waiting.',
  'focPhone.move.waitingTitle': 'A session is waiting on your other device',
  'focPhone.move.waitingHint':
    'It carries the time you have done, the subject and the break rhythm. The scene and the sound stay on the other device.',
  'focPhone.move.resume': 'Continue here',
  'focPhone.move.notNow': 'Not now',
  'focPhone.move.breaks': 'Breaks on this device are used for the rest of this session.',

  'focPhone.protocol.title': 'Pre-session phone protocol',
  'focPhone.protocol.phone_away': 'Phone in another room (not just face-down)',
  'focPhone.protocol.notifications_off': 'Notifications off on every visible device',
  'focPhone.protocol.grayscale': 'Screen grayscale to kill the color pull',
  'focPhone.protocol.water': 'Water within reach: hydration breaks stay seated',
  'focPhone.protocol.one_task': 'One task on the desk; everything else closed',

  'focPhone.running.tabSwitches': 'Tab switches:',
  'focPhone.running.endEarly': 'End early',
  'focPhone.running.logRelapse': 'Log a slip',
  'focPhone.running.gateNote': 'Either one asks you a question first.',
  'focPhone.running.forest3d': '3D Forest',
  'focPhone.running.calm2d': '2D Calm',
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
  'focPhone.pair.title': 'Study with someone',
  'focPhone.pair.hint':
    'One other person and one start moment. The only thing that crosses is whether you are running, whether you ended, and when you planned to stop.',
  'focPhone.pair.pick': 'Choose someone from your workspace',
  'focPhone.pair.invite': 'Invite',
  'focPhone.pair.confirm': 'Start together',
  'focPhone.pair.invitedBy': 'Invited by {name}',
  'focPhone.pair.scope':
    'Only whether you are running, whether you ended, and when you planned to stop cross between you. No shared goal, no streak, no history of the other person.',
  'focPhone.pair.sharedNoPick':
    'This is a shared device, so names stay hidden. Invite someone from your own device.',
  'focPhone.pair.confirmedWaiting': 'Confirmed. Waiting for the other person',
  'focPhone.pair.running': 'You are both in it',
  'focPhone.pair.ended': 'The pairing ended.',
  'focPhone.pair.end': 'End for both',
  'focPhone.pair.empty': 'Nobody else is in this workspace yet.',
  'focPhone.pair.failed': 'That did not go through.',
}
