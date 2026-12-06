import type { ScaffoldingStage } from './worked-example-engine'

/**
 * Stage 2 is the only stage where the fading strategy changes what a student
 * sees; stages 1 and 3 render the same panel whatever the strategy is.
 *
 * This lives in its own dependency-free module so the HUD that asks the
 * question can import it without pulling the scaffolding engine (and the
 * calibrated content tables behind it) into every route that renders the HUD.
 * It imports only a type, so nothing is emitted for that import.
 */
export function strategyChangesFading(stage: ScaffoldingStage): boolean {
  return stage === 2
}
