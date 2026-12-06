/**
 * VTB-440: the content mapping a learner chose at install survives storage and updates, and an
 * update the app cannot draw is refused with the installed copy untouched (VTB-420 rule 6).
 */
import { W } from './helpers/template-words'
import { describe, expect, it } from 'vitest'
import { parseTemplateDocument, type TemplateDocument } from '../src/template-doc'
import {
  installFromRelease,
  loadInstalls,
  mergeUpdate,
  serializeInstalls,
  type InstalledTemplate,
} from '../src/template-package'

const id = (c: string) => c.repeat(21)
const R = id('r')
const A = id('a')

function doc(
  extra: Record<string, unknown> = {},
  meta: Record<string, unknown> = {},
): TemplateDocument {
  const parsed = parseTemplateDocument({
    schema: 1,
    templateId: 'mapping-one',
    title: 'Mapping one',
    meta,
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: {
      [R]: { id: R, kind: 'stack', children: [A] },
      [A]: { id: A, kind: W.text, props: { text: 'hi' } },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: W.none } }],
    ...extra,
  })
  if (!parsed.ok) throw new Error('fixture doc did not parse')
  return parsed.doc
}

describe('install mapping', () => {
  const mapping = { 'deck:biology': 'deck-77', 'deck:history': null }

  it('is stored with the copy and read back after a save and load', () => {
    const install = installFromRelease(doc(), '1.0.0', mapping)
    const raw = serializeInstalls([
      { id: 'c1', installedAt: 1, updatedAt: 1, install, updates: [] },
    ])
    const loaded = loadInstalls(raw)
    expect(loaded.installs[0]?.install.contentMapping).toEqual(mapping)
  })

  it('drops a mapping value that is not a string or null when it is loaded', () => {
    const install = installFromRelease(doc(), '1.0.0', mapping)
    const raw = JSON.parse(
      serializeInstalls([{ id: 'c1', installedAt: 1, updatedAt: 1, install, updates: [] }]),
    )
    const rows = Array.isArray(raw) ? raw : raw.installs
    rows[0].install.contentMapping = { 'deck:a': 5, 'deck:b': 'ok' }
    const loaded = loadInstalls(
      JSON.stringify(Array.isArray(raw) ? rows : { ...raw, installs: rows }),
    )
    expect(loaded.installs[0]?.install.contentMapping).toEqual({ 'deck:b': 'ok' })
  })

  it('stays on the copy through an update that applies', () => {
    const install = installFromRelease(doc(), '1.0.0', mapping)
    const next = doc({ title: 'Mapping one, renamed' })
    const res = mergeUpdate(install, { version: '1.1.0', doc: next })
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.install.contentMapping).toEqual({})
  })
})

describe('update-the-app', () => {
  it('refuses a release that needs a newer app and returns the copy unchanged', () => {
    const install: InstalledTemplate = installFromRelease(doc(), '1.0.0', {
      'deck:biology': 'deck-77',
    })
    const next = doc({}, { minAppVersion: '99.0.0' })
    const res = mergeUpdate(install, { version: '2.0.0', doc: next })
    expect(res.ok).toBe(false)
    if (!res.ok) {
      expect(res.code).toBe('update-the-app')
      expect(res.install).toBe(install)
      expect(res.install.version).toBe('1.0.0')
    }
  })
})
