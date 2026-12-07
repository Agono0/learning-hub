'use client'

/**
 * `Reveal` — the app's only entrance wrapper.
 *
 * The component doing the work is Magic UI's `BlurFade`, vendored unchanged at
 * `@/components/magicui/blur-fade` (see `docs/motion-blueprint.md` §12.6.2). This file adds no
 * animation of its own: it passes the stagger delay through and answers one question the library
 * does not, which is what "no motion" means in this app.
 *
 * Why a wrapper rather than calling `BlurFade` directly: `useStillness()` is the app's single
 * answer to `prefers-reduced-motion`, the in-app reduced-motion switch and the e-ink theme
 * (`src/motion/capability.ts`). Under stillness the children render as they are, in a plain
 * `div`, with no `motion` element and no frame loop at all — not a faster fade. `BlurFade` on its
 * own would still mount a `motion.div` and run its transition.
 *
 * Where it belongs: a section or card arriving once, on mount or on scroll into view. Where it
 * does not: body copy, a control's label, a list row that changes as the person edits it, or
 * anything already inside a `MotionSurface` entrance (that would be two entrances on one thing).
 */

import { BlurFade } from '@/components/magicui/blur-fade'
import { useStillness } from '@/motion/capability'

/** The catalog's stagger: 60-80ms between siblings, and never more than four steps. */
const STAGGER_SECONDS = 0.07
const MAX_STEPS = 4

export interface RevealProps {
  children: React.ReactNode
  /**
   * Position among its siblings. Siblings share one `Reveal` list and differ only by this, so a
   * screen has one entrance curve rather than one per element.
   */
  index?: number
  /** Vertical travel in pixels before the element settles. 8 is the catalog's number. */
  offset?: number
  /** Reveal when scrolled into view instead of on mount. Use below the first screenful. */
  inView?: boolean
  /**
   * `false` renders the children as they are, with no motion element: for a row that was already on
   * screen when the list first painted. Pair it with `useArrivals` so only the row that arrived while
   * somebody was looking moves. Defaults to `true`.
   */
  animate?: boolean
  className?: string
}

export function Reveal({
  children,
  index = 0,
  offset = 8,
  inView = false,
  animate = true,
  className,
}: RevealProps) {
  const still = useStillness()

  if (still || !animate) {
    return <div className={className}>{children}</div>
  }

  return (
    <BlurFade
      className={className}
      delay={Math.min(index, MAX_STEPS) * STAGGER_SECONDS}
      offset={offset}
      direction="up"
      inView={inView}
      blur="6px"
      duration={0.48}
    >
      {children}
    </BlurFade>
  )
}
