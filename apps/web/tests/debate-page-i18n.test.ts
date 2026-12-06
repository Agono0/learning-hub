/**
 * /debate page localization (spec 47, DBA-101..106): every word the classic courtroom paints comes
 * from the l47-debate-page lane in both locales, the Arabic carries each placeholder its English
 * twin does, and the page names the lane in its manifest.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l47-debate-page'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l47-debate-page.ar'
import {
  COMPREHENSIVE_FALLACY_CATALOG,
  LAKATOS_TACTIC_DEFINITIONS,
  type ExpandedFallacy,
  type LakatosTactic,
} from '@learning-hub/core/dialectic'
import { APP_DEBATE_LANES } from '../app/debate/debate-lanes'

const PAGE =
  readFileSync(join(__dirname, '..', 'app', 'debate', 'page.tsx'), 'utf8') +
  readFileSync(join(__dirname, '..', 'src', 'components', 'SocraticDialecticStudio.tsx'), 'utf8')
const placeholders = (v: string) => [...v.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('debate page lane', () => {
  it('has an Arabic value for every English key and no extras', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })

  it('keeps every placeholder in the Arabic value', () => {
    for (const key of Object.keys(en)) {
      expect(placeholders(ar[key]), key).toEqual(placeholders(en[key]))
    }
  })

  it('Arabic values are not copies of the English text', () => {
    for (const key of Object.keys(en)) {
      if (key === 'debate.case.option') continue
      expect(ar[key], key).not.toBe(en[key])
    }
  })

  it('names its lane in the surface manifest', () => {
    expect([...APP_DEBATE_LANES]).toEqual(['failure-what', 'l47-debate-page'])
  })

  it('every lane key is called from the page and every call is a lane key', () => {
    const called = new Set([...PAGE.matchAll(/\btr\(\s*'([^']+)'/g)].map((m) => m[1]))
    for (const key of Object.keys(en)) expect(called.has(key), key).toBe(true)
    for (const key of called) expect(key in en, key).toBe(true)
  })

  it('carries the six arena fallacies in Arabic', () => {
    const six = Object.keys(ar).filter((k) => k.startsWith('debate.fallacy.'))
    expect(six).toHaveLength(6)
  })

  it('carries every studio fallacy and tactic from the core catalog, in both locales', () => {
    for (const k of Object.keys(COMPREHENSIVE_FALLACY_CATALOG)) {
      for (const part of ['label', 'description', 'trap']) {
        expect(ar[`debate.studio.fallacy.${k}.${part}`], k).toBeTruthy()
      }
      expect(en[`debate.studio.fallacy.${k}.label`]).toBe(
        COMPREHENSIVE_FALLACY_CATALOG[k as ExpandedFallacy].label,
      )
    }
    for (const k of ['monster_barring', 'exception_incorporation', 'lemma_incorporation']) {
      expect(en[`debate.studio.tactic.${k}.value`]).toBe(
        LAKATOS_TACTIC_DEFINITIONS[k as LakatosTactic].heuristicValue,
      )
      expect(ar[`debate.studio.tactic.${k}.name`]).toBeTruthy()
    }
  })

  it('phrases every structured feedback code from the lane, in both locales', () => {
    const codes = [
      'verdict.ok',
      'verdict.prefix',
      'verdict.stateConditions',
      'verdict.considerAlso',
      'verdict.addJustification',
      'protege.understood',
      'protege.unsure',
      'protege.walkThrough',
      'lakatos.tooBrief',
      'lakatos.lemmaStrong',
      'lakatos.lemmaWeak',
      'lakatos.exceptionStrong',
      'lakatos.exceptionWeak',
      'lakatos.monsterStrong',
      'lakatos.monsterWeak',
      'lakatos.surrender',
    ]
    for (const c of codes) {
      expect(ar[`debate.studio.feedback.${c}`], c).toBeTruthy()
      expect(ar[`debate.studio.feedback.${c}`], c).not.toBe(en[`debate.studio.feedback.${c}`])
    }
  })

  it('gives every counted studio string all six Arabic plural categories', () => {
    for (const key of [
      'debate.studio.turns',
      'debate.studio.radar.types',
      'debate.studio.verdict.exported',
    ]) {
      expect(en[key], key).toMatch(/plural, one \{.*other \{/)
      for (const cat of ['zero', 'one', 'two', 'few', 'many', 'other']) {
        expect(ar[key], `${key} ${cat}`).toContain(`${cat} {`)
      }
    }
  })

  it('keeps the rule-based grading note on the protege reply', () => {
    expect(en['debate.protege.ruleBased']).toMatch(/not AI grading/)
  })
})
