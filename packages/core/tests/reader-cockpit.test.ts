import { describe, expect, it } from 'vitest'
import {
  INITIAL_COCKPIT,
  autoScrollLine,
  autoScrollSpeeds,
  beginFocus,
  chromeVisible,
  endFocus,
  exitControlVisible,
  exitLabelKey,
  focusTick,
  handleCockpitKey,
  interruptAutoScroll,
  keepAwakeLine,
  notifyWhileFocused,
  readCockpit,
  readerPadding,
  setAutoScrollSpeed,
  setFlow,
  setKeepAwake,
  spreadSize,
  storedCockpit,
  tapInFullscreen,
  tickAutoScroll,
  toggleAutoScroll,
  turnStep,
  enterReaderFullscreen,
  leaveReaderFullscreen,
} from '../src/reading/cockpit'
import { KEEP_AWAKE_IDLE_LIMIT_MS } from '../src/reading/keep-awake'

const place = { page: 5, pageCount: 11, fraction: 0.4 }

describe('the cockpit starts where a reader who asked for nothing is', () => {
  it('is continuous scroll, auto scroll off, screen allowed to dim, no focus, no full screen', () => {
    expect(INITIAL_COCKPIT.flow).toBe('scroll')
    expect(INITIAL_COCKPIT.autoScroll).toEqual({ speed: 0, running: false })
    expect(INITIAL_COCKPIT.keepAwakeEnabled).toBe(false)
    expect(INITIAL_COCKPIT.focus.active).toBe(false)
    expect(INITIAL_COCKPIT.fullscreen.active).toBe(false)
  })

  it('keeps the preferences across a reload and never the session', () => {
    const stored = readCockpit({
      flow: 'paged',
      autoScroll: { speed: 40, running: true },
      keepAwakeEnabled: true,
      focus: { active: true },
      fullscreen: { active: true, exitVisible: true },
    })
    expect(stored.flow).toBe('paged')
    expect(stored.autoScroll).toEqual({ speed: 40, running: false })
    expect(stored.keepAwakeEnabled).toBe(true)
    expect(stored.focus.active).toBe(false)
    expect(stored.fullscreen.active).toBe(false)
  })

  it('falls back to the default for a stored value it cannot trust', () => {
    expect(readCockpit(null).flow).toBe('scroll')
    expect(readCockpit({ flow: 'spiral' }).flow).toBe('scroll')
    expect(readCockpit({ autoScroll: { speed: 'fast' } }).autoScroll.speed).toBe(0)
    expect(readCockpit({ autoScroll: { speed: 10_000 } }).autoScroll.speed).toBe(
      autoScrollSpeeds()[autoScrollSpeeds().length - 1],
    )
  })

  it('persists only the three preferences', () => {
    const stored = storedCockpit({ ...INITIAL_COCKPIT, flow: 'page', keepAwakeEnabled: true })
    expect(stored).toEqual({
      flow: 'page',
      autoScroll: { speed: 0 },
      keepAwakeEnabled: true,
    })
  })
})

describe('switching the flow keeps the place', () => {
  it('lands on the same share of the document when going from scroll to pages', () => {
    const { state, land } = setFlow(INITIAL_COCKPIT, 'page', place)
    expect(state.flow).toBe('page')
    expect(land.fraction).toBeCloseTo(0.4)
    expect(land.page).toBe(5)
  })

  it('stops auto scroll when the mode has pages, because there is nothing to scroll', () => {
    const running = setAutoScrollSpeed(INITIAL_COCKPIT, 24).state
    expect(running.autoScroll.running).toBe(true)
    const { state } = setFlow(running, 'page', place)
    expect(state.autoScroll.running).toBe(false)
    expect(state.autoScroll.speed).toBe(24)
  })

  it('shows two pages side by side only in paged mode on a wide screen', () => {
    const paged = setFlow(INITIAL_COCKPIT, 'paged', place).state
    expect(spreadSize(paged, 1200)).toBe(2)
    expect(spreadSize(paged, 700)).toBe(1)
    expect(spreadSize(INITIAL_COCKPIT, 1200)).toBe(1)
    expect(turnStep(paged, 1200)).toBe(2)
  })
})

describe('auto scroll', () => {
  it('is refused in an exam and for a reader who asked for less motion', () => {
    expect(toggleAutoScroll(INITIAL_COCKPIT, { examMode: true }).allowed).toBe(false)
    expect(toggleAutoScroll(INITIAL_COCKPIT, { reducedMotion: true }).allowed).toBe(false)
    expect(toggleAutoScroll(INITIAL_COCKPIT, { reducedMotion: true, optedIn: true }).allowed).toBe(
      true,
    )
  })

  it('starts on a speed a reader chose and turns off at zero', () => {
    const started = setAutoScrollSpeed(INITIAL_COCKPIT, 24)
    expect(started.allowed).toBe(true)
    expect(started.state.autoScroll).toEqual({ speed: 24, running: true })
    expect(autoScrollLine(started.state)).toBe('l6.reader.autoScroll.running')
    expect(setAutoScrollSpeed(started.state, 0).state.autoScroll).toEqual({
      speed: 0,
      running: false,
    })
  })

  it('moves by the speed and stops at the end, turning itself off', () => {
    const running = setAutoScrollSpeed(INITIAL_COCKPIT, 40).state
    const first = tickAutoScroll(running, 0, 500, 10_000)
    expect(first.offset).toBeCloseTo(20)
    expect(first.atEnd).toBe(false)
    expect(first.state.autoScroll.running).toBe(true)

    const last = tickAutoScroll(running, 9_990, 500, 10_000)
    expect(last.offset).toBe(10_000)
    expect(last.atEnd).toBe(true)
    expect(last.state.autoScroll.running).toBe(false)
    expect(autoScrollLine(last.state)).toBe('l6.reader.autoScroll.paused')
  })

  it('is stopped by a touch and by a key, and not by the page scrolling itself', () => {
    const running = setAutoScrollSpeed(INITIAL_COCKPIT, 16).state
    expect(interruptAutoScroll(running, 'scroll')).toBe(running)
    expect(interruptAutoScroll(running, 'touch').autoScroll.running).toBe(false)
    expect(interruptAutoScroll(running, 'key').autoScroll.running).toBe(false)
  })

  it('does nothing while it is off', () => {
    const tick = tickAutoScroll(INITIAL_COCKPIT, 100, 500, 10_000)
    expect(tick.offset).toBe(100)
    expect(tick.state).toBe(INITIAL_COCKPIT)
  })
})

describe('the screen staying on says why it let go', () => {
  it('is off until asked for', () => {
    expect(keepAwakeLine({ enabled: false }).key).toBe('l6.reader.keepAwake.off')
    expect(keepAwakeLine({ enabled: false }).active).toBe(false)
  })

  it('names the reason, with the idle limit as a value rather than in the sentence', () => {
    expect(keepAwakeLine({ enabled: true, foreground: true }).key).toBe('l6.reader.keepAwake.held')
    const idle = keepAwakeLine({ enabled: true, idleMs: KEEP_AWAKE_IDLE_LIMIT_MS })
    expect(idle.key).toBe('l6.reader.keepAwake.released-idle')
    expect(idle.params).toEqual({ minutes: 30 })
    expect(idle.active).toBe(false)
    expect(keepAwakeLine({ enabled: true, lowPowerMode: true }).key).toBe(
      'l6.reader.keepAwake.released-low-power',
    )
    expect(keepAwakeLine({ enabled: true, foreground: false }).key).toBe(
      'l6.reader.keepAwake.released-away',
    )
  })

  it('is a preference the reader sets and the screen reads', () => {
    expect(setKeepAwake(INITIAL_COCKPIT, true).keepAwakeEnabled).toBe(true)
  })
})

describe('focus hides the chrome and holds what arrives', () => {
  it('hides the header and shows the way out', () => {
    const focused = beginFocus(INITIAL_COCKPIT, '2026-12-03T06:00:00.000Z')
    expect(focused.focus.active).toBe(true)
    expect(chromeVisible(focused)).toBe(false)
    expect(exitControlVisible(focused)).toBe(true)
  })

  it('queues notifications instead of dropping them, then delivers them in order', () => {
    let state = beginFocus(INITIAL_COCKPIT, '2026-12-03T06:00:00.000Z')
    state = notifyWhileFocused(state, 'position-save-failed')
    state = notifyWhileFocused(state, 'sync-finished')
    expect(state.focus.queued).toEqual(['position-save-failed', 'sync-finished'])

    const ending = endFocus(state)
    expect(ending.deliver).toEqual(['position-save-failed', 'sync-finished'])
    expect(ending.countKey).toBe('l6.focus.held')
    expect(ending.restored).toContain('toolbar')
    expect(ending.state.focus.active).toBe(false)
    expect(chromeVisible(ending.state)).toBe(true)
  })

  it('ignores a notification when no session is on', () => {
    expect(notifyWhileFocused(INITIAL_COCKPIT, 'x').focus.queued).toEqual([])
  })

  it('ends on its own when the timer runs out, and not before', () => {
    const focused = beginFocus(INITIAL_COCKPIT, '2026-12-03T06:00:00.000Z', 20)
    expect(focusTick(focused, '2026-12-03T06:19:00.000Z').ended).toBe(false)
    const ended = focusTick(focused, '2026-12-03T06:20:00.000Z')
    expect(ended.ended).toBe(true)
    expect(ended.state.focus.active).toBe(false)
  })

  it('has no timer by default, so it never ends on its own', () => {
    const focused = beginFocus(INITIAL_COCKPIT, '2026-12-03T06:00:00.000Z')
    expect(focusTick(focused, '2026-12-04T06:00:00.000Z').ended).toBe(false)
  })
})

describe('full screen', () => {
  it('hides the chrome and shows the exit control on a tap', () => {
    const full = enterReaderFullscreen(INITIAL_COCKPIT)
    expect(full.fullscreen).toEqual({ active: true, exitVisible: false })
    expect(chromeVisible(full)).toBe(false)
    expect(exitControlVisible(full)).toBe(false)
    const tapped = tapInFullscreen(full)
    expect(tapped.fullscreen.exitVisible).toBe(true)
    expect(exitControlVisible(tapped)).toBe(true)
    expect(exitLabelKey(tapped)).toBe('l6.reader.fullscreen.exit')
  })

  it('pads the reading surface with the platform safe areas only in full screen', () => {
    const insets = { top: 47, right: 0, bottom: 34, left: 0 }
    expect(readerPadding(INITIAL_COCKPIT, insets)).toBeUndefined()
    expect(readerPadding(enterReaderFullscreen(INITIAL_COCKPIT), insets)).toEqual({
      paddingTop: 47,
      paddingRight: 0,
      paddingBottom: 34,
      paddingLeft: 0,
    })
  })

  it('leaves on Escape and puts the chrome back', () => {
    const full = tapInFullscreen(enterReaderFullscreen(INITIAL_COCKPIT))
    const left = handleCockpitKey(full, 'Escape')
    expect(left.handled).toBe(true)
    expect(left.state.fullscreen.active).toBe(false)
    expect(chromeVisible(left.state)).toBe(true)
    expect(leaveReaderFullscreen(full).fullscreen.active).toBe(false)
  })
})

describe('one key, one answer, in the order that never traps the reader', () => {
  it('Escape leaves full screen before it leaves focus', () => {
    let state = beginFocus(INITIAL_COCKPIT, '2026-12-03T06:00:00.000Z')
    state = enterReaderFullscreen(state)
    const first = handleCockpitKey(state, 'Escape')
    expect(first.handled).toBe(true)
    expect(first.state.fullscreen.active).toBe(false)
    expect(first.state.focus.active).toBe(true)

    const second = handleCockpitKey(first.state, 'Escape')
    expect(second.handled).toBe(true)
    expect(second.state.focus.active).toBe(false)
    expect(chromeVisible(second.state)).toBe(true)
  })

  it('reports what a key-ended focus session held', () => {
    let state = beginFocus(INITIAL_COCKPIT, '2026-12-03T06:00:00.000Z')
    state = notifyWhileFocused(state, 'one')
    const ended = handleCockpitKey(state, 'Escape')
    expect(ended.deliver).toEqual(['one'])
    expect(ended.countKey).toBe('l6.focus.held')
  })

  it('does nothing with Escape when nothing is on', () => {
    const result = handleCockpitKey(INITIAL_COCKPIT, 'Escape')
    expect(result.handled).toBe(false)
    expect(result.state).toBe(INITIAL_COCKPIT)
  })

  it('leaves every other key alone', () => {
    expect(handleCockpitKey(INITIAL_COCKPIT, 'ArrowRight').handled).toBe(false)
  })
})
