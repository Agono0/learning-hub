import { randomBytes } from 'node:crypto'
import {
  initDb, saveStudyPlan, createTaskItem, createImportBatch, insertPlanShare, listTaskItems,
  issuePairing, redeemPairing,
} from '@learning-hub/db'
import { createShare, newShareToken } from '@learning-hub/core/share/plan-share'

async function main() {
const db = await initDb({ path: process.env.LEARNING_HUB_DB! })
saveStudyPlan({
  weeklyMinutes: 420,
  restDay: 5,
  plan: {
    weeks: 6,
    weeklyMinutes: 420,
    restDay: 5,
    blocks: [
      { day: 0, minutes: 60, courseId: null, label: 'Algebra: quadratics' },
      { day: 1, minutes: 45, courseId: null, label: 'Physics: mechanics problems' },
      { day: 2, minutes: 90, courseId: null, label: 'Biology: cell division' },
      { day: 4, minutes: 60, courseId: null, label: 'Arabic: reading passage' },
    ],
  },
})
const token = newShareToken(new Uint8Array(randomBytes(24)))
const result = createShare([], {
  id: 'shot-share-1',
  planId: '1',
  planOwnerId: 'owner',
  actorId: 'owner',
  visibility: 'link',
  groupId: null,
  scope: { mode: 'plan', includeExamDate: false, includeTargets: true, allowCopy: false },
  token,
  now: Date.now(),
})
if (!result.ok) throw new Error('share refused: ' + result.refusal)
insertPlanShare(result.share)

for (const [title, due, minutes] of [
  ['Read chapter 4', '2027-01-20', 45],
  ['Problem set 3', '2027-01-22', 60],
  ['Lab report draft', '2027-01-25', 30],
] as const) createTaskItem({ title, due, estimateMs: minutes * 60_000 })
createImportBatch(
  { id: 'shot-batch-1', kind: 'tasks', rowCount: 3, createdAt: Date.now() - 3_600_000, undoneAt: null, createdIds: ['1', '2', '3'], filledIds: [] },
  'owner',
)
const issued = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db })
const paired = redeemPairing({ secret: issued.secret, kind: 'browser', deviceLabel: 'shots' }, { db })
if (!paired.ok) throw new Error('pairing refused: ' + paired.refusal)
console.log(JSON.stringify({ token, session: paired.token, tasks: listTaskItems({ parentId: 'any', limit: 10 }).length }))
}
void main()
