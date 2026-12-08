/**
 * @file apps/web/tests/step-up-gate-coverage.test.ts
 * @description The step-up constant against the routes that ask for it (PRM-351 rules 1 and 4).
 *
 * `STEP_UP_ACTIONS` is the list of actions that need a fresh proof before they happen. The module
 * says the list is one constant "so a new sensitive route cannot forget it" (`step-up.ts:4-5`), and
 * the constant alone cannot keep that promise: a route forgets by never asking. This test holds the
 * other half. It reads the handler tree and requires a decision for every action in the list -
 * either the route that asks for it, or an explicit "no route yet".
 *
 * Both directions are failures: an action added to the constant with no row here fails by name, and
 * an action marked "no route yet" that a handler starts naming fails too, so the row has to be
 * changed in the same commit as the route.
 *
 * Nothing here runs a route or a gate. The check is over source text: a handler that names the
 * action and calls a gate.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { STEP_UP_ACTIONS, type StepUpAction } from '@learning-hub/core/auth/index'

const here = dirname(fileURLToPath(import.meta.url))
const ROOTS = [
  join(here, '..', 'src', 'server', 'handlers'),
  join(here, '..', 'app', 'api'),
]

/**
 * Calls that ask for a proof before the work happens.
 *
 * One name, because it is the one the tree has (#7022): `requireMoneyProof(` and `moneyProofState(`
 * were listed here and appear nowhere in `apps` or `packages`, so two thirds of this vocabulary
 * could not match anything a handler writes. The test below keeps the list from rotting the same way
 * again - a rename has to fail here rather than silently disarm the third test.
 */
const GATE_CALLS = ['stepUpDecision(']

interface Source {
  /** Path relative to the web app, so a failure names the file a reader can open. */
  file: string
  text: string
}

function sources(dir: string, root: string): Source[] {
  const out: Source[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...sources(full, root))
    else if (/\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      out.push({ file: full.slice(root.length + 1), text: readFileSync(full, 'utf8') })
    }
  }
  return out
}

const SOURCES: Source[] = ROOTS.flatMap((root) => sources(root, join(here, '..')))

/**
 * One decision per action in the constant.
 *
 * `gate` is the handler that asks for the proof, relative to the web app, and `names` is the token
 * that names the action inside it. `null` means no route asks for that action yet, which is a
 * decision too: it says the action is in the catalog and nothing enforces it.
 *
 * The five money actions are `null` since #3127: step-up came out of 0.1 because nothing in this
 * tree can verify a credential, so a gate in front of a money write could only ever refuse it. The
 * writes ship on their capability checks instead (`resolveBillingWorkspace`'s seat and owner role,
 * `requireKeyHolds(principal, 'billing.manage')`, `confirmed`, and the audit row). They come back
 * to this table in the same change that brings the gate back, which needs a verifier.
 */
const DECISIONS: Record<StepUpAction, { gate: string; names: string } | null> = {
  'sign-in.change': null,
  'second-factor.change': null,
  'workspace.delete': null,
  'data.export': null,
  'ownership.transfer': null,
  'token.write': null,
  // Money state, unmounted for 0.1 (#3127). The catalog keeps the five names, per action, because a
  // proof for a settlement must never authorize a void when the gate returns.
  'billing.settle': null,
  'billing.reverse': null,
  'billing.void': null,
  'billing.correct': null,
  'billing.subscription': null,
}

describe('PRM-351 every step-up action has a gate or a stated reason it has none', () => {
  it('decides every action in the constant, and decides nothing else', () => {
    expect(Object.keys(DECISIONS).sort()).toEqual([...STEP_UP_ACTIONS].sort())
  })

  it('reads the tree it is checking', () => {
    expect(SOURCES.length).toBeGreaterThan(1000)
  })

  it('names only gate calls the tree actually has', () => {
    // The gate lives in core, which the handler scan does not cover, so this reads its definition
    // directly. A renamed or deleted gate has to fail this line instead of leaving GATE_CALLS full
    // of strings no handler can ever match (#7022).
    const stepUp = readFileSync(
      join(here, '..', '..', '..', 'packages', 'core', 'src', 'auth', 'step-up.ts'),
      'utf8',
    )
    for (const call of GATE_CALLS) {
      expect(stepUp, `${call} is not a call this tree defines`).toContain(
        `export function ${call.replace('(', '')}`,
      )
    }
  })

  it('finds a gate that names the action, for every action that has one', () => {
    for (const [action, decision] of Object.entries(DECISIONS)) {
      if (!decision) continue
      const source = SOURCES.find((entry) => entry.file === decision.gate)
      expect(source, `${action}: ${decision.gate} is not in the tree`).toBeDefined()
      expect(
        GATE_CALLS.some((call) => source!.text.includes(call)),
        `${action}: ${decision.gate} does not call a gate`,
      ).toBe(true)
      expect(
        source!.text.includes(decision.names),
        `${action}: ${decision.gate} does not name ${decision.names}`,
      ).toBe(true)
    }
  })

  it('finds no handler naming an action recorded as having no route', () => {
    for (const [action, decision] of Object.entries(DECISIONS)) {
      if (decision) continue
      const naming = SOURCES.filter((entry) => entry.text.includes(`'${action}'`)).map(
        (entry) => entry.file,
      )
      expect(naming, `${action} is recorded as having no route, but a handler names it`).toEqual([])
    }
  })
})
