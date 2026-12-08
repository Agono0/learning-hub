/**
 * A handler that takes a deck id or a card id from the request body either checks it or is on a
 * list with a written reason, and the list can only shrink.
 *
 * The check is `requireDeckInWorkspace`, `requireCardInWorkspace` or `requireDeckInReadingWorkspace`
 * from `apps/web/src/server/deck-scope.ts`. A handler that reads the deck itself and compares its
 * workspace counts as checked too, because that is what the helper does.
 *
 * `requireDeckInReadingWorkspace` is the reading family's variant: there the workspace is a string
 * and the install's own content is `local`, so a deck that predates workspaces (null) is admitted
 * as install-level rather than refused.
 *
 * The rows and their reasons are in `deck-check-baseline.ts`, so the registry that records how many
 * there are can import them.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DECK_CHECK_BASELINE } from './deck-check-baseline'

const HANDLERS = join(process.cwd(), 'src/server/handlers')

const TAKES = /body\.\w*([Dd]eckId|[Cc]ardId)|body as \{[^}]*([Dd]eckId|[Cc]ardId)/
const CHECKS =
  /requireDeckIn\w*Workspace|requireCardIn\w*Workspace|requireWorkspaceMember/
const COMPARES = /workspaceId\s*!==|!==\s*\w+\.workspaceId/

function handlers(dir = HANDLERS, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) handlers(path, out)
    else if (entry === 'route.ts') out.push(path)
  }
  return out
}

const relative = (path: string) => path.slice(HANDLERS.length + 1)

function offenders(): string[] {
  const found: string[] = []
  for (const path of handlers()) {
    const source = readFileSync(path, 'utf8')
    if (!TAKES.test(source)) continue
    if (CHECKS.test(source) || COMPARES.test(source)) continue
    found.push(relative(path))
  }
  return found.sort()
}

describe('a body deck or card id is checked, or it is on the list', () => {
  it('has no offender that is not on the list', () => {
    const unknown = offenders().filter((file) => !(file in DECK_CHECK_BASELINE))
    expect(unknown).toEqual([])
  })

  it('keeps the list honest: every row still names a handler that skips the check', () => {
    const live = new Set(offenders())
    const stale = Object.keys(DECK_CHECK_BASELINE).filter((file) => !live.has(file))
    expect(stale).toEqual([])
  })

  it('names every open hole, so the number cannot grow or hide', () => {
    const open = Object.entries(DECK_CHECK_BASELINE)
      .filter(([, reason]) => reason === 'open')
      .map(([file]) => file)
      .sort()
    expect(open).toEqual([
      'ai/feynman/grade/route.ts',
      'exam-packs/route.ts',
      'exam-prep/plan/route.ts',
      'fsrs/optimize/route.ts',
      'interference/route.ts',
      'retention-planner/route.ts',
      'workload/route.ts',
    ])
})
})
