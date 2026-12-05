import { describe, expect, it } from 'vitest'
import type { CommandDefinition } from '../src/commands/registry'
import {
  CHORD_TIMEOUT_MS,
  ChordMatcher,
  checkBinding,
  effectiveKeymap,
  findKeymapConflicts,
  migrateV1Overrides,
  parseKeymapFile,
  pruneOverrides,
  serializeKeymapFile,
} from '../src/commands/keymap'

const d = (
  id: string,
  hotkey?: string,
  context?: CommandDefinition['context'],
): CommandDefinition => ({
  id,
  titleKey: id,
  group: 'notes',
  ...(hotkey ? { hotkey } : {}),
  ...(context ? { context } : {}),
})
const key = (k: string, o: Record<string, boolean> = {}) => ({
  key: k,
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...o,
})

const defs = [
  d('a.one', 'mod+o'),
  d('a.two', 'alt+n'),
  d('a.three', 'g d'),
  d('a.four'),
  d('a.five', 'alt+k z'),
]

describe('effectiveKeymap', () => {
  it('uses defaults, overrides and null unbinds', () => {
    const km = effectiveKeymap(defs, { 'a.one': 'mod+p', 'a.two': null, 'a.four': 'Alt+F' })
    expect(km.get('a.one')).toBe('mod+p')
    expect(km.has('a.two')).toBe(false)
    expect(km.get('a.three')).toBe('g d')
    expect(km.get('a.four')).toBe('alt+f')
  })
  it('ignores invalid override text', () => {
    expect(effectiveKeymap(defs, { 'a.one': 'zzz+' }).has('a.one')).toBe(false)
  })
})

describe('findKeymapConflicts', () => {
  it('reports duplicates in overlapping contexts only', () => {
    const ds = [d('x.a', 'alt+x', 'note'), d('x.b', 'alt+x', 'graph'), d('x.c', 'alt+x', 'note')]
    const c = findKeymapConflicts(ds, effectiveKeymap(ds, {}))
    expect(c).toEqual([{ hotkey: 'alt+x', ids: ['x.a', 'x.c'], kind: 'duplicate' }])
  })
  it('treats global as overlapping with everything', () => {
    const ds = [d('x.a', 'alt+x', 'global'), d('x.b', 'alt+x', 'graph')]
    expect(findKeymapConflicts(ds, effectiveKeymap(ds, {}))).toHaveLength(1)
  })
  it('flags a single step that shadows a chord prefix', () => {
    const ds = [d('x.a', 'g'), d('x.b', 'g d')]
    const c = findKeymapConflicts(ds, effectiveKeymap(ds, {}))
    expect(c).toEqual([{ hotkey: 'g d', ids: ['x.a', 'x.b'], kind: 'prefix' }])
  })
})

describe('checkBinding', () => {
  const km = effectiveKeymap(defs, {})
  it('rejects problems', () => {
    expect(checkBinding(defs, km, 'a.four', 'mod+w')).toEqual({ ok: false, reason: 'reserved' })
    expect(checkBinding(defs, km, 'a.four', 'j')).toEqual({
      ok: false,
      reason: 'bare-key-in-field',
    })
    expect(checkBinding(defs, km, 'a.four', '+++x')).toEqual({ ok: false, reason: 'invalid' })
  })
  it('lists clashes including chord prefixes', () => {
    expect(checkBinding(defs, km, 'a.four', 'mod+o')).toEqual({
      ok: true,
      hotkey: 'mod+o',
      clashes: ['a.one'],
    })
    expect(checkBinding(defs, km, 'a.four', 'alt+k')).toMatchObject({ clashes: ['a.five'] })
  })
  it('does not clash with itself', () => {
    expect(checkBinding(defs, km, 'a.one', 'mod+o')).toMatchObject({ ok: true, clashes: [] })
  })
})

describe('pruneOverrides and files', () => {
  it('drops default-equal, unknown and invalid overrides', () => {
    const out = pruneOverrides(defs, {
      'a.one': 'Mod+O',
      'a.two': 'alt+m',
      'a.four': null,
      'gone.id': 'alt+q',
      'a.three': 'junk+',
    })
    expect(out).toEqual({ 'a.two': 'alt+m' })
  })
  it('keeps explicit unbinds of defaulted commands', () => {
    expect(pruneOverrides(defs, { 'a.one': null })).toEqual({ 'a.one': null })
  })
  it('round-trips a file and rejects bad ones', () => {
    const text = serializeKeymapFile({ 'a.two': 'alt+m', 'a.one': null })
    expect(parseKeymapFile(text)).toEqual({ 'a.one': null, 'a.two': 'alt+m' })
    expect(parseKeymapFile('not json')).toBeNull()
    expect(parseKeymapFile('{"version":1,"overrides":{}}')).toBeNull()
  })
  it('skips reserved or invalid bindings on import', () => {
    const text = JSON.stringify({ version: 2, overrides: { 'a.one': 'mod+w', 'a.two': 'alt+m' } })
    expect(parseKeymapFile(text)).toEqual({ 'a.two': 'alt+m' })
  })
  it('migrates v1 task overrides', () => {
    expect(migrateV1Overrides({ 'task.complete': 'Ctrl+Enter', bad: 3, x: '???' })).toEqual({
      'task.complete': 'ctrl+enter',
    })
    expect(migrateV1Overrides(null)).toEqual({})
  })
})

describe('ChordMatcher', () => {
  const setup = () => {
    let t = 0
    const m = new ChordMatcher('other', () => t)
    m.setBindings(effectiveKeymap(defs, {}))
    return { m, advance: (ms: number) => (t += ms) }
  }
  it('matches a single step', () => {
    expect(setup().m.feed(key('o', { ctrlKey: true }))).toEqual({ kind: 'match', id: 'a.one' })
  })
  it('matches a two step chord', () => {
    const { m } = setup()
    expect(m.feed(key('g'))).toEqual({ kind: 'pending', steps: ['g'] })
    expect(m.pending).toBe(true)
    expect(m.feed(key('d'))).toEqual({ kind: 'match', id: 'a.three' })
    expect(m.pending).toBe(false)
  })
  it('resets after the timeout', () => {
    const { m, advance } = setup()
    m.feed(key('g'))
    advance(CHORD_TIMEOUT_MS + 1)
    expect(m.feed(key('d'))).toEqual({ kind: 'none' })
  })
  it('cancels on escape and restarts on a mismatch', () => {
    const { m } = setup()
    m.feed(key('g'))
    expect(m.feed(key('Escape'))).toEqual({ kind: 'none' })
    m.feed(key('g'))
    expect(m.feed(key('o', { ctrlKey: true }))).toEqual({ kind: 'match', id: 'a.one' })
  })
  it('ignores bare modifiers and unavailable commands', () => {
    const { m } = setup()
    expect(m.feed(key('Shift', { shiftKey: true }))).toEqual({ kind: 'none' })
    expect(m.feed(key('o', { ctrlKey: true }), () => false)).toEqual({ kind: 'none' })
  })
})
