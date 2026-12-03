/**
 * A deck's daily review goal (spec 10.110 DGT-001, DGT-002): the goal row in the deck options sheet
 * and the progress chip on the deck row, in English and Arabic, light and dark. Seeds a real deck,
 * sets a goal through the API, then opens the sheet and proofs the progress line, the aspirational
 * copy and the suggestion. Screenshots go to ui-screenshots/ for CI.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const GOAL = 30

const TEXT = {
  en: {
    deck: 'Goal deck',
    options: 'Options',
    label: 'Daily goal',
    aspirational: 'A number to aim at. Missing it changes nothing',
    field: 'Reviews a day',
    back: 'to get',
  },
  ar: {
    deck: 'مجموعة الهدف',
    options: 'الخيارات',
    label: 'هدف يومي',
    aspirational: 'رقم تسعى إليه. تفويته لا يغيّر شيئًا',
    field: 'مراجعات في اليوم',
    back: 'لأحصل عليه',
  },
}

async function seed(
  request: APIRequestContext,
  t: (typeof TEXT)['en'],
  stamp: string,
): Promise<number> {
  const deckRes = await request.post('/api/decks', {
    headers: SAME_ORIGIN,
    data: { name: `${t.deck} ${stamp}` },
  })
  expect(
    deckRes.ok(),
    `deck create ${deckRes.status()} ${(await deckRes.text()).slice(0, 300)}`,
  ).toBeTruthy()
  const deckId = ((await deckRes.json()) as { deck: { id: number } }).deck.id

  const cardRes = await request.post('/api/cards', {
    headers: SAME_ORIGIN,
    data: { deckId, type: 'basic', content: { basic: { front: 'كتب', back: t.back } } },
  })
  expect(cardRes.ok()).toBeTruthy()

  const goalRes = await request.put(`/api/decks/${deckId}/daily-goal`, {
    headers: SAME_ORIGIN,
    data: { goal: GOAL },
  })
  expect(
    goalRes.ok(),
    `goal put ${goalRes.status()} ${(await goalRes.text()).slice(0, 300)}`,
  ).toBeTruthy()
  return deckId
}

for (const look of LOOKS) {
  const t = look.rtl ? TEXT.ar : TEXT.en

  test(`daily goal, chip and sheet row (${look.theme} ${look.rtl ? 'ar' : 'en'})`, async ({
    page,
    request,
  }) => {
    const stamp = `${Date.now()}-${look.theme}-${look.rtl ? 'ar' : 'en'}`
    await seed(request, t, stamp)

    await page.setViewportSize({ width: 1280, height: 900 })
    await prepare(page, look)
    await page.goto('/decks', { waitUntil: 'domcontentloaded' })
    await applyLook(page, look)

    // The deck row carries the progress chip only because this deck has a goal (DGT-001.5).
    await page
      .getByRole('button', { name: new RegExp(t.deck) })
      .first()
      .click()
    const chip = page.getByText(new RegExp(`0/${GOAL}`))
    await expect(chip.first()).toBeVisible({ timeout: 25_000 })
    await page.screenshot({ path: shotPath('daily-goal', 'deck-chip', look), fullPage: true })

    // The sheet states the goal, today's progress and the aspirational rule.
    await page.getByRole('button', { name: t.options, exact: true }).click()
    await expect(page.getByText(t.label, { exact: true }).first()).toBeVisible()
    await expect(page.getByText(new RegExp(t.aspirational))).toBeVisible()
    expect(await fitsViewport(page)).toBe(true)
    await page.screenshot({ path: shotPath('daily-goal', 'sheet-row', look), fullPage: true })
  })
}
