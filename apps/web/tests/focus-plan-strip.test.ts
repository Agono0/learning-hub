/**
 * Today's plan strip on the focus screen (spec 08 file 18, AMB-1800 to AMB-1802).
 *
 * The rendered copy has to exist in both languages with no raw key, and the two files that draw the
 * plan have to keep asking the rule modules rather than deciding anything themselves.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createAppTranslator } from '@/lib/app-translator'
import { FocusPlanStrip, planFloorNote } from '@/components/focus/FocusPlanStrip'
import { focusPlan, toBlockView, type PlanBlockRow } from '@/lib/focus-plan'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const row = (startMinute: number, minutes: number, label: string): PlanBlockRow => ({
  id: startMinute,
  date: '2026-12-04',
  startMinute,
  endMinute: startMinute + minutes,
  minutes,
  label,
})

const rows = [
  row(540, 60, 'Statistics'),
  row(660, 45, 'Linear algebra'),
  row(780, 45, 'Reading'),
  row(900, 45, 'Review'),
  row(1020, 45, 'Practice'),
]
const nowIso = new Date(2026, 11, 4, 9, 30, 0, 0).toISOString()
const plan = focusPlan(rows, nowIso)

const html = (
  locale: 'en' | 'ar',
  over: Partial<React.ComponentProps<typeof FocusPlanStrip>> = {},
) =>
  renderToStaticMarkup(
    React.createElement(FocusPlanStrip, {
      plan,
      t: createAppTranslator(locale, 'latn').t,
      locale,
      numerals: 'latn',
      onStart: () => {},
      planChanged: false,
      ...over,
    }),
  )

describe('the plan strip', () => {
  it.each(['en', 'ar'] as const)('renders every word in %s with no raw key', (locale) => {
    const out = html(locale)
    expect(out).not.toMatch(/focus\.plan\./)
    expect(out).not.toContain('{')
    expect(out).toContain('data-testid="focus-plan-current"')
    expect(out).toContain('Statistics')
  })

  it('says the plan words in Arabic, not the English fallback', () => {
    // The suite registers the Arabic catalog (tests/setup/i18n-catalogs.ts); without that this
    // render would come back English and the case above would pass on the wrong words.
    const out = html('ar')
    expect(out).toContain('خطة اليوم')
    expect(out).toContain('ابدأ هذه')
    expect(out).not.toContain('Today&#x27;s plan')
  })

  it('keeps one numeral system on the card, the reader own preference', () => {
    // Latin by default (what the app writes when nobody chose), Arabic-Indic when the reader chose
    // it, and in both cases the times and the durations agree with each other. Bidi isolation marks
    // come off first: the translator wraps an RTL value in them, and they are not part of the digit.

    const latin = stripIsolates(
      html('ar', { numerals: 'latn', t: createAppTranslator('ar', 'latn').t }),
    )
    expect(latin).toMatch(/[0-9]{2}:[0-9]{2}/)
    expect(latin).toMatch(/[0-9]+ دقيقة/)
    expect(latin).not.toMatch(/[\u0660-\u0669]/)

    const arabic = stripIsolates(
      html('ar', { numerals: 'arab', t: createAppTranslator('ar', 'arab').t }),
    )
    expect(arabic).toMatch(/[\u0660-\u0669]{2}:[\u0660-\u0669]{2}/)
    expect(arabic).toMatch(/[\u0660-\u0669]+ دقيقة/)
    expect(arabic).not.toMatch(/[0-9]{2}:[0-9]{2}/)
  })

  it('says a single remaining block as a word, not a digit in a phrase', () => {
    const out = html('ar')
    expect(out).toContain('كتلة أخرى في خطتك')
  })

  it('shows the running block, then three upcoming ones and what the cap left out', () => {
    const out = html('en')
    expect(out.match(/data-testid="focus-plan-block"/g)).toHaveLength(3)
    expect(out).toContain('Linear algebra')
    expect(out).toContain('data-testid="focus-plan-more"')
    expect(out).toContain('One more in your plan')
  })

  it('renders nothing at all when the day has no blocks', () => {
    const empty = focusPlan([], nowIso)
    expect(html('en', { plan: empty })).toBe('')
  })

  it('carries the change note only when the plan changed', () => {
    expect(html('en')).not.toContain('data-testid="focus-plan-changed"')
    expect(html('ar', { planChanged: true })).toContain('data-testid="focus-plan-changed"')
  })

  it('says the floor note in both languages when a block was too short', () => {
    const notes = ['raised']
    for (const locale of ['en', 'ar'] as const) {
      const t = createAppTranslator(locale, 'latn').t
      const note = planFloorNote(notes, t)
      expect(note).toBeTruthy()
      expect(note).not.toMatch(/focus\.plan\./)
    }
    expect(planFloorNote([], createAppTranslator('en', 'latn').t)).toBeNull()
  })
})

describe('the two files that draw the plan keep asking the rules', () => {
  const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

  it('the focus screen goes through the plan module for every decision', () => {
    const page = read('app/focus/page.tsx')
    for (const name of [
      'focusPlan(',
      'startFromBlock(',
      'planSignature(',
      'planRefreshIntervalMs(',
      'localDayKey(',
      '<FocusPlanStrip',
    ]) {
      expect(page, name).toContain(name)
    }
    // It reads the planner's blocks and nothing else: no block times or caps computed here.
    expect(page).toContain("'/api/planner/blocks'")
    expect(page).not.toContain('MAX_BLOCKS_SHOWN')
    expect(page).not.toContain('startsAt')
  })

  it('the strip asks the cap and the note rules instead of restating them', () => {
    const strip = read('src/components/focus/FocusPlanStrip.tsx')
    for (const name of [
      'remainingText(',
      'planChangedNote(',
      'MAX_BLOCKS_SHOWN',
      'blockMinutes(',
      'MIN_PLANNED_MINUTES',
    ]) {
      expect(strip, name).toContain(name)
    }
    // A shared screen hides the plan, so the strip never decides that for itself.
    expect(strip).not.toContain('focus.shared')
    expect(read('app/focus/page.tsx')).toContain('{!sharedOn && (')
  })

  it('the plan modules still own what the screen shows', () => {
    expect(toBlockView(rows[0]!).title).toBe('Statistics')
  })
})
