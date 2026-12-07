/**
 * A value that fell back to another language is one isolated run, so an Arabic page cannot reorder
 * it.
 *
 * The Arabic catalog is a chunk loaded on demand (`LocaleBootstrap`), so a screen paints before it
 * arrives and reads English until it does. That English sentence sits inside a right-to-left
 * paragraph, and without isolation the bidi algorithm reorders it around its numbers: a lesson
 * header written `Lesson 3 of 12` renders as `12 Lesson 3 of`, and a count line as
 * `of 12 lessons done 2`. It reads as corrupt data rather than as a sentence in another language.
 *
 * The fix is at the fallback, not at each call site: the translator wraps a value that came from a
 * locale running the other way in FSI/PDI (U+2068/U+2069). A value in the reader's own language is
 * never wrapped, because it already belongs to the paragraph.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'

const FSI = '\u2068'
const PDI = '\u2069'

const catalogs = {
  en: {
    'k.counts': 'Lesson {done} of {total}',
    'k.plain': 'This sentence exists only in this test',
    'k.both': 'Lesson {done} of {total}',
  },
  ar: {
    'k.both': 'الدرس {done} من {total}',
  },
}

const ar = createTranslator('ar', catalogs)
const en = createTranslator('en', catalogs)

describe('an English fallback inside an Arabic page', () => {
  it('wraps the value in one isolated run so the words keep their order', () => {
    const rendered = ar.t('k.plain')
    expect(rendered).toBe(`${FSI}This sentence exists only in this test${PDI}`)
  })

  it('keeps an interpolated count in order instead of letting the paragraph flip it', () => {
    const rendered = ar.t('k.counts', { done: 3, total: 12 })
    // The sentence itself reads left to right, in the order the catalog wrote it. Without the
    // isolate the Arabic paragraph direction moves the run and the numbers end up ahead of the
    // words they belong to, which is the defect this test exists to prevent.
    expect(rendered.startsWith(FSI)).toBe(true)
    expect(rendered.endsWith(PDI)).toBe(true)
    // Values are isolated one by one inside the sentence as well, so compare the text with the
    // marks stripped: what the test pins is the order of the words and digits.
    expect(rendered.replace(/[\u2066-\u2069]/g, '')).toBe('Lesson 3 of 12')
  })

  it('leaves a value in the reader own language alone', () => {
    const rendered = ar.t('k.both', { done: 3, total: 12 })
    expect(rendered.startsWith(FSI)).toBe(false)
    expect(rendered).toContain('الدرس')
  })

  it('does not wrap anything for a left-to-right reader', () => {
    expect(en.t('k.plain')).toBe('This sentence exists only in this test')
    expect(en.t('k.counts', { done: 3, total: 12 })).toBe('Lesson 3 of 12')
  })
})
