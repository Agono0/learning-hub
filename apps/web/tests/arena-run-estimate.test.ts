import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l10a-arena-economy'
import { runEstimateText } from '../src/components/arena/RunEstimateLine'
import { createAppTranslator } from '../src/lib/app-translator'
import { plainText } from './helpers/plain-text'

/** The English translator: the assertions below read the catalog's English text. */
const t = createAppTranslator('en', 'latn').t

/**
 * The expected lines are rendered from the lane's own templates, so the test proves the call site
 * feeds the right params into the right key without keeping a second copy of the words.
 */
const strip = plainText
const render = (template: string, params: Record<string, string | number>) =>
  strip(template.replace(/\{(\w+)\}/g, (_, key: string) => String(params[key] ?? '')))

const NO_HISTORY = { sampleRuns: 0, medianMsPerCard: null }

describe('runEstimateText', () => {
  it('says typical pace with no history', () => {
    expect(strip(runEstimateText(10, NO_HISTORY, t))).toBe(
      render(en['arena.estimate.typical'], { minutes: 2 }),
    )
  })
  it('names the sample size when using the personal pace', () => {
    expect(strip(runEstimateText(10, { sampleRuns: 7, medianMsPerCard: 6000 }, t))).toBe(
      render(en['arena.estimate.personal'], { minutes: 1, runs: 7 }),
    )
  })
  it('mentions the boss at boss length only', () => {
    const boss = strip(en['arena.estimate.boss'])
    expect(runEstimateText(20, NO_HISTORY, t)).toContain(boss)
    expect(runEstimateText(5, NO_HISTORY, t)).not.toContain(boss)
  })
})

describe('runEstimateText localized', () => {
  it('reads the Arabic catalog and leaves no raw key', async () => {
    const { createTranslator, ensureAllLanes } = await import('@learning-hub/core/i18n')
    await ensureAllLanes()
    const ar = createTranslator('ar')
    const text = runEstimateText(20, { sampleRuns: 7, medianMsPerCard: 6000 }, ar.t)
    expect(text).not.toContain('arena.estimate')
    expect(text).toMatch(/[\u0600-\u06FF]/)
    expect(text).toContain('زعيم')
  })
})
