import { describe, expect, it } from 'vitest'
import { skillGraphText } from '@/lib/skill-graph-copy'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

describe('skill graph counts line', () => {
  it.each([
    [0, 0, 'لا مهارات، لا روابط'],
    [1, 1, 'مهارة واحدة، رابط واحد'],
    [2, 2, 'مهارتان، رابطان'],
    [4, 3, '4 مهارات، 3 روابط'],
    [10, 10, '10 مهارات، 10 روابط'],
    [11, 11, '11 مهارة، 11 رابطًا'],
    [100, 100, '100 مهارة، 100 رابط'],
  ])('Arabic %i skills and %i links', (nodes, edges, expected) => {
    const text = skillGraphText('ar', 'counts', { nodes, edges })
    expect(stripIsolates(text)).toBe(expected)
  })

  it('English keeps one and many apart', () => {
    expect(skillGraphText('en', 'counts', { nodes: 1, edges: 1 })).toBe('1 skill, 1 link')
    expect(skillGraphText('en', 'counts', { nodes: 4, edges: 0 })).toBe('4 skills, 0 links')
  })
})

describe('skill graph needs/leads counts', () => {
  it.each([
    [0, 'مطلوب قبلها: لا شيء'],
    [1, 'مطلوب قبلها: مهارة واحدة'],
    [2, 'مطلوب قبلها: مهارتان'],
    [4, 'مطلوب قبلها: 4 مهارات'],
    [11, 'مطلوب قبلها: 11 مهارة'],
  ])('Arabic %i prerequisites', (n, expected) => {
    expect(stripIsolates(skillGraphText('ar', 'needsFirst', { n }))).toBe(expected)
  })

  it.each([
    [0, 'تؤدي إلى: لا شيء'],
    [2, 'تؤدي إلى: مهارتان'],
    [11, 'تؤدي إلى: 11 مهارة'],
  ])('Arabic %i links onward', (n, expected) => {
    expect(stripIsolates(skillGraphText('ar', 'leadsTo', { n }))).toBe(expected)
  })

  it('English still reads as a bare count', () => {
    expect(skillGraphText('en', 'needsFirst', { n: 2 })).toBe('Needed first: 2')
  })
})
