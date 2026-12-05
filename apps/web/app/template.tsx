import type { ReactNode } from 'react'

/**
 * Page transition. A template remounts on every navigation (a layout does not), so this wrapper
 * replays a short opacity-only fade for each new route. Opacity only, on purpose: a transform
 * here would make every page a containing block and lift cards above the shapes behind them.
 * Reduced motion is handled by the global `prefers-reduced-motion` rule, which collapses the
 * animation to nothing.
 */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>
}
