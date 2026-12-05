import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { CATALOGS } from '../src/i18n'

/**
 * A reader who cannot see the controls still has to be able to move through the book, and a reader
 * in Arabic has to hear Arabic. A render pass over a real chapter found both broken at once: the
 * go-to field and the scrubber had no accessible name, and the two chrome buttons printed English
 * into the Arabic reader. The web suite dies with SIGBUS on this box, so this is the source-level
 * guard for that contract: it reads the two components and holds them to it.
 */
const web = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../apps/web/src/components/reading',
)
const read = (file: string): string => readFileSync(join(web, file), 'utf8')

/** Each `<input ... />` in the file, as the text of its own tag. */
function inputs(src: string): string[] {
  const tags: string[] = []
  let at = src.indexOf('<input')
  while (at !== -1) {
    const end = src.indexOf('/>', at)
    tags.push(src.slice(at, end === -1 ? src.length : end))
    at = src.indexOf('<input', at + '<input'.length)
  }
  return tags
}

/** The catalog key a tag names itself with, through its aria-label or its placeholder. */
function nameKey(tag: string): string | null {
  const match = tag.match(/(?:aria-label|placeholder)=\{t\('([^']+)'\)\}/)
  return match ? (match[1] ?? null) : null
}

describe('the reader turn controls', () => {
  const navigator = read('ReaderNavigator.tsx')
  const tags = inputs(navigator)

  it('gives every turn control an accessible name from the catalog', () => {
    expect(tags.length).toBeGreaterThanOrEqual(2)
    for (const tag of tags) {
      const key = nameKey(tag)
      expect(key, tag).not.toBeNull()
      expect(CATALOGS.en[key as string], key as string).toBeTruthy()
      expect(CATALOGS.ar[key as string], key as string).toBeTruthy()
    }
  })

  it('names the go-to field for what it takes, in the reader language', () => {
    const goTo = tags.find((tag) => tag.includes('id="reader-go-to"'))
    expect(goTo).toBeDefined()
    const key = nameKey(goTo as string)
    expect(key).toBe('l6b.nav.pageNumber')
    // Label in name: the visible label has to be the name that is announced, or a voice-control
    // user says what they can see and nothing answers.
    const label = navigator.match(/<label[^>]*htmlFor="reader-go-to"[^>]*>([\s\S]*?)<\/label>/)
    expect(label).not.toBeNull()
    expect((label as RegExpMatchArray)[1]).toContain(`t('${key}')`)
    expect(CATALOGS.ar[key as string]).not.toBe(CATALOGS.en[key as string])
  })

  it('names the scrubber, and keeps the position itself in its value text', () => {
    const range = tags.find((tag) => tag.includes('type="range"'))
    expect(range).toBeDefined()
    expect(nameKey(range as string)).toBe('l6b.nav.position')
    expect(range as string).toContain('aria-valuetext')
    expect(CATALOGS.ar['l6b.nav.position']).not.toBe(CATALOGS.en['l6b.nav.position'])
  })
})

describe('the reader chrome', () => {
  const book = read('ReaderBook.tsx')

  it('takes its two button labels from the catalog', () => {
    expect(book).toContain("t('l6.reader.tools')")
    expect(book).toContain("t('l6.reader.share')")
    expect(CATALOGS.ar['l6.reader.tools']).toBeTruthy()
    expect(CATALOGS.ar['l6.reader.share']).toBeTruthy()
    expect(CATALOGS.ar['l6.reader.tools']).not.toBe(CATALOGS.en['l6.reader.tools'])
    expect(CATALOGS.ar['l6.reader.share']).not.toBe(CATALOGS.en['l6.reader.share'])
  })

  it('leaves no English label in the markup for an Arabic reader to read', () => {
    for (const literal of ['Reading tools', 'Share']) {
      expect(book, literal).not.toMatch(new RegExp(`>\\s*${literal}\\s*<`))
    }
  })
})
