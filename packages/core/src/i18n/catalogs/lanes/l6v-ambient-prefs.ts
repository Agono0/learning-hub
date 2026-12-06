/**
 * The immersive screen's settings and its quality line (spec 08, AMB-800 series). Own catalog file so
 * the lane's strings do not share a tail with every other lane's.
 */

export const en: Record<string, string> = {
  'ambient.prefs.open': 'Settings',
  'ambient.prefs.sceneChoose': 'Choose a scene',
  'ambient.prefs.sceneOpenList': 'Show installed scenes',
  'ambient.prefs.title': 'Scene settings',
  'ambient.prefs.scope':
    'These settings stay on this {scope}: they depend on the screen and the room.',
  'ambient.prefs.sensory': 'Motion, light and sound',
  'ambient.prefs.motion': 'Motion',
  'ambient.prefs.motionHint': 'Turning this off holds every scene on its still frame.',
  'ambient.prefs.parallax': 'Parallax',
  'ambient.prefs.parallaxHint': 'Off unless you ask for it: it moves layers at different speeds.',
  'ambient.prefs.flashSafe': 'Limit flashing',
  'ambient.prefs.flashHint':
    'Never more than {max} flashes a second. This is a hard limit, not a preference.',
  'ambient.prefs.brightness': 'Brightness',
  'ambient.prefs.brightnessScope':
    "Applies to the {scope} layer only. Your screen's own brightness is yours.",
  'ambient.prefs.volume': 'Volume cap',
  'ambient.prefs.volumeStart': 'A scene starts at {percent}% and never above this cap.',
  'ambient.prefs.announce': 'Announcements',
  'ambient.prefs.announceHint': 'The screen may say the remaining time and the current task.',
  'ambient.prefs.reset': 'Reset to the defaults',
  'ambient.prefs.screenReader': 'Screen reader',
  'ambient.prefs.announceEvery': 'Speak unprompted',
  'ambient.prefs.interval.off': 'Never',
  'ambient.prefs.interval.five-minutes': 'Every five minutes',
  'ambient.prefs.interval.one-minute': 'Every minute',
  'ambient.prefs.interval.both': 'Every minute in the last five',
  'ambient.prefs.landmarks':
    'Landmarks: {list}. Decorative layers are hidden from assistive technology.',
  'ambient.prefs.volumeAnnounce': 'Volume is announced in fives: {percent}%.',
  'ambient.prefs.controls': 'Controls are named, not described: {pause} and {task}.',
  'ambient.prefs.shortcuts': 'Shortcuts',
  'ambient.prefs.reserved': 'Taken by the browser',
  'ambient.prefs.active': 'Active',
  'ambient.prefs.inactive': 'Only outside a text field',
  'ambient.prefs.credits': 'Credits',
  'ambient.prefs.creditsOk':
    'Every bundled asset has a row: path, hash, license, author, source and date. They are listed under {where}.',
  'ambient.prefs.creditsErrors':
    '{count, plural, zero {no asset rows need} one {# asset row needs} two {# asset rows need} few {# asset rows need} many {# asset rows need} other {# asset rows need}} attention before this build can ship them.',
  'ambient.prefs.licenses': 'Licenses this build accepts: {list}.',
  'ambient.prefs.close': 'Done',
  'ambient.shortcuts.hint': 'Press ? for the shortcut list.',
  'ambient.shortcut.pause': 'Pause or resume the session',
  'ambient.shortcut.mute': 'Mute the scene',
  'ambient.shortcut.fullscreen': 'Go full screen',
  'ambient.shortcut.next-block': 'Next block',
  'ambient.shortcut.skip-break': 'Skip the break',
  'ambient.shortcut.help': 'Show the shortcut list',
  'ambient.shortcut.exit-fullscreen': 'Leave full screen',
  'ambient.quality.budget':
    '{level}: {particles} particles, overlays {overlay} fps, background {background} fps',
  'ambient.quality.level.full': 'Full quality',
  'ambient.quality.level.saver': 'Saving power',
  'ambient.quality.level.poster': 'Still poster',
  'ambient.prefs.space': 'Space',
  'ambient.control.pause': 'Pause',
  'ambient.control.task': 'Task',
  'ambient.control.mixer': 'Mixer',
  'ambient.control.scene-controls': 'Scene controls',
  'ambient.state.retry': 'Try again',
  'ambient.state.scenesFailedFinal':
    'Scenes could not be loaded. Opening this screen again starts a new try.',
  'ambient.state.savedMissing':
    'The scene you used last is not installed any more. Choose a scene to start.',
  'ambient.state.lowBattery': 'The battery is low and this session may end.',
  'ambient.screen.more': 'More',
  'ambient.screen.secondsHidden': 'Seconds hidden',
  // The one focus session as this screen shows it (spec 08 file 193): the screen runs the block
  // the Focus Time page started instead of counting a timer of its own.
  'ambient.screen.session.none': 'No focus session is running.',
  'ambient.screen.session.start': 'Start a {minutes} min session',
  'ambient.screen.session.startShort': 'Start a session',
  'ambient.screen.session.started': 'Session started',
  'ambient.screen.session.remaining': 'Time left in this session',
  'ambient.screen.session.extend': 'Extend session',
  'ambient.screen.session.extendBy': '+{minutes} min',
  'ambient.screen.session.extended': 'Session extended by {minutes} minutes',
  'ambient.screen.session.extendRefused': 'Not extended: {reason}',
  'ambient.screen.session.end': 'End session',
  'ambient.screen.session.endConfirm': 'End it now?',
  'ambient.screen.session.ended': 'Session ended',
  'ambient.screen.session.break': 'Break',
}
