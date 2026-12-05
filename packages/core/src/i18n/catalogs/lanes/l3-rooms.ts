/**
 * Message keys with the prefix rooms, split out of l3-designer-settings so a surface
 * that paints one of these families does not carry the other eleven. Keys are unchanged and keep
 * their original text; the split is proven by packages/core/tests/i18n-lane-split.test.ts, which
 * asserts that the union of the split lanes is exactly the old key set, with no key in two lanes.
 */
export const en: Record<string, string> = {
  'rooms.timer.label': 'Shared timer for {room}',
  'rooms.timer.none': 'No block running',
  'rooms.timer.personal': 'Your own timer',
  'rooms.timer.paused': 'Paused',
  'rooms.timer.leave': 'Leave shared timer',
  'rooms.timer.rejoin': 'Follow the room',
  'rooms.timer.action.start': 'Start focus block',
  'rooms.timer.action.startBreak': 'Start break',
  'rooms.timer.action.pause': 'Pause shared timer',
  'rooms.timer.action.resume': 'Resume shared timer',
  'rooms.timer.phase.focus': 'Focus sprint',
  'rooms.timer.phase.break': 'Break time',
  'rooms.timer.hostOnly': 'Only the host can start, pause or resume the room timer.',
  'rooms.timer.refused.notAllowed': 'Only the host can control the room timer.',
  'rooms.timer.refused.notRunning': 'That block has already ended.',
  'rooms.timer.refused.notPaused': 'The block is not paused.',
  'rooms.timer.refused.badDuration': 'That block length is not allowed.',
  'rooms.create.title': 'Create study room',
  'rooms.create.description':
    'Host a synchronized pomodoro room with live presence and focused room chat.',
  'rooms.field.title': 'Room title',
  'rooms.field.titlePlaceholder': 'e.g. Focus sprint',
  'rooms.field.workInterval': 'Work interval',
  'rooms.field.code': 'Room code',
  'rooms.field.codePlaceholder': 'e.g. 7K4W9M',
  'rooms.option.minutes': '{count} minutes',
  'rooms.option.minutesStandard': '{count} minutes (standard pomodoro)',
  'rooms.option.minutesDeep': '{count} minutes (deep work)',
  'rooms.option.minutesIntensive': '{count} minutes (intensive)',
  'rooms.create.action': 'Create room',
  'rooms.join.title': 'Join existing room',
  'rooms.join.description': 'Enter the 6-character room code from your study buddy or group.',
  'rooms.join.action': 'Join room',
  'rooms.code.label': 'Room code',
  'rooms.code.copy': 'Copy room code',
  'rooms.leave': 'Leave room',
  'rooms.participants': 'Active participants ({count})',
  'rooms.participants.cards': '{count} cards',
  'rooms.chat.title': 'Room chat and motivations',
  'rooms.guild.totalXp': '{xp} Total XP',
  'rooms.guild.memberXp': '{xp} XP',
  'rooms.guild.viewRoster': 'View Roster \u2192',
  'rooms.chat.empty': 'No messages yet. Say hello or share what you are studying.',
  'rooms.chat.placeholder': 'Send a supportive message or check-in...',
  'rooms.chat.send': 'Send message',
  'rooms.refused.registerRequired':
    'This device is not registered with the online server yet. Register it in Identity, then join again.',
  'rooms.refused.serverSetup': 'The online server is not set up for verified joins yet.',
  'rooms.refused.alreadyJoined': 'You are already in this room on another connection.',
  'rooms.refused.full': 'This room is full.',
  'rooms.refused.notFound': 'That room has closed. Ask your study buddy for the current code.',
  'rooms.refused.serverUnreachable':
    'The study room server is unreachable right now. Try again in a moment.',
  'rooms.refused.generic': 'The server could not verify this join. Try again.',
  'rooms.error.notFound':
    'That room has closed or the code is wrong. Check the code and try again.',
  'rooms.error.serverUnreachable':
    'The study room server is unreachable right now. Check your connection and try again.',
  'rooms.error.generic': 'The room could not be opened. Try again.',
  'rooms.join.checking': 'Checking the room...',
  'rooms.create.creating': 'Creating the room...',
}
