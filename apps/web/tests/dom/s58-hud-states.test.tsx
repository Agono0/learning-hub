import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { KnowledgeSpaceHUD, fringeCounts } from '@/ui/KnowledgeSpaceHUD'
import { StatCard, auraPlacement } from '@/ui/StatCard'
import { SystemDynamicsHUD, archetypeMappingState } from '@/ui/SystemDynamicsHUD'

const MAPPED = 'Canonical archetype perfectly mapped'
const zero = {
  sfdr: 0,
  flia: 0,
  dam: 0,
  ars: 0,
  sdi: 0,
  maturityTier: 'linear_reductionist' as const,
  strengths: [],
  systemicFeedback: [],
  archetypeDiscrepancies: [] as string[],
  leveragePointAnalysis: 'x',
}
const mapped = { ...zero, sfdr: 88, flia: 92, dam: 80, ars: 100, sdi: 90 }
const html = (e: typeof zero) =>
  renderToStaticMarkup(<SystemDynamicsHUD evaluation={e} scenarioTitle="T" />)

describe('SystemDynamicsHUD archetype claim', () => {
  it('does not say perfectly mapped at score 0', () => {
    expect(archetypeMappingState(zero)).toBe('no-data')
    const out = html(zero)
    expect(out).not.toContain(MAPPED)
    expect(out).toContain('data-mapping-state="no-data"')
  })
  it('treats an absent score as no data', () => {
    const absent = {
      ...zero,
      sdi: undefined as unknown as number,
      ars: undefined as unknown as number,
    }
    expect(archetypeMappingState(absent)).toBe('no-data')
    expect(html(absent)).not.toContain(MAPPED)
  })
  it('claims a mapping only when the archetype score supports it', () => {
    expect(archetypeMappingState(mapped)).toBe('mapped')
    expect(html(mapped)).toContain(MAPPED)
    expect(archetypeMappingState({ ...mapped, ars: 45, sdi: 60 })).toBe('unconfirmed')
    expect(html({ ...mapped, ars: 45, sdi: 60 })).not.toContain(MAPPED)
  })
  it('still lists discrepancies, even at score 0', () => {
    const d = { ...zero, archetypeDiscrepancies: ['Mismatch one'] }
    expect(archetypeMappingState(d)).toBe('discrepant')
    expect(html(d)).toContain('Mismatch one')
  })
})

describe('KnowledgeSpaceHUD null diagnosis', () => {
  it('counts zero ready items when it says no immediate items', () => {
    expect(fringeCounts(null)).toEqual({ outer: 0, inner: 0 })
    const out = renderToStaticMarkup(<KnowledgeSpaceHUD diagnosis={null} />)
    expect(out).toContain('No immediate items')
    expect(out).toContain('Outer Fringe K⁺ (0)')
    expect(out).not.toContain('Outer Fringe K⁺ (1)')
    expect(out).toMatch(/<div[^>]*>0(?:<!-- --> | )<span[^>]*>(?:<!-- -->)?ready to learn/)
  })
  it('counts real fringes', () => {
    const d = { innerFringe: ['b'], outerFringe: ['c', 'd'] }
    expect(fringeCounts(d)).toEqual({ outer: 2, inner: 1 })
  })
})

describe('StatCard aura', () => {
  it('keeps the aura off the badge corner', () => {
    expect(auraPlacement(true)).toBe('br')
    const withBadge = renderToStaticMarkup(<StatCard label="L" value="1" badge={<b>Badge</b>} />)
    expect(withBadge).toContain('card-aura--br')
    expect(withBadge).not.toContain('card-aura--corner')
  })
  it('keeps the original corner for a tile without a badge', () => {
    const plain = renderToStaticMarkup(<StatCard label="L" value="1" />)
    expect(plain).toContain('card-aura--corner')
  })
})

describe('s58-hud-states lane', () => {
  it('has the same keys in en and ar, all non-empty', async () => {
    const { en } = await import('@learning-hub/core/i18n/catalogs/lanes/s58-hud-states')
    const { ar } = await import('@learning-hub/core/i18n/catalogs/lanes/s58-hud-states.ar')
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    for (const v of [...Object.values(en), ...Object.values(ar)]) expect(v.trim()).not.toBe('')
  })
})
