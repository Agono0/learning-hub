/**
 * Validators and types for `index` — split out so importing the logic does not pull zod
 * into every route that reaches it. The one schema this file held became the
 * `BreathingProtocol` union in #2089; the validators below are the behaviour and stay.
 */
import type { BreathCycleState, BreathingPhaseConfig } from './index'

export type BreathingProtocol =
  | 'resonance_0_1hz' // 6.0 breaths/min (0.1 Hz) - maximum baroreflex resonance
  | 'calm_parasympathetic' // 4.8 breaths/min (4s in, 7s out, 1s rest) - vagal nerve activation
  | 'box_focus' // 4-4-4-4 (4s in, 4s hold, 4s out, 4s hold) - tactical focus
  | 'energizing_gamma' // 8.0 breaths/min (3.5s in, 4.0s out) - alerting and attention reset

export const BREATHING_PROTOCOLS: Record<BreathingProtocol, BreathingPhaseConfig> = {
  resonance_0_1hz: {
    protocol: 'resonance_0_1hz',
    name: '0.1 Hz Baroreflex Resonance',
    description:
      'Synchronizes heart rate variability, respiration, and blood pressure rhythm for peak cognitive flow.',
    inhaleMs: 5000,
    holdMs: 0,
    exhaleMs: 5000,
    pauseMs: 0,
    targetFrequencyHz: 0.1,
    breathsPerMinute: 6.0,
  },
  calm_parasympathetic: {
    protocol: 'calm_parasympathetic',
    name: 'Parasympathetic Vagal Flush',
    description:
      'Extended exhale activates acetylcholine release, slowing heart rate and eliminating study anxiety.',
    inhaleMs: 4000,
    holdMs: 1000,
    exhaleMs: 7000,
    pauseMs: 1000,
    targetFrequencyHz: 0.077,
    breathsPerMinute: 4.6,
  },
  box_focus: {
    protocol: 'box_focus',
    name: 'Tactical Box Focus',
    description:
      'Equal 4-phase cadence creates immediate autonomic equilibrium and working memory clarity.',
    inhaleMs: 4000,
    holdMs: 4000,
    exhaleMs: 4000,
    pauseMs: 4000,
    targetFrequencyHz: 0.0625,
    breathsPerMinute: 3.75,
  },
  energizing_gamma: {
    protocol: 'energizing_gamma',
    name: 'Alerting Gamma Cadence',
    description:
      'Brisk cadence resets mental sluggishness and stimulates prefrontal executive alertness.',
    inhaleMs: 3500,
    holdMs: 500,
    exhaleMs: 3500,
    pauseMs: 0,
    targetFrequencyHz: 0.133,
    breathsPerMinute: 8.0,
  },
}

/** Why a measurement produced no numbers. */

export function evaluateBreathCycle(
  protocol: BreathingProtocol,
  elapsedMs: number,
): BreathCycleState {
  const config = BREATHING_PROTOCOLS[protocol]
  const totalCycleMs = config.inhaleMs + config.holdMs + config.exhaleMs + config.pauseMs
  const currentInCycleMs = elapsedMs % totalCycleMs
  const totalCycleProgress = currentInCycleMs / totalCycleMs

  if (currentInCycleMs < config.inhaleMs) {
    const progress = currentInCycleMs / config.inhaleMs
    return {
      phase: 'inhale',
      phaseProgress: progress,
      totalCycleProgress,
      orbScale: 1.0 + 0.8 * easeInOutCubic(progress),
      phaseTimeRemainingMs: config.inhaleMs - currentInCycleMs,
      guidanceText: 'Breathe in slowly through your nose...',
    }
  }

  const holdEnd = config.inhaleMs + config.holdMs
  if (currentInCycleMs < holdEnd) {
    const holdElapsed = currentInCycleMs - config.inhaleMs
    const progress = config.holdMs > 0 ? holdElapsed / config.holdMs : 1.0
    return {
      phase: 'hold',
      phaseProgress: progress,
      totalCycleProgress,
      orbScale: 1.8,
      phaseTimeRemainingMs: holdEnd - currentInCycleMs,
      guidanceText: 'Hold gently, relax your shoulders...',
    }
  }

  const exhaleEnd = holdEnd + config.exhaleMs
  if (currentInCycleMs < exhaleEnd) {
    const exhaleElapsed = currentInCycleMs - holdEnd
    const progress =
      currentInCycleMs >= holdEnd && config.exhaleMs > 0 ? exhaleElapsed / config.exhaleMs : 1.0
    return {
      phase: 'exhale',
      phaseProgress: progress,
      totalCycleProgress,
      orbScale: 1.8 - 0.8 * easeInOutCubic(progress),
      phaseTimeRemainingMs: exhaleEnd - currentInCycleMs,
      guidanceText: 'Release and exhale smoothly through pursed lips...',
    }
  }

  const pauseElapsed = currentInCycleMs - exhaleEnd
  const progress = config.pauseMs > 0 ? pauseElapsed / config.pauseMs : 1.0
  return {
    phase: 'pause',
    phaseProgress: progress,
    totalCycleProgress,
    orbScale: 1.0,
    phaseTimeRemainingMs: totalCycleMs - currentInCycleMs,
    guidanceText: 'Pause in stillness before the next breath...',
  }
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}
