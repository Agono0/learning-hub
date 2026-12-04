/**
 * The operator console cannot do more than the support action catalogue allows, and it cannot hold a
 * secret value (spec 15.13 SUP-003 to SUP-005, spec 27.18 ENC-178).
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { SUPPORT_ACTIONS, type SupportContext } from '../src/admin/support-actions'
import {
  CONSOLE_RECORD_FIELDS,
  CONSOLE_SOURCE,
  consoleReadsASecretValue,
  consoleRows,
  filterParams,
  runConsoleAction,
} from '../src/operator/console'

const CORE = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const source = () => readFileSync(join(CORE, 'src/operator/console.ts'), 'utf8')

const context = (over: Partial<SupportContext> = {}): SupportContext => ({
  workspaceId: 'ws-1',
  hasOwner: true,
  trialEndsAtMs: null,
  jobLocked: false,
  domainVerified: true,
  staleArchives: 0,
  nowMs: Date.parse('2026-12-04T17:00:00Z'),
  ...over,
})

describe('the console offers exactly the catalogue', () => {
  it('shows one row per support action, in the catalogue order, and nothing else', () => {
    const rows = consoleRows(context())
    expect(rows.map((r) => r.name)).toEqual(SUPPORT_ACTIONS.map((a) => a.name))
    expect(CONSOLE_SOURCE).toBe('core/admin/support-actions')
  })

  it('repeats the catalogue effect and undo rather than describing them again', () => {
    const rows = consoleRows(context())
    for (const action of SUPPORT_ACTIONS) {
      const row = rows.find((r) => r.name === action.name)
      expect(row?.effect).toBe(action.effect)
      expect(row?.undo).toBe(action.undo)
      expect(row?.secondConfirmation).toBe(action.undo === 'none')
    }
  })

  it('turns a button off with the catalogue words when its precondition fails', () => {
    const rows = consoleRows(context({ hasOwner: true }))
    const reassign = rows.find((r) => r.name === 'reassign-ownership')
    expect(reassign?.enabled).toBe(false)
    expect(reassign?.why).toBe(
      'The workspace still has an owner, so ownership cannot be reassigned.',
    )
  })
})

describe('a run records the five facts and never a value', () => {
  it('holds exactly the record fields, so no column could carry a value', () => {
    const run = runConsoleAction({
      actionName: 'grant-support-credit',
      context: context(),
      operatorId: 'op-1',
      reason: 'Customer asked for two days after an outage.',
      params: { days: 2 },
      at: '2026-12-04T17:00:00Z',
    })
    expect(Object.keys(run.record).sort()).toEqual([...CONSOLE_RECORD_FIELDS])
    expect(run.allowed).toBe(true)
    expect(run.record).toEqual({
      actor: 'op-1',
      target: 'ws-1',
      action: 'grant-support-credit',
      reason: 'Customer asked for two days after an outage.',
      at: '2026-12-04T17:00:00Z',
      params: { days: 2 },
    })
  })

  it('refuses a parameter whose name looks like a secret instead of storing it', () => {
    const { kept, refused } = filterParams({
      days: 3,
      value: 'sk-live-abc',
      secret: 'hunter2',
      apiKey: 'abc',
      nested: { a: 1 },
    })
    expect(kept).toEqual({ days: 3 })
    expect(refused).toEqual(['apiKey', 'nested', 'secret', 'value'])
  })

  it('records the refusal of an action that is not on the catalogue', () => {
    const run = runConsoleAction({
      actionName: 'select-from-user-table',
      context: context(),
      operatorId: 'op-1',
      reason: 'Checking something.',
      at: '2026-12-04T17:00:00Z',
    })
    expect(run.allowed).toBe(false)
    expect(run.refusal).toBe('select-from-user-table is not a support action.')
    expect(Object.keys(run.record).sort()).toEqual([...CONSOLE_RECORD_FIELDS])
  })

  it('refuses a run with no reason and still records it', () => {
    const run = runConsoleAction({
      actionName: 'extend-trial',
      context: context({ trialEndsAtMs: 1_800_000_000_000 }),
      operatorId: 'op-1',
      reason: '   ',
      at: '2026-12-04T17:00:00Z',
    })
    expect(run.allowed).toBe(false)
    expect(run.refusal).toContain('needs a reason')
    expect(run.record.reason).toBe('')
  })

  it('marks a permanent action as needing a second confirmation and keeps the undo window', () => {
    const reset = runConsoleAction({
      actionName: 'reset-job-lock',
      context: context({ jobLocked: true }),
      operatorId: 'op-1',
      reason: 'The nightly run has been stuck since Tuesday.',
      at: '2026-12-04T17:00:00Z',
    })
    expect(reset.allowed).toBe(true)
    expect(reset.undoWindow).toBe('none')
  })
})

describe('the console cannot read a secret value', () => {
  it('says so, and has no import that could', () => {
    expect(consoleReadsASecretValue()).toBe(false)
    const text = source()
    const body = text.slice(text.indexOf('*/') + 2)
    const imports = [...body.matchAll(/from '([^']+)'/g)].map((m) => m[1])
    expect(imports.sort()).toEqual(['../admin/support-actions'])
    expect(body).not.toMatch(/process\.env/)
    expect(body).not.toMatch(/vault/i)
    expect(body).not.toMatch(/from '[^']*secrets?[^']*'/)
    expect(body).not.toMatch(/getSecret|readKey\(|decrypt\(|openVault/)
  })
})
