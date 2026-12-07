/**
 * A parent delete that lists its children by hand must list all of them.
 *
 * `deleteForm` cleared five of the nine tables that reference `forms.id`, and none of those nine
 * carries an ON DELETE clause, so deleting a form with an abuse counter, an upload, an open attempt
 * or an embed setting threw `FOREIGN KEY constraint failed` after its fields, versions, tokens and
 * drafts were already gone. The fix cleared the nine; this guard is what keeps the tenth from
 * re-arming the same half-delete silently.
 *
 * It reads the schema rather than a hand-kept list: every table whose foreign key points at the
 * parent, minus the ones that declare their own ON DELETE, has to be cleared by the parent's delete
 * function. A child added to `forms.id` (or `task_items.id`) with no ON DELETE and no line in the
 * delete function fails here instead of in a learner's database.
 *
 * No schema change is part of this: adding ON DELETE clauses would rebuild tables on SQLite, which
 * is not something a data-loss fix should arrive behind.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getTableConfig } from 'drizzle-orm/sqlite-core'
import * as schema from '../src/schema'

const REPO_ROOT = join(__dirname, '..')

interface KeptChild {
  /** SQL name of the child table the delete deliberately does not clear. */
  table: string
  /** The name the repo imports the table under. */
  varName: string
  /** Why the row has to outlive the parent, or why the delete refuses instead of clearing it. */
  why: string
}

interface Cascade {
  /** SQL name of the parent table. */
  parent: string
  /** Repo file that holds the delete function, relative to packages/db. */
  source: string
  /** Name of the delete function. */
  fn: string
  /**
   * Children the delete keeps on purpose. A kept child cannot be `delete`d and cannot be left
   * unmentioned either: the row's foreign key still points at the parent, so the function has to
   * read the table and refuse the delete while a row exists. This guard checks that read, so a kept
   * child whose refusal is dropped fails here instead of turning into a foreign-key error.
   */
  kept?: KeptChild[]
}

/**
 * Parents whose delete is written by hand, one `delete(child)` per table.
 *
 * `workspaces` joined the list after the same guard found it: deleteEmptyWorkspace cleared three of
 * its thirteen foreign-key children (settings, members, slug redirects) and left the other ten
 * (roles, invites, domains, deletions, suspensions, legal holds, terms, terms acceptances, the limit
 * ledger, invite mail events) to nobody.
 */
const HAND_WRITTEN_CASCADES: Cascade[] = [
  { parent: 'forms', source: 'src/repos/forms.ts', fn: 'deleteForm' },
  {
    parent: 'workspaces',
    source: 'src/repos/workspace-admin.ts',
    fn: 'deleteEmptyWorkspace',
    kept: [
      {
        table: 'workspace_suspensions',
        varName: 'workspaceSuspensions',
        why: 'SUS-001 rule 7: the delete path waits for reactivation, so the suspension is the reason the delete cannot start, not a row to clear on the way through.',
      },
      {
        table: 'workspace_legal_holds',
        varName: 'workspaceLegalHolds',
        why: 'SUS-002: a legal hold freezes deletion. Clearing the hold to let the delete through would destroy the record of why it existed, so the delete refuses while one is in force.',
      },
    ],
  },
  // task_items is not here: its child tables carry no foreign key at all (migration 031 leaves that
  // integrity to the task repos), so a schema-driven guard has nothing to check. Adding it back
  // would assert a fact the schema does not hold.
]

/** Tables whose foreign key points at `parent`, with the name the code imports them under. */
function childrenOf(parent: string): { table: string; varName: string; onDelete?: string }[] {
  const children: { table: string; varName: string; onDelete?: string }[] = []
  for (const [varName, value] of Object.entries(schema)) {
    if (typeof value !== 'object' || value === null) continue
    let config
    try {
      config = getTableConfig(value as never)
    } catch {
      continue
    }
    for (const fk of config.foreignKeys ?? []) {
      const reference = fk.reference()
      const target = getTableConfig(reference.foreignTable as never).name
      if (target === parent) {
        children.push({ table: config.name, varName, onDelete: fk.onDelete })
      }
    }
  }
  return children
}

/** The body of one exported function, by brace matching from its first `{`. */
function functionBody(source: string, name: string): string {
  const start = source.search(new RegExp(`function ${name}\\(`))
  if (start < 0) throw new Error(`no function ${name}`)
  // Skip the parameter list first: a destructured parameter's type is a brace pair of its own, and
  // starting at its `{` ends the body at the type instead of at the function.
  const paren = source.indexOf('(', start)
  let parens = 0
  let k = paren
  while (k < source.length) {
    if (source[k] === '(') parens += 1
    else if (source[k] === ')') {
      parens -= 1
      if (parens === 0) break
    }
    k += 1
  }
  let depth = 0
  let i = source.indexOf('{', k)
  const from = i
  while (i < source.length) {
    if (source[i] === '{') depth += 1
    else if (source[i] === '}') {
      depth -= 1
      if (depth === 0) return source.slice(from, i + 1)
    }
    i += 1
  }
  throw new Error(`unbalanced function ${name}`)
}

describe('hand-written parent deletes', () => {
  it.each(HAND_WRITTEN_CASCADES)(
    '$fn clears every table whose foreign key points at $parent',
    ({ parent, source, fn, kept: keptChildren }) => {
      const body = functionBody(readFileSync(join(REPO_ROOT, source), 'utf8'), fn)
      const undeclared = childrenOf(parent).filter((c) => !c.onDelete)
      if (undeclared.length === 0) {
        // A parent the schema gives no foreign-key children is skipped by name, so a schema change
        // that removes the foreign keys from a checked parent reads as a skip, not a silent pass.
        console.log(`skip ${fn}: the schema declares no foreign key to ${parent}`)
        return
      }
      const kept = keptChildren ?? []
      // An exemption that no longer names a child is a stale claim about the schema.
      const stale = kept
        .filter((k) => !undeclared.some((c) => c.table === k.table))
        .map((k) => `${k.table} (${k.varName})`)
      expect(stale).toEqual([])
      const keptNames = new Set(kept.map((k) => k.table))
      const missing = undeclared
        .filter((c) => !keptNames.has(c.table))
        .filter((c) => !body.includes(`delete(${c.varName})`))
        .map((c) => `${c.table} (${c.varName})`)
      expect(missing).toEqual([])
      // A kept child has to be read: the delete refuses while one exists. `delete` is not the only
      // way to answer a foreign key, but leaving the table unmentioned is not one of them.
      const unread = kept
        .filter((k) => !body.includes(`from(${k.varName})`))
        .map((k) => `${k.table} (${k.varName})`)
      expect(unread).toEqual([])
    },
  )

  it('finds the children the fix had to add', () => {
    const names = childrenOf('forms').map((c) => c.table)
    expect(names).toEqual(
      expect.arrayContaining(['form_abuse_events', 'form_uploads', 'form_attempts', 'form_embeds']),
    )
  })

  it('finds the thirteen children the workspace delete had to answer', () => {
    // The count the finding rests on, written down: thirteen foreign keys point at workspaces and
    // none of them declares ON DELETE. A fourteenth is a schema change that has to come through
    // this file, which is the point of asserting the set rather than the length.
    const names = childrenOf('workspaces')
      .map((c) => c.table)
      .sort()
    expect(names).toEqual([
      'invite_mail_events',
      'limit_warning_ledger',
      'workspace_deletions',
      'workspace_domains',
      'workspace_invites',
      'workspace_legal_holds',
      'workspace_members',
      'workspace_roles',
      'workspace_settings',
      'workspace_slug_redirects',
      'workspace_suspensions',
      'workspace_terms',
      'workspace_terms_acceptances',
    ])
  })
})
