/**
 * VTB-320: a closed action registry, typed arguments checked against the document, no action
 * that deletes learner data, and a first-time confirmation for external links.
 */
import { describe, expect, it } from 'vitest'
import { parseTemplateDocument } from '../src/template-doc'
import { validateTemplateDocument } from '../src/template-doc/validate'
import {
  ACTIONS,
  checkAction,
  needsLinkConfirmation,
  templateLinkConfirmationKey,
  templateLinkUrls,
  readNodeActions,
  validateActions,
  type NodeAction,
} from '../src/template-runtime/actions'

const id = (c: string) => c.repeat(21)
const R = id('r')
const N = id('n')

function doc(actions?: unknown, variables = false) {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [
      { id: 'p1', title: 'One', root: R },
      { id: 'p2', title: 'Two', root: id('q') },
    ],
    nodes: {
      [R]: { id: R, kind: 'stack', children: [N] },
      [id('q')]: { id: id('q'), kind: 'stack', children: [] },
      [N]: {
        id: N,
        kind: 'text',
        props: { text: 'x' },
        ...(actions ? { actions } : {}),
      },
    },
    variables: variables
      ? {
          v1: {
            id: 'v1',
            name: 'flag',
            type: 'boolean',
            scope: N,
            initial: false,
          },
        }
      : {},
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

const act = (action: string, args: Record<string, unknown> = {}): NodeAction =>
  ({ event: 'tap', action, args }) as NodeAction

describe('actions (VTB-320)', () => {
  it('is a closed list with no action that deletes learner data', () => {
    expect([...ACTIONS]).toContain('navigate')
    expect([...ACTIONS].some((a) => /delete|remove|destroy/i.test(a))).toBe(false)
  })

  it('a navigate action to a missing page is an error', () => {
    const d = doc([{ event: 'tap', action: 'navigate', args: { pageId: 'nope' } }])
    const issues = validateActions(d)
    expect(issues.map((i) => i.code)).toContain('action-target-missing')
    expect(validateTemplateDocument(d).errors.some((e) => e.code === 'action-target-missing')).toBe(
      true,
    )
    // A page that exists is fine.
    expect(checkAction(d, act('navigate', { pageId: 'p2' }))).toHaveProperty('plan')
  })

  it('setVariable needs a variable that exists', () => {
    const without = doc([{ event: 'tap', action: 'setVariable', args: { id: 'v1', value: true } }])
    expect(validateActions(without).map((i) => i.code)).toContain('action-target-missing')
    const withVar = doc(
      [{ event: 'tap', action: 'setVariable', args: { id: 'v1', value: true } }],
      true,
    )
    expect(validateActions(withVar)).toEqual([])
    expect(checkAction(withVar, act('setVariable', { id: 'v1', value: true }))).toEqual({
      plan: { kind: 'set-variable', id: 'v1', value: true },
    })
  })

  it('startReview and openBlueprint only name declared dependencies', () => {
    const d = doc([
      { event: 'tap', action: 'startReview', args: { scope: 'bio' } },
      { event: 'tap', action: 'openBlueprint', args: { ref: 'bp1' } },
    ])
    expect(validateActions(d).map((i) => i.code)).toEqual([
      'action-target-missing',
      'action-target-missing',
    ])
    expect(validateActions(d, { decks: ['bio'], blueprints: ['bp1'] })).toEqual([])
  })

  it('openLink requires https and needs a first-time confirmation per template', () => {
    const d = doc()
    expect(checkAction(d, act('openLink', { url: 'javascript:alert(1)' }))).toHaveProperty('issue')
    expect(checkAction(d, act('openLink', { url: 'http://example.com/x' }))).toHaveProperty('issue')
    const ok = checkAction(d, act('openLink', { url: 'https://example.com/x' }))
    expect(ok).toEqual({
      plan: {
        kind: 'open-link',
        url: 'https://example.com/x',
        needsConfirmation: true,
        templateId: 't',
      },
    })
    expect(needsLinkConfirmation('t', 'https://example.com/x', new Set())).toBe(true)
    const remembered = new Set([templateLinkConfirmationKey('t', 'https://example.com/x')])
    expect(needsLinkConfirmation('t', 'https://example.com/x', remembered)).toBe(false)
    expect(needsLinkConfirmation('other', 'https://example.com/x', remembered)).toBe(true)
  })

  it('openLink refuses a query string longer than 100 characters', () => {
    const d = doc()
    const long = `https://example.com/x?q=${'a'.repeat(100)}`
    expect(checkAction(d, act('openLink', { url: long }))).toHaveProperty('issue')
    const edge = `https://example.com/x?q=${'a'.repeat(98)}`
    expect(checkAction(d, act('openLink', { url: edge }))).toHaveProperty('plan')
  })

  it('reports the reason a link was refused, for the translated message', () => {
    const d = doc()
    expect(checkAction(d, act('openLink', { url: 'http://example.com/x' }))).toEqual({
      issue: expect.objectContaining({ code: 'action-arg-invalid', reason: 'not-https' }),
    })
    expect(checkAction(d, act('openLink', { url: 42 }))).toEqual({
      issue: expect.objectContaining({ reason: 'invalid' }),
    })
  })

  it('lists the normalised https addresses a template can open', () => {
    const d = doc([
      { event: 'tap', action: 'openLink', args: { url: 'https://Example.com/a' } },
      { event: 'tap', action: 'openLink', args: { url: 'http://insecure.test/' } },
    ])
    expect(templateLinkUrls(d)).toEqual(['https://example.com/a'])
    expect(templateLinkUrls(doc())).toEqual([])
  })

  it('clamps focus minutes and drops malformed entries when reading', () => {
    const d = doc()
    expect(checkAction(d, act('startFocus', { minutes: 900 }))).toEqual({
      plan: { kind: 'start-focus', minutes: 240 },
    })
    expect(
      readNodeActions([
        { event: 'tap', action: 'navigate', args: { pageId: 'p1' } },
        { event: 'hover', action: 'navigate', args: {} },
        { event: 'tap', action: 'explode', args: {} },
      ]),
    ).toHaveLength(1)
  })

  it('an unknown action name is reported, not run', () => {
    const d = doc([{ event: 'tap', action: 'explode', args: {} }])
    expect(validateActions(d).map((i) => i.code)).toContain('action-unknown')
    expect(checkAction(d, act('explode'))).toMatchObject({ issue: { code: 'action-unknown' } })
  })
})
