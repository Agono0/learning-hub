/**
 * Message keys owned by unit C4's focus scene (spec 08 file 30, AMB-3000 to AMB-3006,
 * and file 17, AMB-1702 and AMB-1704). Add this lane's keys here, in both locales,
 * and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'c4.scene.selectedLandmark': 'Selected landmark',
  'c4.scene.landmarks': 'Study landmarks',
  'c4.scene.title': 'Focus scene',
  'c4.scene.subtitle':
    'The clock, the dimming and the time of day, as they appear while a session runs.',
  'c4.scene.clock.label': 'Clock on the scene',
  'c4.scene.clock.off': 'Off',
  'c4.scene.analogue': 'Analogue',
  'c4.scene.digital24': '24-hour',
  'c4.scene.digital12': '12-hour',
  'c4.scene.clock.none': 'No clock: this device gave no time to show.',
  'c4.scene.clock.contrastLow':
    'The clock is below the {ratio} to 1 contrast it must hold over the scene.',
  'c4.scene.clock.notTimer': 'This is the time of day. The session clock stays in the timer above.',
  'c4.scene.dim.label': 'Scene dimming',
  'c4.scene.dim.off': 'Off',
  'c4.scene.dim.gentle': 'Gentle',
  'c4.scene.dim.moderate': 'Moderate',
  'c4.scene.dim.brightness': 'Brightness {percent}',
  'c4.scene.dim.pin': 'Hold the brightness for this session',
  'c4.scene.dim.restored': 'Brightness restored for {seconds} seconds after the last touch.',
  'c4.scene.dim.floor':
    'It never goes below {floor} of where it started, so the text stays readable.',
  'c4.scene.name.label': 'Name of the scene',
  'c4.scene.name.refused':
    'This name is not shown: a scene name cannot claim a benefit, and the time rules do not allow advice about when to work or sleep.',
  'c4.scene.name.prohibited': 'This name is not shown: {phrases}.',
  'c4.scene.window.now': 'Now: {window}',
  'c4.scene.window.morning': 'Morning',
  'c4.scene.window.afternoon': 'Afternoon',
  'c4.scene.window.evening': 'Evening',
  'c4.scene.window.night': 'Night',
  'c4.scene.window.invalid':
    'Each of the four hours must be a whole hour from 0 to 23, and no two may match.',
  'c4.scene.window.variantNone': 'This scene has one face, so it looks the same at any hour.',
  'c4.scene.room.label': 'Room time',
  'c4.scene.room.host': 'A shared room shows this device time, labelled as the room time.',
  'c4.scene.room.off': 'This device time is not shown to anyone else.',
  'c4.scene.extend.title': 'Extend this session',
  'c4.scene.extend.minutes': 'Add {minutes} min',
  'c4.scene.extend.planned': 'Planned now: {minutes} min',
  'c4.scene.extend.list': 'Extensions so far: {list}',
  'c4.scene.extend.max':
    'A session takes {count, plural, zero {no extensions} one {# extension} two {# extensions} few {# extensions} many {# extensions} other {# extensions}} at most, and {minutes, plural, zero {# minutes} one {# minute} two {# minutes} few {# minutes} many {# minutes} other {# minutes}} in all.',
  'c4.scene.extend.refused': 'Not added: {reason}',
  'c4.scene.extend.idle': 'Start a session and the extensions apply to it while it runs.',
  'c4.scene.daySplit.title': 'This session crosses midnight',
  'c4.scene.daySplit.line': '{day}: {minutes} min',
  'c4.scene.note.clockChange': 'The device clock changed during this session.',
  'c4.scene.dayTotals.title': 'Focus time by day',
  'c4.scene.dayTotals.empty': 'No sessions yet, so there is nothing to split by day.',
  'c4.scene.dayTotals.row': '{minutes} min',
  'c4.lock.title': 'Locked screen',
  'c4.lock.idle':
    'Start a session and this screen takes over: five elements and an exit control, nothing else.',
  'c4.lock.offline': 'Works offline for the whole session',
  'c4.lock.elements': 'The locked screen',
  'c4.lock.remaining': 'Time left',
  'c4.lock.noTask': 'No task named',
  'c4.lock.soundscapeLine': 'The soundscape keeps playing while the screen is locked.',
  'c4.lock.note': 'A note for this session',
  'c4.lock.notePlaceholder': 'Write what you noticed. It saves when you leave the field.',
  'c4.lock.noteSaves': 'Saves when you tap away. There is nothing to press.',
  'c4.lock.exit': 'Leave this screen',
  'c4.lock.shortcut': '{key} opens the same question',
  'c4.lock.endedEarly': 'The record says this session ended early.',
  'c4.lock.kept': 'The time so far is kept: {minutes}.',
  'c4.lock.noExitHere': 'This lock belongs to another device. It can only be ended there.',
  'c4.lock.joinRoom': 'I am in a study room',
  'c4.lock.endRoom': 'End the room',
  'c4.lock.leaveRoom': 'Leave the room',
  'c4.lock.keepBoth':
    'Another device already has a session running. Both keep running, and their time is never added together.',
  'ambient.lock.exit-question': 'End this session?',
  // Both answers end the session; the difference is whether the time counts, so each
  // answer says which it does instead of leaving the first one to imply it.
  'ambient.lock.exit-end': 'End without keeping the time',
  'ambient.lock.exit-keep': 'End and keep the time so far',
  'ambient.lock.other-device': 'A session is locked on {device}.',
  'ambient.lock.announce.start': 'Session started',
  'ambient.lock.announce.pause': 'Session paused',
  'ambient.lock.announce.resume': 'Session resumed',
  'ambient.lock.announce.end': 'Session ended',
  'ambient.room.chip-ended': 'Room ended',
  'ambient.room.chip': 'In a room',
  'ambient.room.ended-while-locked': 'Your own session is still running.',
  'settings.focus.scene.clock.label': 'Clock on the focus scene',
  'settings.focus.scene.clock.description':
    'Off by default. The device time only, in the format you pick, and never the time left in the session.',
  'settings.focus.scene.dim.label': 'Focus scene dimming',
  'settings.focus.scene.dim.description':
    'Off by default. The scene dims as the session runs, stops at a readable floor, and a touch restores it for a moment.',
  'settings.focus.scene.name.label': 'Name of the focus scene',
  'settings.focus.scene.name.description':
    'What this scene is called on the session screen. A name that claims a benefit, or advises a time to work or sleep, is not shown.',
  'settings.focus.scene.window-morning.label': 'Morning starts at',
  'settings.focus.scene.window-morning.description':
    'The local hour the morning window begins. A display setting only: it changes nothing about the session.',
  'settings.focus.scene.window-afternoon.label': 'Afternoon starts at',
  'settings.focus.scene.window-afternoon.description':
    'The local hour the afternoon window begins. A display setting only: it changes nothing about the session.',
  'settings.focus.scene.window-evening.label': 'Evening starts at',
  'settings.focus.scene.window-evening.description':
    'The local hour the evening window begins. A display setting only: it changes nothing about the session.',
  'settings.focus.scene.window-night.label': 'Night starts at',
  'settings.focus.scene.window-night.description':
    'The local hour the night window begins, wrapping past midnight. A display setting only: it changes nothing about the session.',
  // The scene the Focus Time page names and opens (spec 08 file 46): one scene for both screens.
  'focScene.handoff.current': 'Scene: {name}',
  'focScene.handoff.none': 'This device has no scene. Choose one on the scene page.',
  // The immersive scene behind the Focus Time page (spec 08 file 46, AMB-046).
  'settings.focus.scene.immersive.label': 'Scene during focus',
  'settings.focus.scene.immersive.description':
    'On by default. The chosen scene plays behind the Focus Time page while a block runs. Off: the page shows only the clock and the controls. Reduced motion shows a still picture.',
  'c4.immersive.title': 'Immersive scene',
  'c4.immersive.subtitle': 'The full scene plays behind the session while a block runs.',
  'c4.immersive.toggle': 'Play the scene during focus',
  'c4.immersive.off': 'The scene is off on this page. Turn it on to play it during a block.',
  'c4.immersive.idle': 'The scene starts when a block runs. Nothing plays now.',
  'c4.immersive.still': 'Reduced motion is on, so the scene shows as a still picture.',
  'c4.immersive.noScene': 'Choose a scene on the scene page and it plays here.',
  'c4.immersive.region': 'Scene: {name}',
  'c4.immersive.sound': 'Sound stays off here. The scene page has the sound controls.',
  'c4.immersive.open': 'Open the full scene',
}
