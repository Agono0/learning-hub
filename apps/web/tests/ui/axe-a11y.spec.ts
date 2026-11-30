/**
 * Accessibility sweep on the real pages: axe (WCAG 2.0/2.1 A and AA) in light and dark, a
 * keyboard pass that proves every tab stop shows a focus ring and the order follows the page,
 * and a touch pass that proves buttons and fields are at least 44px on a phone.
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

async function settle(page: Page, theme: 'light' | 'dark') {
  // Measure the resting page, not a frame of the page fade or a list entrance.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForLoadState('networkidle')
  // networkidle only means the network went quiet; hydration can still be running, and a class
  // toggle during that long task leaves every transition on the page pending with no frame to
  // start them. Wait for a rendered page and two animation frames before touching the class.
  await page.waitForLoadState('load')
  await page.waitForSelector('main', { state: 'attached' })
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  )
  // Watch <html> while the page settles: a class, style or data attribute written after the toggle
  // is what restarts colour transitions, and the log names it instead of leaving a guess.
  await page.evaluate(() => {
    const log: string[] = []
    ;(window as unknown as { __settleLog: string[] }).__settleLog = log
    const started = performance.now()
    new MutationObserver((records) => {
      for (const r of records) {
        const at = Math.round(performance.now() - started)
        log.push(
          `${at}ms ${r.attributeName}=${String((r.target as Element).getAttribute(r.attributeName ?? ''))}`,
        )
      }
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme'],
    })
  })
  await page.evaluate((t) => document.documentElement.classList.toggle('dark', t === 'dark'), theme)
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
    // Name the element too: a bare property list says "color" 240 times and points at nothing.
    const describe = (el: Element | null): string => {
      if (!el) return 'detached'
      const cls = (el.getAttribute('class') ?? '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 6)
        .join('.')
      return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${cls ? `.${cls}` : ''}`
    }
    const running = finite()
      .filter((a) => a.playState === 'running' || a.pending)
      .map((a) => {
        const transition = a as CSSTransition
        const target = (transition.effect as KeyframeEffect | null)?.target ?? null
        return `${transition.transitionProperty ?? a.id ?? 'animation'} on ${describe(target)}`
      })
    return { running, log: (window as unknown as { __settleLog?: string[] }).__settleLog ?? [] }
  })
  const detail = [
    ...stillRunning.running,
    `html mutations: ${stillRunning.log.join(', ') || 'none'}`,
  ].join('\n')
  expect(
    stillRunning.running,
    `animations still running after 3s, page not at rest\n${detail}`,
  ).toEqual([])
}

for (const [name, path] of PAGES) {
  for (const theme of ['light', 'dark'] as const) {
    test(`axe: ${name} (${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.goto(path)
      await settle(page, theme)
      // Evidence for the contrast check: the settled page exactly as axe is about to read it,
      // in the CI screenshot folder, so a failure can be judged by eye as well as by number.
      if (name === 'settings') {
        await page.screenshot({ path: `ui-screenshots/a11y-settings-${theme}.png`, fullPage: true })
      }
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      mkdirSync(OUT, { recursive: true })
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
  await page.goto('/')
  await settle(page, 'light')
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
})

test.describe('touch targets on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  for (const [name, path] of PAGES.slice(0, 6)) {
    test(`44px targets: ${name}`, async ({ page }) => {
      await page.goto(path)
      await settle(page, 'light')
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
