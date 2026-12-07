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
 * A third failure is the gate list's own: a name in `GATE_CALLS` that no file in this tree declares
 * fails the test. Without it a deleted gate leaves a fossil - two names deleted with
 * `step-up-gate.ts` in `ee82c9356` sat in the list for weeks because nothing read it (#7022).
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
const ROOTS = [join(here, '..', 'src', 'server', 'handlers'), join(here, '..', 'app', 'api')]

/**
 * Calls that ask for a proof before the work happens.
 *
 * `requireMoneyProof(` and `moneyProofState(` were here until #7022. `ee82c9356` deleted both with
 * `step-up-gate.ts` when step-up left 0.1, and the list kept naming them because the only assertion
 * that reads it skips null rows and every row is null since #3127. The assertion at the bottom of
 * this file is what keeps the next deletion from leaving the same fossil.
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
 * Where a gate has to be declared to count: the two modules that own gates, and not a dependency.
 *
 * `packages/core/src/auth` holds the rules and the decisions (`stepUpDecision` is at `step-up.ts:105`);
 * `apps/web/src/server/handlers` is the layer that asks for them, and is where the deleted
 * `step-up-gate.ts` lived, so this pair would have caught #7022 on the commit that removed it.
 *
 * Deliberately not the whole source tree: that is 8,490 files against these 1,165, and the property
 * being held is "the gate this list names still exists", not "index every symbol in the repo". A gate
 * declared somewhere else adds its directory here in the same commit that adds the name, which is the
 * commit that would otherwise be free to forget.
 *
 * `sources` skips test files and non-TS files, which is what this wants - a gate named in a test is
 * the thing being checked, not a definition of it.
 */
const REPO = join(here, '..', '..', '..')
const DECLARATION_ROOTS = [
  join(REPO, 'packages', 'core', 'src', 'auth'),
  join(REPO, 'apps', 'web', 'src', 'server', 'handlers'),
]
const DECLARATION_SOURCES: Source[] = DECLARATION_ROOTS.flatMap((root) => sources(root, REPO))

/**
 * A declaration of `name`, as source text: a function, const, let, var, class, type, interface or
 * enum, optionally exported. Deliberately narrow - a name that arrives only through a re-export
 * alias fails, because the list should name something this tree declares.
 */
function declares(text: string, name: string): boolean {
  return new RegExp(
    `(?:^|[^\\w$.])(?:export\\s+)?(?:declare\\s+)?(?:async\\s+)?(?:function|const|let|var|class|type|interface|enum)\\s+${name}\\b`,
  ).test(text)
}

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

  it('names a gate this tree declares, so a deleted gate fails here instead of passing quietly', () => {
    // The general check, not a patch for the two names in #7022: every entry, every time, against
    // every declaration in the repo's own source. A gate that no longer exists cannot be a gate.
    const missing = GATE_CALLS.map((call) => call.replace(/\($/, '')).filter(
      (name) => !DECLARATION_SOURCES.some((entry) => declares(entry.text, name)),
    )
    expect(
      missing,
      `GATE_CALLS names ${missing.join(', ')}, which no file in this tree declares`,
    ).toEqual([])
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
