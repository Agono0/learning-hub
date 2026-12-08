/**
 * CAP-28: every word the extension's screens show resolves to a key present in both catalogs.
 *
 * The check the app runs on its own screens, run on the extension: the source may not carry a
 * sentence, every key it asks for has to be in the English and the Arabic map, and a rendered page
 * may not show a raw key. The catalogs are read from the same module the popup, the blocked page,
 * the options page and the worker bundle.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  EXTENSION_CATALOGS,
  LOCALE_OVERRIDE_KEY,
  currentLocale,
  directionOf,
  pickLocale,
  resolveLocale,
  setLocale,
  translate,
} from '../src/i18n'
import { buildBlockedView } from '../src/blocked-view'

const here = dirname(fileURLToPath(import.meta.url))
const srcDir = join(here, '..', 'src')

const sources = readdirSync(srcDir)
  .filter((f) => f.endsWith('.ts') && !f.endsWith('.d.ts'))
  .map((f) => ({ file: f, text: readFileSync(join(srcDir, f), 'utf8') }))

/** Every key literal the extension asks `text()` for, with `${...}` treated as a wildcard. */
function referencedKeys(): { file: string; pattern: string }[] {
  const found: { file: string; pattern: string }[] = []
  const patterns = [/text\(\s*'([^']+)'/g, /text\(\s*`([^`]+)`/g]
  for (const { file, text } of sources) {
    for (const re of patterns) {
      for (const match of text.matchAll(re)) {
        found.push({ file, pattern: match[1]!.replace(/\$\{[^}]*\}/g, '\u0000') })
      }
    }
  }
  return found
}

/** Every key a static page carries in a `data-i18n*` attribute. */
function pageKeys(): { file: string; key: string }[] {
  const found: { file: string; key: string }[] = []
  for (const file of readdirSync(srcDir).filter((f) => f.endsWith('.html'))) {
    const html = readFileSync(join(srcDir, file), 'utf8')
    for (const match of html.matchAll(/data-i18n(?:-placeholder|-title)?="([^"]+)"/g)) {
      found.push({ file, key: match[1]! })
    }
  }
  return found
}

function matches(pattern: string, keys: string[]): string[] {
  if (!pattern.includes('\u0000')) return keys.includes(pattern) ? [pattern] : []
  const re = new RegExp(
    `^${pattern
      .split('\u0000')
      .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('.+')}$`,
  )
  return keys.filter((key) => re.test(key))
}

describe('the extension reads one catalog in both languages', () => {
  const en = Object.keys(EXTENSION_CATALOGS.en).sort()
  const ar = Object.keys(EXTENSION_CATALOGS.ar).sort()

  it('has the same keys in English and Arabic', () => {
    expect(ar).toEqual(en)
    expect(en.length).toBeGreaterThan(100)
  })

  it('resolves every key the source asks for, in both catalogs', () => {
    const missing: string[] = []
    for (const { file, pattern } of referencedKeys()) {
      const hits = matches(pattern, en)
      if (hits.length === 0) missing.push(`${file}: ${pattern}`)
      for (const key of hits) expect(EXTENSION_CATALOGS.ar[key], key).toBeTruthy()
    }
    expect(missing).toEqual([])
  })

  it('resolves every key a page carries in a data-i18n attribute', () => {
    const keys = pageKeys()
    expect(keys.length).toBeGreaterThan(10)
    for (const { file, key } of keys) {
      expect(EXTENSION_CATALOGS.en[key], `${file}: ${key}`).toBeTruthy()
      expect(EXTENSION_CATALOGS.ar[key], `${file}: ${key}`).toBeTruthy()
    }
  })

  it('renders a page attribute from a sentence, not from the key', () => {
    // A placeholder, title or aria-label is read by a person and never reaches `innerText`, so a
    // raw-key check that reads the text misses it. This is the one the pairing form failed: the
    // token and address inputs printed `capture.ext.popup.tokenPlaceholder` and
    // `capture.ext.popup.originPlaceholder` in both languages because the catalogs did not carry
    // the two keys the page asked for.
    for (const { file, key } of pageKeys()) {
      expect(translate('en', key), `${file}: ${key}`).not.toBe(key)
      expect(translate('ar', key), `${file}: ${key}`).not.toBe(key)
    }
  })

  it('keeps a sentence out of the source: no key reads back as itself', () => {
    for (const { pattern } of referencedKeys()) {
      for (const key of matches(pattern, en)) {
        expect(translate('en', key), key).not.toBe(key)
        expect(translate('ar', key), key).not.toBe(key)
      }
    }
  })

  it('writes Arabic in Arabic, not a copy of the English', () => {
    // Values that are the same in both languages on purpose: a URL the user types, and the two
    // language names, which are always written in their own language.
    const same = new Set(['capture.ext.popup.originPlaceholder'])
    for (const key of en) {
      if (same.has(key)) continue
      const arabic = EXTENSION_CATALOGS.ar[key]!
      expect(arabic, key).not.toBe(EXTENSION_CATALOGS.en[key])
      expect(/[\u0600-\u06FF]/.test(arabic), key).toBe(true)
    }
  })

  it('has no static English left in a page outside a data-i18n element', () => {
    const allowed = new Set(['English', 'العربية'])
    const offenders: string[] = []
    for (const file of readdirSync(srcDir).filter((f) => f.endsWith('.html'))) {
      const html = readFileSync(join(srcDir, file), 'utf8')
        .replace(/<style[\s\S]*?<\/style>/g, '')
        .replace(/<script[\s\S]*?<\/script>/g, '')
        .replace(/<title[\s\S]*?<\/title>/g, '')
        .replace(/<!--[\s\S]*?-->/g, '')
      for (const match of html.matchAll(/>([^<]+)</g)) {
        const chunk = match[1]!.trim()
        if (chunk === '' || allowed.has(chunk)) continue
        if (!/[A-Za-z]{2,}/.test(chunk)) continue
        offenders.push(`${file}: ${chunk}`)
      }
    }
    expect(offenders).toEqual([])
  })
})

describe('the extension decides one language', () => {
  it('follows the browser language, and the stored override on top of it', () => {
    expect(pickLocale('ar')).toBe('ar')
    expect(pickLocale('ar-EG')).toBe('ar')
    expect(pickLocale('ar_SA')).toBe('ar')
    expect(pickLocale('en-GB')).toBe('en')
    expect(pickLocale('fr-FR')).toBe('en')
    expect(pickLocale(undefined)).toBe('en')

    expect(resolveLocale(undefined, 'ar-EG')).toBe('ar')
    expect(resolveLocale('ar', 'en-US')).toBe('ar')
    expect(resolveLocale('en', 'ar-EG')).toBe('en')
    expect(resolveLocale('auto', 'ar-EG')).toBe('ar')
    expect(resolveLocale('nonsense', 'en-US')).toBe('en')
    expect(LOCALE_OVERRIDE_KEY).toBe('localeOverride')
  })

  it('lays out Arabic right to left and English left to right', () => {
    expect(directionOf('ar')).toBe('rtl')
    expect(directionOf('en')).toBe('ltr')
  })

  it('fills {name} slots and leaves an unknown key visible', () => {
    expect(translate('en', 'capture.ext.askingFor', { origin: 'https://a.example' })).toBe(
      'Site: https://a.example',
    )
    expect(translate('ar', 'capture.ext.askingFor', { origin: 'https://a.example' })).toContain(
      'https://a.example',
    )
    expect(translate('en', 'capture.ext.not.a.key')).toBe('capture.ext.not.a.key')
  })

  it('remembers the locale it was set to', () => {
    setLocale('ar')
    expect(currentLocale()).toBe('ar')
    setLocale('en')
    expect(currentLocale()).toBe('en')
  })
})

describe('the blocked page in Arabic', () => {
  const now = Date.parse('2026-11-26T10:00:00.000Z')
  const lock = {
    active: true,
    endsAt: new Date(now + 90 * 60_000).toISOString(),
    domains: [],
    source: 'fallback-verified' as const,
  }

  it('reads in Arabic, right to left, with no raw key left on the page', () => {
    const view = buildBlockedView({
      locale: 'ar',
      reason: 'site',
      lock,
      appOrigin: 'https://app.example.org',
      now,
    })
    expect(view.dir).toBe('rtl')
    expect(view.lang).toBe('ar')
    for (const sentence of [view.badge, view.title, view.body, view.button, view.footnote]) {
      expect(/[\u0600-\u06FF]/.test(sentence), sentence).toBe(true)
      expect(sentence).not.toContain('capture.ext.')
      expect(sentence).not.toContain('{time}')
    }
    expect(view.body).toContain(view.endsAtText as string)
  })

  it('reads in English when the browser is not Arabic', () => {
    const view = buildBlockedView({
      locale: 'en',
      reason: 'settings',
      lock,
      appOrigin: 'https://app.example.org',
      now,
    })
    expect(view.dir).toBe('ltr')
    expect(view.title).toBe('Browser settings are closed for now')
    expect(view.body).not.toContain('capture.ext.')
  })
})

describe("no placeholder slot reaches the page, and no popup field error is its own key", () => {
  it('words the port rule without a {fallback} slot when the caller has no fallback', () => {
    for (const locale of ['en', 'ar'] as const) {
      const said = translate(locale, 'capture.a11y.pairing.portRange', { min: 1024, max: 65535 })
      expect(said).not.toMatch(/\{\w+\}/)
      expect(said).toContain('1024')
      expect(said).toContain('65535')
    }
  })

  it('still names the fallback when the caller that replaced the port gives one', () => {
    const said = translate('en', 'capture.a11y.pairing.portRange', {
      min: 1024,
      max: 65535,
      fallback: 47615,
    })
    expect(said).toContain('47615')
    expect(said).not.toMatch(/\{\w+\}/)
  })

  it('leaves no slot open for the popup field errors, and no field error reads back as its key', () => {
    // popup.ts maps the a11y module's pairing keys to the sentences the popup words itself
    // (PAIRING_ERROR_KEYS). A key in that map that neither catalog carries resolves to itself, so
    // the person reads `capture.ext.popup.portRange` in the port field instead of the rule - which
    // is what a key with no lane behind it looks like, and what this assertion now catches.
    for (const locale of ['en', 'ar'] as const) {
      for (const key of [
        'capture.ext.popup.portRange',
        'capture.a11y.pairing.tokenEmpty',
        'capture.a11y.pairing.portRange',
      ]) {
        const said = translate(locale, key, { min: 1024, max: 65535 })
        expect(said, `${locale} ${key}`).not.toBe(key)
        // The a11y sentence keeps its {fallback} slot when the caller has no fallback to give it.
        if (key !== 'capture.a11y.pairing.portRange') {
          expect(said, `${locale} ${key}`).not.toMatch(/\{\w+\}/)
        }
      }
    }
  })

  it('gives the Save page card a heading in both languages', () => {
    expect(translate('en', 'capture.ext.popup.saveTitle')).toBe('Save this page')
    expect(translate('ar', 'capture.ext.popup.saveTitle')).toMatch(/[\u0600-\u06FF]/)
  })
})
