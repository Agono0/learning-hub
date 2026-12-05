/**
 * The subject skill graph tables (migration 713) with the core rules in front of them, the way the
 * route uses them: check first, then store what the rules returned.
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  addEdge,
  checkNode,
  deleteNode,
  redundantEdges,
  wouldCycle,
} from '@learning-hub/core/knowledge-space/skill-graph'
import { normalizePageTarget } from '@learning-hub/core/pages/links'
import { getRawDb, initDb, type LearningHubDB } from '../src/index'
import {
  addSkillGraphEdge,
  addSkillGraphNode,
  createSkillSubject,
  deleteSkillGraphNode,
  deleteSkillSubject,
  getSkillGraph,
  isSkillGraphClash,
  listSkillSubjects,
  removeSkillGraphEdge,
  updateSkillGraphNode,
} from '../src/repos'

let dir: string
let db: LearningHubDB

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'lh-skill-graph-'))
  db = await initDb({ path: join(dir, 'test.db') })
})
afterAll(() => {
  getRawDb().close()
  rmSync(dir, { recursive: true, force: true })
})

function node(subjectId: string, title: string) {
  const g = getSkillGraph('u1', subjectId, db)!
  const checked = checkNode({ title, subjectId, existing: g.nodes })
  if (!checked.ok) throw new Error(checked.refused)
  return addSkillGraphNode(
    { subjectId, title: checked.title, normalizedTitle: checked.normalized },
    db,
  )
}

describe('skill graph storage', () => {
  it('keeps subjects per person and refuses a name that differs only by case', () => {
    const a = createSkillSubject(
      { userId: 'u1', name: 'Algebra', normalizedName: normalizePageTarget('Algebra') },
      db,
    )
    expect(listSkillSubjects('u1', db).map((s) => s.id)).toContain(a.id)
    expect(listSkillSubjects('u2', db)).toEqual([])
    expect(getSkillGraph('u2', a.id, db)).toBeNull()
    expect(() =>
      createSkillSubject(
        { userId: 'u1', name: 'algebra', normalizedName: normalizePageTarget('algebra') },
        db,
      ),
    ).toThrow()
    try {
      createSkillSubject(
        { userId: 'u1', name: 'algebra', normalizedName: normalizePageTarget('algebra') },
        db,
      )
    } catch (error) {
      expect(isSkillGraphClash(error)).toBe(true)
    }
  })

  it('stores nodes and edges, flags a skipped level on read, and never reuses a node id', () => {
    const s = createSkillSubject(
      { userId: 'u1', name: 'Calculus', normalizedName: normalizePageTarget('Calculus') },
      db,
    )
    const a = node(s.id, 'Limits')
    const b = node(s.id, 'Derivatives')
    const c = node(s.id, 'Integrals')
    for (const [from, to] of [
      [a.id, b.id],
      [b.id, c.id],
      [a.id, c.id],
    ] as const) {
      const g = getSkillGraph('u1', s.id, db)!
      const ok = addEdge({ from, to, subjectId: s.id, nodes: g.nodes, edges: g.edges })
      expect(ok.ok).toBe(true)
      addSkillGraphEdge({ subjectId: s.id, from, to }, db)
    }
    const g = getSkillGraph('u1', s.id, db)!
    expect(g.edges).toHaveLength(3)
    expect(redundantEdges(g.edges)).toEqual([{ subjectId: s.id, from: a.id, to: c.id }])
    expect(wouldCycle(g.edges, c.id, a.id)).toBe(true)

    // the title is unique by its normalized form, backed by the index
    expect(() =>
      addSkillGraphNode(
        { subjectId: s.id, title: 'limits', normalizedTitle: normalizePageTarget('limits') },
        db,
      ),
    ).toThrow()

    expect(
      updateSkillGraphNode(
        {
          subjectId: s.id,
          nodeId: a.id,
          title: 'Limits and continuity',
          normalizedTitle: normalizePageTarget('Limits and continuity'),
          description: 'Start here',
        },
        db,
      ),
    ).toBe(true)
    expect(getSkillGraph('u1', s.id, db)!.nodes[0]).toMatchObject({
      title: 'Limits and continuity',
      description: 'Start here',
    })

    // deleting with reconnect joins parents to children, drops the node's own edges
    const plan = deleteNode({ nodeId: b.id, subjectId: s.id, edges: g.edges, choice: 'reconnect' })
    expect(deleteSkillGraphNode({ subjectId: s.id, nodeId: b.id, keep: plan.edges }, db)).toBe(true)
    const after = getSkillGraph('u1', s.id, db)!
    expect(after.nodes.map((n) => n.id)).toEqual([a.id, c.id])
    expect(after.edges).toEqual([{ subjectId: s.id, from: a.id, to: c.id }])
    expect(node(s.id, 'Derivatives').id).not.toBe(b.id)

    expect(removeSkillGraphEdge({ subjectId: s.id, from: a.id, to: c.id }, db)).toBe(true)
    expect(removeSkillGraphEdge({ subjectId: s.id, from: a.id, to: c.id }, db)).toBe(false)
  })

  it('delete with remove drops the edges, and deleting a subject takes everything with it', () => {
    const s = createSkillSubject(
      { userId: 'u1', name: 'Logic', normalizedName: normalizePageTarget('Logic') },
      db,
    )
    const a = node(s.id, 'Propositions')
    const b = node(s.id, 'Proofs')
    addSkillGraphEdge({ subjectId: s.id, from: a.id, to: b.id }, db)
    const g = getSkillGraph('u1', s.id, db)!
    const plan = deleteNode({ nodeId: a.id, subjectId: s.id, edges: g.edges, choice: 'remove' })
    deleteSkillGraphNode({ subjectId: s.id, nodeId: a.id, keep: plan.edges }, db)
    expect(getSkillGraph('u1', s.id, db)!.edges).toEqual([])
    expect(deleteSkillSubject('u2', s.id, db)).toBe(false)
    expect(deleteSkillSubject('u1', s.id, db)).toBe(true)
    expect(getSkillGraph('u1', s.id, db)).toBeNull()
    const raw = getRawDb() as unknown as { prepare(q: string): { get(): { n: number } } }
    expect(
      raw
        .prepare('SELECT count(*) AS n FROM skill_graph_nodes WHERE subject_id = ' + `'${s.id}'`)
        .get().n,
    ).toBe(0)
  })
})
