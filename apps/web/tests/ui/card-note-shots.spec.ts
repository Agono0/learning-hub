/**
 * A personal note on a card (spec 10.47 PNT-001): the mark in the card browser and the note field in
 * the card editor, in English and Arabic, light and dark. Seeds a real deck with two cards, puts a
 * note on one of them through the note API, then proofs that only the noted card is marked and that
 * the editor shows the stored note. Screenshots go to ui-screenshots/ for CI.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const TEXT = {
  en: {
    deck: 'Arabic verbs',
    front: 'كتب',
    back: 'he wrote',
    note: 'The past tense here is the bare stem, not the masdar.',
    mark: 'Has a note',
    field: 'Your note',
    save: 'Save note',
    saved: 'Note saved',
  },
  ar: {
    deck: 'أفعال عربية',
    front: 'كتب',
    back: 'he wrote',
    note: 'الماضي هنا هو الجذر المجرد، لا المصدر.',
    mark: 'تحمل ملاحظة',
    field: 'ملاحظتك',
    save: 'احفظ الملاحظة',
    saved: 'حُفظت الملاحظة',
  },
}

interface Seed {
  deckId: number
  notedCardId: number
  plainCardId: number
}

/** One deck, two cards, a note on the first: enough for the mark and the editor in one page load. */
async function seed(
  request: APIRequestContext,
  t: (typeof TEXT)['en'],
  stamp: string,
): Promise<Seed> {
  const deckRes = await request.post('/api/decks', {
    headers: SAME_ORIGIN,
    data: { name: `${t.deck} ${stamp}` },
  })
  expect(
    deckRes.ok(),
    `deck create ${deckRes.status()} ${(await deckRes.text()).slice(0, 300)}`,
  ).toBeTruthy()
  const deckId = ((await deckRes.json()) as { deck: { id: number } }).deck.id

  const makeCard = async (front: string) => {
    const res = await request.post('/api/cards', {
      headers: SAME_ORIGIN,
      data: { deckId, type: 'basic', content: { basic: { front, back: t.back } } },
    })
    expect(res.ok(), `card create ${res.status()} ${(await res.text()).slice(0, 300)}`).toBeTruthy()
    return ((await res.json()) as { card: { id: number } }).card.id
  }
  const notedCardId = await makeCard(t.front)
  const plainCardId = await makeCard(`${t.front} ٢`)

  const noteRes = await request.put(`/api/cards/${notedCardId}/note`, {
    headers: SAME_ORIGIN,
    data: { note: t.note },
  })
  expect(
    noteRes.ok(),
    `note put ${noteRes.status()} ${(await noteRes.text()).slice(0, 300)}`,
  ).toBeTruthy()
  return { deckId, notedCardId, plainCardId }
}

for (const look of LOOKS) {
  const t = look.rtl ? TEXT.ar : TEXT.en

  test(`card note, mark and editor (${look.theme} ${look.rtl ? 'ar' : 'en'})`, async ({
    page,
    request,
  }) => {
    const stamp = `${Date.now()}-${look.theme}-${look.rtl ? 'ar' : 'en'}`
    const { notedCardId } = await seed(request, t, stamp)

    await page.setViewportSize({ width: 1280, height: 900 })
    await prepare(page, look)
    await page.goto('/decks', { waitUntil: 'domcontentloaded' })
    await applyLook(page, look)

    // Pick the deck: the card browser only fills once a deck is active.
    await page
      .getByRole('button', { name: new RegExp(t.deck) })
      .first()
      .click()
    const rows = page.locator('div.divide-y > div')
    await expect(rows.first()).toBeVisible({ timeout: 25_000 })

    // Only the card that carries a note is marked (PNT-001.3).
    await expect(page.getByTitle(t.mark)).toHaveCount(1)
    expect(await fitsViewport(page)).toBe(true)
    await page.screenshot({ path: shotPath('card-note', 'browser-mark', look), fullPage: true })

    // The editor shows the stored note and saves an edit.
    await page
      .getByRole('button', { name: /^Edit card:/ })
      .first()
      .click()
    const field = page.getByLabel(t.field)
    await expect(field).toHaveValue(t.note)
    await field.fill(`${t.note} ✓`)
    await page.getByRole('button', { name: t.save, exact: true }).click()
    await expect(page.getByText(t.saved, { exact: true })).toBeVisible()
    await page.screenshot({ path: shotPath('card-note', 'editor', look), fullPage: true })

    // The stored value is one note per card, not one per surface.
    const stored = await request.get(`/api/cards/${notedCardId}/note`, { headers: SAME_ORIGIN })
    expect(((await stored.json()) as { note: string }).note).toBe(`${t.note} ✓`)
  })
}
