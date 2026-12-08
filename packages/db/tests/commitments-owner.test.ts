/**
 * A commitment is one person's, and the write says so (#7839).
 *
 * `commitments` carried nothing that names a person, so `PATCH` and `DELETE` by id could not be
 * scoped even in principle: `content.edit` and `content.delete` say the caller may edit and delete,
 * never that this commitment is theirs. The column exists now, and the rule for a row without one is
 * the rule 779 gave a capture's owner - it is the install's own, and only a caller with no workspace
 * seat may touch it.
 *
 * The two-actor case is the point: a one-actor fixture passes on the code before this change.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import { commitments } from '../src/schema'
import {
  createCommitment,
  deleteCommitment,
  updateCommitment,
} from '../src/repos/commitments'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-commitments-')) , 's.db') })
  setDb(db)
})

describe('a commitment written by one actor', () => {
  it('is not edited or deleted by another', () => {
    const row = createCommitment(
      { title: 'Twenty reviews a week', metric: 'reviews', threshold: 20 },
      { db, ownerId: 'actor-a' },
    )

    expect(
      updateCommitment(row.id, { threshold: 40 }, { db, ownerId: 'actor-b', includeUnowned: false }),
    ).toBeNull()
    expect(deleteCommitment(row.id, { db, ownerId: 'actor-b', includeUnowned: false })).toBe(false)

    // The owner can, and the control: the row is still there after the two refusals above.
    const mine = updateCommitment(
      row.id,
      { threshold: 40 },
      { db, ownerId: 'actor-a', includeUnowned: false },
    )
    expect(mine?.threshold).toBe(40)
  })

  it('leaves a row with no owner to the install, and out of a member\'s reach', () => {
    const [unowned] = db
      .insert(commitments)
      .values({ title: 'Written before the column', metric: 'reviews', threshold: 10 })
      .returning()
      .all()

    expect(
      updateCommitment(unowned!.id, { threshold: 99 }, { db, ownerId: 'actor-a', includeUnowned: false }),
    ).toBeNull()
    const installOwn = updateCommitment(
      unowned!.id,
      { threshold: 99 },
      { db, ownerId: 'actor-a', includeUnowned: true },
    )
    expect(installOwn?.threshold).toBe(99)
  })
})
