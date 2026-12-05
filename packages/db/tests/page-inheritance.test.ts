/**
 * Inheritance limits at the write (spec 11 PRM-084 rules 1, 4, 5, 6).
 *
 * The decision itself is pure and tested in `packages/core`. This suite is the half that matters to
 * a person using the dialog: the grant that would widen past the page above is refused by
 * `setPageGrant`, with the code and the parent role the dialog shows.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PageGrantRefused } from '@learning-hub/core/access/inheritance'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  initDb,
  pageWorkspaces,
  setDb,
  setPageGrant,
  workspacePages,
  type LearningHubDB,
} from '../src/index'

const WS = 'ws-inherit'
const PARENT = 'page-parent'
const CHILD = 'page-child'
const LONE = 'page-lone'
const PERSON = 'actor-person'

let db: LearningHubDB

function page(id: string, parentId: string | null) {
  db.insert(workspacePages)
    .values({
      id,
      workspaceId: WS,
      parentId,
      kind: 'doc',
      title: `Page ${id}`,
      icon: null,
      cover: null,
      properties: {},
      position: 'a',
      locked: false,
      createdAt: 1000,
      updatedAt: 1000,
      deletedAt: null,
      deletedRootId: null,
    })
    .run()
}

/** The refusal a write threw, or null when it went through. */
function refusalOf(fn: () => unknown): PageGrantRefused | null {
  try {
    fn()
    return null
  } catch (error) {
    if (error instanceof PageGrantRefused) return error
    throw error
  }
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-page-inherit-')), 'a.db') })
  setDb(db)
  db.insert(pageWorkspaces).values({ id: WS, name: 'Shared', createdAt: 1000 }).run()
  page(PARENT, null)
  page(CHILD, PARENT)
  page(LONE, null)
})

describe('a child grant is judged against what the page above gives', () => {
  it('narrows: editor above, viewer below', () => {
    setPageGrant({ pageId: PARENT, principalId: PERSON, level: 'edit', scope: 'tree' })
    expect(
      refusalOf(() =>
        setPageGrant({ pageId: CHILD, principalId: PERSON, level: 'view', scope: 'tree' }),
      ),
    ).toBeNull()
  })

  it('keeps the same role: editor above, editor below', () => {
    expect(
      refusalOf(() =>
        setPageGrant({ pageId: CHILD, principalId: PERSON, level: 'edit', scope: 'tree' }),
      ),
    ).toBeNull()
  })

  it('refuses widening, and names the parent role', () => {
    const refused = refusalOf(() =>
      setPageGrant({ pageId: CHILD, principalId: PERSON, level: 'full', scope: 'tree' }),
    )
    expect(refused?.code).toBe('above_parent')
    expect(refused?.parentRole).toBe('editor')
    expect(refused?.parentPageId).toBe(PARENT)
  })

  it('allows the first grant on a branch: the page above gives this person nothing', () => {
    expect(
      refusalOf(() =>
        setPageGrant({ pageId: LONE, principalId: 'actor-stranger', level: 'full', scope: 'tree' }),
      ),
    ).toBeNull()
  })

  it('refuses a child allow under a parent deny, and says it is a conflict', () => {
    setPageGrant({
      pageId: PARENT,
      principalId: 'actor-denied',
      level: 'view',
      scope: 'tree',
      effect: 'deny',
    })
    const refused = refusalOf(() =>
      setPageGrant({ pageId: CHILD, principalId: 'actor-denied', level: 'view', scope: 'tree' }),
    )
    expect(refused?.code).toBe('conflicts_with_parent')
    expect(refused?.parentPageId).toBe(PARENT)
  })

  it('lets a deny through under a parent deny: two denies do not conflict', () => {
    expect(
      refusalOf(() =>
        setPageGrant({
          pageId: CHILD,
          principalId: 'actor-denied',
          level: 'view',
          scope: 'tree',
          effect: 'deny',
        }),
      ),
    ).toBeNull()
  })

  it('judges a tree grant on the page itself by the same ceiling (rule 5)', () => {
    // The parent gives view to this person; a tree grant on the child at edit would exceed it.
    setPageGrant({ pageId: PARENT, principalId: 'actor-viewer', level: 'view', scope: 'tree' })
    const refused = refusalOf(() =>
      setPageGrant({ pageId: CHILD, principalId: 'actor-viewer', level: 'edit', scope: 'tree' }),
    )
    expect(refused?.code).toBe('above_parent')
    expect(refused?.parentRole).toBe('viewer')
  })
})
