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
