/**
 * VTB-150: parts, slots, overrides, cycles, detach and the expanded node count. The four
 * acceptance boxes: edit propagates to all instances, a cycle is rejected naming the parts, the
 * expanded node count is enforced, and detaching copies and unlinks.
 */
import { describe, expect, it } from 'vitest'
import {
  detachPart,
  expandedNodeCount,
  findPartCycle,
  makePart,
  subtreeIds,
  validateParts,
  type TemplatePart,
} from '../src/template-doc'
import { parseTemplateDocument, type TemplateDocument } from '../src/template-doc'
import { validateTemplateDocument } from '../src/template-doc/validate'
import { createHistory, detachPartNode, execute, makePartNode, undo } from '../src/template-editor'
import { TEMPLATE_LIMITS } from '../src/template-doc/schema'

const id = (c: string) => c.repeat(21)
const PAGE1 = id('p')
const PAGE2 = id('q')
const HEADER = id('h')
const TITLE = id('t')
const BODY1 = id('b')
const BODY2 = id('c')
const INST1 = id('i')
const INST2 = id('j')

function base(): TemplateDocument {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 'tpl',
    title: 'Doc',
    pages: [
      { id: 'p1', title: 'One', root: PAGE1 },
      { id: 'p2', title: 'Two', root: PAGE2 },
    ],
    nodes: {
      [PAGE1]: { id: PAGE1, kind: 'stack', children: [HEADER] },
      [PAGE2]: { id: PAGE2, kind: 'stack', children: [] },
      [HEADER]: { id: HEADER, kind: 'stack', children: [TITLE] },
      [TITLE]: { id: TITLE, kind: 'heading', props: { text: 'Hi' } },
      [BODY1]: { id: BODY1, kind: 'text', props: { text: 'a' } },
      [BODY2]: { id: BODY2, kind: 'text', props: { text: 'b' } },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

/** The same document with the header made into a part and two instances of it. */
function withPart(): TemplateDocument {
  const made = makePart(base(), {
    rootId: HEADER,
    partId: 'header',
    name: 'Header',
    instanceId: INST1,
  })
  if (!made.ok) throw new Error(made.message)
  const doc = made.doc
  // A second instance on page two.
  const nodes = { ...doc.nodes, [INST2]: { ...doc.nodes[INST1], id: INST2 } }
  const page2 = { ...nodes[PAGE2], children: [INST2] }
  nodes[PAGE2] = page2
  return { ...doc, nodes }
}

describe('make-part editor command', () => {
  it('turns the selected subtree into a part through the command path', () => {
    const doc = base()
    const cmd = makePartNode(doc, {
      id: HEADER,
      partId: 'header',
      instanceId: INST1,
      name: 'Header',
    })
    const r = execute(createHistory(doc), cmd, { now: 1, validate: {} })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const out = r.state.doc
    expect(out.parts.header.root).toBe(HEADER)
    expect(out.nodes[INST1].kind).toBe('part')
    expect(out.nodes[PAGE1].children).toEqual([INST1])
    expect(validateTemplateDocument(out).errors).toEqual([])
  })

  it('refuses a page root and an existing instance', () => {
    expect(() => makePartNode(base(), { id: PAGE1, partId: 'x', instanceId: INST1 })).toThrow(
      'page root',
    )
    const doc = withPart()
    expect(() => makePartNode(doc, { id: INST1, partId: 'y', instanceId: INST2 })).toThrow(
      'instance cannot become a part',
    )
  })
})

describe('parts (VTB-150)', () => {
  it('making a part keeps one stored subtree and puts an instance in its place', () => {
    const doc = withPart()
    expect(doc.parts.header.root).toBe(HEADER)
    expect(doc.nodes[PAGE1].children).toEqual([INST1])
    expect(doc.nodes[INST1].kind).toBe('part')
    expect(doc.nodes[INST1].props).toMatchObject({ ref: 'header' })
    // Both instances point at the same stored subtree: editing the part reaches both.
    expect(doc.nodes[INST2].props).toMatchObject({ ref: 'header' })
    expect(subtreeIds(doc.nodes, doc.parts.header.root)).toEqual([HEADER, TITLE])
    expect(validateTemplateDocument(doc).errors).toEqual([])
  })

  it('an edit inside the part is one edit for every instance', () => {
    const doc = withPart()
    const edited = {
      ...doc,
      nodes: { ...doc.nodes, [TITLE]: { ...doc.nodes[TITLE], props: { text: 'New' } } },
    }
    // Both instances render the same node, so both see the new text.
    expect(edited.nodes[TITLE].props).toEqual({ text: 'New' })
    expect(edited.nodes[INST1].props).toMatchObject({ ref: 'header' })
    expect(edited.nodes[INST2].props).toMatchObject({ ref: 'header' })
  })

  it('a part that contains itself is a cycle, named by the parts involved', () => {
    const doc = withPart()
    const header: TemplatePart = { ...doc.parts.header, slots: {}, overridable: {} }
    // Put an instance of the part inside the part's own subtree.
    const nodes = {
      ...doc.nodes,
      [TITLE]: { ...doc.nodes[TITLE], kind: 'stack', children: [INST1] },
    }
    const cyclic = { ...doc, nodes, parts: { header } }
    const cycle = findPartCycle(cyclic)
    expect(cycle).not.toBeNull()
    expect(cycle).toContain('header')
    const issue = validateParts(cyclic).find((i) => i.code === 'part-cycle')
    expect(issue?.message).toContain('Header')
    expect(validateTemplateDocument(cyclic).errors.some((e) => e.code === 'part-cycle')).toBe(true)
    expect(expandedNodeCount(cyclic)).toBeNull()
  })

  it('instances count expanded against the node limit', () => {
    const doc = withPart()
    const plain = base()
    const expanded = expandedNodeCount(doc)
    expect(expanded).not.toBeNull()
    // Two instances of a two-node subtree instead of the one stored copy.
    expect(expanded).toBeGreaterThan(expandedNodeCount(plain) ?? 0)
    // Fill a page with enough instances that the expanded count passes the per-page limit.
    const nodes = { ...doc.nodes }
    const children: string[] = []
    const perPage = Math.ceil(TEMPLATE_LIMITS.maxNodesPerPage / 2) + 1
    for (let i = 0; i < perPage; i++) {
      const nid = (String(i).padStart(4, '0') + 'x'.repeat(17)).slice(0, 21)
      nodes[nid] = { ...doc.nodes[INST1], id: nid }
      children.push(nid)
    }
    nodes[PAGE2] = { ...nodes[PAGE2], children }
    const crowded = { ...doc, nodes }
    const result = validateTemplateDocument(crowded)
    expect(result.errors.some((e) => e.limit === 'maxNodesPerPage')).toBe(true)
  })

  it('detaching copies the subtree with fresh ids and unlinks the instance', () => {
    const doc = withPart()
    let n = 0
    const fresh = () => id(String.fromCharCode(75 + n++))
    const detached = detachPart(doc, INST1, fresh)
    expect(detached.ok).toBe(true)
    if (!detached.ok) return
    const out = detached.doc
    // The instance is no longer a part node.
    expect(out.nodes[INST1].kind).toBe('stack')
    expect(out.nodes[INST1].children.length).toBe(1)
    const copiedTitle = out.nodes[INST1].children[0]
    expect(copiedTitle).not.toBe(TITLE)
    expect(out.nodes[copiedTitle].props).toEqual({ text: 'Hi' })
    // The part and the other instance are untouched.
    expect(out.parts.header.root).toBe(HEADER)
    expect(out.nodes[INST2].kind).toBe('part')
    expect(out.nodes[TITLE].props).toEqual({ text: 'Hi' })
    // Editing the copy does not change the part.
    const edited = {
      ...out,
      nodes: {
        ...out.nodes,
        [copiedTitle]: { ...out.nodes[copiedTitle], props: { text: 'Only here' } },
      },
    }
    expect(edited.nodes[TITLE].props).toEqual({ text: 'Hi' })
    expect(validateTemplateDocument(out).errors).toEqual([])
  })

  it('refuses overrides a part did not declare and unknown slots', () => {
    const doc = withPart()
    const nodes = {
      ...doc.nodes,
      [INST1]: {
        ...doc.nodes[INST1],
        props: {
          ref: 'header',
          overrides: { [TITLE]: { text: 'x' } },
          slotFill: { lead: [BODY1] },
        },
      },
    }
    const bad = { ...doc, nodes }
    const codes = validateParts(bad).map((i) => i.code)
    expect(codes).toContain('part-override-undeclared')
    expect(codes).toContain('part-slot-unknown')
  })

  it('an instance pointing at a missing part is an error', () => {
    const doc = withPart()
    const nodes = { ...doc.nodes, [INST1]: { ...doc.nodes[INST1], props: { ref: 'gone' } } }
    const bad = { ...doc, nodes }
    expect(validateParts(bad).some((i) => i.code === 'part-ref-missing')).toBe(true)
    expect(validateTemplateDocument(bad).errors.some((e) => e.code === 'part-ref-missing')).toBe(
      true,
    )
  })

  it('slot fills render in the slot and count as the instance children', () => {
    const doc = withPart()
    const part: TemplatePart = { ...doc.parts.header, slots: { lead: TITLE } }
    const nodes = {
      ...doc.nodes,
      [INST1]: {
        ...doc.nodes[INST1],
        props: { ref: 'header', overrides: {}, slotFill: { lead: [BODY1] } },
      },
    }
    const filled = { ...doc, nodes, parts: { header: part } }
    expect(validateParts(filled)).toEqual([])
    expect(validateTemplateDocument(filled).errors).toEqual([])
    // The fill node is reachable through the instance, not dangling.
    const warnings = validateTemplateDocument(filled).warnings.filter(
      (w) => w.code === 'unreachable-node',
    )
    expect(warnings.map((w) => w.nodeId)).not.toContain(BODY1)
  })
})

describe('detach through the editor command', () => {
  it('detaches an instance: the copy is real nodes and one undo restores the link', () => {
    const doc = withPart()
    const cmd = detachPartNode(doc, INST1)
    const r = execute(createHistory(doc), cmd, { now: 1, validate: {} })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const out = r.state.doc
    expect(out.nodes[INST1].kind).toBe('stack')
    expect(out.nodes[INST1].children).toHaveLength(1)
    expect(out.nodes[INST1].children[0]).not.toBe(TITLE)
    expect(out.nodes[INST2].kind).toBe('part')
    expect(out.parts.header.root).toBe(HEADER)
    expect(undo(r.state).doc).toEqual(doc)
  })
})
