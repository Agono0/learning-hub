import { expect } from 'vitest'
/**
 * A failure state, asserted the way a reader of Arabic meets it: on the rendered text.
 *
 * Why this exists. The failure copy is the one screen a person sees when something has already gone
 * wrong, and it is the screen where a missing key is least excusable - a key renders as its own name
 * in every language, because the fallback chain ends at the key. Catalog parity proves a value
 * exists; it does not prove the value reaches the screen, and a key-exists assertion passes on a page
 * that paints the key. The only assertion that holds is the rendered one: Arabic letters present, no
 * English word, no dotted key.
 *
 * Usage, in a test that renders the failure in Arabic:
 *
 *   primeLocale('ar')
 *   const failed = await screen.findByTestId('localized-load-failure')
 *   expectArabicFailure(failed, 'library read')
 *
 * Written after a frame caught a defect every gate had passed: `what={t('wlc.title')}` rendered
 * "Couldn't load Start reading.", which in Arabic - where the title is an imperative - was not a
 * sentence at all. Both the DOM test and every catalog gate were green.
 */

/** Everything wrong with `text` as Arabic failure copy, in the order a reader would meet it. */
export function arabicTextProblems(text: string): string[] {
  const problems: string[] = []
  const value = text.replace(/\u2066|\u2067|\u2068|\u2069/g, '').trim()
  if (value === '') return ['empty']
  if (!/[\u0621-\u064A]/.test(value)) problems.push('no Arabic letters')
  const latin = value.match(/[A-Za-z]{3,}/g)
  if (latin) problems.push(`Latin word(s): ${[...new Set(latin)].join(', ')}`)
  // A key the page painted instead of the sentence: two or more dotted segments, lower case.
  const key = value.match(/\b[a-z][a-zA-Z0-9]*(?:\.[a-zA-Z0-9_-]+){2,}\b/)
  if (key) problems.push(`catalog key: ${key[0]}`)
  return problems
}

/**
 * Asserts that `el` renders Arabic failure copy, and that any button inside it is Arabic too.
 *
 * The retry is checked separately because it is the part people press: a page whose sentence was
 * translated and whose button still says "Try again" is half a failure state.
 */
export function expectArabicFailure(el: Element | null | undefined, where = 'the failure'): void {
  expect(el, `${where}: nothing rendered`).toBeTruthy()
  // The sentence is the element's own text: a button's label is checked on the button, so an English
  // retry is reported as an English retry rather than as an English sentence.
  const withoutButtons = el!.cloneNode(true) as Element
  for (const button of Array.from(withoutButtons.querySelectorAll('button'))) button.remove()
  const text = withoutButtons.textContent ?? ''
  expect(arabicTextProblems(text), `${where}: ${JSON.stringify(text)}`).toEqual([])
  const buttons = Array.from(el!.querySelectorAll('button'))
  for (const button of buttons) {
    const label = button.textContent ?? ''
    expect(arabicTextProblems(label), `${where}, button: ${JSON.stringify(label)}`).toEqual([])
  }
}
