/**
 * The one way a spec runs axe, so a result class cannot be dropped by a spec that forgets it.
 *
 * Two things the raw `AxeBuilder(...).analyze()` call does not do for you (#3416):
 *
 * - Dark paints a radial-gradient wash on <body> (`.dark body` in globals.css). axe cannot resolve
 *   a text colour over a gradient, so it files every element that sits on the bare page as
 *   `incomplete` (messageKey bgGradient, ratio 0) and never judges it. A spec that fails only on
 *   `violations` then passes without those elements being measured at all. The wash is decoration
 *   over the solid page colour, so the audit reads that colour: the same page with the gradient
 *   off.
 * - What axe still cannot judge is returned as `unjudged`, written beside the violations and put on
 *   the test report as an annotation, so a skipped element is visible instead of reading as a
 *   pass. It does not fail the test: `incomplete` also holds nodes that need a person (overlap,
 *   image backgrounds). A spec that wants to fail on them reads `unjudged`.
 *
 * Not covered: nodes over a background image, and every rule outside the tag set below.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { test, type Page } from '@playwright/test'

export const AXE_OUT = 'ui-screenshots/a11y'
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

export interface UnjudgedNode {
  target: unknown
  reason: string | undefined
  html: string
}

export async function runAxe(page: Page, opts: { name: string; theme: 'light' | 'dark' }) {
  await page.addStyleTag({ content: '.dark body { background-image: none !important }' })
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()
  mkdirSync(AXE_OUT, { recursive: true })
  const stem = `${AXE_OUT}/axe-${opts.name}-${opts.theme}`

  const unjudged: UnjudgedNode[] = results.incomplete
    .filter((v) => v.id === 'color-contrast')
    .flatMap((v) =>
      v.nodes.map((n) => ({
        target: n.target,
        reason: n.any[0]?.data?.messageKey ?? n.any[0]?.message,
        html: n.html.slice(0, 160),
      })),
    )
  writeFileSync(`${stem}-unjudged.json`, JSON.stringify(unjudged, null, 2))
  test.info().annotations.push({
    type: 'color-contrast not judged by axe',
    description: `${unjudged.length} element(s), see ${stem}-unjudged.json`,
  })

  writeFileSync(
    `${stem}.json`,
    JSON.stringify(
      results.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.slice(0, 6).map((n) => ({
          target: n.target,
          html: n.html.slice(0, 200),
          why: n.any[0]?.message ?? n.all[0]?.message ?? n.none[0]?.message,
        })),
      })),
      null,
      2,
    ),
  )
  return { results, violations: results.violations, unjudged }
}
