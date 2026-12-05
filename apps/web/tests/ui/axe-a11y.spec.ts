/**
 * Accessibility sweep on the real pages, AXS-101 in
 * docs/product-spec/69-a11y-sweep-as-built/01-a11y-sweep-and-reachability.md.
 *
 * Scope, so the next reader does not take it for wider than it is: axe runs on the eight routes in
 * PAGES, once light and once dark, with the WCAG 2.0/2.1 A and AA tag set only, on the resting page
 * with no overlay open, in the default locale and direction. Only `serious` and `critical`
 * violations fail the test; moderate and minor findings are written to the artifact and never
 * block. Adding a page means adding it to PAGES.
 *
 * Two narrower passes run beside it: a keyboard pass on `/` alone that proves every tab stop shows
 * a focus ring in both directions, and a 44px touch-target pass on the first six routes at 390x844.
 *
 * The axe results of every page are also written to ui-screenshots/a11y/ so CI uploads them with
 * the other screenshots, which makes a failure readable without re-running anything.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const OUT = 'ui-screenshots/a11y'
const PAGES = [
  ['dashboard', '/'],
  ['courses', '/courses'],
  ['decks', '/decks'],
  ['review', '/review'],
  ['planner', '/planner'],
  ['reading', '/reading'],
  ['settings', '/settings'],
  ['metrics', '/metrics'],
] as const

/**
 * Fix the theme before the page loads, instead of switching the class after it settled.
 *
 * The theme is a stored preference: the init script in app/layout.tsx reads `lh-theme` and paints
 * the first frame with it, and ThemeSync re-applies `/api/settings`'s `theme` once that query
 * lands. A class toggled from the test after load is therefore a second, competing source of
 * truth — and when the settings query answers late (a refetch, or a first response that lost the
 * race with networkidle) it puts the theme back and starts a few hundred colour transitions under
 * axe's feet. Setting the preference in storage and pinning the same value in the settings
 * response keeps one theme for the whole life of the page, so there is no theme switch to sample
 * mid-flight. Only `theme` is overridden; every other settings field stays the server's.
 */
async function useTheme(page: Page, theme: 'light' | 'dark') {
  await page.addInitScript((t) => {
    try {
      window.localStorage.setItem('lh-theme', t)
    } catch {
      // ignore storage restrictions
    }
  }, theme)
  await page.route('**/api/settings', async (route) => {
    const response = await route.fetch()
    const body = (await response.json()) as { settings?: Record<string, unknown> }
    body.settings = { ...(body.settings ?? {}), theme }
    await route.fulfill({ response, json: body })
  })
}

async function settle(page: Page) {
  // Measure the resting page, not a frame of the page fade or a list entrance.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForLoadState('networkidle')
  // Hydration finishes after the markup arrives: the page is settled once <main> is in the tree
  // and a frame has been painted from it. Two frames is the resting layout.
  await page.locator('main').first().waitFor({ state: 'attached' })
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  )
  // The page fade and the shapes finish in well under this.
  await page.waitForTimeout(400)
  // Colour transitions started by the theme switch must be over before axe samples colours. On a
  // busy runner they can still be mid-flight after the fixed wait, and axe then measures a blend
  // of the dark and light palettes that belongs to neither theme (seen as 1.1 to 1.25:1 on the
  // settings page). Waiting for every running animation to finish measures the resting page.
  // Only finite animations are awaited: a looping one (a spinner) never finishes and would hang
  // the wait. A delayed transition is still pending in getAnimations(), so it is covered. The
  // wait is bounded at 3s; if it is reached while finite animations are still running the page
  // is not at rest, so the test fails with their names instead of sampling a half-faded page.
  const stillRunning = await page.evaluate(async () => {
    const finite = () =>
      document.getAnimations().filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
    await Promise.race([
      Promise.all(finite().map((a) => a.finished.catch(() => undefined))),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ])
    return finite()
      .filter((a) => a.playState === 'running' || a.pending)
      .map((a) => {
        const name = (a as CSSTransition).transitionProperty ?? a.id ?? 'animation'
        const target = (a.effect as KeyframeEffect | null)?.target as Element | null
        if (!target) return name
        const classes = (target.getAttribute('class') ?? '')
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 6)
        const id = target.id ? `#${target.id}` : ''
        const testId = target.getAttribute('data-testid')
        return `${name} on ${target.tagName.toLowerCase()}${id}${classes.length ? `.${classes.join('.')}` : ''}${testId ? `[data-testid=${testId}]` : ''}`
      })
  })
  expect(stillRunning, 'animations still running after 3s, page not at rest').toEqual([])
}

for (const [name, path] of PAGES) {
  for (const theme of ['light', 'dark'] as const) {
    test(`axe: ${name} (${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 })
      await useTheme(page, theme)
      await page.goto(path)
      await settle(page)
      // Evidence for the contrast check: the settled page exactly as axe is about to read it,
      // in the CI screenshot folder, so a failure can be judged by eye as well as by number.
      if (name === 'settings') {
        await page.screenshot({ path: `ui-screenshots/a11y-settings-${theme}.png`, fullPage: true })
      }
      // Dark paints a radial-gradient wash on <body> (`.dark body` in globals.css). axe cannot
      // resolve a text colour against a gradient, so it files every element that sits on the bare
      // page as `incomplete` (messageKey bgGradient, ratio 0) and never judges it. Only
      // `violations` fail this test, so dark passed without those elements being measured at all
      // (#3416: the first-run "Next" badge). The wash is decoration over the solid page colour, so
      // the audit reads the solid colour: the same surface with the gradient off.
      await page.addStyleTag({ content: '.dark body { background-image: none !important }' })
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      mkdirSync(OUT, { recursive: true })
      // What axe could not judge is evidence too: keep it in the artifact and on the test report,
      // so an element that was skipped is visible instead of reading as a pass.
      const unjudged = results.incomplete
        .filter((v) => v.id === 'color-contrast')
        .flatMap((v) =>
          v.nodes.map((n) => ({
            target: n.target,
            reason: n.any[0]?.data?.messageKey ?? n.any[0]?.message,
            html: n.html.slice(0, 160),
          })),
        )
      writeFileSync(`${OUT}/axe-${name}-${theme}-unjudged.json`, JSON.stringify(unjudged, null, 2))
      test.info().annotations.push({
        type: 'color-contrast not judged by axe',
        description: `${unjudged.length} element(s), see ${OUT}/axe-${name}-${theme}-unjudged.json`,
      })
      writeFileSync(
        `${OUT}/axe-${name}-${theme}.json`,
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
      const blocking = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      )
      const summary = blocking.map(
        (v) =>
          `${v.id} x${v.nodes.length} (${v.help})\n` +
          v.nodes
            .slice(0, 3)
            .map(
              (n) =>
                `   ${n.target.join(' ')} :: ${n.html.slice(0, 160)} :: ${(n.any[0]?.message ?? n.all[0]?.message ?? n.none[0]?.message ?? '').slice(0, 160)}`,
            )
            .join('\n'),
      )
      expect(summary, summary.join('\n')).toEqual([])
    })
  }
}

test('keyboard: every tab stop shows a focus ring and the order follows the page', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await useTheme(page, 'light')
  await page.goto('/')
  await settle(page)
  const stops: { name: string; ring: boolean; top: number; left: number }[] = []
  for (let i = 0; i < 14; i += 1) {
    await page.keyboard.press('Tab')
    stops.push(
      await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null
        if (!el || el === document.body) return { name: 'body', ring: true, top: 0, left: 0 }
        const cs = getComputedStyle(el)
        const r = el.getBoundingClientRect()
        const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2
        const shadow = cs.boxShadow !== 'none'
        return {
          name: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40),
          ring: outline || shadow,
          top: Math.round(r.top),
          left: Math.round(r.left),
        }
      }),
    )
  }
  const noRing = stops.filter((s) => !s.ring).map((s) => s.name)
  expect(noRing, `tab stops without a visible focus ring: ${noRing.join(', ')}`).toEqual([])
  // Focus must always land somewhere real: never leave the document on <body> mid-sequence.
  expect(stops.filter((s) => s.name === 'body').length).toBeLessThan(2)
  // Order: the recorded tops must read down the page, allowing 2px of rounding (AXS-102 rule 6).
  const real = stops.filter((s) => s.name !== 'body')
  const stepsBack = real.filter((s, i) => i > 0 && s.top < real[i - 1].top - 2).map((s) => s.name)
  expect(stepsBack, `tab stops that step back up the page: ${stepsBack.join(', ')}`).toEqual([])
  // Reverse pass: Shift+Tab from the fourteenth stop walks back over the same stops (AXS-102 rule 7).
  const back: string[] = []
  for (let i = 0; i < 13; i += 1) {
    await page.keyboard.press('Shift+Tab')
    back.push(
      await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null
        if (!el || el === document.body) return 'body'
        return (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40)
      }),
    )
  }
  expect(back, 'Shift+Tab does not return over the forward stops in reverse').toEqual(
    stops
      .slice(0, 13)
      .map((s) => s.name)
      .reverse(),
  )
})

test.describe('touch targets on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  for (const [name, path] of PAGES.slice(0, 6)) {
    test(`44px targets: ${name}`, async ({ page }) => {
      await useTheme(page, 'light')
      await page.goto(path)
      await settle(page)
      const small = await page.evaluate(() => {
        const out: string[] = []
        const sel = 'button, [role="button"], input:not([type="hidden"]), select, textarea, summary'
        for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) {
          const r = el.getBoundingClientRect()
          const cs = getComputedStyle(el)
          if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden') continue
          // Checkboxes and radios are hit through their label.
          if (el instanceof HTMLInputElement && ['checkbox', 'radio'].includes(el.type)) continue
          if (Math.min(r.width, r.height) < 43.5) {
            out.push(
              `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`,
            )
          }
        }
        return out
      })
      expect(small, `targets under 44px:\n${small.join('\n')}`).toEqual([])
    })
  }
})
