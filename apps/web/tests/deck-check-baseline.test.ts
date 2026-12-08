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
 * The reason on each baseline row is one of:
 *
 * - `checked inline`: the handler reads the row and compares its workspace without the helper.
 * - `documented install-level`: the id is the community layer's own string id, or the copy is
 *   install-level by a comment that names #2421.
 * - `read only`: the id selects rows for a count or a plan and nothing is written through it.
 * - `gated`: the id is used behind a read that is already scoped and refuses.
 * - `open`: a real hole, counted here so the number is honest and cannot grow.
 * - `unverified`: not read yet, and it says so rather than guessing.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const HANDLERS = join(process.cwd(), 'src/server/handlers')

const TAKES = /body\.\w*([Dd]eckId|[Cc]ardId)|body as \{[^}]*([Dd]eckId|[Cc]ardId)/
const CHECKS =
  /requireDeckInWorkspace|requireDeckInReadingWorkspace|requireCardInWorkspace|requireWorkspaceMember/
const COMPARES = /workspaceId\s*!==|!==\s*\w+\.workspaceId/

type Reason = 'checked inline' | 'documented install-level' | 'read only' | 'gated' | 'open' | 'unverified'

const BASELINE: Record<string, Reason> = {
  'ai/feynman/grade/route.ts': 'open',
  'cards/bullet/route.ts': 'checked inline',
  'cards/route.ts': 'checked inline',
  'curriculum/practice/route.ts': 'open',
  'exam-attempts/[id]/oral/route.ts': 'gated',
  'exam-attempts/disputes/route.ts': 'gated',
  'exam-attempts/drill/route.ts': 'open',
  'exam-packs/route.ts': 'open',
  'exam-prep/plan/route.ts': 'open',
  'exam-profiles/[id]/attempts/route.ts': 'open',
  'fsrs/optimize/route.ts': 'open',
  'games/route.ts': 'open',
  'interference/route.ts': 'open',
  'online/library/bundle/route.ts': 'documented install-level',
  'reading/highlights/route.ts': 'open',
  'reading/exposure/route.ts': 'checked inline',
  'retention-planner/route.ts': 'open',
  'share/import/route.ts': 'open',
  'social/community-items/route.ts': 'documented install-level',
  'social/shared-decks/route.ts': 'documented install-level',
  'tutor/voice-session/route.ts': 'open',
  'workload/route.ts': 'open',
  'world/verify/review/route.ts': 'gated',
}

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
    const unknown = offenders().filter((file) => !(file in BASELINE))
    expect(unknown).toEqual([])
  })

  it('keeps the list honest: every row still names a handler that skips the check', () => {
    const live = new Set(offenders())
    const stale = Object.keys(BASELINE).filter((file) => !live.has(file))
    expect(stale).toEqual([])
  })

  it('names every open hole, so the number cannot grow or hide', () => {
    const open = Object.entries(BASELINE)
      .filter(([, reason]) => reason === 'open')
      .map(([file]) => file)
      .sort()
    expect(open).toEqual([
      'ai/feynman/grade/route.ts',
      'curriculum/practice/route.ts',
      'exam-attempts/drill/route.ts',
      'exam-packs/route.ts',
      'exam-prep/plan/route.ts',
      'exam-profiles/[id]/attempts/route.ts',
      'fsrs/optimize/route.ts',
      'games/route.ts',
      'interference/route.ts',
      'reading/highlights/route.ts',
      'retention-planner/route.ts',
      'share/import/route.ts',
      'tutor/voice-session/route.ts',
      'workload/route.ts',
    ])
})
})
