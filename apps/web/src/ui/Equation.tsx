'use client'
/**
 * One equation block, rendered with the same KaTeX the editor uses.
 *
 * KaTeX is 3.9 MB unpacked, so it is imported the first time a formula actually appears and never
 * on a page that holds none; the perf rule keeps it off the route bundle. Until it arrives, or if
 * the chunk fails to load, the stored tex renders as itself, so a formula is never blank and never
 * lost. The output is KaTeX's own sanitized markup with `throwOnError: false`, never raw user HTML.
 */
import React, { useEffect, useState } from 'react'

type Renderer = { renderToString: (tex: string, options?: Record<string, unknown>) => string }

function pickRenderer(mod: unknown): Renderer | null {
  const candidate = (mod as { default?: Renderer }).default ?? (mod as Renderer)
  return typeof candidate?.renderToString === 'function' ? candidate : null
}

export function Equation({ tex, display = true }: { tex: string; display?: boolean }) {
  const [html, setHtml] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (tex.trim() === '') return
    let alive = true
    void import('katex')
      .then((mod) => {
        const renderer = pickRenderer(mod)
        if (!renderer) throw new Error('no renderer')
        const out = renderer.renderToString(tex, {
          displayMode: display,
          throwOnError: false,
          strict: 'warn',
        })
        if (alive) setHtml(out)
      })
      .catch(() => {
        if (alive) setFailed(true)
      })
    return () => {
      alive = false
    }
  }, [tex, display])

  if (tex.trim() === '') return null
  if (failed || html === null)
    return (
      <code dir="ltr" className="my-1 block whitespace-pre-wrap text-sm">
        {tex}
      </code>
    )
  return (
    <div
      role="img"
      dir="ltr"
      className={display ? 'my-1 overflow-x-auto text-center' : 'inline-block'}
      // KaTeX markup (throwOnError: false), never raw user HTML.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
