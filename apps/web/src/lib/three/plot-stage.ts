/**
 * Growth drawn for a stored forest plot stage (spec 07/MKT-40200). Before this
 * only `sapling` was told apart and `growing` drew as a full tree.
 * `withered` still draws full: its own look is a design decision (MKT-40200.2).
 */
export function plotGrowth(stage: string | undefined): number {
  switch (stage) {
    case 'sapling':
      return 0.3
    case 'growing':
      return 0.6
    default:
      return 1
  }
}
