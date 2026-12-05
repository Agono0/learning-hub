import { motionOK } from '@/lib/motion'

/**
 * Whether the 3D arena canvas may mount (#2594).
 *
 * The arena page and `ArenaSceneManager` both promise the DOM version only for reduced-motion and
 * e-ink readers. The page gated the canvas on `useReducedMotion()`, which covers the media query and
 * nothing else, so an e-ink reader still downloaded the three.js chunk and started the render loop.
 * `motionOK()` is the repo's single gate for both conditions; the decision lives here so it can be
 * tested without standing up the arena's session.
 */
export function canvasAllowed(reducedMotion: boolean): boolean {
  return !reducedMotion && motionOK()
}
