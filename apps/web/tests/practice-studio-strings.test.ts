import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  PRACTICE_STUDIOS,
  evaluatePractice,
  practiceControlsSchema,
  resolveControls,
  type PracticeAttempt,
} from '@learning-hub/core/practice-studio'
import {
  practiceStudioAr,
  practiceStudioEn,
  reasonCode,
  studioTranslator,
} from '@/components/practice-studio/strings'

const controls = (over: Record<string, unknown> = {}) => practiceControlsSchema.parse(over)
const a = (score: number, over: Partial<PracticeAttempt> = {}): PracticeAttempt => ({
  itemKey: 'k',
  score,
  hintsUsed: 0,
  latencyMs: 40_000,
  ...over,
})

describe('practice studio strings (EN and AR)', () => {
  it('has the same keys in English and Arabic, none empty', () => {
    expect(Object.keys(practiceStudioAr).sort()).toEqual(Object.keys(practiceStudioEn).sort())
    for (const v of [...Object.values(practiceStudioEn), ...Object.values(practiceStudioAr)]) {
      expect(v.trim().length).toBeGreaterThan(0)
    }
  })

  it('keeps every placeholder in both languages', () => {
    const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort()
    for (const key of Object.keys(practiceStudioEn)) {
      expect(holes(practiceStudioAr[key] as string), key).toEqual(
        holes(practiceStudioEn[key] as string),
      )
    }
  })

  it('resolves Arabic to right-to-left and English to left-to-right', () => {
    expect(studioTranslator('ar', 'latn').dir).toBe('rtl')
    expect(studioTranslator('ar-EG', 'latn').dir).toBe('rtl')
    expect(studioTranslator('en', 'latn').dir).toBe('ltr')
    expect(studioTranslator('ar', 'latn').t('practiceStudio.title')).toBe(
      practiceStudioAr['practiceStudio.title'],
    )
    expect(studioTranslator('fr', 'latn').t('practiceStudio.title')).toBe(
      practiceStudioEn['practiceStudio.title'],
    )
  })

  it('translates every studio, stage, load band, move and status the page can show', () => {
    const keys = [
      ...PRACTICE_STUDIOS.map((s) => `practiceStudio.studio.${s}`),
      ...[1, 2, 3, 4].map((n) => `practiceStudio.stage.${n}`),
      ...['underload', 'optimal', 'overload'].map((b) => `practiceStudio.load.${b}`),
      ...['fade', 'hold', 'rescaffold'].map((m) => `practiceStudio.move.${m}`),
      ...['active', 'completed'].map((s) => `practiceStudio.status.${s}`),
    ]
    for (const k of keys) {
      expect(practiceStudioEn[k], k).toBeDefined()
      expect(practiceStudioAr[k], k).toBeDefined()
    }
  })

  it('translates every reason and adjustment code the core emits', () => {
    const slow = { latencyMs: 200_000, hintsUsed: 3 }
    const sittings: PracticeAttempt[][] = [
      [a(1)],
      [a(1), a(1), a(1)],
      [a(0.2), a(0.3), a(0.1)],
      [a(0.2, slow), a(0.4, slow), a(0.3, slow)],
      [a(0.8, { hintsUsed: 1 }), a(0.8, { hintsUsed: 1 }), a(0.8, { hintsUsed: 1 })],
      [a(0.4, { confidence: 0.95 }), a(0.5, { confidence: 0.95 }), a(0.6, { confidence: 0.95 })],
    ]
    const codes = new Set<string>()
    for (const s of sittings) {
      for (const r of evaluatePractice(s, controls()).reasons) codes.add(`reason.${reasonCode(r)}`)
    }
    for (const c of [
      resolveControls(controls({ scaffoldStage: 1, expertise: 2 })),
      resolveControls(controls({ scaffoldStage: 4, loadBudget: 2, itemCount: 30 })),
    ]) {
      for (const adj of c.adjustments) codes.add(`adjust.${reasonCode(adj)}`)
    }
    expect(codes.size).toBeGreaterThanOrEqual(6)
    for (const code of codes) {
      expect(practiceStudioEn[`practiceStudio.${code}`], code).toBeDefined()
      expect(practiceStudioAr[`practiceStudio.${code}`], code).toBeDefined()
    }
  })

  it('paints only its own keys, so the page carries no lane registry (#5486)', () => {
    // The page imported `../shared-lane-catalogs`, the registry that registers all ninety lanes at
    // module scope, and then resolved every word from `strings.ts` instead. Nothing in its key set
    // is a lane key, so the import only put the whole English catalog in this route's graph. This
    // holds both halves: no blanket registration, and no key the local map cannot answer.
    const src = readFileSync(
      join(__dirname, '../src/components/practice-studio/PracticeStudio.tsx'),
      'utf8',
    )
    expect(src).not.toMatch(/shared-lane-catalogs/)
    const keys = [...src.matchAll(/\bt\(\s*`([^`]+)`|\bt\(\s*'([^']+)'/g)].map(
      (match) => match[1] ?? match[2] ?? '',
    )
    expect(keys.length).toBeGreaterThan(20)
    expect(keys.filter((key) => !key.startsWith('practiceStudio.'))).toEqual([])
  })

  it('uses logical layout classes only, so the page mirrors in RTL', () => {
    const src = readFileSync(
      join(__dirname, '../src/components/practice-studio/PracticeStudio.tsx'),
      'utf8',
    )
    expect(src).toMatch(/dir=\{dir\}/)
    expect(src).not.toMatch(/\b(?:ml|mr|pl|pr|left|right)-\d|text-left|text-right/)
  })
})
