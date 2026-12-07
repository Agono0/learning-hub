/**
 * The warning a metering pass fires (LMT-001 rule 6).
 *
 * The warning is decided against the metered workspace's own entitlement set, at the clock the pass
 * was given. Two ways of getting that wrong are invisible in a passing app: resolving the local
 * workspace's plan for everyone, and resolving at a clock that cannot be parsed, which keeps an
 * expired grant alive because `expiry <= NaN` is false.
 *
 * The free plan caps `automation_runs_monthly` at 100 and the paid plan at 10,000, so 150 runs is a
 * warning on free and not on paid. That difference is what each test below leans on.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  evaluateWarningsForMeter,
  initDb,
  listWarningFires,
  saveEntitlementInputs,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { workspaces } from '../src/schema'

let db: LearningHubDB
const now = '2026-12-07T09:00:00.000Z'
const cycle = '2026-12'
const DAY = 86_400_000
const at = (offsetMs: number) => new Date(Date.parse(now) + offsetMs).toISOString()

const metered = (workspaceId: string, usage: number) =>
  evaluateWarningsForMeter(
    { workspaceId, limitKey: 'automation_runs_monthly', usage, cycle, now },
    { db },
  )

const inputs = (workspaceId: string, planId: string, grantExpiry: string | null) =>
  saveEntitlementInputs(
    {
      workspaceId,
      planId,
      grants:
        grantExpiry === null
          ? []
          : [
              {
                key: 'automation_runs_monthly',
                value: 500,
                reason: 'beta',
                author: 'ops',
                expiresAt: grantExpiry,
              },
            ],
      restrictions: [],
      resolvedAt: now,
      source: 'billing',
    },
    { db },
  )

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-warn-')), 'a.db') })
  setDb(db)
  db.insert(workspaces)
    .values(
      ['local', 'ws-paid', 'ws-expired', 'ws-live'].map((id) => ({
        id,
        name: id,
        slug: id,
        createdBy: 'actor-1',
        createdWith: {},
      })),
    )
    .run()
})

describe('a workspace on its own plan', () => {
  it('does not warn a paid workspace at 150 runs, which is well inside its 10,000', () => {
    inputs('ws-paid', 'paid', null)
    const decision = metered('ws-paid', 150)
    expect(decision.fire).toBeNull()
    expect(listWarningFires('ws-paid', cycle, { db })).toEqual([])
  })

  it('does warn a workspace that is really on the free cap of 100', () => {
    const decision = metered('ws-free-usage', 150)
    expect(decision.fire).not.toBeNull()
  })
})

describe('a grant that has expired', () => {
  it('stops raising the cap once its expiry has passed', () => {
    // The local workspace is given the same stored inputs, so the only difference left is whether
    // the clock is read at all: with an unreadable clock the expiry test `expiry <= NaN` is false
    // and the expired grant still counts.
    inputs('local', 'free', at(-DAY))
    inputs('ws-expired', 'free', at(-DAY))
    const decision = metered('ws-expired', 150)
    expect(decision.fire).not.toBeNull()
    expect(listWarningFires('ws-expired', cycle, { db }).length).toBeGreaterThan(0)
  })

  it('still raises the cap while it is live, which is what makes the test above about expiry', () => {
    inputs('local', 'free', at(DAY))
    inputs('ws-live', 'free', at(DAY))
    const decision = metered('ws-live', 150)
    expect(decision.fire).toBeNull()
    expect(listWarningFires('ws-live', cycle, { db })).toEqual([])
  })
})
