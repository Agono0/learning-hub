import type { ScaffoldingStage } from './worked-example-engine'

/**
 * Does the strategy change what the learner sees at this stage?
 *
 * Only at stage 2. Stage 1 is fully worked, stage 3 fades its intermediate steps and stage 4 fades
 * everything, each decided by the stage alone. A control that offers a choice no stage consults is
 * worse than no control, so the HUD asks this instead of testing the stage itself.
 *
 * It lives in its own dependency-free module so the HUD that asks the question does not pull the
 * scaffolding engine - and the calibrated content table behind it - onto every route that renders
 * the HUD. The import of ScaffoldingStage above is a type-only import, so it emits nothing.
 */
export function strategyChangesFading(stage: ScaffoldingStage): boolean {
  return stage === 2
}
