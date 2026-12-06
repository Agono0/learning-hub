import { describe, expect, it } from 'vitest'
import { W } from './helpers/template-words'
import { parseTemplateDocument, type TemplateDocument } from '../src/template-doc'
import { WIDGETS } from '../src/template-runtime/widgets'
import { DATA_SOURCES } from '../src/template-runtime/data-sources'
import {
  buildRelease,
  checkDeclaredNeeds,
  checkInstallable,
  compareAppVersion,
  computeNeeds,
  contentMapKey,
  currentAppOffer,
  pruneMapping,
  resolveContentRef,
  signStoredRelease,
  unmappedRefs,
  verifyStoredRelease,
  type ReleaseNeeds,
} from '../src/template-package'
import { generateChannelKey, signManifest } from '../src/template-package/signature'

const KEY = generateChannelKey((n) => new Uint8Array(n).fill(7))
const KEY2 = generateChannelKey((n) => new Uint8Array(n).fill(9))
const id = (c: string, n = 21) => c.repeat(n).slice(0, n)
const ROOT = id('r')

interface Spec {
  kinds?: string[]
  bindings?: unknown[]
  actions?: { action: string; args: Record<string, unknown> }[]
  minAppVersion?: string
}

function docWith(spec: Spec): TemplateDocument {
  const nodes: Record<string, unknown> = {}
  const children: string[] = []
  ;(spec.kinds ?? []).forEach((kind, i) => {
    const nid = `k${String(i).padStart(2, '0')}`.padEnd(21, 'x')
    children.push(nid)
    nodes[nid] = { id: nid, kind }
  })
  if (spec.actions?.length) {
    const nid = 'a'.repeat(21)
    children.push(nid)
    nodes[nid] = {
      id: nid,
      kind: W.text,
      actions: spec.actions.map((a) => ({ event: 'tap', ...a })),
    }
  }
  nodes[ROOT] = { id: ROOT, kind: 'stack', children }
  const bindings: Record<string, unknown> = {}
  ;(spec.bindings ?? []).forEach((expr, i) => {
    bindings[`b${i}`] = { id: `b${i}`, nodeId: children[0] ?? ROOT, prop: 'value', expr }
  })
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: ROOT }],
    nodes,
    bindings,
    breakpoints: [{ id: 'base', label: 'b', condition: { type: W.none } }],
    meta: {
      language: 'en',
      languages: [],
      ...(spec.minAppVersion ? { minAppVersion: spec.minAppVersion } : {}),
    },
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

describe('computeNeeds', () => {
  it('is empty-ish for a plain page and floors the app version', () => {
    const { needs } = computeNeeds(docWith({}))
    expect(needs).toEqual({
      appVersion: '0.1.0',
      widgets: [{ kind: 'stack', since: '0.1.0' }],
      dataSources: [],
      capabilities: [],
      content: [],
    })
  })

  it('reads widgets, sources, capabilities and content from the document', () => {
    const doc = docWith({
      kinds: ['dueCount'],
      bindings: [{ op: 'src', id: 'deck.accuracy', args: { deckRef: 'biology' } }],
      actions: [
        { action: 'startReview', args: { scope: 'biology' } },
        { action: 'openBlueprint', args: { ref: 'exam-week' } },
        { action: 'openLink', args: { url: 'https://example.com/' } },
      ],
    })
    const { needs, dynamicRefs } = computeNeeds(doc)
    expect(dynamicRefs).toEqual([])
    expect(needs.widgets.map((w) => w.kind)).toEqual(['dueCount', 'stack', W.text])
    expect(needs.dataSources).toEqual(['deck.accuracy'])
    expect(needs.capabilities).toEqual(['readLearnerData', 'openExternalLink', 'startStudy'])
    expect(needs.content).toEqual([
      { ref: 'exam-week', kind: 'blueprint' },
      { ref: 'biology', kind: W.deck },
    ])
  })

  it('raises the app version to the document minimum and reports computed deck references', () => {
    const doc = docWith({
      minAppVersion: '0.4.2',
      bindings: [{ op: 'src', id: 'deck.accuracy', args: { deckRef: { op: 'var', id: 'v' } } }],
    })
    const c = computeNeeds(doc)
    expect(c.needs.appVersion).toBe('0.4.2')
    expect(c.dynamicRefs).toEqual([{ bindingId: 'b0', sourceId: 'deck.accuracy' }])
  })

  it('is deterministic whatever order widgets appear in', () => {
    const a = computeNeeds(docWith({ kinds: ['heading', 'dueCount', 'divider'] })).needs
    const b = computeNeeds(docWith({ kinds: ['divider', 'heading', 'dueCount'] })).needs
    expect(a).toEqual(b)
  })
})

describe('computed needs always cover usage (property)', () => {
  const rand = (seed: number) => () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
  it('holds for 200 random documents', () => {
    const r = rand(49)
    const kinds = WIDGETS.map((w) => w.kind)
    const sources = Object.keys(DATA_SOURCES)
    for (let n = 0; n < 200; n++) {
      const pick = <T>(xs: T[]) => xs[Math.floor(r() * xs.length)]
      const doc = docWith({
        kinds: Array.from({ length: 1 + Math.floor(r() * 5) }, () => pick(kinds)).filter(
          (k) => k !== 'part',
        ),
        bindings: Array.from({ length: Math.floor(r() * 3) }, () => {
          const sid = pick(sources)
          const def = DATA_SOURCES[sid]
          return {
            op: 'src',
            id: sid,
            ...('deckRef' in def.args ? { args: { deckRef: pick(['a', 'b', 'c']) } } : {}),
          }
        }),
        actions: r() > 0.5 ? [{ action: 'startReview', args: { scope: pick(['a', 'b']) } }] : [],
      })
      const { needs } = computeNeeds(doc)
      expect(checkDeclaredNeeds(doc, needs).filter((i) => i.severity === 'error')).toEqual([])
      const built = buildRelease(doc, '1.0.0', 0)
      expect(built.ok && built.pkg.manifest.needs).toEqual(needs)
    }
  })
})

describe('checkDeclaredNeeds', () => {
  const doc = docWith({
    kinds: ['dueCount'],
    actions: [{ action: 'startReview', args: { scope: 'bio' } }],
  })
  const full = computeNeeds(doc).needs

  it('passes the exact declaration with no issues', () => {
    expect(checkDeclaredNeeds(doc, full)).toEqual([])
  })

  it('errors on every kind of undercount', () => {
    const under: ReleaseNeeds = {
      appVersion: '0.0.1',
      widgets: [],
      dataSources: [],
      capabilities: [],
      content: [],
    }
    const codes = checkDeclaredNeeds(doc, under).map((i) => i.code)
    expect(codes).toEqual(
      expect.arrayContaining([
        'missing-widget',
        'missing-capability',
        'missing-content',
        'app-version-low',
      ]),
    )
    expect(checkDeclaredNeeds(doc, under).every((i) => i.severity === 'error')).toBe(true)
  })

  it('only warns for needs the document does not use', () => {
    const extra = { ...full, dataSources: ['streak.current'] }
    expect(checkDeclaredNeeds(doc, extra)).toEqual([
      { severity: 'warning', code: 'extra-need', detail: 'source:streak.current' },
    ])
  })
})

describe('checkInstallable', () => {
  const needs = computeNeeds(docWith({ kinds: ['dueCount'] })).needs
  it('installs on an app that has everything', () => {
    expect(checkInstallable(needs, currentAppOffer('0.1.0'))).toEqual({ ok: true })
  })
  it('asks for an app update instead of installing a broken copy', () => {
    const future: ReleaseNeeds = {
      ...needs,
      appVersion: '9.0.0',
      widgets: [...needs.widgets, { kind: 'hologram', since: '9.0.0' }],
      dataSources: ['future.source'],
      capabilities: needs.capabilities,
    }
    expect(checkInstallable(future, currentAppOffer('0.1.0'))).toEqual({
      ok: false,
      state: 'update-the-app',
      missing: {
        appVersion: '9.0.0',
        widgets: ['hologram'],
        dataSources: ['future.source'],
        capabilities: [],
      },
    })
  })
  it('compares versions numerically, not as text', () => {
    expect(compareAppVersion('0.10.0', '0.9.0')).toBe(1)
    expect(compareAppVersion('1.0', '1.0.0')).toBe(0)
    expect(compareAppVersion('0.1.9', '0.2.0')).toBe(-1)
  })
})

describe('content mapping', () => {
  const needs = computeNeeds(
    docWith({ actions: [{ action: 'startReview', args: { scope: 'bio' } }] }),
  ).needs
  it('gives an empty state, not an error, for an unmapped or skipped reference', () => {
    expect(resolveContentRef(needs, {}, W.deck, 'bio')).toEqual({ access: W.empty })
    expect(resolveContentRef(needs, { 'deck:bio': null }, W.deck, 'bio')).toEqual({
      access: W.empty,
    })
  })
  it('returns the learner deck only for a mapped, declared reference', () => {
    expect(resolveContentRef(needs, { 'deck:bio': 'deck-7' }, W.deck, 'bio')).toEqual({
      access: 'mapped',
      target: 'deck-7',
    })
  })
  it('refuses a deck the template never declared, even if the learner has it mapped', () => {
    expect(resolveContentRef(needs, { 'deck:secret': 'deck-9' }, W.deck, 'secret')).toEqual({
      access: W.refused,
    })
  })
  it('asks only about unmapped references and drops mappings an update removed', () => {
    expect(unmappedRefs(needs, {})).toEqual([{ ref: 'bio', kind: W.deck }])
    expect(unmappedRefs(needs, { [contentMapKey({ ref: 'bio', kind: W.deck })]: null })).toEqual([])
    expect(pruneMapping(needs, { 'deck:bio': 'd1', 'deck:old': 'd2' })).toEqual({
      'deck:bio': 'd1',
    })
  })
})

describe('manifest signatures with needs', () => {
  const doc = docWith({ kinds: ['dueCount'] })
  it('signs and verifies a release that carries needs and a rights confirmation', () => {
    const rel = { version: '1.0.0', createdAt: 5, doc, rightsConfirmedAt: 4 }
    const signature = signStoredRelease(rel, KEY)
    expect(signature).not.toBeNull()
    expect(verifyStoredRelease({ ...rel, signature: signature! }, KEY)).toBe(true)
    expect(verifyStoredRelease({ ...rel, rightsConfirmedAt: 99, signature: signature! }, KEY)).toBe(
      false,
    )
  })
  it('still verifies a release signed before manifests carried needs', () => {
    const built = buildRelease(doc, '1.0.0', 5)
    if (!built.ok) throw new Error('build')
    const { needs: _n, ...legacy } = built.pkg.manifest
    const signature = signManifest(legacy as typeof built.pkg.manifest, KEY).signature
    expect(verifyStoredRelease({ version: '1.0.0', createdAt: 5, doc, signature }, KEY)).toBe(true)
    expect(verifyStoredRelease({ version: '1.0.0', createdAt: 5, doc, signature }, KEY2)).toBe(
      false,
    )
  })
})

describe('TEMPLATE_APP_VERSION', () => {
  it('equals the core package version, so a release asks for the app that exists', async () => {
    const { readFileSync } = await import('node:fs')
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
    const { TEMPLATE_APP_VERSION } = await import('../src/template-package/needs')
    expect(TEMPLATE_APP_VERSION).toBe(pkg.version)
  })
})
