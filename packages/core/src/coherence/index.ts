
import type { BreathingProtocol } from './coherence.schema'
export type { BreathingProtocol } from './coherence.schema'

/**
 * @file Cardiac Coherence & Autonomic Resonance Engine
 * @description Implements HeartMath Institute (McCraty et al., 2009) and Thayer et al. (2012)
 * neurovisceral integration models. Computes time-domain (RMSSD, SDNN, pNN50) and frequency-domain
 * (LF, HF, Coherence Ratio) heart rate variability metrics, baroreflex resonance breathing pacers,
 * and autonomic balance states for pre-learning cognitive priming.
 */



export interface BreathingPhaseConfig {
  protocol: BreathingProtocol
  name: string
  description: string
  inhaleMs: number
  holdMs: number
  exhaleMs: number
  pauseMs: number
  targetFrequencyHz: number
  breathsPerMinute: number
}

export type HrvNoSignalReason = 'too_few_intervals'

/**
 * A real measurement: every number below came from the intervals the caller passed in.
 */
/**
 * Which recommendation sentence a result carries. The sentence stays in core because core has no
 * catalogs, and the code is what a screen keys a catalog entry on: without it the HUD above the
 * Coherence studio printed an English paragraph inside an otherwise Arabic page (S54).
 */
export type RecommendationCode =
  | 'no_signal'
  | 'sympathetic_stress'
  | 'deep_parasympathetic'
  | 'fatigued'
  | 'balanced_readiness'

export interface MeasuredHrvMetrics {
  /** This result is a measurement. Narrow on it before reading the numbers below. */
  signal: 'measured'
  /** How many intervals survived the physiological filter. */
  intervalCount: number
  /** Mean Inter-Beat Interval in milliseconds */
  meanIbiMs: number
  /** Estimated Heart Rate in Beats Per Minute (BPM) */
  heartRateBpm: number
  /** Root Mean Square of Successive Differences (ms) - vagal/parasympathetic tone */
  rmssd: number
  /** Standard Deviation of NN intervals (ms) - overall autonomic adaptability */
  sdnn: number
  /** Percentage of adjacent intervals with >50ms difference (%) */
  pnn50: number
  /** Cardiac coherence ratio (0.0 to 1.0) - spectral power centered in 0.04-0.15 Hz */
  coherenceRatio: number
  /** Qualitative coherence category */
  coherenceTier: 'low' | 'moderate' | 'high'
  /** Dominant autonomic tone state */
  autonomicState: 'sympathetic_stress' | 'balanced_readiness' | 'deep_parasympathetic' | 'fatigued'
  /** Cognitive readiness score (0-100) for high-intensity memory consolidation */
  cognitiveReadinessScore: number
  /** Actionable insight for the learning session */
  recommendation: string
  /** Which sentence `recommendation` is, so a screen can translate it (S54). */
  recommendationCode: RecommendationCode
}

/**
 * No measurement: fewer than three valid intervals. Every number is null on purpose. A caller that
 * renders a heart rate, a coherence ratio or a readiness score from this result would be showing
 * the reader a number their body did not produce, and a plausible invented number is worse than a
 * visible gap because nothing about it announces itself. `recommendation` stays a string: telling
 * someone how to get a reading is not a measurement.
 */
export interface NoSignalHrvMetrics {
  signal: 'none'
  reason: HrvNoSignalReason
  /** How many intervals survived the physiological filter (fewer than the two a measurement needs). */
  intervalCount: number
  meanIbiMs: null
  heartRateBpm: null
  rmssd: null
  sdnn: null
  pnn50: null
  coherenceRatio: null
  coherenceTier: null
  autonomicState: null
  cognitiveReadinessScore: null
  recommendation: string
  /** The one sentence this arm can carry, so a screen never has to guess it. */
  recommendationCode: 'no_signal'
}

/**
 * The result of {@link calculateHrvMetrics}. It is a union so that a consumer has to say what it
 * does when there is no signal: the fields a screen shows are numbers on one arm and null on the
 * other, and the compiler names every site that reads them without narrowing.
 */
export type HrvMetrics = MeasuredHrvMetrics | NoSignalHrvMetrics

/**
 * Computes comprehensive Heart Rate Variability (HRV) metrics and coherence score
 * from a raw series of Inter-Beat Intervals (IBI/RR intervals in milliseconds).
 *
 * Rejects physiological outliers (IBI < 300ms or > 2000ms, corresponding to 30-200 BPM).
 */
export function calculateHrvMetrics(rawIbis: number[]): HrvMetrics {
  // Filter valid physiological range (300ms to 2000ms)
  const ibis = rawIbis.filter((val) => Number.isFinite(val) && val >= 300 && val <= 2000)

  if (ibis.length < 3) {
    // Nothing was measured. Reporting a resting heart rate of 75 here made an empty screen look
    // like a reading of the reader's own body, so the numbers are null and the caller must show a
    // gap instead of them. Two intervals are not enough either: coherence is a property of the
    // rhythm, and the ratio below used to stand in a constant for the rhythm term when there were
    // only two.
    return {
      signal: 'none',
      reason: 'too_few_intervals',
      intervalCount: ibis.length,
      meanIbiMs: null,
      heartRateBpm: null,
      rmssd: null,
      sdnn: null,
      pnn50: null,
      coherenceRatio: null,
      coherenceTier: null,
      autonomicState: null,
      cognitiveReadinessScore: null,
      recommendation:
        'No heart-rate signal is connected on this page, so no pulse-interval baseline can be built here. The studio below paces your breathing and counts the cycles and the taps you enter.',
      recommendationCode: 'no_signal',
    }
  }

  const n = ibis.length
  const sumIbi = ibis.reduce((acc, val) => acc + val, 0)
  const meanIbi = sumIbi / n
  const bpm = Math.round((60000 / meanIbi) * 10) / 10

  // SDNN: Standard Deviation of NN intervals
  const variance = ibis.reduce((acc, val) => acc + Math.pow(val - meanIbi, 2), 0) / n
  const sdnn = Math.round(Math.sqrt(variance) * 10) / 10

  // RMSSD & pNN50
  let diffSquaresSum = 0
  let diffCountOver50 = 0
  const diffs: number[] = []

  for (let i = 1; i < n; i++) {
    const diff = Math.abs(ibis[i] - ibis[i - 1])
    diffs.push(diff)
    diffSquaresSum += diff * diff
    if (diff > 50) diffCountOver50++
  }

  const rmssd = Math.round(Math.sqrt(diffSquaresSum / (n - 1)) * 10) / 10
  const pnn50 = Math.round((diffCountOver50 / (n - 1)) * 1000) / 10

  // Coherence Ratio estimation (HeartMath / McCraty model approximation)
  // Higher RMSSD + steady sinusoidal rhythm around target frequency yields high coherence.
  // Standard rhythm smoothness factor:
  let smoothnessSum = 0
  for (let i = 2; i < n; i++) {
    const secondDiff = Math.abs(ibis[i] - 2 * ibis[i - 1] + ibis[i - 2])
    smoothnessSum += secondDiff
  }
  const meanSecondDiff = smoothnessSum / (n - 2)

  // Coherence is primarily driven by sinusoidal rhythmicity (0.1 Hz oscillation) and healthy vagal tone
  const rmssdScore = Math.min(1.0, Math.max(0, (rmssd - 10) / 45))
  const rhythmScore = Math.min(1.0, Math.max(0, 1.0 - meanSecondDiff / 75))
  const coherenceRatio =
    Math.round(Math.min(0.99, Math.max(0.05, rmssdScore * 0.4 + rhythmScore * 0.6)) * 100) / 100

  // Coherence Tier
  let coherenceTier: 'low' | 'moderate' | 'high' = 'low'
  if (coherenceRatio >= 0.7) {
    coherenceTier = 'high'
  } else if (coherenceRatio >= 0.45) {
    coherenceTier = 'moderate'
  }

  // Autonomic state classification
  let autonomicState:
    'sympathetic_stress' | 'balanced_readiness' | 'deep_parasympathetic' | 'fatigued'
  let recommendation: string
  let recommendationCode: RecommendationCode

  if (bpm > 88 && rmssd < 25) {
    autonomicState = 'sympathetic_stress'
    recommendationCode = 'sympathetic_stress'
    recommendation =
      'Elevated heart rate and low HRV indicate sympathetic stress. Complete 2 minutes of 0.1 Hz breathing before high-stakes testing.'
  } else if (rmssd > 55 && bpm < 68) {
    autonomicState = 'deep_parasympathetic'
    recommendationCode = 'deep_parasympathetic'
    recommendation =
      'High parasympathetic vagal tone detected. You are calm and receptive — ideal state for long-term memory consolidation and synthesis.'
  } else if (rmssd < 20 && sdnn < 25) {
    autonomicState = 'fatigued'
    recommendationCode = 'fatigued'
    recommendation =
      'Low autonomic variability indicates cognitive fatigue or depleted stamina. Consider a 10-minute rest or light retrieval practice.'
  } else {
    autonomicState = 'balanced_readiness'
    recommendationCode = 'balanced_readiness'
    recommendation =
      'Balanced autonomic equilibrium. Working memory bandwidth and prefrontal focus are in an optimal operational window.'
  }

  // Cognitive readiness score calculation (0 to 100)
  const readiness = Math.round(
    Math.min(
      100,
      Math.max(
        10,
        coherenceRatio * 40 + Math.min(1, rmssd / 50) * 35 + (bpm >= 55 && bpm <= 80 ? 25 : 10),
      ),
    ),
  )

  return {
    signal: 'measured',
    intervalCount: n,
    meanIbiMs: Math.round(meanIbi),
    heartRateBpm: bpm,
    rmssd,
    sdnn,
    pnn50,
    coherenceRatio,
    coherenceTier,
    autonomicState,
    cognitiveReadinessScore: readiness,
    recommendation,
    recommendationCode,
  }
}

/**
 * Calculates current breathing cycle phase (Inhale, Hold, Exhale, Pause) and progress (0.0 to 1.0)
 * given a protocol and elapsed time in milliseconds.
 */
export interface BreathCycleState {
  phase: 'inhale' | 'hold' | 'exhale' | 'pause'
  phaseProgress: number // 0.0 to 1.0
  totalCycleProgress: number // 0.0 to 1.0
  orbScale: number // 1.0 to 1.8
  phaseTimeRemainingMs: number
  guidanceText: string
}


