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
import {
  formatAppDateTime,
  formatAppMinutes,
  formatAppNumber,
  formatAppPercent,
  formatAppSize,
} from '@/lib/format'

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

  it('formats visible percentages and sizes without changing machine values', () => {
    expect(formatAppPercent(0.625)).toBe('63%')
    expect(formatAppPercent(0.625, { fractionDigits: 1 })).toBe('62.5%')
    expect(formatAppPercent(Number.NaN)).toBe('0%')
    expect(formatAppSize(1536)).toBe('1.5 KB')
    expect(formatAppSize(-1)).toBe('0 B')
    stored('language.locale', 'ar')
    stored('language.numerals', 'arab')
    expect(formatAppPercent(0.625)).toContain('٦٣')
    expect(formatAppSize(1536)).toBe('١٫٥ KB')
  })

  it('a corrupt stored value falls back to the default', () => {
    store.set('language.numerals', '"bogus"')
    expect(formatAppNumber(1234)).toBe('1,234')
  })
})

/**
 * A number a reader reads follows `language.numerals`, whichever shape it takes: a percentage, a
 * count in parentheses, a read-aloud speed multiplier, or a measurement with a Latin unit. The
 * reading surface used to write those straight into the markup, so an Arabic-Indic interface printed
 * Western digits. This walks every component under `app/reading` and `src/components/reading` and
 * fails on a display whose expression does not go through `formatAppNumber`. CSS lengths are not
 * reader-facing and are skipped by line.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const CSS_LENGTH = /\b(width|minWidth|maxWidth|height|flexBasis|left|right|top|bottom)\b/

/**
 * Each shape is a pattern whose first capture is the expression that produces the number, plus an
 * optional filter for patterns that also match ordinary code. `count` needs the filter because
 * `({ text })` is a returned object literal, not a count.
 */
const NUMBER_DISPLAYS: readonly { shape: string; pattern: RegExp; only?: RegExp }[] = [
  { shape: 'percent', pattern: /\{([^{}]*)\}%/g },
  { shape: 'count', pattern: /\(\{([^{}]*)\}\)/g, only: /length|Count|count/ },
  { shape: 'multiplier', pattern: /\{([^{}]*)\}×/g },
  { shape: 'measurement', pattern: /`\$\{([^`]*)\}(?:em|ch)`/g },
  { shape: 'format callback', pattern: /format=\{\(\w+\) => ([^}]*)/g },
]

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

describe('reading surface numbers go through the formatter', () => {
  it('every number display formats its number', () => {
    const offenders: string[] = []
    let displays = 0
    for (const path of readingSurfaceFiles()) {
      const source = readFileSync(join(WEB, path), 'utf8')
      for (const [index, line] of source.split('\n').entries()) {
        if (CSS_LENGTH.test(line)) continue
        for (const { shape, pattern, only } of NUMBER_DISPLAYS) {
          for (const match of line.matchAll(pattern)) {
            if (only && !only.test(match[1])) continue
            displays += 1
            if (!match[1].includes('formatAppNumber(')) {
              offenders.push(`${shape}: ${path}:${index + 1} ${line.trim()}`)
            }
          }
        }
      }
    }
    expect(offenders).toEqual([])
    expect(displays).toBeGreaterThanOrEqual(16)
  })

  it('the reader size buttons state their px through the formatter', () => {
    // The size buttons print a bare px number with no unit or sign to hang a pattern on, so this is
    // the one display the shape sweep cannot see. It sits in the same settings sheet as the line
    // spacing, so it follows the same rule.
    const source = readFileSync(join(WEB, 'src/components/reading/ReaderChrome.tsx'), 'utf8')
    const button = /data-size-px=\{size\}[\s\S]{0,80}?\{([^{}]*)\}/.exec(source)
    expect(button?.[1]).toContain('formatAppNumber(')
  })

  it('no message argument is stringified before the message sees it', () => {
    // A message argument that is already a string is never touched by the translator, so a number
    // formatted with toFixed at the call site arrives with whatever digits toFixed wrote. The reader
    // settings sheet did exactly that with the line spacing. The number goes to the formatter as a
    // number; the message only ever receives the formatter's output.
    const offenders: string[] = []
    for (const path of readingSurfaceFiles()) {
      const source = readFileSync(join(WEB, path), 'utf8')
      for (const [index, line] of source.split('\n').entries()) {
        if (/t\('[^']+',\s*\{[^}]*\.toFixed\(/.test(line)) {
          offenders.push(`${path}:${index + 1} ${line.trim()}`)
        }
      }
    }
    expect(offenders).toEqual([])
  })

  it('an Arabic-Indic number reads as digits a reader recognizes', () => {
    stored('language.numerals', 'arab')
    expect(`${formatAppNumber(62)}%`).toBe('٦٢%')
    expect(`${formatAppNumber(Math.round(0.18 * 100))}%`).toBe('١٨%')
    expect(`(${formatAppNumber(0)})`).toBe('(٠)')
    expect(`${formatAppNumber(1.25)}×`).toBe('١٫٢٥×')
    expect(`${formatAppNumber(65)}ch`).toBe('٦٥ch')
  })
})
