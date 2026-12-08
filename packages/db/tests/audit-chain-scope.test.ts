/**
 * The chain key: (scope, scope_key), not the workspace alone.
 *
 * Two records the log has to hold are not about a workspace - a certificate belongs to a learner and
 * a pass mark to a course - so migration 767 makes the chain key explicit and the workspace id
 * nullable. These cases hold the two properties that make that safe:
 *
 * 1. a row chains onto the newest row of its OWN chain, so a principal row never links to a
 *    workspace row;
 * 2. every row belongs to exactly one chain, and a list that mixes two chains is reported as a
 *    break rather than walked as if it were one.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  appendAuditEvent,
  getDb,
  initDb,
  workspaceAuditLog,
  verifyWorkspaceAuditChain,
} from '@learning-hub/db'
import { verifyAuditChain, AUDIT_GENESIS_HASH } from '@learning-hub/core/access/index'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-audit-scope-')), 'scope.db')

const WS = 'ws-chain'
const LEARNER = 'principal-learner'

const rows = () =>
  getDb().select().from(workspaceAuditLog).orderBy(workspaceAuditLog.id).all()

beforeAll(async () => {
  await initDb(process.env.LEARNING_HUB_DB!)
})

describe('a chain per key', () => {
  it('a workspace row and a principal row each start their own chain', () => {
    appendAuditEvent(getDb(), {
      workspaceId: WS,
      actor: 'actor-1',
      action: 'form.updated',
      target: 'form-1',
    })
    appendAuditEvent(getDb(), {
      scope: 'principal',
      scopeKey: LEARNER,
      actor: 'actor-1',
      action: 'certificate.revoked',
      target: '42',
    })

    const workspace = rows().filter((r) => r.scope === 'workspace' && r.scopeKey === WS)
    const principal = rows().filter((r) => r.scope === 'principal' && r.scopeKey === LEARNER)
    expect(workspace).toHaveLength(1)
    expect(principal).toHaveLength(1)
    // Each is the first row of its own chain, so each starts from zeros. If the principal row had
    // chained onto the workspace row, this is where it would show.
    expect(workspace[0]!.prevHash).toBe(AUDIT_GENESIS_HASH)
    expect(principal[0]!.prevHash).toBe(AUDIT_GENESIS_HASH)
    expect(principal[0]!.workspaceId).toBeNull()
  })

  it('the second row of a chain links to the first of its own chain, not to another chain', () => {
    appendAuditEvent(getDb(), {
      workspaceId: WS,
      actor: 'actor-1',
      action: 'form.updated',
      target: 'form-2',
    })
    appendAuditEvent(getDb(), {
      scope: 'principal',
      scopeKey: LEARNER,
      actor: 'actor-2',
      action: 'certificate.revoked',
      target: '43',
    })

    const workspace = rows().filter((r) => r.scope === 'workspace' && r.scopeKey === WS)
    const principal = rows().filter((r) => r.scope === 'principal' && r.scopeKey === LEARNER)
    expect(workspace).toHaveLength(2)
    expect(principal).toHaveLength(2)
    expect(verifyAuditChain(workspace as never).ok).toBe(true)
    expect(verifyAuditChain(principal as never).ok).toBe(true)

    // The same two chains interleaved in id order is what a reader that ignored the key would walk.
    // It must be reported as a break, not accepted as one chain.
    const mixed = [...workspace, ...principal].sort((a, b) => a.id - b.id)
    const verdict = verifyAuditChain(mixed as never)
    expect(verdict.ok).toBe(false)
    expect(verdict.firstBreak?.reason).toBe('hash_mismatch')
  })

  it('every row in the table belongs to exactly one chain, and each chain verifies', () => {
    const all = rows()
    const chains = new Map<string, typeof all>()
    for (const row of all) {
      const key = `${row.scope}::${row.scopeKey}`
      chains.set(key, [...(chains.get(key) ?? []), row])
    }
    const covered = [...chains.values()].reduce((n, chain) => n + chain.length, 0)
    expect(covered).toBe(all.length)
    for (const chain of chains.values()) {
      expect(verifyAuditChain(chain as never).ok).toBe(true)
    }
  })

  it('a workspace reader still sees only the workspace chain', () => {
    const verdict = verifyWorkspaceAuditChain(WS, { db: getDb() })
    expect(verdict.ok).toBe(true)
    expect(verdict.checked).toBe(2)
  })
})
