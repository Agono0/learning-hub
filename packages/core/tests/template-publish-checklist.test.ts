import { describe, expect, it } from 'vitest'
import { W } from './helpers/template-words'
import { parseTemplateDocument, type TemplateDocument } from '../src/template-doc'
import { widgetKinds } from '../src/template-runtime'
import {
  CHANGE_NOTE_MAX,
  dryRunRelease,
  evaluatePublish,
  needsLinkConfirmation,
  verifyRelease,
  type PublishInput,
} from '../src/template-package'

const ROOT = 'r'.repeat(21)
const TEXT = 't'.repeat(21)

function doc(extra: Record<string, unknown> = {}, meta: Record<string, unknown> = {}): TemplateDocument {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: ROOT }],
    nodes: {
      [ROOT]: { id: ROOT, kind: 'stack', children: [TEXT] },
      [TEXT]: { id: TEXT, kind: W.text, props: { text: 'hello' } },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: W.none } }],
    meta: { language: 'en', languages: [], ...meta },
    ...extra,
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

const input = (over: Partial<PublishInput> = {}): PublishInput => ({
  doc: doc(),
  version: '1.0.0',
  visibility: 'invite',
  currentVisibility: null,
  rightsConfirmed: true,
  linkConfirmed: false,
  changeNote: '',
  hasPreviousRelease: false,
  kinds: widgetKinds,
  appVersion: '0.1.0',
  ...over,
})

describe('needsLinkConfirmation', () => {
  it('is required when moving to link from invite or from nothing', () => {
    expect(needsLinkConfirmation('invite', W.link)).toBe(true)
    expect(needsLinkConfirmation(null, W.link)).toBe(true)
  })
  it('is not required when staying on link or choosing invite', () => {
    expect(needsLinkConfirmation(W.link, W.link)).toBe(false)
    expect(needsLinkConfirmation(W.link, 'invite')).toBe(false)
    expect(needsLinkConfirmation(null, 'invite')).toBe(false)
  })
})

describe('evaluatePublish', () => {
  it('allows a clean document with rights confirmed', () => {
    const e = evaluatePublish(input())
    expect(e.errors).toEqual([])
    expect(e.canPublish).toBe(true)
    expect(e.summary).toMatchObject({ version: '1.0.0', visibility: 'invite', fileCount: 1 })
  })

  it('blocks until the creator confirms rights and no personal data', () => {
    const e = evaluatePublish(input({ rightsConfirmed: false }))
    expect(e.errors.map((i) => i.code)).toEqual(['rights-unconfirmed'])
    expect(e.canPublish).toBe(false)
    expect(e.checksPass).toBe(true)
  })

  it('cannot publish with a document error present', () => {
    const broken = doc({}, {})
    broken.nodes[TEXT] = { ...broken.nodes[TEXT], kind: 'does-not-exist' }
    const e = evaluatePublish(input({ doc: broken }))
    expect(e.errors.some((i) => i.code === 'document-error')).toBe(true)
    expect(e.canPublish).toBe(false)
    expect(e.checksPass).toBe(false)
  })

  it('needs a second confirmation for link visibility and not for invite', () => {
    const first = evaluatePublish(input({ visibility: W.link, currentVisibility: 'invite' }))
    expect(first.needsLinkConfirmation).toBe(true)
    expect(first.canPublish).toBe(false)
    const second = evaluatePublish(
      input({ visibility: W.link, currentVisibility: 'invite', linkConfirmed: true }),
    )
    expect(second.canPublish).toBe(true)
    expect(evaluatePublish(input({ visibility: 'invite', currentVisibility: W.link })).canPublish).toBe(
      true,
    )
  })

  it('warns, and does not block, for a language with missing strings', () => {
    const d = doc(
      { strings: { 'str:title': { en: 'Hello' } } },
      { languages: ['en', 'ar'] },
    )
    const e = evaluatePublish(input({ doc: d }))
    expect(e.warnings).toContainEqual({
      code: 'incomplete-language',
      severity: 'warning',
      params: { language: 'ar' },
    })
    expect(e.canPublish).toBe(true)
  })

  it('warns when no language is right to left, and not when one is', () => {
    expect(evaluatePublish(input()).warnings.map((w) => w.code)).toContain('no-rtl-variant')
    const ar = doc({}, { language: 'en', languages: ['en', 'ar'] })
    expect(evaluatePublish(input({ doc: ar })).warnings.map((w) => w.code)).not.toContain(
      'no-rtl-variant',
    )
  })

  it('asks for a change note on later releases, and refuses an over-long one', () => {
    expect(
      evaluatePublish(input({ hasPreviousRelease: true })).warnings.map((w) => w.code),
    ).toContain('no-change-note')
    const long = evaluatePublish(input({ changeNote: 'x'.repeat(CHANGE_NOTE_MAX + 1) }))
    expect(long.errors.map((i) => i.code)).toContain('note-too-long')
    expect(long.canPublish).toBe(false)
  })

  it('refuses a template this app cannot render', () => {
    const d = doc({}, { minAppVersion: '9.0.0' })
    const e = evaluatePublish(input({ doc: d, appVersion: '0.1.0' }))
    expect(e.errors.map((i) => i.code)).toContain('not-installable')
  })

  it('refuses a computed deck reference the learner could never map', () => {
    const d = doc({
      bindings: {
        b: {
          id: 'b',
          nodeId: TEXT,
          prop: W.text,
          expr: { op: 'src', id: 'deck.accuracy', args: { deckRef: { op: 'lit', value: 'x' } } },
        },
      },
    })
    const e = evaluatePublish(input({ doc: d }))
    expect(e.errors.map((i) => i.code)).toContain('dynamic-ref')
  })
})

describe('dryRunRelease', () => {
  it('builds and verifies the package without publishing', () => {
    const r = dryRunRelease(doc(), '1.0.0', '0.1.0', 1)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.installable).toEqual({ ok: true })
    expect(r.manifest.files).toHaveLength(1)
    expect(r.size).toBeGreaterThan(0)
  })
  it('names the stage when the version is bad', () => {
    expect(dryRunRelease(doc(), 'one', '0.1.0', 1)).toMatchObject({ ok: false, stage: 'build' })
  })
  it('reports update-the-app for a future minimum', () => {
    const r = dryRunRelease(doc({}, { minAppVersion: '9.0.0' }), '1.0.0', '0.1.0', 1)
    expect(r.ok && r.installable).toMatchObject({ ok: false, state: 'update-the-app' })
  })
  it('produces identical manifests for identical drafts and fails a tampered file by name', () => {
    const a = dryRunRelease(doc(), '1.0.0', '0.1.0', 7)
    const b = dryRunRelease(doc(), '1.0.0', '0.1.0', 7)
    expect(a).toEqual(b)
    if (!a.ok) return
    const bad = verifyRelease({
      manifest: a.manifest,
      files: { [a.hash]: 'tampered' },
    })
    expect(bad).toMatchObject({ ok: false, failed: a.hash })
  })
})
