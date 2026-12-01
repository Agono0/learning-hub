/** Explicit adoption of pre-auth rows (L5): only registered columns, only after pairing, reported. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  adoptLegacyActor,
  initDb,
  issuePairing,
  redeemPairing,
  type LearningHubDB,
} from '../src/index'
import { ownerIdentity, ownerPairings, userSessions } from '../src/schema'

let db: LearningHubDB
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-legacy-')), 'l.db') })
  db.delete(ownerIdentity).run()
  db.delete(ownerPairings).run()
  db.delete(userSessions).run()
  db.$client
    .exec(`CREATE TABLE IF NOT EXISTS t_enrol (id INTEGER PRIMARY KEY, learner TEXT NOT NULL, UNIQUE(learner));
    CREATE TABLE IF NOT EXISTS t_sub (id INTEGER PRIMARY KEY, learner TEXT NOT NULL);
    DELETE FROM t_enrol; DELETE FROM t_sub;
    INSERT INTO t_sub (learner) VALUES ('default'),('default'),('someone');`)
})

const pairOwner = (adopt?: string) => {
  const p = issuePairing({
    owner: adopt ? { mode: 'adopt', actorId: adopt } : { mode: 'fresh' },
    issuedVia: 'cli',
  })
  const r = redeemPairing({ secret: p.secret, kind: 'browser', deviceLabel: 'x' }, { db })
  if (!r.ok) throw new Error('pair failed')
  return r.actorId
}
const cols = [
  { table: 't_sub', column: 'learner', note: 'submissions' },
  { table: 'nope', column: 'learner', note: 'missing table' },
  { table: 't_sub; DROP TABLE t_sub', column: 'learner', note: 'bad name' },
]

describe('adoptLegacyActor', () => {
  it('refuses before an owner exists', () => {
    expect(() => adoptLegacyActor({ from: 'default', columns: cols }, { db })).toThrow(
      /pair an owner/,
    )
  })
  it('rewrites only the named id in registered columns and reports each', () => {
    const owner = pairOwner()
    const r = adoptLegacyActor({ from: 'default', columns: cols }, { db })
    expect(r.to).toBe(owner)
    expect(r.changed).toEqual([{ table: 't_sub', column: 'learner', rows: 2 }])
    expect(r.skipped.map((s) => s.reason).sort()).toEqual(['column not found', 'invalid name'])
    const rows = db.$client.prepare('SELECT learner FROM t_sub ORDER BY id').all() as {
      learner: string
    }[]
    expect(rows.map((x) => x.learner)).toEqual([owner, owner, 'someone'])
  })
  it('reports a unique conflict instead of merging rows', () => {
    const owner = pairOwner()
    db.$client.exec(
      `INSERT INTO t_enrol (learner) VALUES ('default'); INSERT INTO t_enrol (learner) VALUES ('${owner}');`,
    )
    const r = adoptLegacyActor(
      { from: 'default', columns: [{ table: 't_enrol', column: 'learner', note: 'enrolment' }] },
      { db },
    )
    expect(r.skipped[0]!.reason).toMatch(/conflict/)
    expect(r.changed).toEqual([])
  })
  it('will not adopt the owner onto itself', () => {
    const owner = pairOwner()
    expect(() => adoptLegacyActor({ from: owner, columns: cols }, { db })).toThrow()
  })
})
