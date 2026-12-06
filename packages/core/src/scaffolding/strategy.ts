/**
 * Which scaffolding stages the fading strategy actually changes.
 *
 * Kept apart from `worked-example-engine.ts` on purpose. The engine imports the calibrated problem
 * bank from `./content`, so any module that imports the engine at runtime drags that bank into its
 * bundle. A component that needs one predicate should not pay for the bank: it imports this file
 * instead, and the engine re-exports the predicate so every existing import path still works.
 */
import type { ScaffoldingStage } from './worked-example-engine'

/**
 * Does the strategy change what the learner sees at this stage?
 *
 * Only at stage 2. Stage 1 is fully worked, stage 3 fades its intermediate steps and stage 4 fades
 * everything, each decided by the stage alone. A control that offers a choice no stage consults is
 * worse than no control, so the HUD asks this instead of testing the stage itself.
 */
export function strategyChangesFading(stage: ScaffoldingStage): boolean {
  return stage === 2
}
