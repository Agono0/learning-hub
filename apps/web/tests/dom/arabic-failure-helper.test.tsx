/**
 * The checker has to be able to fail, or it is a comment with a semicolon.
 *
 * Each case below is a shape this project has actually shipped: a raw dotted key painted under an
 * Arabic heading (the vault panel), an English sentence inside an Arabic page (the whole class this
 * lane owns), and a translated sentence beside an English button. The helper is required to reject
 * all three and to accept the Arabic one.
 */
import { describe, expect, it } from 'vitest'
import { arabicTextProblems, expectArabicFailure } from '../support/arabic-failure'

const el = (html: string): HTMLElement => {
  const host = document.createElement('div')
  host.innerHTML = html
  return host.firstElementChild as HTMLElement
}

describe('arabicTextProblems', () => {
  it('accepts an Arabic sentence with a retry', () => {
    expect(arabicTextProblems('تعذّر تحميل مكتبتك. استنى لحظة.')).toEqual([])
    expect(arabicTextProblems('جملة عربية للتجربة فقط.')).toEqual([])
  })

  it('rejects a raw key painted instead of a sentence', () => {
    expect(arabicTextProblems('s5.reading-callers.error.default')).toContain(
      'catalog key: s5.reading-callers.error.default',
    )
  })

  it('rejects English inside the Arabic page', () => {
    expect(arabicTextProblems('An English fixture sentence for the helper.')).toContain('no Arabic letters')
    expect(arabicTextProblems('تعذّر تحميل your library.')).toContain('Latin word(s): your, library')
  })

  it('rejects nothing at all', () => {
    expect(arabicTextProblems('   ')).toEqual(['empty'])
  })

  it('ignores the bidi isolates around an interpolated value', () => {
    expect(arabicTextProblems('تعذّر تحميل \u2068مكتبتك\u2069.')).toEqual([])
  })
})

describe('expectArabicFailure', () => {
  it('passes an Arabic sentence and an Arabic retry', () => {
    expect(() =>
      expectArabicFailure(
        el('<div><span>تعذّر تحميل مكتبتك.</span><button>حاول مرة أخرى</button></div>'),
        'library read',
      ),
    ).not.toThrow()
  })

  it('fails when the sentence is a key', () => {
    expect(() => expectArabicFailure(el('<div><span>wlc.library.failed</span></div>'))).toThrow()
  })

  it('fails when the sentence is Arabic but the button is English', () => {
    expect(() =>
      expectArabicFailure(el('<div><span>تعذّر تحميل مكتبتك.</span><button>Try again</button></div>')),
    ).toThrow(/button/)
  })

  it('fails when nothing rendered', () => {
    expect(() => expectArabicFailure(null, 'library read')).toThrow(/nothing rendered/)
  })
})
