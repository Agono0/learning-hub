'use client'

/**
 * The ordinary horizontal scroller, with the cue already on it.
 *
 * `overflow-x-auto` and `.scroll-x` say a box may scroll sideways; they say nothing to the reader,
 * who sees a column cut at the card edge and reads it as broken. `ScrollFade` was the answer but it
 * was opt-in, so two of the ninety files that own a scroller used it. This is the same thing under
 * the name a caller reaches for first, so the cue is what you get by default and a bare
 * `overflow-x-auto` is a deliberate choice a file has to make and declare (tests/scroller-cue.test.ts
 * holds that line).
 *
 * Use it anywhere a table, a code block or a row of chips can outgrow its card at 360:
 *
 *   <Scroller className="-mx-1"><table …/></Scroller>
 */
import { cx } from './cx'
import { ScrollFade, type ScrollFadeProps } from './ScrollFade'

export function Scroller({ className, ...rest }: ScrollFadeProps) {
  return <ScrollFade className={cx('overflow-x-auto', className)} data-scroller="" {...rest} />
}
