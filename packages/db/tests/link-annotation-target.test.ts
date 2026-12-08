/**
 * A link annotation's target is a page id from the request, and the row it is stored in belongs to
 * the caller's workspace (#7982).
 *
 * The route guards the page in its path and then hands the body's `targetPageId` straight to the
 * repo, so the repo is where the target has to be resolved against that workspace. A target in
 * another workspace answers `target-not-found` - the same answer an absent page gives - and a patch
 * that does not name a target keeps whatever the row already holds.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  LinkAnnotationError,
  initDb,
  pageWorkspaces,
  setDb,
  setLinkAnnotation,
  workspacePages,
  type LearningHubDB,
} from '../src/index'

const WS = 'ws-annotations'
const OTHER = 'ws-elsewhere'
const OWN_PAGE = 'page-own'
const OWN_TARGET = 'page-own-target'
const FOREIGN_TARGET = 'page-foreign-target'

let db: LearningHubDB

function page(id: string, workspaceId: string, deletedAt: number | null = null) {
  db.insert(workspacePages)
    .values({
      id,
      workspaceId,
      parentId: null,
      kind: 'doc',
      title: id,
      icon: null,
      cover: null,
      properties: {},
      position: 'a',
      locked: false,
      createdAt: 1000,
      updatedAt: 1000,
      deletedAt,
      deletedRootId: null,
    })
    .run()
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-annotations-')), 'a.db') })
  setDb(db)
  db.insert(pageWorkspaces).values({ id: WS, name: 'Own', createdAt: 1000 }).run()
  db.insert(pageWorkspaces).values({ id: OTHER, name: 'Elsewhere', createdAt: 1000 }).run()
  page(OWN_PAGE, WS)
  page(OWN_TARGET, WS)
  page(FOREIGN_TARGET, OTHER)
})

const annotate = (targetPageId: string | null | undefined) =>
  setLinkAnnotation({
    workspaceId: WS,
    pageId: OWN_PAGE,
    sourceBlockId: 'block-1',
    occurrence: 0,
    targetPageId,
    now: 2000,
  })

describe('setLinkAnnotation target resolution', () => {
  it('refuses a target page from another workspace', () => {
    expect(() => annotate(FOREIGN_TARGET)).toThrow(LinkAnnotationError)
    try {
      annotate(FOREIGN_TARGET)
    } catch (error) {
      expect((error as LinkAnnotationError).code).toBe('target-not-found')
    }
  })

  it('stores a target page of its own workspace', () => {
    const annotation = annotate(OWN_TARGET)
    expect(annotation.targetPageId).toBe(OWN_TARGET)
  })

  it('keeps the stored target when a patch does not name one', () => {
    annotate(OWN_TARGET)
    const patched = setLinkAnnotation({
      workspaceId: WS,
      pageId: OWN_PAGE,
      sourceBlockId: 'block-1',
      occurrence: 0,
      type: 'related',
      now: 3000,
    })
    expect(patched.targetPageId).toBe(OWN_TARGET)
    expect(patched.type).toBe('related')
  })

  it('still accepts clearing the target', () => {
    annotate(OWN_TARGET)
    expect(annotate(null).targetPageId).toBeNull()
  })
})
