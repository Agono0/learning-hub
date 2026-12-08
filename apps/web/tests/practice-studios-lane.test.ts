/**
 * @file apps/web/tests/practice-studios-lane.test.ts
 * @description Spec 48 studio strings: every key the Feedback Studio and the Implementation
 * Intentions Studio ask for is in the `l48-practice-studios` lane in both languages with the same
 * placeholders, the lane is on the shared manifest, and the English page still reads as it did
 * before the words moved into the lane.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l48-practice-studios'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l48-practice-studios.ar'
import { SHARED_COMPONENT_LANES } from '../src/components/shared-lanes'
import { FeedbackStudio } from '../src/components/FeedbackStudio'
import { ImplementationIntentionsStudio } from '../src/components/ImplementationIntentionsStudio'

const dir = join(__dirname, '../src/components')
const sources = ['FeedbackStudio.tsx', 'ImplementationIntentionsStudio.tsx'].map((f) =>
  readFileSync(join(dir, f), 'utf8'),
)
sources.push(
  ...['feedback-studio', 'implementation-intentions'].map((route) =>
    readFileSync(join(__dirname, '../app', route, 'page.tsx'), 'utf8'),
  ),
)
// `fbStudio.methods.installed` is read by the blueprint studio, not by the two studios above: it is
// the aria-label on that page's method tabs, so the key is used and this scan has to look there.
sources.push(readFileSync(join(dir, 'blueprints', 'BlueprintStudio.tsx'), 'utf8'))
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('l48-practice-studios lane', () => {
  it('is named by the shared component manifest', () => {
    expect(SHARED_COMPONENT_LANES).toContain('l48-practice-studios')
  })

  it('has the same keys in English and Arabic', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })

  it('keeps the same placeholders in both languages', () => {
    for (const key of Object.keys(en)) {
      expect(placeholders(ar[key]!), key).toEqual(placeholders(en[key]!))
    }
  })

  it('translates every sentence, not just copies the English', () => {
    const same = Object.keys(en).filter(
      (k) => en[k] === ar[k] && /[A-Za-z]{4,}/.test(en[k]!.replace(/FSRS|MCII|Shute/g, '')),
    )
    expect(same).toEqual([])
  })

  it('defines every literal key the two studios call', () => {
    const used = new Set<string>()
    for (const src of sources) {
      for (const m of src.matchAll(/'((?:fbStudio|iiStudio)\.[A-Za-z.]+)'/g)) used.add(m[1]!)
    }
    expect(used.size).toBeGreaterThan(60)
    expect([...used].filter((k) => !(k in en))).toEqual([])
  })

  it('uses every key it defines', () => {
    const all = sources.join('\n')
    expect(Object.keys(en).filter((k) => !all.includes(`'${k}'`))).toEqual([])
  })

  it('names all seven Shute guidelines and all four trigger kinds', () => {
    for (const id of [
      'taskFocus',
      'specific',
      'nonevaluative',
      'manageable',
      'scaffold',
      'processLevel',
      'selfRegulation',
    ]) {
      expect(en[`fbStudio.guideline.${id}`]).toBeTruthy()
    }
    for (const id of ['event', 'place', 'time', 'internalState']) {
      expect(en[`iiStudio.kind.${id}`]).toBeTruthy()
    }
  })
})

describe('English render is unchanged', () => {
  it('the Feedback Studio practice tab reads as before', () => {
    const html = renderToString(React.createElement(FeedbackStudio))
    for (const text of [
      'Practice',
      'Analyzer',
      'Deck',
      'Scenario',
      'Commit answer',
      'Feedback studio sections',
    ]) {
      expect(html).toContain(text)
    }
    expect(html).toMatch(/Difficulty (<!-- -->)?\d(<!-- -->)?\/5/)
    expect(html).not.toContain('fbStudio.')
  })

  it('the Implementation Intentions builder reads as before', () => {
    const html = renderToString(React.createElement(ImplementationIntentionsStudio))
    for (const text of [
      'Plan builder',
      'Automaticity',
      'Start from a template',
      'Your goal',
      'Load template',
      'IF (critical situation)',
      'Event (after an existing routine)',
      'Evaluate plan',
    ]) {
      expect(html).toContain(text)
    }
    expect(html).not.toContain('iiStudio.')
  })
})

it('isolates authored scenario questions and answers from the surrounding direction', () => {
  const html = renderToString(React.createElement(FeedbackStudio))
  expect(html).toMatch(/<p dir="auto"[^>]*>What is 1\/2 \+ 1\/3\?<\/p>/)
  expect(html).toContain('<bdi dir="auto">')
})
