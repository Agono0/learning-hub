/**
 * The Coherence & Pacer Studio (`BreathingCoherenceStudio`) and the one sentence the cardiac HUD
 * shows before any measurement exists.
 *
 * The studio was written in English literals on a page that is otherwise translated: the panel
 * title, its subtitle, the four protocol labels, the honesty line, the stat tiles and every control
 * were English inside an RTL document, and the guidance sentence's trailing dots landed on the wrong
 * side because the string itself was left-to-right. Every word the component paints lives here now,
 * in both locales, including the protocol names and the phase guidance that used to be read straight
 * off `BREATHING_PROTOCOLS` and `evaluateBreathCycle` in core.
 *
 * Two names were also wrong rather than untranslated, and the keys say what the numbers are:
 * `stat.elapsed` (the share of the timer that has run, which used to be called "follow-through" and
 * claimed the app knew the reader had kept up) and `breaths-per-minute` (which used to read "bpm" on
 * a page about the heart, in a studio that measures no heart signal).
 */
export const en: Record<string, string> = {
  's61.coherence.title': 'Autonomic Resonance & Cardiac Coherence Studio',
  's61.coherence.badge': '0.1 Hz neurovisceral',
  's61.coherence.subtitle':
    'Synchronize baroreflex oscillations and vagal tone before cognitive work.',
  's61.coherence.sound.mute': 'Mute chimes',
  's61.coherence.sound.enable': 'Enable chimes',
  's61.coherence.fullscreen.enter': 'Full screen',
  's61.coherence.fullscreen.exit': 'Exit full screen',

  's61.coherence.protocol.resonance_0_1hz': '0.1 Hz baroreflex resonance',
  's61.coherence.protocol.calm_parasympathetic': 'Parasympathetic vagal flush',
  's61.coherence.protocol.box_focus': 'Tactical box focus',
  's61.coherence.protocol.energizing_gamma': 'Alerting gamma cadence',
  's61.coherence.breaths-per-minute': '{n} breaths/min',

  's61.coherence.phase.inhale': 'Inhale',
  's61.coherence.phase.hold': 'Hold',
  's61.coherence.phase.exhale': 'Exhale',
  's61.coherence.phase.pause': 'Rest',
  's61.coherence.guidance.inhale': 'Breathe in slowly through your nose.',
  's61.coherence.guidance.hold': 'Hold gently, relax your shoulders.',
  's61.coherence.guidance.exhale': 'Release and exhale smoothly through pursed lips.',
  's61.coherence.guidance.pause': 'Rest in stillness before the next breath.',

  's61.coherence.honesty':
    "Counted from this session's pacer and your taps. No heart-rate signal is used.",
  's61.coherence.stat.cycles': 'Breath cycles',
  's61.coherence.stat.cycles.hint': 'at pace',
  's61.coherence.stat.cycles.rate': '{n, number, 1} per min',
  's61.coherence.stat.time': 'Time at pace',
  's61.coherence.stat.time.hint': 'of {n} min',
  's61.coherence.stat.elapsed': 'Session elapsed',
  's61.coherence.stat.elapsed.finished': 'session finished',
  's61.coherence.stat.elapsed.running': 'pacer running',
  's61.coherence.stat.elapsed.paused': 'paused',
  's61.coherence.stat.taps': 'Taps captured',
  's61.coherence.tap': 'Tap pulse',

  's61.coherence.complete.title': 'Paced breathing complete',
  's61.coherence.complete.body':
    "You kept the pacer for {min} min at {rate} breaths a minute. Nothing here measured your heart; the tiles below count the pacer's cycles, the time it ran and the taps you entered.",
  's61.coherence.complete.review': 'Launch review',
  's61.coherence.record.saving': 'Saving this session…',
  's61.coherence.record.saved': 'Saved to your priming history.',
  's61.coherence.record.failed': 'This session could not be saved.',

  's61.coherence.progress': 'Session progress',
  's61.coherence.remaining': '{m}:{s} remaining',
  's61.coherence.reset': 'Reset',
  's61.coherence.reset.title': 'Reset session',
  's61.coherence.pause': 'Pause',
  's61.coherence.repeat': 'Repeat priming',
  's61.coherence.begin': 'Begin resonance',
}
