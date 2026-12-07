'use client'
import { useConfirm } from '@/components/ui/use-confirm'
import { writeClipboardText } from '@/lib/clipboard'
import React, { useEffect, useRef, useState } from 'react'
import type { Page } from '@learning-hub/core/pages/index'
import type { InsightCard } from '@learning-hub/core/knowledge-graph/insights'
import { PageTree } from './PageTree'
import { PageTreeBulkBar } from './PageTreeBulkBar'
import { useTreeSelection } from './useTreeSelection'
import { ArchivedPageList } from './designer/ArchivedPageList'
import { activePageList, archivedPageList } from '@learning-hub/core/pages/archive'
import { Breadcrumbs } from './Breadcrumbs'
import { pageTreeActions } from './usePageTreeActions'
import { DailyNotes } from './DailyNotes'
import { VaultPanel } from './VaultPanel'
import { AttachmentStrip } from './AttachmentStrip'
import { TagPane } from './TagPane'
import { NoteSearch } from './NoteSearch'
import { PeriodicNotes } from './PeriodicNotes'
import { PropertiesPanel } from './PropertiesPanel'
import { TemplatePicker } from './TemplatePicker'
import { Favorites } from './Favorites'
import { usePins } from './usePins'
import { commandBus } from '@/lib/command-bus'
import { acknowledgeEdit, noteSaveFailure, queueEdit } from '@/lib/sync-state'
import { sendOrQueue } from '@/lib/offline-writes'
import { LinksPanel } from './LinksPanel'
import { RelatedPanel } from './RelatedPanel'
import { PageWorkflow } from './PageWorkflow'
import { PageApprovals } from './PageApprovals'
import { PageCopyMenu } from './PageCopyMenu'
import { PageInsightsPanel } from './PageInsightsPanel'
import { DiscussionFooter } from './DiscussionFooter'
import { PublishControl, PublishedBadge } from './PublishDialog'
import { ShareDialog } from './ShareDialog'
import { SuggestionPanel } from './SuggestionPanel'
import { ThreadPanel } from './ThreadPanel'
import { AccessRequestPanel } from './AccessRequestPanel'
import { PagePresencePanel } from '../collab/PresencePanel'
import { LiveEditingSwitch } from '../collab/LiveEditingSwitch'
import { PageCollabStatus } from '../collab/PageCollabStatus'
import { CollabReviewPanel } from '../collab/CollabReviewPanel'
import { useCollabReview } from '../collab/collab-review-store'
import { GuestPanel } from './GuestPanel'
import { ShortcutHelpOverlay } from './ShortcutHelpOverlay'
import { BackupPlanPanel } from './BackupPlanPanel'
import { GraphInsightsPanel } from './GraphInsightsPanel'
import { GraphMetricsPanel, type GraphReportKind } from './GraphMetricsPanel'
import { PathFinderPanel } from './PathFinderPanel'
import { CommonContextPanel } from './CommonContextPanel'
import { SynthesisPanel } from './SynthesisPanel'
import { StoragePressurePanel } from './StoragePressurePanel'
import { PageSlugPanel } from './PageSlugPanel'
import { WorkspaceHomePanel } from './WorkspaceHomePanel'
import { DeadEndsPanel } from './DeadEndsPanel'
import { EmbedTreePanel } from './EmbedTreePanel'
import { ExternalLinksPanel } from './ExternalLinksPanel'
import { HeadingAnchorsPanel } from './HeadingAnchorsPanel'
import { HumanIdPanel } from './HumanIdPanel'
import { HomeCustomizePanel } from './HomeCustomizePanel'
import { AuditLogPanel } from './AuditLogPanel'
import { LinkTypesPanel } from './LinkTypesPanel'
import { PageAliasesSection } from './PageAliasesSection'
import { TemplateGalleryPanel } from './TemplateGallery'
import { NewPageStarterPicker } from './NewPageStarterPicker'
import { NewPageSettingsPanel } from './NewPageSettingsPanel'
import { PageIdentityPanel } from './PageIdentityPanel'
import { ScreenFooterLine, ScreenHeaderLine } from './PageLinesMount'
import { WorkspaceBackupPanel } from './WorkspaceBackupPanel'
import { BackupHealthPanel } from './BackupHealth'
import { A11yPanel } from './A11yPanel'
import { HistoryPanel } from './HistoryPanel'
import { PageSurgeryPanel } from './PageSurgeryPanel'
import { PageChangeBanner } from './PageChangeBanner'
import { SyncStatusBar } from './SyncStatusBar'
import { LearningPathPanel } from './LearningPathPanel'
import { LivePreviewEditor } from './editor/LivePreviewEditor'
import { BlockEditor } from './blocks/BlockEditor'
import { blocksEditorEnabled } from './blocks/flag'
import type { LivePreviewEditorHandle } from './editor/contract'
import { editorRenderers } from './editor/renderers'
import { resolveRefSpan, type RefSpan } from './editor/refLinks'
import { scrollTargetOffset } from './editor/refNavigation'
import { extractEmbedMarkdown } from '@learning-hub/core/blocks/index'
import { useEditorMenus } from './editor/menus/useEditorMenus'
import { PageOutline } from './outline/PageOutline'
import { PageTabs } from './PageTabs'
import { SplitPane } from './SplitPane'
import {
  EMPTY_TABS,
  closeSplit,
  closeTab,
  openSplit,
  openTab,
  adoptRemoteTabs,
  parseTabs,
  pruneTabs,
  serializeTabs,
  swapSplit,
  tabsStorageKey,
  type TabsState,
} from '@/lib/page-tabs'
import { PageLockEntry } from './designer/PageLockEntry'
import { PageCover } from './designer/PageCover'
import { PageHeaderLine } from './designer/PageHeaderLine'
import { PageWidthControl } from './designer/PageWidthControl'
import { DesignerPageMenu } from './designer/DesignerPageMenu'
import { DeletePageUndo } from './designer/DeletePageUndo'
import { savePageFile } from './designer/savePageFile'
import { pageExportFile } from '@learning-hub/core/pages/export'
import { fetchPageBlocks } from '@/lib/blocks-api'
import { useStoredSettingHydrated } from '@/lib/settings-store'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { VersionList } from '@/components/history/VersionList'
import {
  pageLink,
  readRecentPages,
  recordRecentPage,
  RECENT_DWELL_MS,
  type RecentPage,
} from '@/lib/page-navigation'
import { RecentsList } from './RecentsList'
import { pagesRequest, type StoredPageDetail, type WorkspaceSummary } from '@/lib/pages-api'
import { requireWorkspace } from '@learning-hub/core/workspaces'
import { useAppTranslator } from '@/lib/use-app-translator'
import { localizedFailureText } from '@/lib/localized-failure'
import { Skeleton } from '@/ui/Feedback'

/**
 * The empty backlink line (PRM-037 rule 6). It says what the reader can see, never that nothing
 * exists: the list is already filtered by the grant check, so "none" and "none you can see" are the
 * same set and only the second is honest about why.
 */
export const BACKLINK_EMPTY_KEY = 'pagesWs.noBacklinksYouCanSee'

/**
 * The workspace this tab opens on.
 *
 * A remembered id is not a hint to fall back from: `find(remembered) ?? workspaces[0]` can land a
 * person in a different workspace than the one they think they are in, and then they write there.
 * So a remembered workspace that is deleted, or that is not in the list at all, resolves to nothing
 * and the screen says which of the two it is. Only a first visit, with no remembered id, opens the
 * first live workspace.
 */
export type RememberedWorkspace =
  | { kind: 'resolved'; id: string }
  | { kind: 'first'; id: string }
  | { kind: 'deleted' }
  | { kind: 'unavailable' }
  | { kind: 'none' }

export function resolveRememberedWorkspace(
  rows: { id: string; deletedAt: number | null }[],
  rememberedId: string | null,
): RememberedWorkspace {
  const live = rows.filter((row) => row.deletedAt === null)
  if (!rememberedId) return live[0] ? { kind: 'first', id: live[0].id } : { kind: 'none' }
  const byId = new Map(rows.map((row) => [row.id, row]))
  if (!byId.has(rememberedId)) return { kind: 'unavailable' }
  try {
    return { kind: 'resolved', id: requireWorkspace(byId, rememberedId).id }
  } catch (error) {
    // The row is there and it is deleted: restoring it is a real next step, so say that. Anything
    // else (an id that is not a workspace id at all) names no workspace, so it is unavailable.
    return (error as { code?: string }).code === 'workspace_unavailable'
      ? { kind: 'deleted' }
      : { kind: 'unavailable' }
  }
}

/**
 * A stored cover is `{ kind, value }`; the cover band draws from `cover.url`. The adapter lives here,
 * at the call site, so the component keeps expecting the shape it was written for.
 */
function coverForView(cover: Record<string, unknown> | null | undefined) {
  if (!cover) return null
  const value = typeof cover.value === 'string' ? cover.value : ''
  if (cover.kind === 'image' && value.startsWith('http')) return { url: value }
  return null
}

/** The day a page shows under its name, when it holds one. */
function pageDate(page: Page): string | null {
  const date = page.properties?.date
  return typeof date === 'string' && date.trim().length > 0 ? date : null
}

/**
 * The selected text of the page body as offsets in its Markdown. The text editor answers from its
 * live textarea. The block surface has no offsets, so there the selected text is looked up in the
 * Markdown and used only when it occurs exactly once; a selection that could mean two places is
 * refused (null) rather than guessed.
 */
function selectionInBody(
  editor: LivePreviewEditorHandle | null,
  markdown: string,
): { start: number; end: number } | null {
  const own = editor?.getSelection?.() ?? null
  if (own) return own
  const text = typeof window === 'undefined' ? '' : (window.getSelection()?.toString() ?? '')
  if (text.trim() === '') return null
  const at = markdown.indexOf(text)
  if (at < 0 || markdown.indexOf(text, at + 1) >= 0) return null
  return { start: at, end: at + text.length }
}

/** The report each insight card was computed from, as the metrics panel names it. */
const INSIGHT_REPORT: Record<string, GraphReportKind> = {
  'graph/bridges': 'bridges',
  'graph/orphans': 'orphans',
  'graph/pairs': 'pairs',
  'graph/broken-links': 'broken-links',
}

export function PageWorkspace() {
  const { ask, confirmDialog } = useConfirm()
  const confirmRef = useRef(ask)
  confirmRef.current = ask
  const dirtyRef = useRef(false),
    acceptedUrl = useRef('/p')
  const [search, setSearch] = useState(''),
    [icon, setIcon] = useState(''),
    [recents, setRecents] = useState<RecentPage[]>([])
  const [routePageId, setRoutePageId] = useState<string | null>(null)
  // The share dialog stays closed until the reader asks for it, so opening a page never fetches it.
  const [shareOpen, setShareOpen] = useState(false)
  // The graph insight cards' actions open the panels that already own those surfaces: a report in the
  // metrics panel, a pair in the common context panel. Neither is rebuilt here.
  const [insightReport, setInsightReport] = useState<{ kind: GraphReportKind; at: number } | null>(
    null,
  )
  const [insightPair, setInsightPair] = useState<{ from: string; to: string; at: number } | null>(
    null,
  )
  const openInsightAction = (card: InsightCard) => {
    if (card.type === 'pair-to-connect') {
      const other = typeof card.params.other === 'string' ? card.params.other : ''
      if (card.pageId && other !== '') {
        setInsightPair({ from: card.pageId, to: other, at: Date.now() })
      }
      return
    }
    const kind = INSIGHT_REPORT[card.reportRoute]
    if (kind) setInsightReport({ kind, at: Date.now() })
  }
  const [coverDraft, setCoverDraft] = useState<string | null>(null)
  const [trashed, setTrashed] = useState<{ id: string; name: string } | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)
  // The starter picker replaces the old one-click empty page; it closes as soon as a card is chosen.
  const [starterOpen, setStarterOpen] = useState(false)
  useEffect(() => {
    const readRoute = async () => {
      if (dirtyRef.current) {
        // Put the address back first, then ask; a "yes" moves to the address
        // the browser had navigated to.
        const wanted = window.location.pathname + window.location.search
        window.history.replaceState(null, '', acceptedUrl.current)
        const ok = await confirmRef.current({
          title: tr('pagesWs.discardTitle'),
          confirmLabel: tr('pagesWs.discard'),
          destructive: true,
        })
        if (!ok) return
        window.history.replaceState(null, '', wanted)
      }
      acceptedUrl.current = window.location.pathname + window.location.search
      setRoutePageId(new URLSearchParams(window.location.search).get('pageId'))
    }
    readRoute()
    window.addEventListener('popstate', readRoute)
    return () => window.removeEventListener('popstate', readRoute)
  }, [])
  function navigatePage(id: string | null) {
    const target = id ? pageLink(id) : '/p'
    acceptedUrl.current = target
    window.history.pushState(null, '', target)
    setRoutePageId(id)
  }
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]),
    [workspaceId, setWorkspaceId] = useState('')
  // A remembered workspace that is gone: nothing resolves, and the screen says why.
  const [workspaceGone, setWorkspaceGone] = useState<'deleted' | 'unavailable' | null>(null)
  const [pages, setPages] = useState<Page[]>([]),
    [trash, setTrash] = useState<Page[]>([]),
    [detail, setDetail] = useState<StoredPageDetail | null>(null)
  // The pages the server says are live. One list read carries them (GET pages answers
  // `publishedPageIds`), so the tree marks every row it shows without a request per page, and the
  // publish control adds or removes one here as soon as it knows.
  const [publishedIds, setPublishedIds] = useState<ReadonlySet<string>>(new Set())
  const [title, setTitle] = useState(''),
    [markdown, setMarkdown] = useState(''),
    [parentId, setParentId] = useState('')
  const [error, setError] = useState(''),
    // A notice is either a message or a message with a tone. Most call sites pass the message
    // alone; the state used to require the object, so a string notice rendered an empty box with
    // the words dropped (#5710). Both shapes are accepted and read through one pair of values.
    [notice, setNotice] = useState<string | { text: string; alert: boolean } | null>(null),
    [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false)
  // Both notice shapes read through one pair, so the words are never dropped and the tone is only
  // an alert when a call site asked for one.
  const noticeText = typeof notice === 'string' ? notice : (notice?.text ?? '')
  const noticeAlert = typeof notice === 'string' || notice === null ? false : notice.alert
  // With the block surface mounted, the body lives in blocks and markdown is only written when a
  // markdown-only tool (template insert, embed insert, wiki-link insert) changed it.
  const [markdownTouched, setMarkdownTouched] = useState(false),
    [bodyRevision, setBodyRevision] = useState(0)
  const [showHistory, setShowHistory] = useState(false)
  // Note system: a counter that reloads the tag pane after changes, and the query the properties
  // panel or tag pane hands to the search box.
  const [tagVersion, setTagVersion] = useState(0)
  const [propsVersion, setPropsVersion] = useState(0)
  const favorites = usePins(workspaceId)
  // The tree's bulk selection (spec 04.31 PGS-420). The rules are `core/pages/tree-selection`.
  const treeSelection = useTreeSelection()
  const [searchSeed, setSearchSeed] = useState<{ query: string; n: number } | null>(null)
  const [templateSignal, setTemplateSignal] = useState(0)
  const seedSearch = (query: string) => setSearchSeed((s) => ({ query, n: (s?.n ?? 0) + 1 }))
  // Note system commands from the shared command catalog. They only apply while a page is open
  // (template insert, properties); a handler that returns false tells the palette "not here".
  const hasPageRef = useRef(false)
  hasPageRef.current = Boolean(detail?.page && !detail.legacyNoteId)
  // The review facts the page's own session published. Reading them opens nothing.
  const collabReview = useCollabReview(workspaceId, detail?.page?.id ?? '')
  // Link commands: the backlinks list can be folded away, and link/embed insert write at the caret.
  const [backlinksHidden, setBacklinksHidden] = useState(false)
  const bodyRef = useRef({ markdown: '', caret: 0, readOnly: true })
  useEffect(() => {
    const reveal = (selector: string, focus: boolean) => {
      const el = document.querySelector<HTMLElement>(selector)
      if (!el) return false
      el.scrollIntoView({ block: 'center' })
      if (focus) el.querySelector<HTMLElement>('input, button, select')?.focus()
      return true
    }
    const offs = [
      commandBus.register('notes.template.insert', () => {
        if (!hasPageRef.current) return false
        setTemplateSignal((n) => n + 1)
      }),
      commandBus.register('notes.tags.open', () => reveal('[data-testid="tag-pane"]', true)),
      // Search and rename commands focus the matching box in the side panels. The property search
      // also seeds the note search with an open bracket so the user types `name:value]` next.
      commandBus.register('notes.search.tag', () =>
        reveal('[data-testid="tag-pane"] input[type="search"]', true),
      ),
      commandBus.register('notes.search.property', () => {
        setSearchSeed((cur) => ({ query: '[', n: (cur?.n ?? 0) + 1 }))
        return reveal('[data-testid="note-search"]', true)
      }),
      commandBus.register('notes.tag.rename', () =>
        reveal('[data-testid="tag-rename-input"]', true),
      ),
      commandBus.register('notes.backlinks.toggle', () => {
        if (!hasPageRef.current) return false
        setBacklinksHidden((h) => !h)
      }),
      commandBus.register('notes.rename', () => {
        if (!hasPageRef.current) return false
        const el = document.querySelector<HTMLInputElement>('#page-title')
        if (!el || el.readOnly) return false
        el.scrollIntoView({ block: 'center' })
        el.focus()
        el.select()
      }),
      // `[[]]` and `![[]]` go in at the caret with the caret between the brackets, like Obsidian.
      ...(['link', 'embed'] as const).map((kind) =>
        commandBus.register(`notes.${kind}.insert`, () => {
          const { markdown: md, caret: at, readOnly: ro } = bodyRef.current
          if (!hasPageRef.current || ro) return false
          const open = kind === 'embed' ? '![[' : '[['
          const pos = Math.min(Math.max(at, 0), md.length)
          setMarkdown(`${md.slice(0, pos)}${open}]]${md.slice(pos)}`)
          setMarkdownTouched(true)
          setDirty(true)
          requestAnimationFrame(() => editorRef.current?.scrollToOffset(pos + open.length))
        }),
      ),
      commandBus.register('notes.properties.toggle', () =>
        hasPageRef.current ? reveal('[data-testid="properties-panel"]', true) : false,
      ),
    ]
    return () => offs.forEach((off) => off())
  }, [])
  const [caret, setCaret] = useState(0)
  const editorRef = useRef<LivePreviewEditorHandle | null>(null)
  const [tabsState, setTabsState] = useState<TabsState>(EMPTY_TABS)
  const [tabsFor, setTabsFor] = useState('')
  const [pagesReady, setPagesReady] = useState(false)
  // An archived page keeps its row and its blocks; it leaves the tree and waits in the list below.
  const livePages = activePageList(pages)
  const archivedPages = archivedPageList(pages)
  // The locale is read before anything is painted: see `useStoredSettingHydrated`. The shell used to
  // paint in the registry default and swap a frame later, so an Arabic reader got one frame of
  // English chrome and a screenshot of that frame was a screenshot of the wrong language.
  const locale = useStoredSettingHydrated<string>('language.locale')
  const uiLocale = locale.value
  const translator = useAppTranslator(uiLocale)
  // "?" opens the shortcut sheet from anywhere in the page workspace, the way the command says.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable
      if (!typing && event.key === '?') {
        event.preventDefault()
        setHelpOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const tr = translator.t
  const menus = useEditorMenus({
    workspaceId,
    translator,
    currentPageId: detail?.page?.id,
    readOnly: Boolean(detail?.legacyNoteId || detail?.page?.locked || detail?.page?.deletedAt),
  })
  dirtyRef.current = dirty
  const pendingScroll = useRef<{
    pageId: string
    target: { heading?: string; blockId?: string }
  } | null>(null)
  const resolveRef = (span: RefSpan) =>
    resolveRefSpan(span, {
      pages: new Map(pages.map((p) => [p.id, p])),
      workspaceId,
      currentPageId: detail?.page?.id ?? '',
      blocks: [],
    })
  // Embedded pages are read once per page id and kept until this page is saved or the workspace
  // changes, so a long page with many embeds does not refetch on every keystroke. The key is built
  // from those three inputs and compared here, in the render that first sees them: an effect would
  // only clear the cache after the children that read it had already rendered against the old one.
  const embedCache = useRef(new Map<string, Promise<string | null>>())
  const embedCacheKey = `${workspaceId}\u0000${detail?.page?.id ?? ''}\u0000${dirty}`
  const embedCacheAt = useRef(embedCacheKey)
  if (embedCacheAt.current !== embedCacheKey) {
    embedCacheAt.current = embedCacheKey
    embedCache.current = new Map()
  }
  const refHandlers = {
    status: (span: RefSpan) => resolveRef(span).status,
    embed: async (span: RefSpan) => {
      const r = resolveRef(span)
      if (r.status !== 'resolved') return null
      // A page that embeds itself would only show a copy of what is already on screen.
      if (r.page.id === detail?.page?.id && !span.parsed.heading && !span.parsed.blockId) return null
      const id = r.page.id
      let pending = embedCache.current.get(id)
      if (!pending) {
        pending =
          id === detail?.page?.id
            ? Promise.resolve(markdown)
            : pagesRequest<{ markdown: string }>(`pages/${id}`, workspaceId)
                .then((p) => p.markdown)
                .catch(() => null)
        embedCache.current.set(id, pending)
      }
      const text = await pending
      return text === null
        ? null
        : extractEmbedMarkdown(text, {
            heading: span.parsed.heading,
            blockId: span.parsed.blockId,
          })
    },
    open: async (span: RefSpan) => {
      const r = resolveRef(span)
      if (r.status !== 'resolved') return
      const target = { heading: span.parsed.heading, blockId: span.parsed.blockId }
      if (r.page.id === detail?.page?.id) {
        const at = scrollTargetOffset(markdown, target)
        if (at !== null) editorRef.current?.scrollToOffset(at)
        return
      }
      if (!(await mayLeave())) return
      pendingScroll.current = { pageId: r.page.id, target }
      navigatePage(r.page.id)
    },
  }
  const loadedId = detail?.page?.id
  function storeRecents(next: RecentPage[]) {
    setRecents(next)
    writeDeviceStorage(`pages-recents:${workspaceId}`, JSON.stringify(next))
  }
  // A page counts as opened after it has been in view for 3 seconds (spec 04 PGS-271 rule 1).
  useEffect(() => {
    if (!loadedId || !workspaceId) return
    const timer = setTimeout(() => {
      const key = `pages-recents:${workspaceId}`
      const next = recordRecentPage(
        readRecentPages(readDeviceStorage(key)),
        loadedId,
        Date.now(),
      )
      setRecents(next)
      writeDeviceStorage(key, JSON.stringify(next))
    }, RECENT_DWELL_MS)
    return () => clearTimeout(timer)
  }, [loadedId, workspaceId])
  useEffect(() => {
    const p = pendingScroll.current
    if (!p || !loadedId || p.pageId !== loadedId) return
    pendingScroll.current = null
    const at = scrollTargetOffset(markdown, p.target)
    if (at !== null) editorRef.current?.scrollToOffset(at)
  }, [loadedId])
  const classes =
    'min-h-11 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-600'
  async function refresh(scope: string) {
    const all = await pagesRequest<{ pages: Page[]; publishedPageIds?: string[] }>(
      'pages?trash=1',
      scope,
    )
    setPages(all.pages.filter((p) => p.deletedAt === null))
    setTrash(all.pages.filter((p) => p.deletedAt !== null))
    setPublishedIds(new Set(all.publishedPageIds ?? []))
  }
  useEffect(() => {
    let current = true
    pagesRequest<{ workspaces: WorkspaceSummary[] }>('workspaces?includeDeleted=1')
      .then((r) => {
        if (current) {
          // The picker shows live workspaces only; the deleted rows are here to be named, not offered.
          const live = r.workspaces.filter((w) => w.deletedAt === null)
          // A workspace created while this first list was loading must survive it.
          setWorkspaces((prev) => [
            ...live,
            ...prev.filter((w) => !live.some((x) => x.id === w.id)),
          ])
          const remembered = resolveRememberedWorkspace(
            r.workspaces,
            readDeviceStorage('pages-active-workspace'),
          )
          if (remembered.kind === 'deleted' || remembered.kind === 'unavailable') {
            setWorkspaceGone(remembered.kind)
            return
          }
          if (remembered.kind === 'resolved' || remembered.kind === 'first')
            setWorkspaceId((prev) => prev || remembered.id)
        }
      })
      .catch((e) => {
        if (current) setError(localizedFailureText('load', e, tr('s4.el.failure.what.this'), tr))
      })
    return () => {
      current = false
    }
  }, [])
  useEffect(() => {
    if (!workspaceId) return
    writeDeviceStorage('pages-active-workspace', workspaceId)
    setPagesReady(false)
    setTabsState(parseTabs(readDeviceStorage(tabsStorageKey(workspaceId))))
    setTabsFor(workspaceId)
    setRecents(readRecentPages(readDeviceStorage(`pages-recents:${workspaceId}`)))
    setSearch('')
    let current = true
    setDirty(false)
    setError('')
    pagesRequest<{ pages: Page[]; publishedPageIds?: string[] }>('pages?trash=1', workspaceId)
      .then((r) => {
        if (current) {
          setPages(r.pages.filter((p) => p.deletedAt === null))
          setTrash(r.pages.filter((p) => p.deletedAt !== null))
          setPublishedIds(new Set(r.publishedPageIds ?? []))
          setPagesReady(true)
        }
      })
      .catch((e) => {
        if (current) setError(localizedFailureText('load', e, tr('s4.el.failure.what.this'), tr))
      })
    return () => {
      current = false
    }
  }, [workspaceId])
  useEffect(() => {
    if (!routePageId || !workspaceId) {
      setDetail(null)
      setDirty(false)
      return
    }
    let current = true
    setDetail(null)
    setError('')
    pagesRequest<StoredPageDetail>(`pages/${encodeURIComponent(routePageId)}`, workspaceId)
      .then((r) => {
        if (current) {
          setDetail(r)
          setIcon(r.page.icon ?? '')
          setTitle(r.page.title)
          setMarkdown(r.markdown)
          setParentId(r.page.parentId ?? '')
          setDirty(false)
        }
      })
      .catch((e) => {
        if (current) setError(localizedFailureText('load', e, tr('s4.el.failure.what.this'), tr))
      })
    return () => {
      current = false
    }
  }, [routePageId, workspaceId])
  useEffect(() => {
    const prevent = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault()
    }
    window.addEventListener('beforeunload', prevent)
    return () => window.removeEventListener('beforeunload', prevent)
  }, [dirty])
  useEffect(() => {
    if (tabsFor && tabsFor === workspaceId)
      writeDeviceStorage(tabsStorageKey(workspaceId), serializeTabs(tabsState))
  }, [tabsState, tabsFor, workspaceId])
  // Another window on this workspace wrote its tabs: take its list, keep this window's page.
  useEffect(() => {
    if (!tabsFor || tabsFor !== workspaceId) return
    const key = tabsStorageKey(workspaceId)
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key) return
      setTabsState((s) => adoptRemoteTabs(s, e.newValue))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [tabsFor, workspaceId])
  useEffect(() => {
    if (pagesReady) setTabsState((s) => pruneTabs(s, (id) => pages.some((p) => p.id === id)))
  }, [pagesReady, pages])
  const openedId = detail?.page?.id
  useEffect(() => {
    if (openedId && tabsFor === workspaceId) setTabsState((s) => openTab(s, openedId))
  }, [openedId, tabsFor, workspaceId])
  const tabItems = tabsState.tabs.map((id) => ({
    id,
    title: id === detail?.page?.id ? title : (pages.find((p) => p.id === id)?.title ?? ''),
    dirty: id === detail?.page?.id && dirty,
  }))
  async function closeTabById(id: string) {
    const closingActive = id === routePageId
    if (closingActive && !(await mayLeave())) return
    const next = closeTab(tabsState, id)
    setTabsState(next)
    if (closingActive) navigatePage(next.activeId)
  }
  function openPage(id: string) {
    navigatePage(id)
  }
  async function mayLeave() {
    return (
      !dirty ||
      (await ask({
        title: tr('pagesWs.discardTitle'),
        confirmLabel: tr('pagesWs.discard'),
        destructive: true,
      }))
    )
  }
  async function action(fn: () => Promise<void>) {
    setBusy(true)
    setError('')
    setNotice(null)
    try {
      await fn()
    } catch (e) {
      setError(localizedFailureText('write', e, tr('s4.el.failure.what.change'), tr))
    } finally {
      setBusy(false)
    }
  }
  /** Trash the open page, keeping the row it deleted so the undo bar can bring it back. */
  async function trashPage() {
    if (!detail || !detail.page) return
    const id = detail.page.id
    const name = detail.page.title
    if (!(await mayLeave())) return
    if (
      !(await ask({
        title: tr('pagesWs.trashTitle'),
        confirmLabel: tr('pagesWs.trash'),
        destructive: true,
      }))
    )
      return
    await action(async () => {
      await pagesRequest(`pages/${id}`, workspaceId, 'DELETE')
      setDetail(null)
      setDirty(false)
      navigatePage(null)
      await refresh(workspaceId)
      navigatePage(null)
      setTrashed({ id, name })
    })
  }

  /** Bring back the page the bar is offering, while its ten seconds last. */
  async function undoTrash() {
    if (!trashed) return
    const target = trashed
    setTrashed(null)
    await action(async () => {
      await pagesRequest(`pages/${target.id}/restore`, workspaceId, 'POST')
      await refresh(workspaceId)
      navigatePage(target.id)
    })
  }

  /** Reload the open page after a restore from history replaced its body and fields. */
  async function reloadAfterRestore(pageId: string) {
    const r = await pagesRequest<StoredPageDetail>(
      `pages/${encodeURIComponent(pageId)}`,
      workspaceId,
    )
    setDetail(r)
    setIcon(r.page.icon ?? '')
    setTitle(r.page.title)
    setMarkdown(r.markdown)
    setParentId(r.page.parentId ?? '')
    setDirty(false)
    await refresh(workspaceId)
  }
  const readOnly = Boolean(detail?.legacyNoteId || detail?.page?.locked || detail?.page?.deletedAt)
  /**
   * A restore from history replaces the whole body, so co-editing is held off for its duration and the
   * page says why (COL-010 rule 8). The switch itself is the workspace's; this is the page-level hold.
   */
  const [restoringHistory, setRestoringHistory] = useState(false)
  // The block surface replaces the Markdown body for live pages; a locked page, a trashed page and a
  // legacy note keep the read-only Markdown view they had.
  const blocksOn = blocksEditorEnabled() && !readOnly
  bodyRef.current = { markdown, caret, readOnly }
  // One frame, before this device has been read, with no language to write the shell in. A skeleton
  // is honest about that; an English frame that turns into Arabic is not.
  if (!locale.ready)
    return (
      <div className="mx-auto max-w-7xl px-4 pt-8 pb-28 sm:px-6" data-testid="pages-shell-skeleton">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-3 h-8 w-64" />
        <Skeleton className="mt-3 h-4 w-full max-w-xl" />
        <div className="mt-8 grid gap-6 md:grid-cols-[260px_minmax(0,1fr)]">
          <div className="space-y-3">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-5 w-44" />
          </div>
          <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-10/12" />
          </div>
        </div>
      </div>
    )
  return (
    <div
      dir={translator.dir}
      className="mx-auto max-w-7xl px-4 pt-8 pb-28 text-neutral-900 sm:px-6 dark:text-neutral-100"
    >
      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-widest opacity-60">
          {tr('pagesWs.local')}
        </p>
        <h1 className="mt-2 text-3xl font-semibold">{tr('pagesWs.title')}</h1>
        <p className="mt-2 max-w-2xl text-sm opacity-70">{tr('pagesWs.intro')}</p>
        {restoringHistory && (
          <p role="status" data-testid="collab-paused-for-restore" className="mt-3 text-sm">
            {tr('collab.live.pausedForRestore')}
          </p>
        )}
      </header>
      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-rose-400 p-3 text-sm">
          {error}
        </p>
      )}
      {workspaceGone && (
        <p
          role="alert"
          data-testid="workspace-gone"
          className="mb-4 rounded-xl border border-amber-400 p-3 text-sm"
        >
          {workspaceGone === 'deleted'
            ? tr('pagesWs.workspaceDeleted')
            : tr('pagesWs.workspaceUnavailable')}
        </p>
      )}
      {noticeText !== '' && (
        <p
          role={noticeAlert ? 'alert' : 'status'}
          data-testid="page-notice"
          className="mb-4 rounded-xl border p-3 text-sm"
        >
          {noticeText}
        </p>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[260px_minmax(0,1fr)] md:rtl:grid-cols-[20rem_minmax(0,1fr)]">
        <aside className="order-2 min-w-0 rounded-2xl border border-neutral-200 p-3 md:order-1 dark:border-neutral-700">
          <label className="mb-2 block text-sm font-medium" htmlFor="page-workspace">
            {tr('pagesWs.workspace')}
          </label>
          <select
            id="page-workspace"
            className={`${classes} w-full`}
            value={workspaceId}
            disabled={busy}
            onChange={async (e) => {
              if (await mayLeave()) {
                setDetail(null)
                setWorkspaceId(e.target.value)
                navigatePage(null)
              }
            }}
          >
            {!workspaces.length && <option value="">{tr('pagesWs.createWs')}</option>}
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <div className="my-3 flex flex-wrap gap-2">
            <button
              className={classes}
              disabled={busy}
              onClick={async () => {
                if (!(await mayLeave())) return
                const name = window.prompt(tr('pagesWs.wsName'))
                if (name?.trim())
                  void action(async () => {
                    const r = await pagesRequest<{ workspace: WorkspaceSummary }>(
                      'workspaces',
                      undefined,
                      'POST',
                      { action: 'create', name },
                    )
                    setWorkspaces((prev) => [...prev, r.workspace])
                    setWorkspaceId(r.workspace.id)
                    setDetail(null)
                    navigatePage(null)
                  })
              }}
            >
              {tr('pagesWs.newWorkspace')}
            </button>
            <button
              className={classes}
              disabled={busy || !workspaceId}
              onClick={async () => {
                // The new page button asks what to start from before it creates anything, so a
                // learner is not dropped into an empty body with only a title (PGS-124 rule 5).
                if (await mayLeave()) setStarterOpen(true)
              }}
            >
              {tr('pagesWs.newPage')}
            </button>
          </div>
          <NewPageStarterPicker
            open={starterOpen}
            disabled={busy || !workspaceId}
            locale={typeof navigator === 'undefined' ? 'en' : navigator.language}
            onClose={() => setStarterOpen(false)}
            onPick={(starterId) => {
              setStarterOpen(false)
              void action(async () => {
                const r = await pagesRequest<{ page: Page }>(
                  'pages',
                  workspaceId,
                  'POST',
                  starterId ? { starterId } : { title: 'Untitled page' },
                )
                await refresh(workspaceId)
                navigatePage(r.page.id)
              })
            }}
          />
          <VaultPanel
            workspaceId={workspaceId}
            pages={pages}
            onImported={() => void refresh(workspaceId)}
            onInsertEmbed={
              detail && !readOnly
                ? (md) => {
                    setMarkdown((m) => `${m}${m.endsWith('\n') || m === '' ? '' : '\n\n'}${md}\n`)
                    setMarkdownTouched(true)
                    setDirty(true)
                  }
                : undefined
            }
          />
          <DailyNotes
            workspaceId={workspaceId}
            t={(key, params) => translator.t(key, params)}
            disabled={busy}
            classes={classes}
            mayLeave={mayLeave}
            onError={setError}
            onOpened={async (id, how) => {
              await refresh(workspaceId)
              navigatePage(id)
              setNotice(
                how === 'created'
                  ? tr('pagesWs.dailyCreated')
                  : how === 'restored'
                    ? tr('pagesWs.dailyRestored')
                    : '',
              )
            }}
          />
          <PeriodicNotes
            workspaceId={workspaceId}
            disabled={busy}
            classes={classes}
            mayLeave={mayLeave}
            onError={setError}
            onOpened={async (id, how) => {
              await refresh(workspaceId)
              setTagVersion((v) => v + 1)
              navigatePage(id)
              setNotice(
                how === 'created'
                  ? tr('pagesWs.noteCreated')
                  : how === 'restored'
                    ? tr('pagesWs.noteRestored')
                    : '',
              )
            }}
          />
          <TagPane
            workspaceId={workspaceId}
            classes={classes}
            version={tagVersion}
            mayLeave={mayLeave}
            onOpenPage={openPage}
            onError={setError}
          />
          <NoteSearch
            workspaceId={workspaceId}
            classes={classes}
            seed={searchSeed}
            mayLeave={mayLeave}
            onOpenPage={openPage}
            onError={setError}
          />
          <label htmlFor="page-search" className="mt-4 block text-sm font-medium">
            {tr('pagesWs.find')}
          </label>
          <input
            id="page-search"
            type="search"
            dir="auto"
            className={`${classes} my-2 w-full`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr('pagesWs.searchPh')}
          />
          <Favorites
            pages={pages}
            workspaceId={workspaceId}
            pins={favorites.pins}
            failure={favorites.failure}
            onOpen={async (id) => {
              if (await mayLeave()) openPage(id)
            }}
            onUnpin={(id) => void favorites.unpin(id)}
            onMove={(id, index) => void favorites.move(id, index)}
          />
          <PageTree
            search={search}
            selectedIds={new Set(treeSelection.selected)}
            onSelect={(id, mode) =>
              mode === 'toggle'
                ? treeSelection.toggle(id)
                : mode === 'range'
                  ? treeSelection.range(id)
                  : treeSelection.clear()
            }
            onVisibleRows={treeSelection.setVisibleRows}
            pinnedIds={new Set(favorites.pins.map((p) => p.pageId))}
            publishedIds={publishedIds}
            onTogglePin={(id, pinned) => void (pinned ? favorites.unpin(id) : favorites.pin(id))}
            pages={pages}
            workspaceId={workspaceId}
            selectedId={detail?.page?.id}
            onOpen={async (id) => {
              if (await mayLeave()) openPage(id)
            }}
            {...pageTreeActions({
              pages,
              workspaceId,
              openId: detail?.page?.id,
              action,
              refresh,
              mayLeave,
              openPage,
              navigatePage,
              ask,
              closeOpenPage: () => {
                setDetail(null)
                setDirty(false)
              },
              setNotice,
              setError,
              tr,
            })}
          />
          <p role="status" aria-live="polite" className="px-1 text-xs">
            {treeSelection.announceCount === null
              ? ''
              : tr('s6d.bulk.announce', { count: treeSelection.announceCount })}
          </p>
          <PageTreeBulkBar
            workspaceId={workspaceId}
            pages={pages}
            selected={treeSelection.selected}
            limit={treeSelection.limit}
            onClear={treeSelection.clear}
            run={action}
            ask={ask}
            onDone={async () => {
              await refresh(workspaceId)
            }}
            onNotice={setNotice}
            onError={setError}
            t={tr}
          />
          <RecentsList
            recents={recents}
            pages={pages}
            classes={classes}
            tr={tr}
            onChange={storeRecents}
            onOpen={async (id) => {
              if (await mayLeave()) openPage(id)
            }}
          />
          <details className="mt-5 border-t pt-3">
            <summary className="min-h-11 cursor-pointer py-2 text-sm">
              {tr('pagesWs.trashCount', { count: trash.length })}
            </summary>
            {trash.map((p) => (
              <div key={p.id} className="flex items-center gap-2 py-2">
                <span className="min-w-0 flex-1 break-words text-sm" dir="auto">
                  {p.title || tr('pagesWs.untitled')}
                </span>
                <button
                  className={classes}
                  disabled={busy}
                  onClick={() =>
                    void action(async () => {
                      const r = await pagesRequest<{ missingParentId: string | null }>(
                        `pages/${p.id}/restore`,
                        workspaceId,
                        'POST',
                      )
                      await refresh(workspaceId)
                      setNotice(
                        r.missingParentId ? tr('pagesWs.restoredRoot') : tr('pagesWs.restored'),
                      )
                    })
                  }
                >
                  {tr('pagesWs.restore')}
                </button>
              </div>
            ))}
          </details>
          {archivedPages.length > 0 && (
            // The list draws its own heading and help line, so it stands as the section itself.
            <div className="mt-5 border-t pt-3">
              <ArchivedPageList
                pages={archivedPages}
                onOpen={async (id) => {
                  if (await mayLeave()) openPage(id)
                }}
                onRestore={async (id) => {
                  await pagesRequest(
                    `pages/${encodeURIComponent(id)}/archive`,
                    workspaceId,
                    'POST',
                    {
                      archived: false,
                    },
                  )
                  await refresh(workspaceId)
                  setNotice(tr('pagesWs.unarchived'))
                }}
              />
            </div>
          )}
          <button
            className={`${classes} mt-4 w-full`}
            disabled={busy}
            onClick={async () => {
              if (
                (await mayLeave()) &&
                (await ask({
                  title: tr('pagesWs.snapTitle'),
                  description: tr('pagesWs.snapDesc'),
                  confirmLabel: tr('pagesWs.snapConfirm'),
                }))
              )
                void action(async () => {
                  const r = await pagesRequest<{ workspaceId: string; imported: number }>(
                    'workspaces',
                    undefined,
                    'POST',
                    { action: 'project-notes' },
                  )
                  const ws = await pagesRequest<{ workspaces: WorkspaceSummary[] }>('workspaces')
                  setWorkspaces(ws.workspaces)
                  setWorkspaceId(r.workspaceId)
                  await refresh(r.workspaceId)
                  setNotice(tr('pagesWs.snapCreated', { count: r.imported }))
                })
            }}
          >
            {tr('pagesWs.importLegacy')}
          </button>
        </aside>
        <section
          aria-label={tr('pagesWs.editorLabel')}
          className="order-1 min-w-0 rounded-2xl border border-neutral-200 p-5 sm:p-7 md:order-2 dark:border-neutral-700"
        >
          <PageTabs
            tabs={tabItems}
            activeId={routePageId}
            onActivate={async (id) => {
              if (id !== routePageId && (await mayLeave())) navigatePage(id)
            }}
            onClose={(id) => void closeTabById(id)}
          />
          {detail && tabsState.tabs.length > 1 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <label htmlFor="page-split-target">{tr('editor.tabs.openSplit')}</label>
              <select
                id="page-split-target"
                dir="auto"
                className={classes}
                value={tabsState.splitId ?? ''}
                onChange={(e) =>
                  setTabsState((s) =>
                    e.target.value ? openSplit(s, e.target.value) : closeSplit(s),
                  )
                }
              >
                <option value=""></option>
                {tabItems
                  .filter((tab) => tab.id !== routePageId)
                  .map((tab) => (
                    <option key={tab.id} value={tab.id}>
                      {tab.title.trim() || tr('editor.tabs.untitled')}
                    </option>
                  ))}
              </select>
            </div>
          )}
          <div className={tabsState.splitId && detail ? 'mt-4 grid gap-6 md:grid-cols-2' : 'mt-4'}>
            <div className="min-w-0">
              {!detail || !detail.page ? (
                <div className="py-14">
                  <h2 className="text-xl font-medium">{tr('pagesWs.emptyTitle')}</h2>
                  <p className="mt-3 text-sm opacity-70">{tr('pagesWs.emptyBody')}</p>
                </div>
              ) : (
                <>
                  {detail.legacyNoteId && (
                    <p className="mb-5 rounded-lg border p-3 text-sm">
                      {tr('pagesWs.snapshot')}{' '}
                      <a className="underline" href="/notes">
                        {tr('pagesWs.openNotes')}
                      </a>
                    </p>
                  )}
                  {detail.bodyError && (
                    <p role="alert" className="mb-4 text-sm">
                      {tr('pagesWs.bodyError', { error: detail.bodyError })}
                    </p>
                  )}
                  <div className="mb-4 flex flex-wrap items-end gap-2">
                    <div className="min-w-0 flex-1">
                      <label htmlFor="page-icon" className="block text-sm font-medium">
                        {tr('pagesWs.icon')}
                      </label>
                      <input
                        id="page-icon"
                        className={`${classes} mt-2 w-full`}
                        value={icon}
                        maxLength={16}
                        readOnly={readOnly}
                        onChange={(e) => {
                          setIcon(e.target.value)
                          setDirty(true)
                        }}
                        placeholder={tr('pagesWs.iconPh')}
                      />
                    </div>
                    <button
                      className={classes}
                      disabled={busy}
                      onClick={() =>
                        void action(async () => {
                          const ok = await writeClipboardText(
                            new URL(pageLink(detail.page.id), window.location.origin).href,
                          )
                          if (ok) setNotice(tr('pagesWs.copied'))
                          else setError(tr('clipboard.copyFailed'))
                        })
                      }
                    >
                      {tr('pagesWs.copyLink')}
                    </button>
                  </div>
                  <Breadcrumbs
                    pages={[...pages, ...trash]}
                    pageId={detail.page.id}
                    workspaceId={workspaceId}
                    onOpen={async (id) => {
                      if (await mayLeave()) openPage(id)
                    }}
                  />
                  <PageCover
                    cover={coverForView(detail.page.cover)}
                    locale={uiLocale}
                    surface="page"
                    onAdd={readOnly ? undefined : () => setCoverDraft('')}
                    onRemove={
                      readOnly
                        ? undefined
                        : () =>
                            void action(async () => {
                              const r = await pagesRequest<{ page: Page }>(
                                `pages/${detail.page.id}`,
                                workspaceId,
                                'PATCH',
                                { cover: null },
                              )
                              setDetail({ ...detail, page: r.page })
                              await refresh(workspaceId)
                            })
                    }
                  />
                  {coverDraft !== null && !readOnly && (
                    <div className="mt-3 flex flex-wrap items-end gap-2">
                      <label className="min-w-0 flex-1 text-xs text-secondary">
                        {tr('pagesWs.coverUrl')}
                        <input
                          dir="ltr"
                          className={`${classes} mt-1 w-full text-sm`}
                          value={coverDraft}
                          onChange={(e) => setCoverDraft(e.target.value)}
                        />
                      </label>
                      <button
                        className={classes}
                        disabled={busy || !coverDraft.trim().startsWith('http')}
                        onClick={() =>
                          void action(async () => {
                            const r = await pagesRequest<{ page: Page }>(
                              `pages/${detail.page.id}`,
                              workspaceId,
                              'PATCH',
                              { cover: { kind: 'image', value: coverDraft.trim() } },
                            )
                            setDetail({ ...detail, page: r.page })
                            setCoverDraft(null)
                            await refresh(workspaceId)
                          })
                        }
                      >
                        {tr('pagesWs.save')}
                      </button>
                      <button className={classes} onClick={() => setCoverDraft(null)}>
                        {tr('pagesWs.cancel')}
                      </button>
                    </div>
                  )}
                  <div className="mt-2 flex items-center justify-end">
                    <DesignerPageMenu
                      pageName={detail.page.title}
                      actions={{
                        rename: () => {
                          const input = document.getElementById('page-title')
                          input?.focus()
                          if (input instanceof HTMLInputElement) input.select()
                        },
                        share: () => setShareOpen(true),
                        archive: () =>
                          void action(async () => {
                            await pagesRequest(
                              `pages/${encodeURIComponent(detail.page.id)}/archive`,
                              workspaceId,
                              'POST',
                              { archived: true },
                            )
                            setDetail(null)
                            setDirty(false)
                            navigatePage(null)
                            await refresh(workspaceId)
                          }),
                        export: () =>
                          void action(async () => {
                            try {
                              const blocks = await fetchPageBlocks(detail.page.id, workspaceId)
                              savePageFile(
                                pageExportFile(
                                  { id: detail.page.id, title: detail.page.title },
                                  blocks,
                                ),
                              )
                              setNotice(tr('pagesWs.exportDone'))
                            } catch {
                              setNotice(tr('pagesWs.exportFailed'))
                            }
                          }),
                        delete: () => void trashPage(),
                      }}
                    />
                  </div>
                  {trashed && (
                    <div className="mt-3">
                      <DeletePageUndo
                        onUndo={() => void undoTrash()}
                        onExpire={() => setTrashed(null)}
                      />
                    </div>
                  )}
                  {readOnly && (
                    <PageHeaderLine
                      title={title}
                      date={pageDate(detail.page)}
                      locale={uiLocale}
                      className="mt-4"
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="page-title" className="block text-sm font-medium">
                      {tr('pagesWs.titleLabel')}
                    </label>
                    {publishedIds.has(detail.page.id) && <PublishedBadge t={tr} />}
                  </div>
                  <input
                    id="page-title"
                    dir="auto"
                    className={`${classes} mt-2 w-full text-lg`}
                    value={title}
                    readOnly={readOnly}
                    onChange={(e) => {
                      setTitle(e.target.value)
                      setDirty(true)
                    }}
                  />
                  <ScreenHeaderLine
                    title={title}
                    headerDate={detail.page.headerDate}
                    locale={uiLocale}
                  />
                  <PageChangeBanner
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    locale={uiLocale}
                    onOpenHistory={() => setShowHistory(true)}
                    t={tr}
                  />
                  <PageWorkflow
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    readOnly={readOnly}
                    locale={uiLocale}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <PageApprovals
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    readOnly={readOnly}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <PageCopyMenu
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    title={title}
                    kind={detail.page.kind}
                    markdown={markdown}
                    t={(key, params) => translator.t(key, params)}
                    onDuplicated={(id) => {
                      void (async () => {
                        await refresh(workspaceId)
                        if (await mayLeave()) void openPage(id)
                      })()
                    }}
                  />
                  <PageInsightsPanel
                    pageId={detail.page.id}
                    markdown={markdown}
                    locale={uiLocale}
                    t={(key, params) => translator.t(key, params)}
                    onJump={(from, to) => editorRef.current?.scrollToOffset(from, to)}
                  />
                  <PageOutline
                    className="mt-5 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700"
                    markdown={detail.legacyNoteId ? (detail.legacyContent ?? markdown) : markdown}
                    caret={caret}
                    onJump={(item) => editorRef.current?.scrollToOffset(item.from, item.to)}
                  />
                  {blocksOn ? (
                    <BlockEditor
                      pageId={detail.page.id}
                      workspaceId={workspaceId}
                      revision={bodyRevision}
                      readOnly={readOnly}
                      collabPaused={restoringHistory}
                    />
                  ) : (
                    <>
                      <div className="mt-5 block text-sm font-medium">
                        {tr('pagesWs.bodyLabel')}
                      </div>
                      <LivePreviewEditor
                        id="page-body"
                        editorRef={editorRef}
                        onCaretChange={setCaret}
                        renderers={editorRenderers}
                        refs={refHandlers}
                        activeDescendant={menus.activeDescendant}
                        {...menus.handlers}
                        label={tr('pagesWs.bodyLabel')}
                        dir="auto"
                        value={detail.legacyNoteId ? (detail.legacyContent ?? markdown) : markdown}
                        readOnly={readOnly}
                        onChange={(next) => {
                          setMarkdown(next)
                          setDirty(true)
                        }}
                      />
                      {menus.menu}
                    </>
                  )}
                  <ScreenFooterLine footer={detail.page.footer} locale={uiLocale} />
                  <AttachmentStrip workspaceId={workspaceId} markdown={markdown} />
                  {!detail.legacyNoteId && (
                    <TemplatePicker
                      workspaceId={workspaceId}
                      pageId={detail.page.id}
                      onApplied={reloadAfterRestore}
                      onRestore={(before) => {
                        setMarkdown(before)
                        setMarkdownTouched(true)
                        setDirty(true)
                      }}
                      onPropertiesChanged={() => setPropsVersion((v) => v + 1)}
                      disabled={busy || readOnly}
                      classes={classes}
                      title={title}
                      markdown={markdown}
                      caret={caret}
                      openSignal={templateSignal}
                      onError={setError}
                      onInsert={(next, cursor) => {
                        setMarkdown(next)
                        setMarkdownTouched(true)
                        setDirty(true)
                        // The editor shows the new text after this render; then the caret moves.
                        requestAnimationFrame(() => editorRef.current?.scrollToOffset(cursor))
                      }}
                    />
                  )}
                  {!detail.legacyNoteId && (
                    <PropertiesPanel
                      key={`${detail.page.id}:${propsVersion}`}
                      workspaceId={workspaceId}
                      pageId={detail.page.id}
                      readOnly={readOnly}
                      classes={classes}
                      onSearch={seedSearch}
                      onError={setError}
                      onChanged={() => setTagVersion((v) => v + 1)}
                    />
                  )}
                  <div className="mt-4">
                    <SyncStatusBar t={(key, params) => translator.t(key, params)} />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      className={`${classes} bg-neutral-800! text-white! dark:bg-neutral-100! dark:text-neutral-900! disabled:opacity-50`}
                      disabled={busy || readOnly || !dirty}
                      onClick={() =>
                        void action(async () => {
                          const seq = queueEdit(detail.page.id, markdown, Date.now(), {
                            kind: 'edit',
                            label: title,
                          })
                          // The page body is the one save that survives a dead connection: it is a
                          // whole-value PATCH, so a later retry writes the same body rather than
                          // replaying an effect. Creates and every other write still fail loudly.
                          const target = `/api/pages/${detail.page.id}?workspaceId=${encodeURIComponent(workspaceId)}`
                          let queued = false
                          // Entries the queue's caps pushed out to make room for this save. Each one
                          // is an edit that did not reach the server, so the notice has to say it
                          // rather than call this save simply queued (#5036).
                          let dropped = 0
                          try {
                            const outcome = await sendOrQueue<unknown>(
                              target,
                              'PATCH',
                              {
                                title,
                                icon: icon || null,
                                ...(blocksOn && !markdownTouched ? {} : { markdown }),
                              },
                              `page:${detail.page.id}`,
                            )
                            queued = outcome.queued
                            if (outcome.queued) dropped = outcome.dropped.length
                          } catch (err) {
                            noteSaveFailure(err)
                            throw err
                          }
                          acknowledgeEdit(seq)
                          setDirty(false)
                          setMarkdownTouched(false)
                          // A saved markdown body rewrites the block tree; the surface follows it.
                          // A queued one is not on the server yet, so the surface keeps what the
                          // person typed instead of re-reading a body that does not have it.
                          if (!queued) setBodyRevision((n) => n + 1)
                          if (!queued) await refresh(workspaceId)
                          setTagVersion((v) => v + 1)
                          let noticeText = tr('pagesWs.saved')
                          let noticeAlert = false
                          if (queued) {
                            if (dropped > 0) {
                              noticeText = tr('pagesWs.savedQueuedDropped', { count: dropped })
                              noticeAlert = true
                            } else {
                              noticeText = tr('pagesWs.savedQueued')
                            }
                          }
                          setNotice({ text: noticeText, alert: noticeAlert })
                        })
                      }
                    >
                      {tr('pagesWs.save')}
                    </button>
                    <PageWidthControl
                      width={detail.page.width ?? 720}
                      locale={uiLocale}
                      saving={busy}
                      onChange={(width) =>
                        void action(async () => {
                          const r = await pagesRequest<{ page: Page }>(
                            `pages/${detail.page.id}`,
                            workspaceId,
                            'PATCH',
                            { width },
                          )
                          setDetail({ ...detail, page: r.page })
                          await refresh(workspaceId)
                        })
                      }
                    />
                    {!detail.legacyNoteId && (
                      <PageLockEntry
                        locked={detail.page.locked}
                        locale={uiLocale}
                        role="button"
                        className={`${classes} inline-flex items-center gap-1.5`}
                        disabled={busy}
                        saving={busy}
                        onChange={(patch) =>
                          void action(async () => {
                            const r = await pagesRequest<{ page: Page }>(
                              `pages/${detail.page.id}`,
                              workspaceId,
                              'PATCH',
                              patch,
                            )
                            setDetail({ ...detail, page: r.page })
                            await refresh(workspaceId)
                          })
                        }
                      />
                    )}
                    <button
                      className={classes}
                      aria-expanded={showHistory}
                      onClick={() => setShowHistory((v) => !v)}
                    >
                      {showHistory ? tr('pagesWs.hideHistory') : tr('pagesWs.history')}
                    </button>
                    <button
                      className={classes}
                      disabled={busy || detail.page.locked}
                      onClick={() => void trashPage()}
                    >
                      {tr('pagesWs.trash')}
                    </button>
                  </div>
                  {showHistory && (
                    <VersionList
                      pageId={detail.page.id}
                      workspaceId={workspaceId}
                      refreshKey={detail.page.updatedAt}
                      restoreBlocked={Boolean(detail.legacyNoteId || detail.page.locked)}
                      hasUnsavedChanges={dirty}
                      onRestoringChange={setRestoringHistory}
                      onRestored={() => reloadAfterRestore(detail.page.id)}
                      t={tr}
                    />
                  )}
                  <div className="mt-6 border-t pt-4">
                    <label htmlFor="page-parent" className="block text-sm font-medium">
                      {tr('pagesWs.moveUnder')}
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <select
                        id="page-parent"
                        className={`${classes} min-w-0 max-w-full flex-1`}
                        value={parentId}
                        onChange={(e) => setParentId(e.target.value)}
                      >
                        <option value="">{tr('pagesWs.root')}</option>
                        {pages
                          .filter((p) => p.id !== detail.page.id)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title || tr('pagesWs.untitled')}
                            </option>
                          ))}
                      </select>
                      <button
                        className={classes}
                        disabled={busy || detail.page.locked}
                        onClick={() =>
                          void action(async () => {
                            const r = await pagesRequest<{ page: Page }>(
                              `pages/${detail.page.id}/move`,
                              workspaceId,
                              'POST',
                              { parentId: parentId || null },
                            )
                            setDetail({ ...detail, page: r.page })
                            await refresh(workspaceId)
                            setNotice(tr('pagesWs.moved'))
                          })
                        }
                      >
                        {tr('pagesWs.movePage')}
                      </button>
                    </div>
                  </div>
                  <div className="mt-6 border-t pt-4" data-testid="backlinks-panel">
                    <h2 className="font-medium">
                      <button
                        className="min-h-11 text-start"
                        aria-expanded={!backlinksHidden}
                        onClick={() => setBacklinksHidden((h) => !h)}
                      >
                        {tr('pagesWs.backlinks', { count: detail.backlinks?.length ?? 0 })}
                      </button>
                    </h2>
                    {backlinksHidden ? null : detail.backlinks?.length ? (
                      <ul>
                        {(detail.backlinks ?? []).map((b, i) => (
                          <li key={i}>
                            <button
                              className="min-h-11 text-start text-sm underline"
                              onClick={async () => {
                                if (await mayLeave()) void openPage(b.sourcePageId)
                              }}
                            >
                              {b.title || tr('pagesWs.untitled')}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm opacity-60">{tr(BACKLINK_EMPTY_KEY)}</p>
                    )}
                  </div>
                  <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
                    {/* Per-page publishing (spec 04 PGS-290…295). The dialog was written and
                        never mounted: /p/[token] served what it published, but nothing in the
                        app could turn publishing on. */}
                    <PublishControl
                      workspaceId={workspaceId}
                      pageId={detail.page.id}
                      t={(key, params) => translator.t(key, params)}
                      onRequestShare={() => setShareOpen(true)}
                      onPublishedChange={(id, published) =>
                        setPublishedIds((previous) => {
                          const next = new Set(previous)
                          if (published) next.add(id)
                          else next.delete(id)
                          return next
                        })
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setShareOpen(true)}
                      className="min-h-11 rounded-xl border border-neutral-300/80 px-4 text-sm text-neutral-800 transition-colors hover:bg-neutral-900/5 dark:border-neutral-600/80 dark:text-neutral-200 dark:hover:bg-white/10"
                    >
                      {tr('pagesWs.share')}
                    </button>
                  </div>
                  <ShareDialog
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    open={shareOpen}
                    onClose={() => setShareOpen(false)}
                    onOpenParent={(id) => {
                      setShareOpen(false)
                      void openPage(id)
                    }}
                  />
                  <ShortcutHelpOverlay
                    open={helpOpen}
                    onClose={() => setHelpOpen(false)}
                    t={(key) => translator.t(key)}
                  />
                  <HistoryPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <PageSurgeryPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    readOnly={readOnly}
                    onDone={() => void reloadAfterRestore(detail.page.id)}
                    getSelection={() => selectionInBody(editorRef.current, markdown)}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <LearningPathPanel
                    workspaceId={workspaceId}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <GraphInsightsPanel
                    workspaceId={workspaceId}
                    onAction={openInsightAction}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <GraphMetricsPanel
                    workspaceId={workspaceId}
                    onOpenPage={(id) => void openPage(id)}
                    requestedReport={insightReport}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <PathFinderPanel
                    workspaceId={workspaceId}
                    from={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <CommonContextPanel
                    workspaceId={workspaceId}
                    from={detail.page.id}
                    pair={insightPair}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <SynthesisPanel
                    workspaceId={workspaceId}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <BackupPlanPanel t={(key, params) => translator.t(key, params)} />
                  <StoragePressurePanel t={(key, params) => translator.t(key, params)} />
                  <WorkspaceHomePanel
                    workspaceId={workspaceId}
                    onOpen={(id) => void openPage(id)}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <HomeCustomizePanel
                    workspaceId={workspaceId}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <DeadEndsPanel
                    workspaceId={workspaceId}
                    onOpen={(id) => void openPage(id)}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <ExternalLinksPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <EmbedTreePanel workspaceId={workspaceId} pageId={detail.page.id} />
                  <HeadingAnchorsPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <HumanIdPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    humanId={
                      typeof detail.page.properties.humanId === 'string'
                        ? detail.page.properties.humanId
                        : null
                    }
                    canEdit={!readOnly}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <AuditLogPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <WorkspaceBackupPanel
                    workspaceId={workspaceId}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <BackupHealthPanel
                    workspaceId={workspaceId}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <A11yPanel
                    markdown={markdown}
                    onJump={(blockId) => {
                      const at = scrollTargetOffset(markdown, { blockId })
                      if (at !== null) editorRef.current?.scrollToOffset(at)
                    }}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <PageIdentityPanel
                    workspaceId={workspaceId}
                    page={detail.page}
                    onSaved={(page) => setDetail({ ...detail, page: { ...detail.page, ...page } })}
                    locale={uiLocale}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <LinkTypesPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <PageAliasesSection
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    canEdit={!readOnly}
                  />
                  <NewPageSettingsPanel
                    workspaceId={workspaceId}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <TemplateGalleryPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    onCreatedPage={(id) => void openPage(id)}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <PageSlugPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <GuestPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <PagePresencePanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    canEdit={!readOnly}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <LiveEditingSwitch
                    workspaceId={workspaceId}
                    canChange={!readOnly}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <PageCollabStatus
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <CollabReviewPanel
                    facts={collabReview}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <AccessRequestPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <ThreadPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <SuggestionPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <DiscussionFooter
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                  />
                  <LinksPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    onOpen={async (id) => {
                      if (await mayLeave()) void openPage(id)
                    }}
                  />
                  <RelatedPanel
                    workspaceId={workspaceId}
                    pageId={detail.page.id}
                    t={(key, params) => translator.t(key, params)}
                    onOpen={(id) => {
                      void (async () => {
                        if (await mayLeave()) void openPage(id)
                      })()
                    }}
                  />
                </>
              )}
            </div>
            {tabsState.splitId && detail && (
              <SplitPane
                key={tabsState.splitId}
                workspaceId={workspaceId}
                pageId={tabsState.splitId}
                onClose={() => setTabsState((s) => closeSplit(s))}
                onMakePrimary={async () => {
                  if (!(await mayLeave())) return
                  const next = swapSplit(tabsState)
                  setTabsState(next)
                  navigatePage(next.activeId)
                }}
              />
            )}
          </div>
        </section>
      </div>
      {confirmDialog}
    </div>
  )
}
