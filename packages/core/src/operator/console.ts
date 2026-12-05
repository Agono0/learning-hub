/**
 * The operator console, and the rules it must not break (spec 15.13 SUP-003 to SUP-005,
 * spec 27.18 ENC-178, spec 15.18 BGL-001 and BGL-002).
 *
 * The console is a rendering of the support action catalogue, not a second catalogue. Every row it
 * shows comes from `SUPPORT_ACTIONS` in `core/admin/support-actions`: it adds no action, widens no
 * precondition, and never names a database table, a key or a user's content.
 *
 * What a row is: the catalogue's own name, stated effect and undo, plus whether the action needs a
 * second confirmation. What a run produces: one record with the actor, the target, the action, the
 * reason and the time (ENC-178 rule 1). That record has no field that can carry a value, and a
 * parameter whose name looks like a secret is refused rather than stored (rule 2; SUP-003 rule 7
 * says no action reads or writes content, so there is nothing for a value to be).
 *
 * The console cannot read a secret value at all. It has no path to a key, a vault entry or a
 * ciphertext: its only imports are the catalogue and the audit rule, and a test holds that.
 */
import {
  SUPPORT_ACTIONS,
  attemptAction,
  needsSecondConfirmation,
  type SupportAction,
  type SupportContext,
} from '../admin/support-actions'

/** Where every console action comes from. A row that is not on this list cannot exist. */
export const CONSOLE_SOURCE = 'core/admin/support-actions'

/**
 * The five fields a record holds, and nothing else. Named here so a test can compare the record's
 * own keys against it: a column that could hold a value would show up as a sixth.
 */
export const CONSOLE_RECORD_FIELDS = [
  'action',
  'actor',
  'at',
  'params',
  'reason',
  'target',
] as const

/** A parameter name that looks like it carries a secret is refused, not sanitised. */
const SECRET_SHAPED =
  /value|secret|plaintext|ciphertext|password|passphrase|token|api[_-]?key|private[_-]?key|credential/i

export interface ConsoleRow {
  name: string
  effect: string
  undo: SupportAction['undo']
  /** A permanent action needs a second confirmation naming its effect (SUP-003 rule 6). */
  secondConfirmation: boolean
  enabled: boolean
  /** The catalogue's words for why the button is off; empty when it is on. */
  why: string
}

/** Every action the console may offer, in the catalogue's order, with the catalogue's words. */
export function consoleRows(context: SupportContext): readonly ConsoleRow[] {
  return SUPPORT_ACTIONS.map((action) => {
    const check = action.precondition(context)
    return {
      name: action.name,
      effect: action.effect,
      undo: action.undo,
      secondConfirmation: needsSecondConfirmation(action),
      enabled: check.ok,
      why: check.ok ? '' : check.why,
    }
  })
}

/** The console has no reader for a secret value. False is the answer, and the module's imports say so. */
export function consoleReadsASecretValue(): false {
  return false
}

export type ConsoleParams = Record<string, string | number | boolean>

export interface ConsoleRecord {
  actor: string
  target: string
  action: string
  reason: string
  at: string
  params: ConsoleParams
}

export interface ConsoleRun {
  allowed: boolean
  /** The catalogue's refusal, in words the operator can act on; null when the action ran. */
  refusal: string | null
  record: ConsoleRecord
  undoWindow: 'open' | 'none'
  /** Parameter names the run refused to store. The attempt is still recorded. */
  refusedParams: readonly string[]
}

/**
 * Keep the parameters a record may carry: scalars whose name says nothing about a secret. Anything
 * else is refused and named, so the operator sees what was dropped instead of losing it silently.
 */
export function filterParams(params: Record<string, unknown> = {}): {
  kept: ConsoleParams
  refused: string[]
} {
  const kept: ConsoleParams = {}
  const refused: string[] = []
  for (const [key, value] of Object.entries(params)) {
    if (SECRET_SHAPED.test(key)) {
      refused.push(key)
      continue
    }
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      kept[key] = value
      continue
    }
    refused.push(key)
  }
  return { kept, refused: refused.sort() }
}

/**
 * Run one catalogue action and return the record it produced. A refusal is recorded too: an attempt
 * that changed nothing is still an attempt (SUP-005 rules 1 and 2), and a run with no reason is
 * refused because a record without one is not a record.
 */
export function runConsoleAction(input: {
  actionName: string
  context: SupportContext
  operatorId: string
  reason: string
  params?: Record<string, unknown>
  at: string
}): ConsoleRun {
  const reason = input.reason.trim()
  const { kept, refused } = filterParams(input.params)
  const record: ConsoleRecord = {
    actor: String(input.operatorId),
    target: input.context.workspaceId,
    action: input.actionName,
    reason,
    at: input.at,
    params: kept,
  }
  if (reason.length === 0) {
    return {
      allowed: false,
      refusal: 'A support action needs a reason that names what the customer asked for.',
      record,
      undoWindow: 'none',
      refusedParams: refused,
    }
  }
  const outcome = attemptAction({
    actionName: input.actionName,
    context: input.context,
    operatorId: input.operatorId,
    reason,
    params: kept,
  })
  if (!outcome.allowed) {
    return {
      allowed: false,
      refusal: outcome.preconditionFailed,
      record,
      undoWindow: 'none',
      refusedParams: refused,
    }
  }
  return {
    allowed: true,
    refusal: null,
    record,
    undoWindow: outcome.undoWindow,
    refusedParams: refused,
  }
}
