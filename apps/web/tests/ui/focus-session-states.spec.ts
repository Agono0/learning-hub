import { expect, test, type Locator, type Page } from '@playwright/test'
import {
  NOTE_TEXT,
  SESSION_STATE_KEY,
  T0,
  blockToday,
  installFocusApi,
  legacyRunning,
  newApi,
  savedSession,
  sixPastMornings,
  type FocusApi,
} from './focus-fixtures'
import {
  applyLook,
  applyViewport,
  fitsViewport,
  prepare,
  shotPath,
  type Look,
} from './studios-shots-helpers'

/**
 * The /focus session states, shot: draft, countdown, running (with the notes panel open), break
 * (fixed and open-ended), wrap-up (short and full), reflection, restore offer and the notes list with
 * one note. Matrix: 1280 dark, 390 dark, 390 light, 390 Arabic. Only the API is stubbed and the
 * clock is Playwright's; the page, the lifecycle and the catalog copy are the real ones.
 *
 * Every frame asserts three things: the page does not scroll sideways, an h1 is present, and no
 * rendered string or accessible label looks like a raw catalog key (a dotted token such as
 * `focus.wrapup.title`). The assertions are soft, so a wrong frame is still shot and the run still
 * fails at the end.
 *
 * Run: npm run test:ui --workspace @learning-hub/web -- tests/ui/focus-session-states.spec.ts
 * (LH_PROD=1 against a production build, as ui-shots.yml does). Shots land in ui-screenshots/ as
 * focus-<state>-<light|dark>[-rtl][-390].png.
 */

const LOOKS: Look[] = [
  { theme: 'dark', rtl: false },
  { theme: 'dark', rtl: false, width: 390 },
  { theme: 'light', rtl: false, width: 390 },
  { theme: 'dark', rtl: true, width: 390 },
]

const lookName = (look: Look) => `${look.width ?? 1280} ${look.theme}${look.rtl ? ' arabic' : ''}`

/** A dotted catalog key rendered as text: `focus.wrapup.title`, `c4c.end.repeatNote`. */
const DOTTED_KEY = /^[a-z][A-Za-z0-9]+(?:\.[A-Za-z0-9-]+)+$/

async function dottedKeys(page: Page): Promise<string[]> {
  const raw = await page.evaluate(() => {
    const texts = [document.body.innerText]
    for (const el of Array.from(document.querySelectorAll('[aria-label],[placeholder],[title]'))) {
      for (const attr of ['aria-label', 'placeholder', 'title']) {
        const value = el.getAttribute(attr)
        if (value) texts.push(value)
      }
    }
    return texts
  })
  const found = new Set<string>()
  for (const text of raw) {
    for (const token of text.split(/\s+/)) {
      const word = token.replace(
        /^[("'\u201c\u201d.,:;!?\u060c\u061b]+|[)"'\u201c\u201d.,:;!?\u060c\u061b]+$/g,
        '',
      )
      if (DOTTED_KEY.test(word)) found.add(word)
    }
  }
  return [...found]
}

/** English UI strings that moved into the foc-phone catalog lane: none may show in an Arabic frame. */
const ENGLISH_UI = [
  'Focus Studio',
  'Protected deep work',
  'Breathing break',
  'Immersive scene',
  'One task only',
  'Pre-session phone protocol',
  'Phone in another room',
  'Notifications off on every',
  'tab switches',
  'End early',
  'Log relapse',
  '3D Forest',
  '2D Calm',
  '3D Sanctuary',
]

/** Phone frames: the draft's Start sits inside the first screen, and an Arabic frame has no English UI. */
async function phoneChecks(page: Page, label: string, state: string, look: Look) {
  if (look.width === 390 && state === 'draft') {
    const start = await page.getByTestId('focus-start').boundingBox()
    const height = page.viewportSize()?.height ?? 844
    expect
      .soft(
        start !== null && start.y + start.height <= height,
        `${label}: Start in the first screen`,
      )
      .toBe(true)
  }
  if (look.rtl) {
    const body = await page.evaluate(() => document.body.innerText)
    const found = ENGLISH_UI.filter((text) => body.includes(text))
    expect.soft(found, `${label}: English UI strings in an Arabic frame`).toEqual([])
  }
}

/** The three assertions, then the shot. Soft, so the pixels exist even when an assertion fails. */
async function frame(page: Page, state: string, look: Look) {
  await page.waitForTimeout(400)
  const label = `${state} (${lookName(look)})`
  await expect.soft(page.locator('h1').first(), `${label}: an h1`).toBeVisible()
  expect.soft(await fitsViewport(page), `${label}: no horizontal overflow`).toBe(true)
  expect.soft(await dottedKeys(page), `${label}: raw catalog keys on screen`).toEqual([])
  await phoneChecks(page, label, state, look)
  await page.screenshot({ path: shotPath('focus', state, look), fullPage: true })
}

async function open(page: Page, look: Look, api: FocusApi, savedState?: unknown) {
  await page.clock.install({ time: T0 })
  await installFocusApi(page, api)
  await prepare(page, look)
  await page.addInitScript(
    ([key, value]) => {
      window.localStorage.setItem('lh-onboarding-dismissed', '1')
      if (value) window.localStorage.setItem(key, value)
    },
    [SESSION_STATE_KEY, savedState ? JSON.stringify(savedState) : ''] as const,
  )
  await applyViewport(page, look)
  await page.goto('/focus')
  await expect(page.locator('h1').first()).toBeVisible({ timeout: 60_000 })
  await applyLook(page, look)
}

/** The start summary: the panel that holds the length input and the draft's lines (F2). It starts
 * nothing itself: the page's one start control is the block card's button above it (F1). */
const summaryOf = (page: Page): Locator => page.getByTestId('focus-start-summary')

/** The running bar: break, discard and notes, in that order. It is found by its test id, not by a
 * colour: the discard button's `border-rose-300` became `border-danger-strong` in the token
 * migration, and a selector that named a palette stopped seeing a bar that was still there. */
const runningBar = (page: Page): Locator => page.getByTestId('focus-running-bar')

async function startSession(page: Page) {
  await page.getByTestId('focus-start').click()
}

for (const look of LOOKS) {
  test.describe(`focus states, ${lookName(look)}`, () => {
    test('draft with a suggestion, then countdown, running, notes, fixed break and the full wrap-up', async ({
      page,
    }) => {
      const api = newApi({ past: sixPastMornings() })
      await open(page, look, api)
      await openMore(page)

      // Draft: the day has no block, so the strip is empty and the suggestion line sits above the summary.
      const suggestion = page.getByTestId('focus-suggestion')
      await expect(suggestion).toBeVisible({ timeout: 30_000 })
      await frame(page, 'draft', look)

      // Accepting prefills the task and length and starts nothing (F18).
      await suggestion.locator('button').first().click()
      await expect(summaryOf(page).locator('input[type="number"]')).toHaveValue('25')
      // A ten second countdown so the frame is not gone before it is shot.
      await summaryOf(page)
        .locator('select:has(option[value="3"]):not(:has(option[value="open"]))')
        .selectOption('10')
      await startSession(page)

      const countdown = page.locator('button:has(span.text-7xl)')
      await expect(countdown).toBeVisible({ timeout: 30_000 })
      await frame(page, 'countdown', look)
      await countdown.click()

      await expect(runningBar(page)).toBeVisible({ timeout: 30_000 })
      await frame(page, 'running', look)

      // The notes panel opens over the running session and the timer is untouched.
      await runningBar(page).locator(':scope > button').nth(2).click()
      await page.locator('section.panel textarea').first().fill(NOTE_TEXT)
      await page.waitForTimeout(1500)
      await frame(page, 'running-notes', look)
      await page.locator('section.panel:has(textarea) button.bg-hub-accent').first().click()

      // A break of the fixed length (5 min is the default).
      await runningBar(page).locator(':scope > button').first().click()
      await expect(page.locator('p.text-4xl.tabular-nums')).toBeVisible()
      await frame(page, 'break-fixed', look)
      await page.locator('section:has(p.text-4xl) button').first().click()
      await expect(runningBar(page)).toBeVisible()

      // The plan changes in another tab while the session runs: a block appears. Nothing is said
      // until the wrap-up (F17).
      api.blocks = [blockToday(41, 'Organic chemistry', 11, 1)]
      const refetched = page.waitForResponse((r) => /\/api\/planner\/blocks/.test(r.url()))
      await page.clock.fastForward(6 * 60 * 1000)
      await refetched
      await page.waitForTimeout(500)

      // Past the planned length: the legacy timer ends the session and the wrap-up opens.
      await page.clock.fastForward(25 * 60 * 1000)
      const wrapUp = page.locator('section.panel.p-6', { has: page.locator('h2') })
      await expect(wrapUp).toBeVisible({ timeout: 30_000 })
      const reflection = page.locator('section.panel', {
        has: page.locator('textarea:not(#wrapup-note)'),
      })
      await expect(reflection).toBeVisible()
      await frame(page, 'reflection', look)
      await reflection.locator('button').first().click()
      await expect(reflection).toHaveCount(0)
      await frame(page, 'wrap-up-full', look)
    })

    test('open-ended break', async ({ page }) => {
      await open(page, look, newApi())
      await openMore(page)
      await summaryOf(page).locator('select:has(option[value="open"])').selectOption('open')
      await startSession(page)
      await expect(runningBar(page)).toBeVisible({ timeout: 30_000 })
      await runningBar(page).locator(':scope > button').first().click()
      await expect(page.locator('section.panel:has(p.text-lg.font-medium)')).toBeVisible()
      await expect(page.locator('p.text-4xl.tabular-nums')).toHaveCount(0)
      await frame(page, 'break-open', look)
    })

    test('draft with two blocks on the plan strip', async ({ page }) => {
      await open(
        page,
        look,
        newApi({
          past: sixPastMornings(),
          blocks: [
            blockToday(41, 'Organic chemistry', 10, 1),
            blockToday(42, 'Calculus problem set', 14, 2),
          ],
        }),
      )
      await expect(page.getByTestId('focus-plan')).toBeVisible({ timeout: 30_000 })
      // A day with a block gets no suggestion line.
      await expect(page.getByTestId('focus-suggestion')).toHaveCount(0)
      await frame(page, 'draft-plan', look)
    })

    test('restore offer', async ({ page }) => {
      const api = newApi({ running: legacyRunning(30, 60) })
      await open(page, look, api, savedSession(30, 10 * 60, 60))
      await openMore(page)
      await expect(page.locator('section.panel p[role="status"]').first()).toBeVisible({
        timeout: 30_000,
      })
      await frame(page, 'restore-offer', look)
    })

    test('short wrap-up: a restored session closed under two minutes', async ({ page }) => {
      const api = newApi({ running: legacyRunning(5, 60) })
      await open(page, look, api, savedSession(14 * 60, 90, 25))
      await openMore(page)
      await expect(page.locator('section.panel.p-6').first()).toBeVisible({ timeout: 30_000 })
      await frame(page, 'wrap-up-short', look)
    })

    test('wrap-up of a restored, interrupted session with the remaining minutes offered', async ({
      page,
    }) => {
      const api = newApi({ running: legacyRunning(5, 60) })
      await open(page, look, api, savedSession(14 * 60, 12 * 60, 25))
      await openMore(page)
      await expect(page.locator('[data-continue-offer]')).toBeVisible({ timeout: 30_000 })
      await frame(page, 'wrap-up-interrupted', look)
    })

    test('notes list with one note', async ({ page }) => {
      const api = newApi({
        notes: [
          {
            id: 'note-1',
            sessionId: 'rec-1',
            kind: 'note',
            body: NOTE_TEXT,
            offsetSeconds: 754,
            inBreak: false,
            subjectLabel: null,
            createdAt: new Date(2026, 11, 4, 9, 12, 0).toISOString(),
            editedAt: null,
          },
        ],
      })
      await open(page, look, api)
      await openMore(page)
      await page
        .locator('details > summary')
        .filter({ hasText: /Session notes|ملاحظات الجلسات/ })
        .click()
      await expect(page.getByText(NOTE_TEXT)).toBeVisible({ timeout: 30_000 })
      await frame(page, 'notes-list', look)
    })
  })
}

/**
 * F25: the four empty and broken states. Each has a rule that says what it must not do - an empty
 * area where a prompt would be a nag, words where a box would be a blank, the default scene named
 * when the one the session was in is gone, and a session that keeps running when its block is
 * deleted - and none of them had been rendered or shot.
 */
const EMPTY_LOOK: Look = { theme: 'dark', rtl: false, width: 390 }

test.describe('the empty and broken states, 390', () => {
  test('a day with no plan: no strip, no suggestion, and no prompt to plan', async ({ page }) => {
    // Nothing planned today and no history to suggest from: both lines have nothing to say.
    await open(page, EMPTY_LOOK, newApi())
    await expect(page.getByTestId('focus-plan')).toHaveCount(0)
    await expect(page.getByTestId('focus-suggestion')).toHaveCount(0)
    // AMB-1800 rule 4: an empty area, never a prompt to plan.
    const body = await page.evaluate(() => document.body.innerText.toLowerCase())
    expect(body).not.toContain('plan your day')
    await frame(page, 'no-plan', EMPTY_LOOK)
  })

  test('no notes and no history: both lists say so in words', async ({ page }) => {
    await open(page, EMPTY_LOOK, newApi())
    await openMore(page)
    await page
      .locator('details > summary')
      .filter({ hasText: /Session notes|ملاحظات الجلسات/ })
      .click()
    await expect(page.getByText('Notes you write during a block land here.')).toBeVisible()
    await page
      .locator('details > summary')
      .filter({ hasText: /Session history|سجل الجلسات/ })
      .click()
    await expect(page.getByText('Finished blocks land here')).toBeVisible()
    await frame(page, 'empty-lists', EMPTY_LOOK)
  })

  test('a scene that no longer exists: the fallback is named, not silent', async ({ page }) => {
    // The session was in a scene the app no longer has (F10, AMB-2900 rule 5).
    await page.route(/\/api\/scenes(\?.*)?$/, (route) =>
      route.fulfill({ json: { scenes: [{ name: 'Rain' }] } }),
    )
    const api = newApi({ running: legacyRunning(5, 60) })
    await open(page, EMPTY_LOOK, api, savedSession(14 * 60, 90, 25, 'Vanished meadow'))
    await openMore(page)
    await expect(
      page.getByText('That scene is no longer available. The default scene is playing.'),
    ).toBeVisible({ timeout: 30_000 })
    await frame(page, 'restore-scene-gone', EMPTY_LOOK)
  })

  test('a block deleted mid-session takes its line away and leaves the session running', async ({
    page,
  }) => {
    const api = newApi({ blocks: [blockToday(41, 'Organic chemistry', 11, 1)] })
    await open(page, EMPTY_LOOK, api)
    await openMore(page)
    await startSession(page)
    await expect(runningBar(page)).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('focus-plan')).toBeVisible()
    // The block is deleted in another tab (F17): the line goes, the session does not.
    api.blocks = []
    const refetched = page.waitForResponse((r) => /\/api\/planner\/blocks/.test(r.url()))
    await page.clock.fastForward(6 * 60 * 1000)
    await refetched
    await expect(page.getByTestId('focus-plan')).toHaveCount(0)
    await expect(runningBar(page)).toBeVisible()
    await frame(page, 'plan-block-deleted', EMPTY_LOOK)
  })
})

/**
 * The page's settings drawer ("More tools"), by test id.
 *
 * It used to be the first `<details>` on the page and the session panel itself lived behind it, so
 * every state inside a session needed this click first. The session states are on the page now; the
 * drawer holds the settings groups, and the tests that assert something inside it open it here.
 */
async function openMore(page: Page) {
  const drawer = page.getByTestId('focus-more')
  const isOpen = () => drawer.evaluate((el) => (el as HTMLDetailsElement).open)
  if (await isOpen()) return
  await drawer.locator('summary').click()
  await expect.poll(isOpen).toBe(true)
}
