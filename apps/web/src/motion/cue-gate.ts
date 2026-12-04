/**
 * The cue gate (MO-4). Reads `packages/core/src/motion/cues.ts` so the rule "every meaningful
 * motion is paired with a cue that is not motion" is checked against the registry instead of
 * living in a document.
 *
 * Tests and `scripts/motion-report.mjs` only: like `surface-notes.ts` this must never be
 * imported by app code.
 */
import { cueErrors, type CuePairing, type MotionCue } from '@learning-hub/core/motion/cues'
import type { MotionArchetype } from './surfaces'
import type { MotionSurfaceCue } from './surface-notes'

/** The motion each archetype performs, in the vocabulary of the cue rules. */
const MOTION_OF: Record<MotionArchetype, MotionCue> = {
  entrance: 'fade',
  'list-stagger': 'fade',
  'masked-reveal': 'fade',
  press: 'pulse',
  'shared-layout': 'slide-in',
  'scrub-story': 'slide-in',
  static: 'none',
}

/** The cues an archetype may be paired with. */
const CUES_FOR: Record<MotionArchetype, readonly MotionSurfaceCue[]> = {
  entrance: ['content-in-place'],
  'list-stagger': ['content-in-place'],
  'masked-reveal': ['content-in-place'],
  press: ['pressed-state'],
  'shared-layout': ['position-change'],
  'scrub-story': ['content-in-place'],
  static: [],
}

/** Problems with one surface's cue; empty when the pairing passes the rules. */
export function surfaceCueErrors(
  archetype: MotionArchetype,
  cue: MotionSurfaceCue | undefined,
): string[] {
  if (archetype === 'static') return cue === undefined ? [] : ['static surface declares a cue']
  if (cue === undefined) return ['moving surface has no cue']
  if (!CUES_FOR[archetype].includes(cue)) return [`cue "${cue}" does not fit ${archetype}`]
  const pairing: CuePairing = {
    state: archetype,
    motion: MOTION_OF[archetype],
    label: null,
    shape: cue,
    sound: null,
    conveysValue: false,
    colourOnly: false,
  }
  return cueErrors(pairing)
}
