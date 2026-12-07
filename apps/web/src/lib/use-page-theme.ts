'use client'

import { useEffect, useState } from 'react'

/**
 * The page's theme, read from the document class the appearance applier sets on `<html>`.
 *
 * This existed as a local function inside `PresenceStack`, which reads it to pick a mark colour, and
 * the ink palette needs the same answer for the same reason: a colour painted outside CSS (a canvas
 * stroke, an SVG attribute, a chart) cannot resolve a `var(--…)`, so it has to know which half of its
 * pair to use. A second copy of these eight lines is how two answers drift, so there is one.
 *
 * Client-only by construction: there is no document on the server, so the first render is `light` and
 * the observer corrects it in the same frame the class lands. A caller that must not flash reads the
 * theme in an effect rather than during render.
 */
export type PageTheme = 'light' | 'dark'

export function usePageTheme(): PageTheme {
  const [theme, setTheme] = useState<PageTheme>('light')
  useEffect(() => {
    const read = () =>
      setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
    read()
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])
  return theme
}
