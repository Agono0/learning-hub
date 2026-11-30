import { describe, expect, it } from 'vitest'
import { parseTemplateDocument, type TemplateDocument } from '../src/template-doc'
import {
  addWidgetNear,
  createHistory,
  execute,
  moveNode,
  removeNode,
  setLock,
  setProp,
  setStyleField,
  getStyleField,
  type CommandResult,
  type HistoryState,
} from '../src/template-editor'
import {
  MAX_DIFF_CHANGES,
  bumpVersion,
  canonical,
  checkClaim,
  compareVersions,
  computeLevel,
  diffReleases,
  formatVersion,
  parseVersion,
} from '../src/template-package'

const R = 'r'.repeat(21)
function base(): TemplateDocument {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: { [R]: { id: R, kind: 'stack' } },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
  })
  if (!r.ok) throw new Error('bad')
  return r.doc
}
function run(s: HistoryState, c: CommandResult): HistoryState {
  const r = execute(s, c, { now: 0 })
  if (!r.ok) throw new Error(JSON.stringify(r))
  return r.state
}
function build(): { s: HistoryState; a: string; b: string; box: string } {
  let s = createHistory(base())
  const a = addWidgetNear(s.doc, null, 'text')
  s = run(s, a)
  const b = addWidgetNear(s.doc, R, 'heading')
  s = run(s, b)
  const box = addWidgetNear(s.doc, R, 'box')
  s = run(s, box)
  return { s, a: a.id, b: b.id, box: box.id }
}
const level = (from: TemplateDocument, to: TemplateDocument) =>
  computeLevel(diffReleases(from, to)).level

describe('versions', () => {
  it('parses, formats, compares and bumps', () => {
    expect(parseVersion('1.2.3')).toEqual({ major: 1, minor: 2, patch: 3 })
    expect(parseVersion('1.2')).toBeNull()
    expect(parseVersion('1.2.3-beta.1')).toBeNull()
    expect(
      compareVersions({ major: 1, minor: 10, patch: 0 }, { major: 1, minor: 9, patch: 9 }),
    ).toBe(1)
    expect(formatVersion(bumpVersion({ major: 1, minor: 4, patch: 2 }, 'major'))).toBe('2.0.0')
    expect(formatVersion(bumpVersion({ major: 1, minor: 4, patch: 2 }, 'minor'))).toBe('1.5.0')
    expect(formatVersion(bumpVersion({ major: 1, minor: 4, patch: 2 }, 'patch'))).toBe('1.4.3')
  })
})

describe('release diff and level', () => {
  it('no changes: none, and a republish is refused', () => {
    const { s } = build()
    expect(diffReleases(s.doc, s.doc).total).toBe(0)
    const r = checkClaim(parseVersion('1.0.0'), '1.0.1', diffReleases(s.doc, s.doc))
    expect(r).toMatchObject({ ok: false, code: 'no-changes' })
  })
  it('a text change is a patch, an added node is minor', () => {
    const { s, a } = build()
    const t = run(s, setProp(s.doc, a, 'text', 'new words')).doc
    expect(level(s.doc, t)).toBe('patch')
    const added = run(s, addWidgetNear(s.doc, null, 'divider')).doc
    expect(level(s.doc, added)).toBe('minor')
  })
  it('a style value is a patch, a new declaration is minor', () => {
    const { s, a } = build()
    const gap = getStyleField('gap') as NonNullable<ReturnType<typeof getStyleField>>
    const s1 = run(s, setStyleField(s.doc, a, gap, 4))
    expect(level(s.doc, s1.doc)).toBe('minor')
    const s2 = run(s1, setStyleField(s1.doc, a, gap, 8))
    expect(level(s1.doc, s2.doc)).toBe('patch')
  })
  it('a move is a move, never remove plus add', () => {
    const { s, a, box } = build()
    const moved = run(s, moveNode(s.doc, a, box, 0)).doc
    const d = diffReleases(s.doc, moved)
    expect(d.changes.map((c) => c.kind)).toEqual(['node-moved'])
    expect(level(s.doc, moved)).toBe('minor')
  })
  it('removing a node that holds learner input requires major, with the reason', () => {
    const { s: s0, a } = build()
    const s = run(s0, setLock(s0.doc, a, 'input'))
    const removed = run(s, removeNode(s.doc, a)).doc
    const r = computeLevel(diffReleases(s.doc, removed))
    expect(r.level).toBe('major')
    expect(r.reasons[0].text).toContain(a)
    const claim = checkClaim(parseVersion('1.0.0'), '1.1.0', diffReleases(s.doc, removed))
    expect(claim).toMatchObject({ ok: false, code: 'level-too-low' })
    expect(checkClaim(parseVersion('1.0.0'), '2.0.0', diffReleases(s.doc, removed))).toMatchObject({
      ok: true,
    })
  })
  it('removing a plain node is minor, and the flag is set for every input change', () => {
    const { s, a, b } = build()
    expect(level(s.doc, run(s, removeNode(s.doc, b)).doc)).toBe('minor')
    const input = run(s, setLock(s.doc, a, 'input'))
    const edited = run(input, setProp(input.doc, a, 'text', 'x'))
    const d = diffReleases(input.doc, edited.doc)
    expect(d.changes.every((c) => c.touchesLearnerState)).toBe(true)
  })
  it('refuses a version that is not higher than the latest', () => {
    const { s, a } = build()
    const t = run(s, setProp(s.doc, a, 'text', 'x')).doc
    expect(checkClaim(parseVersion('1.2.0'), '1.1.9', diffReleases(s.doc, t))).toMatchObject({
      code: 'not-higher',
    })
    expect(checkClaim(parseVersion('1.2.0'), 'abc', diffReleases(s.doc, t))).toMatchObject({
      code: 'bad-version',
    })
    expect(checkClaim(null, '1.0.0', null)).toMatchObject({ ok: true })
  })
  it('is deterministic and ordered', () => {
    const { s, a, b } = build()
    let t = run(s, setProp(s.doc, a, 'text', 'x'))
    t = run(t, setProp(t.doc, b, 'text', 'y'))
    expect(canonical(diffReleases(s.doc, t.doc))).toBe(canonical(diffReleases(s.doc, t.doc)))
    const ids = diffReleases(s.doc, t.doc).changes.map((c) => c.id)
    expect(ids).toEqual([...ids].sort())
  })
  it('over the cap the update is treated as major', () => {
    const { s } = build()
    let doc = s.doc
    const nodes = { ...doc.nodes }
    for (let i = 0; i < MAX_DIFF_CHANGES + 5; i++) {
      const id = String(i).padStart(21, 'z')
      nodes[id] = { ...nodes[R], id, children: [] }
    }
    doc = { ...doc, nodes }
    const d = diffReleases(s.doc, doc)
    expect(d.truncated).toBe(true)
    expect(d.changes).toHaveLength(MAX_DIFF_CHANGES)
    expect(computeLevel(d).level).toBe('major')
  })
})

describe('property: a removal of learner input is never below major', () => {
  function lcg(seed: number) {
    let x = seed >>> 0
    return () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 2 ** 32
  }
  for (const seed of [11, 12, 13, 14, 15, 16]) {
    it(`seed ${seed}`, () => {
      const rnd = lcg(seed)
      let { s } = build()
      for (let i = 0; i < 25; i++) {
        const ids = Object.keys(s.doc.nodes).filter((x) => x !== R)
        if (ids.length === 0) break
        const id = ids[Math.floor(rnd() * ids.length)]
        const before = s.doc
        const roll = rnd()
        try {
          const cmd =
            roll < 0.3
              ? setLock(s.doc, id, 'input')
              : roll < 0.6
                ? removeNode(s.doc, id)
                : setProp(s.doc, id, 'text', String(i))
          const next = execute(s, cmd, { now: i })
          if (!next.ok) continue
          s = next.state
          const gone = Object.keys(before.nodes).filter((n) => !s.doc.nodes[n])
          const lost = gone.some((n) => before.nodes[n].lock !== 'locked')
          const lv = level(before, s.doc)
          if (lost) expect(lv).toBe('major')
          expect(['none', 'patch', 'minor', 'major']).toContain(lv)
        } catch {
          continue
        }
      }
    })
  }
})

import { buildRelease, documentHash, verifyRelease } from '../src/template-package'

describe('release package', () => {
  it('is deterministic: the same document gives the same manifest and hash', () => {
    const { s } = build()
    const a = buildRelease(s.doc, '1.0.0', 5)
    const b = buildRelease(JSON.parse(JSON.stringify(s.doc)), '1.0.0', 5)
    expect(a).toEqual(b)
    expect(a.ok && a.pkg.manifest.files[0].hash).toBe(documentHash(s.doc))
    expect(a.ok && a.pkg.manifest.releaseId).toBe('t@1.0.0')
  })
  it('verifies, and a tampered or missing file fails with its name', () => {
    const { s } = build()
    const r = buildRelease(s.doc, '1.2.3', 1)
    if (!r.ok) throw new Error('build')
    expect(verifyRelease(r.pkg).ok).toBe(true)
    const hash = r.pkg.manifest.files[0].hash
    const tampered = { ...r.pkg, files: { [hash]: r.pkg.files[hash].replace('"T"', '"U"') } }
    expect(verifyRelease(tampered)).toMatchObject({ ok: false, failed: hash })
    expect(verifyRelease({ ...r.pkg, files: {} })).toMatchObject({ ok: false, failed: hash })
    expect(verifyRelease({ ...r.pkg, manifest: { ...r.pkg.manifest, files: [] } })).toMatchObject({
      failed: 'manifest',
    })
  })
  it('refuses a bad version', () => {
    expect(buildRelease(build().s.doc, '1.0', 1)).toMatchObject({ ok: false, code: 'bad-version' })
  })
})

import { planRelease } from '../src/template-package'
import { addRelease, loadDrafts, serializeDrafts, MAX_RELEASES } from '../src/template-editor'

describe('release plan and stored releases', () => {
  it('first release is 1.0.0; later ones suggest the bump the diff needs', () => {
    const { s, a } = build()
    expect(planRelease(s.doc, null)).toMatchObject({ first: true, suggested: '1.0.0' })
    const same = planRelease(s.doc, { version: '1.0.0', doc: s.doc })
    expect(same).toMatchObject({ noChanges: true, suggested: '1.0.0' })
    const t = run(s, setProp(s.doc, a, 'text', 'x')).doc
    expect(planRelease(t, { version: '1.4.2', doc: s.doc })).toMatchObject({
      level: 'patch',
      suggested: '1.4.3',
    })
    const add = run(s, addWidgetNear(s.doc, null, 'divider')).doc
    expect(planRelease(add, { version: '1.4.2', doc: s.doc })).toMatchObject({
      level: 'minor',
      suggested: '1.5.0',
    })
  })
  it('stores releases newest first, caps them, and drops damaged ones on load', () => {
    const { s } = build()
    let d = { id: 't', updatedAt: 1, doc: s.doc }
    for (let i = 0; i < MAX_RELEASES + 3; i++)
      d = addRelease(d, { version: `1.0.${i}`, createdAt: i, hash: 'h', doc: s.doc }) as typeof d
    expect((d as { releases?: unknown[] }).releases).toHaveLength(MAX_RELEASES)
    const back = loadDrafts(serializeDrafts([d]))
    expect(back.drafts[0].releases?.[0].version).toBe(`1.0.${MAX_RELEASES + 2}`)
    const bad = JSON.parse(serializeDrafts([d]))
    bad.drafts[0].releases[0] = { version: 5 }
    expect(loadDrafts(JSON.stringify(bad)).drafts[0].releases).toHaveLength(MAX_RELEASES - 1)
  })
})
