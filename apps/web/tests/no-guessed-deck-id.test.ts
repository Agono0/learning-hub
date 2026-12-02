import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * A deck id written from a fallback is a destination the user never chose. Every studio
 * that saves a card had one of these (`decks[0]?.id ?? 1`, `active?.deckId ?? 1`), so a
 * deck list that had not loaded, or a note with no deck, put the card into deck 1.
 *
 * This walks the web app for that shape rather than trusting each call site to remember.
 */
const WEB_ROOT = fileURLToPath(new URL('..', import.meta.url))
const SCANNED_DIRS = ['app', 'src']
const SKIP_DIRS = new Set(['node_modules', '.next', 'tests', '__tests__'])

const PATTERNS: Array<{ name: string; re: RegExp }> = [
  // deckId: <anything> ?? <number>
  { name: 'deckId field with a numeric fallback', re: /deckId\s*:\s*[^,\n]*\?\?\s*\d/ },
  // decks[0]?.id ?? 1 / decks?.[0]?.id ?? 1 / decks[0].id ?? 1
  { name: 'first deck used as a fallback', re: /decks\??\.?\[0\]\??\.\s*id\s*\?\?\s*\d/ },
]

function walk(dir: string, out: string[]): string[] {
  let entries: string[]
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }
  for (const entry of entries) {
    const full = join(dir, entry)
    let st
    try {
      st = statSync(full)
    } catch {
      continue
    }
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(entry)) continue
      walk(full, out)
    } else if (/\.(ts|tsx)$/.test(entry) && !/\.test\.(ts|tsx)$/.test(entry)) {
      out.push(full)
    }
  }
  return out
}

function findGuessedDeckIds(
  source: string,
): Array<{ line: number; text: string; pattern: string }> {
  const hits: Array<{ line: number; text: string; pattern: string }> = []
  const lines = source.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i] ?? ''
    const trimmed = raw.trim()
    if (trimmed.startsWith('//') || trimmed.startsWith('*')) continue
    for (const { name, re } of PATTERNS) {
      if (re.test(raw)) {
        hits.push({ line: i + 1, text: trimmed, pattern: name })
        break
      }
    }
  }
  return hits
}

describe('no deck id is written from a fallback', () => {
  it('the detector fires on the shapes it exists to catch', () => {
    // Without this, a detector with a broken regex would pass the real check by finding
    // nothing anywhere and looking exactly like a clean tree.
    const planted = [
      'const deckId: number = decks[0]?.id ?? 1',
      '  deckId: active?.deckId ?? 1,',
      'const target = decks?.[0]?.id ?? 1',
    ]
    const hits = findGuessedDeckIds(planted.join('\n'))
    expect(hits.map((h) => h.line)).toEqual([1, 2, 3])
  })

  it('no web source writes a deck id from a numeric fallback', () => {
    const files = SCANNED_DIRS.flatMap((dir) => walk(join(WEB_ROOT, dir), []))
    expect(files.length).toBeGreaterThan(100)
    const offenders: string[] = []
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      if (!source.includes('deckId') && !source.includes('decks')) continue
      for (const hit of findGuessedDeckIds(source)) {
        offenders.push(`${relative(WEB_ROOT, file)}:${hit.line} ${hit.pattern} -> ${hit.text}`)
      }
    }
    expect(offenders).toEqual([])
  })
})
