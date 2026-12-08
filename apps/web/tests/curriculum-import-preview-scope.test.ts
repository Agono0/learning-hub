/**
 * The import preview says whether the caller's own workspace holds the slug (#7595).
 *
 * The lookup behind `updatesExisting` used to read the whole install, so the preview answered
 * whether *any* workspace held the slug - an existence oracle over other workspaces' course
 * addresses, which are the links learners hold. It is now filtered by the same scope the import
 * upserts into, so a slug that lives in another workspace previews as new, which is what the import
 * then does.
 */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-import-preview-')), 'r.db')

const example = (f: string) =>
  readFileSync(resolve(__dirname, '../../../curricula/examples', f), 'utf8')
const json = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

let owner: TestOwner
let IMPORT: typeof import('../src/server/handlers/curriculum/import/route')

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const { parseCurriculum } = await import('@learning-hub/core/curriculum')
  const { importCurriculum } = await import('@learning-hub/db/repos/curriculum')
  owner = await makeTestOwner()

  const workspaceB = db.createWorkspace({
    name: 'Import preview B',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId

  const text = example('sql-essentials.yaml')
  const parsed = parseCurriculum(text)
  if (!parsed.ok) throw new Error('the fixture course did not parse')
  // Another workspace's course, holding the slug this suite imports. Nothing in the caller's own
  // scope has it yet, which is the whole point: the preview must not see this row.
  importCurriculum({ workspaceId: workspaceB }, parsed.course, undefined, owner.actorId)

  IMPORT = await import('../src/server/handlers/curriculum/import/route')
})

it('does not report a course from another workspace as an update', async () => {
  const foreign = await (
    await IMPORT.POST(
      owner.request(
        '/api/curriculum/import',
        json({ text: example('sql-essentials.yaml'), dryRun: true }),
      ),
    )
  ).json()
  expect(foreign.ok).toBe(true)
  expect(foreign.preview).toMatchObject({ slug: 'sql-essentials', updatesExisting: false })

  const done = await (
    await IMPORT.POST(
      owner.request('/api/curriculum/import', json({ text: example('sql-essentials.yaml') })),
    )
  ).json()
  expect(done.report.created).toBe(true)

  // Now the slug is in the caller's own scope, and the preview says so.
  const own = await (
    await IMPORT.POST(
      owner.request(
        '/api/curriculum/import',
        json({ text: example('sql-essentials.yaml'), dryRun: true }),
      ),
    )
  ).json()
  expect(own.preview.updatesExisting).toBe(true)
})
