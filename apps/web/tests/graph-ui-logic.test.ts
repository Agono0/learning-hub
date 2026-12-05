/**
 * Logic of the graph UI components (spec 05.22): operator sets per field,
 * the 12-condition cap flow, group color cycling, display defaults and
 * the preset name rules. Rendering itself is covered by the Playwright
 * screenshot spec (tests/ui/local-graph-shots.spec.ts).
 */
import { expect, it } from 'vitest'
import {
  FILTER_CONDITION_CAP,
  GRAPH_GROUP_CAP,
  GRAPH_GROUP_COLORS,
} from '@learning-hub/core/knowledge-graph/filter'
import { defaultCondition, operatorsFor } from '@/components/graph/FilterPanel'
import { colorCode, newGroup } from '@/components/graph/Groups'
import {
  DEFAULT_DISPLAY,
  NODE_SIZE_MAX,
  NODE_SIZE_MIN,
  nodeSizePx,
} from '@/components/graph/Display'
import { presetLink } from '@/components/graph/SharePreset'
import { PRESET_CAP, PRESET_NAME_MAX, validPresetName } from '@/components/graph/Presets'

it('operators follow the field: text, date and number sets (KNW-360 rule 2)', () => {
  expect(operatorsFor('title')).toEqual(['contains', 'equals'])
  expect(operatorsFor('tag')).toEqual(['contains', 'equals'])
  expect(operatorsFor('created')).toEqual(['before', 'after', 'withinLast'])
  expect(operatorsFor('updated')).toEqual(['before', 'after', 'withinLast'])
  expect(operatorsFor('linkCount')).toEqual(['atLeast', 'atMost'])
  expect(operatorsFor('property')).toEqual(['contains', 'equals'])
})

it('a new condition is valid for its field', () => {
  expect(defaultCondition('updated')).toEqual({ field: 'updated', operator: 'before', value: '' })
  expect(defaultCondition()).toEqual({ field: 'title', operator: 'contains', value: '' })
})

it('groups cycle the 10 named colors and pair each with a letter code (KNW-361 rules 1 and 6)', () => {
  expect(GRAPH_GROUP_COLORS).toHaveLength(GRAPH_GROUP_CAP)
  const g0 = newGroup(0)
  const g10 = newGroup(10)
  expect(g0.color).toBe('red')
  expect(g10.color).toBe('red')
  expect(colorCode(g0.color)).toBe('R')
  expect(colorCode('gray')).toBe('N')
  expect(colorCode('not-a-color')).toBe('?')
})

it('node size scales with link count between 4 and 24 px, or is fixed (KNW-365 rule 2)', () => {
  const opts = { ...DEFAULT_DISPLAY, nodeSize: 'links' as const }
  expect(nodeSizePx(0, 10, opts)).toBeCloseTo(NODE_SIZE_MIN / 2)
  expect(nodeSizePx(10, 10, opts)).toBeCloseTo(NODE_SIZE_MAX / 2)
  const fixed = { ...DEFAULT_DISPLAY, nodeSize: 'fixed' as const }
  expect(nodeSizePx(0, 10, fixed)).toBeCloseTo((NODE_SIZE_MIN + NODE_SIZE_MAX) / 4)
  expect(DEFAULT_DISPLAY.labels).toBe('zoom')
})

it('preset names are 1 to 60 characters and the cap is 30 (KNW-363 rules 2-3)', () => {
  expect(validPresetName('')).toBe(false)
  expect(validPresetName('  ')).toBe(false)
  expect(validPresetName('a')).toBe(true)
  expect(validPresetName('x'.repeat(PRESET_NAME_MAX))).toBe(true)
  expect(validPresetName('x'.repeat(PRESET_NAME_MAX + 1))).toBe(false)
  expect(PRESET_CAP).toBe(30)
})

it('a preset link carries the id only (KNW-364 rule 3)', () => {
  expect(presetLink('abc 123')).toBe('/notes/graph?preset=abc%20123')
  expect(presetLink('abc')).not.toContain('filter')
})

it('the filter condition cap constant is 12 (KNW-360 rule 4)', () => {
  expect(FILTER_CONDITION_CAP).toBe(12)
})
