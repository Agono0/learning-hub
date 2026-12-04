/**
 * The workspace home (spec 04 PGS-550 to PGS-555).
 *
 * GET /api/home?workspaceId=   the sections a person lands on, in the order and visibility THEY
 * arranged (`applyHomeLayout` over the stored layout), the pinned cards (`buildPinnedCards` over
 * the person's pins), the workspace note when it is for them (`noteVisible`), and the guest or
 * new-member plan (`planGuestHome`). The core decides every rule; this route supplies the pages,
 * the pins, the note and the person's stored preferences.
 */
import {
  getHomePrefs,
  getWorkspaceHomeNote,
  listStoredPages,
  navPinsRepo,
  pageWorkspaceRole,
  readStoredPageBlocks,
  getDb,
} from '@learning-hub/db'
import { toPlainText } from '@learning-hub/core/blocks/text'
import { localDateKey } from '@learning-hub/core/pages/daily'
import { buildHome } from '@learning-hub/core/pages/home'
import {
  applyHomeLayout,
  buildPinnedCards,
  normalizeHomeLayout,
  noteVisible,
  planGuestHome,
} from '@learning-hub/core/pages/home-layout'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../pages/route'

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req)
  const now = Date.now()
  const pages = listStoredPages(workspaceId).filter((p) => p.deletedAt === null)
  const todayKey = localDateKey(new Date(now))
  const daily = pages.find((p) => String(p.properties.daily ?? '') === todayKey) ?? null
  const home = buildHome({
    pages: pages.map((p) => ({
      id: p.id,
      title: p.title,
      updatedAt: p.updatedAt,
      favorite: p.properties.favorite === true,
    })),
    daily: daily === null ? null : { id: daily.id, title: daily.title },
    todayKey,
    now,
  })
  const principal = requirePrincipal(req, { allowMember: true })
  const prefs = getHomePrefs(workspaceId, principal.actorId)
  // PGS-550: the person's own order and visibility, repaired on read so a stored row of the wrong
  // shape can never hide a section for good.
  const layout = normalizeHomeLayout(
    Array.isArray(prefs?.layout) ? (prefs.layout as { kind: string; visible?: boolean }[]) : null,
  )
  const sections = applyHomeLayout(home.sections, layout)
  // PGS-552: pinned cards from the person's own pins; the first line excludes private blocks
  // because the reader here is the pin's owner.
  const pins = navPinsRepo.listPins(workspaceId, principal.actorId)
  const byId = new Map(pages.map((p) => [p.id, p]))
  const db = getDb()
  const cards = buildPinnedCards(
    pins.map((pin) => {
      const page = byId.get(pin.pageId)
      return {
        id: pin.pageId,
        title: page?.title ?? '',
        icon: page?.icon ?? null,
        cover:
          page?.cover && typeof page.cover === 'object' && 'url' in page.cover
            ? String((page.cover as { url?: unknown }).url ?? '')
            : null,
        readable: page !== undefined,
        firstLine: page
          ? (readStoredPageBlocks(db, page.id)
              .filter((b) => b.deletedAt === null)
              .map((b) => toPlainText(b.text))
              .find((t) => t.trim() !== '') ?? '')
          : '',
      }
    }),
  )
  // PGS-553: the workspace note, when it is for this reader and not dismissed or expired.
  const note = getWorkspaceHomeNote(workspaceId)
  // A guest holds no member seat in the workspace; members and the owner are never guests here.
  const isGuest =
    !principal.isOwner &&
    pageWorkspaceRole({ workspaceId, principalId: principal.actorId }) === null
  const visibleNote = noteVisible(note, {
    now,
    dismissedIds: prefs?.dismissedNoteIds ?? [],
    isGuest,
  })
  // PGS-555: a guest sees the shared pages; a brand new member sees space pins to start from.
  const guest = planGuestHome({
    isGuest,
    sharedPageIds: pages.filter((p) => p.properties.sharedWithGuests === true).map((p) => p.id),
    spacePinnedIds: pins.map((p) => p.pageId),
    recentCount: home.sections.find((s) => s.kind === 'recent')?.pages.length ?? 0,
  })
  return Response.json({
    workspaceId,
    todayKey,
    ...home,
    sections,
    layout,
    cards,
    note: visibleNote ? note : null,
    guest,
  })
})
