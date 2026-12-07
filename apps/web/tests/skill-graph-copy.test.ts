import { describe, expect, it } from 'vitest'
import { skillGraphText } from '@/lib/skill-graph-copy'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

describe('skill graph counts line', () => {
  it.each([
    [0, 0, 'لا مهارات، لا روابط'],
    [1, 1, 'مهارة واحدة، رابط واحد'],
    [2, 2, 'مهارتان، رابطان'],
    [4, 3, '٤ مهارات، ٣ روابط'],
    [10, 10, '١٠ مهارات، ١٠ روابط'],
    [11, 11, '١١ مهارة، ١١ رابطًا'],
    [100, 100, '١٠٠ مهارة، ١٠٠ رابط'],
  ])('Arabic %i skills and %i links', (nodes, edges, expected) => {
    const text = skillGraphText('ar', 'counts', { nodes, edges })
    expect(stripIsolates(text)).toBe(expected)
  })

  it.each([
    [0, 'مطلوب قبلها: لا مهارات'],
    [1, 'مطلوب قبلها: مهارة واحدة'],
    [2, 'مطلوب قبلها: مهارتان'],
    [3, 'مطلوب قبلها: ٣ مهارات'],
    [11, 'مطلوب قبلها: ١١ مهارة'],
  ])('Arabic %i prerequisites on the skill row', (n, expected) => {
    expect(stripIsolates(skillGraphText('ar', 'needsFirst', { n }))).toBe(expected)
  })

  it.each([
    [2, 'تؤدي إلى: مهارتين'],
    [5, 'تؤدي إلى: ٥ مهارات'],
  ])('Arabic %i unlocked skills on the skill row', (n, expected) => {
    expect(stripIsolates(skillGraphText('ar', 'leadsTo', { n }))).toBe(expected)
  })

  it('English keeps one and many apart', () => {
    expect(skillGraphText('en', 'counts', { nodes: 1, edges: 1 })).toBe('1 skill, 1 link')
    expect(skillGraphText('en', 'counts', { nodes: 4, edges: 0 })).toBe('4 skills, 0 links')
  })
})
