'use client'

/**
 * Maths inside a plain-text field: a card's front, back, cloze line, options or a proof step.
 *
 * A note's markdown reaches remark-math and renders a formula; a card's text is a bare string, so
 * before this the learner saw `$x^2$` on the card, then `x²` on the same sentence in a note. This
 * renders the segments {@link splitMath} returns through KaTeX, with three properties the review
 * screen needs:
 *
 *  - **Nothing is downloaded until a formula appears.** KaTeX is 3.9 MB unpacked and the perf rule
 *    (SPD-003) keeps it off every route bundle, so it is imported with `import()` the first time a
 *    face actually holds maths, and the card shows its own words until then. A card without maths
 *    never loads it at all.
 *  - **The text is never lost.** Before KaTeX arrives, or if it fails to load, the string renders
 *    exactly as stored, delimiters and all: a card is never blank while a script loads.
 *  - **A formula is one object.** Each formula is its own `dir="ltr"` box, so it keeps its
 *    left-to-right order inside an Arabic card, and print CSS keeps it off a sheet break.
 *
 * KaTeX output is its own sanitized markup (`throwOnError: false`, `trust` off), the same content
 * rehype-katex produces for a note — never raw user HTML.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { hasMath, splitMath, type MathSegment } from '@learning-hub/core/notation'

/** The slice of KaTeX's surface this component uses. */
export interface MathRenderer {
  renderToString(tex: string, options?: Record<string, unknown>): string
}

let katexPromise: Promise<MathRenderer | null> | null = null

/**
 * Load KaTeX once for the whole session. A failed load resolves to null and is remembered, so a
 * blocked or offline chunk does not retry on every card.
 */
function loadMathRenderer(): Promise<MathRenderer | null> {
  if (!katexPromise) {
    katexPromise = import('katex')
      .then((mod) => {
        const candidate =
          (mod as unknown as { default?: MathRenderer }).default ?? (mod as unknown as MathRenderer)
        return typeof candidate?.renderToString === 'function' ? candidate : null
      })
      .catch(() => null)
  }
  return katexPromise
}

/** One formula as KaTeX markup, or null when the renderer refuses it. */
export function mathSegmentHtml(
  renderer: MathRenderer,
  tex: string,
  display: boolean,
): string | null {
  try {
    return renderer.renderToString(tex, {
      displayMode: display,
      throwOnError: false,
      // A learner typing a half-remembered command should see it typeset, not a console warning
      // per keystroke; an unknown command still renders as red text inside the formula.
      strict: 'ignore',
    })
  } catch {
    return null
  }
}

/** The delimiters a formula had, so a refused one can fall back to what the learner wrote. */
function rawSegment(segment: MathSegment): string {
  if (segment.kind === 'inline') return `$${segment.value}$`
  if (segment.kind === 'display') return `$$${segment.value}$$`
  return segment.value
}

export interface MathTextProps {
  /** The stored string: literal text with `$…$`, `$$…$$`, `\(…\)` or `\[…\]` formulas in it. */
  text: string
  /** Applied to the wrapper, so a caller keeps its own type scale and wrapping. */
  className?: string
  /** Test seam: a renderer to use instead of the lazily imported KaTeX. */
  renderer?: MathRenderer
}

/**
 * A string rendered with its formulas typeset.
 *
 * Renders a `span` (never a block element) so it can sit inside the existing face markup unchanged,
 * and so a display formula keeps working where a `div` is not allowed.
 */
export function MathText({ text, className, renderer }: MathTextProps) {
  const segments = useMemo(() => splitMath(text), [text])
  const maths = useMemo(() => hasMath(text), [text])
  const [loaded, setLoaded] = useState<MathRenderer | null>(renderer ?? null)

  useEffect(() => {
    if (renderer || !maths) return
    let alive = true
    void loadMathRenderer().then((next) => {
      if (alive && next) setLoaded(next)
    })
    return () => {
      alive = false
    }
  }, [maths, renderer])

  // No formula, or no renderer yet: the stored words, unchanged.
  if (!maths || !loaded) return <span className={className}>{text}</span>

  return (
    <span className={className}>
      {segments.map((segment, index) => {
        if (segment.kind === 'text')
          return <React.Fragment key={index}>{segment.value}</React.Fragment>
        const html = mathSegmentHtml(loaded, segment.value, segment.kind === 'display')
        if (html === null) return <React.Fragment key={index}>{rawSegment(segment)}</React.Fragment>
        return (
          <span
            key={index}
            dir="ltr"
            data-math={segment.kind}
            className={segment.kind === 'display' ? 'math-display' : 'math-inline'}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )
      })}
    </span>
  )
}

export default MathText
