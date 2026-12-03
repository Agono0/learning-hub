import { describe, expect, it } from 'vitest'
import {
  BACKGROUND_MAX_FPS,
  CAPS,
  MAX_DOWNGRADES,
  REDUCED_MOTION_OPACITY,
  REFERENCE_VIEWPORT,
  SCREEN_SHARE_LIMIT,
  SLOW_FRAME_MS,
  SLOW_WINDOW_MS,
  backgroundFps,
  initialBudget,
  layerDecision,
  observeFrame,
  overlayFps,
  particleBudget,
  summariseBudget,
  type BudgetState,
} from '../src/ambient/budget'

const { width, height } = REFERENCE_VIEWPORT

describe('caps', () => {
  it('gives phones and desktops different caps', () => {
    expect(CAPS.phone.fps).toBeLessThan(CAPS.desktop.fps)
    expect(CAPS.phone.particles).toBeLessThan(CAPS.desktop.particles)
    expect(overlayFps(initialBudget('phone', width, height))).toBe(CAPS.phone.fps)
    expect(overlayFps(initialBudget('desktop', width, height))).toBe(CAPS.desktop.fps)
  })

  it('caps generated backgrounds on every device', () => {
    expect(backgroundFps(initialBudget('desktop', width, height))).toBe(BACKGROUND_MAX_FPS)
  })

  it('scales particles with viewport area and never past the cap', () => {
    const small = particleBudget(initialBudget('desktop', width / 2, height / 2))
    const reference = particleBudget(initialBudget('desktop', width, height))
    const large = particleBudget(initialBudget('desktop', width * 2, height * 2))
    expect(small).toBeLessThan(reference)
    expect(large).toBe(CAPS.desktop.particles)
  })
})

describe('observeFrame', () => {
  it('does not downgrade on a single slow frame', () => {
    const start = initialBudget('phone', width, height)
    const one = observeFrame(start, SLOW_FRAME_MS + 5, 1000)
    expect(one.downgraded).toBe(false)
    expect(one.state.downgrades).toBe(0)
    const back = observeFrame(one.state, 10, 1200)
    expect(back.state.slowSinceMs).toBeNull()
  })

  it('downgrades after sustained slow frames and halves the particles', () => {
    let state: BudgetState = initialBudget('phone', width, height)
    const before = particleBudget(state)
    let downgraded = false
    for (let t = 0; t <= SLOW_WINDOW_MS + 100; t += 100) {
      const step = observeFrame(state, SLOW_FRAME_MS + 10, t)
      state = step.state
      if (step.downgraded) downgraded = true
    }
    expect(downgraded).toBe(true)
    expect(state.downgrades).toBe(1)
    expect(particleBudget(state)).toBe(Math.floor(before / 2))
  })

  it('shows the static poster after three downgrades and stops measuring', () => {
    let state: BudgetState = initialBudget('phone', width, height)
    let t = 0
    while (state.downgrades < MAX_DOWNGRADES) {
      const step = observeFrame(state, SLOW_FRAME_MS + 10, t)
      state = step.state
      t += 100
      if (!step.downgraded && state.slowSinceMs === null) t += SLOW_WINDOW_MS
    }
    expect(state.staticPoster).toBe(true)
    expect(state.measuring).toBe(false)
    expect(overlayFps(state)).toBe(0)
    expect(backgroundFps(state)).toBe(0)
    expect(particleBudget(state)).toBe(0)
    const after = observeFrame(state, SLOW_FRAME_MS + 50, t + 5000)
    expect(after.downgraded).toBe(false)
    expect(after.state.downgrades).toBe(MAX_DOWNGRADES)
  })
})

describe('layerDecision', () => {
  it('lets the overlay win when two layers cover too much of the screen', () => {
    const decision = layerDecision({
      overlayShare: 0.15,
      backgroundShare: 0.1,
      reducedMotion: false,
    })
    expect(decision.overlay).toBe('animated')
    expect(decision.background).toBe('static')
    expect(decision.backgroundYielded).toBe(true)
  })

  it('keeps both animated when they stay inside the limit', () => {
    const decision = layerDecision({
      overlayShare: SCREEN_SHARE_LIMIT / 4,
      backgroundShare: SCREEN_SHARE_LIMIT / 4,
      reducedMotion: false,
    })
    expect(decision.background).toBe('animated')
    expect(decision.backgroundYielded).toBe(false)
  })

  it('makes both static at low opacity for reduced motion', () => {
    const decision = layerDecision({
      overlayShare: 0.01,
      backgroundShare: 0.01,
      reducedMotion: true,
    })
    expect(decision.overlay).toBe('static')
    expect(decision.background).toBe('static')
    expect(decision.opacity).toBe(REDUCED_MOTION_OPACITY)
  })
})

describe('summariseBudget', () => {
  it('reports the caps in force', () => {
    const summary = summariseBudget(initialBudget('desktop', width, height))
    expect(summary).toEqual({
      fps: CAPS.desktop.fps,
      backgroundFps: BACKGROUND_MAX_FPS,
      particles: CAPS.desktop.particles,
      static: false,
      downgrades: 0,
    })
  })
})
