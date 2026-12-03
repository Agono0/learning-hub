/**
 * Find and replace across cards (spec 10.99 FNR-001, FNR-002): the dialog that shows the count and a
 * sample before it changes anything, in English and Arabic, light and dark. Seeds a real deck whose
 * three cards all carry the same misspelling, opens the dialog from the deck tools menu, previews,
 * then runs the replacement and checks the stored cards changed. Screenshots go to ui-screenshots/.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const FIND = 'recieve'
const REPLACE = 'receive'

const TEXT = {
  en: {
    deck: 'Replace probe',
    menu: 'More deck tools',
    tool: 'Find and replace',
    find: 'Find',
    replace: 'Replace with',
    preview: 'Preview',
    matches: /3 cards match/,
    run: 'Replace on 3 cards',
    ran: /Replaced on 3 cards/,
    back: 'to get',
    front: `I ${FIND} it`,
  },
  ar: {
    deck: 'مجموعة الاستبدال',
    menu: 'أدوات تانية للمجموعة',
    tool: 'بحث واستبدال',
    find: 'ابحث عن',
    replace: 'استبدل بـ',
    preview: 'معاينة',
    matches: /3 بطاقات مطابقة/,
    run: 'استبدل في 3 بطاقة',
    ran: /تم الاستبدال في 3 بطاقة/,
    back: 'لأحصل عليه',
    front: `أ${FIND}ها`,
  },
}

interface Seed {
  deckId: number
  cardIds: number[]
}

/** One deck, three cards that each carry the same find text. */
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

  const cardIds: number[] = []
  for (const suffix of ['', ' ٢', ' ٣']) {
    const res = await request.post('/api/cards', {
      headers: SAME_ORIGIN,
      data: {
        deckId,
        type: 'basic',
        content: { basic: { front: `${t.front}${suffix}`, back: t.back } },
      },
    })
    expect(res.ok(), `card create ${res.status()} ${(await res.text()).slice(0, 300)}`).toBeTruthy()
    cardIds.push(((await res.json()) as { card: { id: number } }).card.id)
  }
  return { deckId, cardIds }
}

for (const look of LOOKS) {
  const t = look.rtl ? TEXT.ar : TEXT.en

  test(`card replace, preview and run (${look.theme} ${look.rtl ? 'ar' : 'en'})`, async ({
    page,
    request,
  }) => {
    const stamp = `${Date.now()}-${look.theme}-${look.rtl ? 'ar' : 'en'}`
    const { deckId, cardIds } = await seed(request, t, stamp)

    await page.setViewportSize({ width: 1280, height: 900 })
    await prepare(page, look)
    await page.goto('/decks', { waitUntil: 'domcontentloaded' })
    await applyLook(page, look)

    await page
      .getByRole('button', { name: new RegExp(`${t.deck} ${stamp}`) })
      .first()
      .click()
    await expect(page.locator('div.divide-y > div').first()).toBeVisible({ timeout: 25_000 })

    await page.getByRole('button', { name: t.menu, exact: true }).click()
    await page.getByRole('menuitem', { name: t.tool }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByLabel(t.find).fill(FIND)
    await dialog.getByLabel(t.replace).fill(REPLACE)

    // Nothing changes on preview: the count and the sample are the whole offer (FNR-001.4).
    await dialog.getByRole('button', { name: t.preview }).click()
    await expect(dialog).toContainText(t.matches)
    expect(await fitsViewport(page)).toBe(true)
    await page.screenshot({ path: shotPath('card-replace', 'preview', look), fullPage: true })

    await dialog.getByRole('button', { name: t.run }).click()
    await expect(dialog.getByText(t.ran)).toBeVisible()
    await page.screenshot({ path: shotPath('card-replace', 'ran', look), fullPage: true })

    // The replacement really landed on every matching card.
    const listed = await request.get(`/api/cards?deckId=${deckId}&limit=50`, {
      headers: SAME_ORIGIN,
    })
    expect(listed.ok()).toBeTruthy()
    const body = await listed.text()
    expect(body.split(REPLACE).length - 1).toBe(cardIds.length)
    expect(body).not.toContain(FIND)
  })
}
