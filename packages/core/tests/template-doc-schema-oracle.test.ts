import { describe, expect, it } from 'vitest'
import { templateDocumentSchemaOracle } from './template-doc-schema.oracle'
import { parseTemplateDocument, validateTemplateDocumentValue } from '../src/template-doc/schema'

const N = 'a'.repeat(21)
const M = 'b'.repeat(21)

const base = (patch: Record<string, unknown> = {}): unknown => ({
  schema: 1,
  templateId: 'tpl',
  title: 'T',
  pages: [{ id: 'p1', title: 'Page', root: N }],
  nodes: { [N]: { id: N, kind: 'text' } },
  breakpoints: [{ id: 'bp', label: 'Base', condition: { type: 'none' } }],
  ...patch,
})
const without = (key: string): unknown => {
  const copy = base() as Record<string, unknown>
  delete copy[key]
  return copy
}
const node = (patch: Record<string, unknown> = {}): unknown => ({ id: N, kind: 'text', ...patch })
const layer = (patch: Record<string, unknown> = {}): unknown => ({
  id: 'l1',
  type: 'local',
  declarations: [{ property: 'color', value: { type: 'number', number: 1 } }],
  ...patch,
})

const CASES: unknown[] = [
  base(),
  'x',
  null,
  {},
  without('schema'),
  without('pages'),
  without('nodes'),
  without('breakpoints'),
  base({ extra: 1 }),
  base({ schema: 0 }),
  base({ schema: 1.5 }),
  base({ templateId: 'bad id!' }),
  base({ title: '' }),
  base({ title: 'x'.repeat(121) }),
  base({ pages: [] }),
  base({ pages: [{ id: 'p1', title: 'Page', root: N, extra: 1 }] }),
  base({ pages: [{ id: 'p1', title: 'Page', root: 'short' }] }),
  base({ pages: Array.from({ length: 41 }, () => ({ id: 'p1', title: 'P', root: N })) }),
  base({ nodes: { [N]: node({ kind: 'Bad Kind' }) } }),
  base({ nodes: { [N]: node({ lock: 'nope' }) } }),
  base({ nodes: { [N]: node({ label: 'x'.repeat(81) }) } }),
  base({ nodes: { [N]: node({ children: ['short'] }) } }),
  base({ nodes: { [N]: node({ styleRefs: Array.from({ length: 17 }, () => 'l1') }) } }),
  base({ nodes: { [N]: node({ hidden: { a: 1 } }) } }),
  base({ nodes: { [N]: node({ props: { a: [1, { b: null }] } }) } }),
  base({ nodes: { [N]: node({ actions: [{ event: 'tap', action: 'go' }] }) } }),
  base({ nodes: { [N]: node({ actions: [{ event: 'nope', action: 'go' }] }) } }),
  base({ nodes: { [N]: node({ actions: [{ event: 'tap', action: 'go', extra: 1 }] }) } }),
  base({
    nodes: {
      [N]: node({ actions: Array.from({ length: 7 }, () => ({ event: 'tap', action: 'a' })) }),
    },
  }),
  base({ nodes: { [N]: node({ motion: { preset: 'fadeIn' } }) } }),
  base({ nodes: { [N]: node({ motion: { preset: 'fadeIn', duration: 99 } }) } }),
  base({ nodes: { [N]: node({ motion: { preset: 'nope' } }) } }),
  base({ nodes: { [N]: node({ unknownKey: 1 }) } }),
  base({ styleLayers: { l1: layer() } }),
  base({ styleLayers: { l1: layer({ type: 'token', name: 'brand' }) } }),
  base({ styleLayers: { l1: layer({ type: 'nope' }) } }),
  base({ styleLayers: { l1: layer({ name: 'x'.repeat(41) }) } }),
  base({ styleLayers: { l1: layer({ declarations: [] }) } }),
  base({
    styleLayers: {
      l1: layer({
        declarations: Array.from({ length: 201 }, () => ({
          property: 'a',
          value: { type: 'number', number: 1 },
        })),
      }),
    },
  }),
  base({ tokens: { brand: '#fff' } }),
  base({ tokens: { brand: 1 } }),
  base({ strings: { en: { hello: 'Hello' } } }),
  base({ strings: { en: { hello: 1 } } }),
  base({ strings: { en: 'not a record' } }),
  base({
    variables: {
      v1: { id: 'v1', name: 'score', type: 'number', scope: N, initial: 3 },
    },
  }),
  base({
    variables: { v1: { id: 'v1', name: 'score', type: 'nope', scope: N, initial: 3 } },
  }),
  base({
    variables: { v1: { id: 'v1', name: 'score', type: 'text', scope: N, initial: {} } },
  }),
  base({
    variables: { v1: { id: 'v1', name: 'score', type: 'list', scope: N, initial: [1, 'a'] } },
  }),
  base({
    bindings: { b1: { id: 'b1', nodeId: N, prop: 'text', expr: { a: 1 } } },
  }),
  base({ bindings: { b1: { id: 'b1', nodeId: N, prop: '' } } }),
  base({
    parts: {
      pt1: {
        id: 'pt1',
        name: 'Header',
        root: N,
        slots: { title: M },
        overridable: { [M]: ['text'] },
      },
    },
  }),
  base({ parts: { pt1: { id: 'pt1', name: 'Header', root: N, slots: { title: 'short' } } } }),
  base({
    assets: {
      ['a'.repeat(64)]: { hash: 'a'.repeat(64), mime: 'image/png', bytes: 10 },
    },
  }),
  base({ assets: { x: { hash: 'nope', mime: 'image/png', bytes: 10 } } }),
  base({ assets: { x: { hash: 'a'.repeat(64), mime: 'text/plain', bytes: 10 } } }),
  base({ assets: { x: { hash: 'a'.repeat(64), mime: 'image/png', bytes: 0 } } }),
  base({ meta: { language: 'ar', languages: ['en', 'ar'] } }),
  base({ meta: { language: 'e' } }),
  base({ meta: { minAppVersion: '1.0' } }),
  base({ meta: { description: 'x'.repeat(2001) } }),
  base({ breakpoints: [] }),
  base({ breakpoints: [{ id: 'bp', label: 'Base', condition: { type: 'minWidth', px: 600 } }] }),
  base({ breakpoints: [{ id: 'bp', label: 'Base', condition: { type: 'maxWidth', px: 0 } }] }),
  base({ breakpoints: [{ id: 'bp', label: 'Base', condition: { type: 'nope' } }] }),
  base({ breakpoints: [{ id: 'bp', label: 'Base', condition: { type: 'minWidth' } }] }),
  base({
    breakpoints: Array.from({ length: 7 }, () => ({
      id: 'bp',
      label: 'B',
      condition: { type: 'none' },
    })),
  }),
]

const styleValues: unknown[] = [
  { type: 'length', unit: 'px', number: 12 },
  { type: 'length', unit: 'nope', number: 12 },
  { type: 'number', number: 1 },
  { type: 'number', number: Infinity },
  { type: 'color', space: 'srgb', channels: [1, 2, 3] },
  { type: 'color', space: 'srgb', channels: [1, 2] },
  { type: 'color', space: 'srgb', channels: [1, 2, 3], alpha: 1.5 },
  { type: 'keyword', name: 'bold' },
  { type: 'keyword', name: 'Bold' },
  { type: 'token', ref: 'brand' },
  { type: 'token', ref: '' },
  { type: 'font', id: 'inter' },
  { type: 'font', id: 'Inter' },
  { type: 'asset', hash: 'a'.repeat(64) },
  { type: 'asset', hash: 'A'.repeat(64) },
  {
    type: 'gradient',
    angle: 90,
    stops: [
      { color: { space: 'srgb', channels: [0, 0, 0] }, at: 0 },
      { color: { space: 'hsl', channels: [1, 2, 3] }, at: 1 },
    ],
  },
  {
    type: 'gradient',
    angle: 90,
    stops: [{ color: { space: 'srgb', channels: [0, 0, 0] }, at: 0 }],
  },
  {
    type: 'gradient',
    angle: 90,
    stops: [
      { color: { space: 'srgb', channels: [0, 0, 0] }, at: 0 },
      { color: { space: 'srgb', channels: [0, 0, 0] }, at: 1.5 },
    ],
  },
  { type: 'shadow', x: 0, y: 1, blur: 2, spread: 3, color: { space: 'srgb', channels: [0, 0, 0] } },
  { type: 'shadow', x: 0, y: 1, blur: 2, spread: 3 },
  { type: 'nope' },
  {},
  'not an object',
]

for (const value of styleValues) {
  CASES.push(base({ styleLayers: { l1: layer({ declarations: [{ property: 'p', value }] }) } }))
}
for (const value of [
  [],
  [{ type: 'number', number: 1 }],
  [
    { type: 'number', number: 1 },
    { type: 'number', number: 2 },
    { type: 'number', number: 3 },
    { type: 'number', number: 4 },
  ],
  [{ type: 'nope' }],
]) {
  CASES.push(base({ styleLayers: { l1: layer({ declarations: [{ property: 'p', value }] }) } }))
}

describe('templateDocumentSchema conversion', () => {
  it.each(CASES.map((c, i) => [`case ${i}`, c] as const))(
    'agrees with the zod oracle on %s',
    (_label, input) => {
      const oracle = templateDocumentSchemaOracle.safeParse(input)
      const ours = validateTemplateDocumentValue(input)
      expect('issues' in ours).toBe(!oracle.success)
      if (oracle.success) {
        expect(ours).toEqual({ data: oracle.data })
      } else {
        const issues = (ours as { issues: { path: (string | number)[]; message: string }[] }).issues
        expect(issues.map((i) => ({ path: i.path, message: i.message }))).toEqual(
          oracle.error.issues.map((i) => ({ path: i.path, message: i.message })),
        )
      }
    },
  )

  it('keeps the paths parseTemplateDocument renders', () => {
    const result = parseTemplateDocument(base({ nodes: { [N]: node({ kind: 'Bad Kind' }) } }))
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.issues).toEqual([
      {
        path: `nodes.${N}.kind`,
        message: 'Invalid string: must match pattern /^[a-z][A-Za-z0-9.-]{0,40}$/',
      },
    ])
  })

  it('still refuses a string payload that is not JSON', () => {
    expect(parseTemplateDocument('{')).toEqual({
      ok: false,
      issues: [{ path: '', message: 'not valid JSON' }],
    })
  })
})
