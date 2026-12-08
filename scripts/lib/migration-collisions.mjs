/**
 * Which migration-number collisions fail, and which are only printed.
 *
 * A collision is across branches, so it is not a property of any one commit: two pull requests that
 * each add `721-*.ts` are sound on their own. That makes the verdict depend on the question being
 * asked, and there are two:
 *
 *   one pull request (`only` set)  is this PR's number taken by any other open PR. Fails whatever
 *                                  its draft state, so a lane learns before it asks for review.
 *   the whole queue (`only` null)  can this collision land. A draft cannot merge, so a number
 *                                  claimed by drafts only is printed and does not fail; the moment
 *                                  one is marked ready the workflow runs again on `ready_for_review`
 *                                  and this fails.
 *
 * Pure, so the policy is testable without the API: `claims` is a Map from number to
 * `{ pr, draft }` entries, the shape the script builds.
 */

/**
 * @param {Map<number, { pr: number, draft: boolean }[]>} claims
 * @param {string | null} only  a pull request number as a string, or null for the whole queue
 * @returns {{ failing: number[], draftOnly: number[] }}
 */
export function collisionVerdict(claims, only) {
  const failing = []
  const draftOnly = []
  for (const [id, list] of claims) {
    if (list.length < 2) continue
    if (only && !list.some((c) => String(c.pr) === only)) continue
    if (only || list.some((c) => !c.draft)) failing.push(id)
    else draftOnly.push(id)
  }
  return { failing: failing.sort((a, b) => a - b), draftOnly: draftOnly.sort((a, b) => a - b) }
}

/**
 * What a local tree can still be asked without a token.
 *
 * The queue lives behind the API, so without a token there is exactly one claim this check can
 * test: this tree's numbers against `origin/main`'s. Two shapes are a collision, and both are real
 * before any PR exists - a number `origin/main` already carries under another name (a rebase or a
 * cherry-pick that kept its old number), and one number claimed twice inside the tree itself.
 *
 * A file that is byte-for-byte the same claim as main's is not a collision: it is main's own
 * migration, and every checkout has it.
 *
 * @param {{ local: Map<number, string[]>, main: Map<number, string> }} sets
 * @returns {{ id: number, local: string[], main: string | null }[]}
 */
export function localCollisions({ local, main }) {
  const out = []
  for (const id of [...local.keys()].sort((a, b) => a - b)) {
    const names = local.get(id) ?? []
    const mainName = main.get(id) ?? null
    const takenByMain = mainName !== null && !names.includes(mainName)
    if (names.length > 1 || takenByMain) {
      out.push({ id, local: [...names].sort(), main: takenByMain ? mainName : null })
    }
  }
  return out
}
