/**
 * The numeral preference reaches the app formatters (LAN-006): format.ts reads
 * `language.numerals` from the settings store, so one stored value changes
 * numbers, minutes and dates together. The store reads localStorage, which is
 * stubbed here (node environment).
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { formatAppDateTime, formatAppMinutes, formatAppNumber } from '@/lib/format'

const store = new Map<string, string>()

beforeEach(() => {
  store.clear()
  ;(globalThis as unknown as { window: unknown }).window = {
    localStorage: { getItem: (k: string) => store.get(k) ?? null },
  }
})
afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window
})

const stored = (id: string, value: string) => store.set(id, JSON.stringify(value))
const d = new Date(2026, 0, 15, 9, 30)

describe('app formatters honor language.numerals', () => {
  it('default (auto) keeps Western digits in en and ar', () => {
    expect(formatAppNumber(1234)).toBe('1,234')
    expect(formatAppMinutes(95)).toBe('1:35')
    stored('language.locale', 'ar')
    expect(formatAppMinutes(95)).toBe('1:35')
  })

  it('arab switches numbers, minutes and dates to Arabic-Indic digits', () => {
    stored('language.numerals', 'arab')
    expect(formatAppNumber(1234)).toBe('١٬٢٣٤')
    expect(formatAppMinutes(95)).toBe('١:٣٥')
    expect(formatAppDateTime(d)).toContain('٢٠٢٦')
  })

  it('arab composes with the Hijri calendar and the ar locale', () => {
    stored('language.locale', 'ar')
    stored('language.calendar', 'hijri')
    stored('language.numerals', 'arab')
    expect(formatAppDateTime(d)).toBe('٢٦ رجب ١٤٤٧ هـ')
  })

  it('a corrupt stored value falls back to the default', () => {
    store.set('language.numerals', '"bogus"')
    expect(formatAppNumber(1234)).toBe('1,234')
  })
})

/**
 * A percentage is a number a reader reads, so it has to follow `language.numerals` like every other
 * number. The reading surface used to write `{percent}%` straight into the label, which printed
 * Western digits in an Arabic-Indic interface. This walks every component under `app/reading` and
 * `src/components/reading` and fails on any percent display whose expression does not go through
 * `formatAppNumber`. CSS lengths are not reader-facing and are skipped by line.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const CSS_LENGTH = /\b(width|minWidth|maxWidth|height|flexBasis|left|right|top|bottom)\b/

function readingSurfaceFiles(): string[] {
  const found: string[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(join(WEB, dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`
      if (entry.isDirectory()) walk(path)
      else if (/\.tsx?$/.test(entry.name)) found.push(path)
    }
  }
  walk('app/reading')
  walk('src/components/reading')
  return found
}

describe('reading surface percentages go through the formatter', () => {
  it('every percent display formats its number', () => {
    const offenders: string[] = []
    let displays = 0
    for (const path of readingSurfaceFiles()) {
      const source = readFileSync(join(WEB, path), 'utf8')
      for (const [index, line] of source.split('\n').entries()) {
        if (CSS_LENGTH.test(line)) continue
        for (const match of line.matchAll(/\{([^{}]*)\}%/g)) {
          displays += 1
          if (!match[1].includes('formatAppNumber(')) {
            offenders.push(`${path}:${index + 1} ${line.trim()}`)
          }
        }
      }
    }
    expect(offenders).toEqual([])
    expect(displays).toBeGreaterThanOrEqual(8)
  })

  it('an Arabic-Indic percent reads as digits a reader recognizes', () => {
    stored('language.numerals', 'arab')
    expect(`${formatAppNumber(62)}%`).toBe('٦٢%')
    expect(`${formatAppNumber(Math.round(0.18 * 100))}%`).toBe('١٨%')
  })
})
