'use client'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Translator } from '@learning-hub/core/i18n/index'
import {
  SLASH_ITEMS,
  applyLinkTarget,
  applySlashItem,
  detectSlashTrigger,
  detectWikilinkTrigger,
  filterSlashItems,
  isLinkableTitle,
  moveMenuIndex,
  rankPageTitles,
  splitWikilinkQuery,
  type SlashItem,
} from '@learning-hub/core/blocks/slash'
import { filterAnchors } from '@learning-hub/core/pages/anchors'
import { normalizePageTarget } from '@learning-hub/core/pages/normalize'
import type { PageAnchors } from '@learning-hub/core/pages/index'
import { fetchPageAnchors, searchPages } from '@/lib/pages-api'
import type { TriggerEvent, TriggerHandlers, TriggerKind } from '../contract'
import { EditorMenuPopup, type MenuRow } from './EditorMenuPopup'
import '../../pages-lane-catalogs'

/** Row id of the create-a-missing-page row; never a page id. */
const CREATE_ROW_ID = '__create_page__'

const ICONS: Record<string, string> = {
  text: 'T',
  h1: 'H1',
  h2: 'H2',
  h3: 'H3',
  bullet: '•',
  numbered: '1.',
  todo: '☐',
  toggle: '▸',
  quote: '❝',
  callout: '!',
  code: '</>',
  divider: '---',
  equation: '∑',
  image: '▣',
}

interface PageHit {
  id: string
  title: string
  kind: string
}

/** What a `[[` row writes: a page, a heading or a block. */
type LinkRow =
  | { id: string; label: string; hint?: string; target: { title: string } }
  | { id: string; label: string; hint?: string; target: { title: string; heading: string } }
  | { id: string; label: string; hint?: string; target: { title: string; blockId: string } }

/**
 * The slash menu and the `[[` page autocomplete as editor trigger handlers.
 * Spread `handlers` onto the live preview editor and render `menu` next to
 * it. After `[[` it completes page titles; after `Title#` it lists that page's
 * headings, after `Title#^` its blocks (the id is written upper case), and
 * `[[#` works on `currentPageId`. A title that matches several pages, or none,
 * completes nothing further. A `|` closes the menu (aliases are typed by hand).
 */
export function useEditorMenus({
  workspaceId,
  translator,
  readOnly = false,
  currentPageId,
}: {
  workspaceId: string
  /** The page being edited; `[[#` and `[[#^` complete against it. */
  currentPageId?: string
  translator: Translator
  readOnly?: boolean
}): { handlers: TriggerHandlers; menu: ReactNode; activeDescendant: string | null } {
  const { t } = translator
  const [event, setEvent] = useState<TriggerEvent | null>(null)
  const kind = event?.kind
  const query = event?.query
  const [index, setIndex] = useState(0)
  const [hits, setHits] = useState<PageHit[] | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const eventRef = useRef<TriggerEvent | null>(null)
  const itemsRef = useRef<SlashItem[]>([])
  const hitsRef = useRef<PageHit[]>([])
  const indexRef = useRef(0)
  eventRef.current = event
  indexRef.current = index

  const slashItems = useMemo(
    () =>
      event?.kind === 'slash'
        ? filterSlashItems(event.query, SLASH_ITEMS, (i) => t(`editor.slash.item.${i.id}`))
        : [],
    [event, t],
  )
  itemsRef.current = slashItems

  const parts = useMemo(
    () => (event?.kind === 'wikilink' ? splitWikilinkQuery(event.query) : null),
    [event],
  )
  // Title text sent to the page search: the whole query, or the part before `#`.
  const titleQuery = parts ? parts.title : ''
  const stage = parts?.stage ?? 'title'

  const ranked = useMemo(
    () =>
      event?.kind === 'wikilink' && hits && stage === 'title'
        ? rankPageTitles(event.query, hits)
        : [],
    [event, hits, stage],
  )

  /**
   * The row that offers to write a link to a page that does not exist yet. It is
   * only offered for a title the link form can hold and only when no page already
   * matches it, so it never competes with a real hit.
   */
  const createRow = useMemo((): PageHit | null => {
    if (event?.kind !== 'wikilink' || stage !== 'title' || !hits) return null
    const typed = event.query.trim()
    if (!typed || !isLinkableTitle(typed)) return null
    const key = normalizePageTarget(typed)
    if (ranked.some((h) => normalizePageTarget(h.title) === key)) return null
    return { id: CREATE_ROW_ID, title: typed, kind: 'doc' }
  }, [event, hits, ranked, stage])
  const titleHits = useMemo(
    () => (createRow ? [...ranked, createRow] : ranked),
    [ranked, createRow],
  )

  // The page a fragment points into: the current page, or the one page whose
  // title equals the typed title the way the link reader compares them.
  const target = useMemo((): {
    id: string | null
    why: 'none' | 'ambiguous' | 'loading' | null
  } => {
    if (!parts || parts.stage === 'title') return { id: null, why: null }
    const typed = parts.title.trim()
    if (typed === '') return { id: currentPageId ?? null, why: currentPageId ? null : 'none' }
    if (!hits) return { id: null, why: 'loading' }
    const key = normalizePageTarget(typed)
    const same = hits.filter((h) => normalizePageTarget(h.title) === key)
    if (same.length === 1) return { id: same[0].id, why: null }
    return { id: null, why: same.length === 0 ? 'none' : 'ambiguous' }
  }, [parts, hits, currentPageId])
  const targetId = target.id

  const [anchors, setAnchors] = useState<{ pageId: string; data: PageAnchors | null } | null>(null)
  const anchorCache = useRef(new Map<string, PageAnchors>())
  useEffect(() => {
    if (!targetId || kind !== 'wikilink') return
    const cached = anchorCache.current.get(targetId)
    if (cached) {
      setAnchors({ pageId: targetId, data: cached })
      return
    }
    let live = true
    setAnchors({ pageId: targetId, data: null })
    fetchPageAnchors(workspaceId, targetId)
      .then((d) => {
        anchorCache.current.set(targetId, d)
        if (live) setAnchors({ pageId: targetId, data: d })
      })
      .catch(() => {
        if (live) setAnchors({ pageId: targetId, data: { headings: [], blocks: [] } })
      })
    return () => {
      live = false
    }
  }, [targetId, workspaceId, kind])
  // A new trigger session drops the cache so edits made meanwhile show up.
  useEffect(() => {
    if (kind === undefined) anchorCache.current.clear()
  }, [kind])

  const linkRows = useMemo((): LinkRow[] => {
    if (!parts || parts.stage === 'title' || !targetId) return []
    const data = anchors && anchors.pageId === targetId ? anchors.data : null
    if (!data) return []
    const title = parts.title.trim()
    if (parts.stage === 'heading') {
      return filterAnchors(data.headings, parts.needle).map((h) => ({
        id: h.id,
        label: h.text,
        hint: `H${h.level}`,
        target: { title, heading: h.text },
      }))
    }
    return filterAnchors(data.blocks, parts.needle).map((b) => ({
      id: b.id,
      label: b.preview || b.type,
      hint: b.type,
      target: { title, blockId: b.id },
    }))
  }, [parts, targetId, anchors])
  const linkRowsRef = useRef<LinkRow[]>([])
  linkRowsRef.current = linkRows
  hitsRef.current = titleHits

  // A new query or a new trigger starts at the first row and clears any notice.
  useEffect(() => {
    setIndex(0)
    setNotice(null)
  }, [kind, query])

  // Page title search for `[[`, debounced, and a late answer never replaces a newer one.
  useEffect(() => {
    if (kind !== 'wikilink' || !workspaceId || (stage !== 'title' && titleQuery.trim() === '')) {
      setHits(null)
      return
    }
    let live = true
    setHits(null)
    const timer = setTimeout(() => {
      searchPages(workspaceId, titleQuery)
        .then((r) => {
          if (live) setHits(r.pages.map((p) => ({ id: p.id, title: p.title, kind: p.kind })))
        })
        .catch(() => {
          if (live) setHits([])
        })
    }, 150)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [kind, titleQuery, stage, workspaceId])

  const choose = useCallback(
    (i: number) => {
      const e = eventRef.current
      if (!e) return false
      if (e.kind === 'slash') {
        const item = itemsRef.current[i]
        if (!item) return false
        const trigger = detectSlashTrigger(e.text, e.caret)
        if (!trigger) return false
        const edit = applySlashItem(e.text, trigger, item)
        // Write only the changed span so the editor keeps its caret and undo
        // history. The caret lands after the inserted Markdown.
        const tailLength = e.text.length - trigger.end
        e.replaceRange(
          trigger.start,
          trigger.end,
          edit.text.slice(trigger.start, edit.text.length - tailLength),
        )
        return true
      }
      const trigger = detectWikilinkTrigger(e.text, e.caret)
      if (!trigger) return false
      const row = linkRowsRef.current[i]
      const hit = hitsRef.current[i]
      const picked = row ? row.target : hit ? { title: hit.title } : null
      if (!picked) return false
      const edit = applyLinkTarget(e.text, trigger, picked)
      if (!edit) {
        setNotice(translator.t('editor.autocomplete.unlinkable'))
        return true
      }
      // Write only the changed span so the editor keeps its undo history.
      const tailLength = e.text.length - trigger.closeEnd
      e.replaceRange(
        trigger.start,
        trigger.closeEnd,
        edit.text.slice(trigger.start, edit.text.length - tailLength),
      )
      return true
    },
    [translator],
  )

  const handlers: TriggerHandlers = useMemo(
    () => ({
      onTrigger: (e) => {
        if (readOnly) return
        setEvent(e)
      },
      onTriggerEnd: () => setEvent(null),
      onTriggerKey: (k: TriggerKind, key: string) => {
        const e = eventRef.current
        if (!e || e.kind !== k) return false
        if (key === 'Escape') {
          e.dismiss()
          return true
        }
        const count =
          k === 'slash'
            ? itemsRef.current.length
            : stage === 'title'
              ? hitsRef.current.length
              : linkRowsRef.current.length
        if (count === 0) return false
        if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'Tab') {
          setIndex((i) => moveMenuIndex(i, count, key))
          return true
        }
        if (key === 'Enter') return choose(indexRef.current)
        return false
      },
    }),
    [choose, readOnly, stage],
  )

  let menu: ReactNode = null
  let activeDescendant: string | null = null
  if (event?.kind === 'slash') {
    const rows: MenuRow[] = slashItems.map((i) => ({
      id: i.id,
      label: t(`editor.slash.item.${i.id}`),
      icon: ICONS[i.id],
    }))
    activeDescendant = rows.length ? `editor-slash-list-${index}` : null
    menu = (
      <EditorMenuPopup
        listId="editor-slash-list"
        title={t('editor.slash.title')}
        rows={rows}
        activeIndex={index}
        anchor={event.anchor}
        dir={event.dir}
        status={rows.length === 0 ? t('editor.slash.empty') : undefined}
        onPick={(i) => choose(i)}
        onHover={setIndex}
      />
    )
  } else if (event?.kind === 'wikilink') {
    const rows: MenuRow[] =
      stage === 'title'
        ? titleHits.map((p) => ({
            id: p.id,
            label:
              p.id === CREATE_ROW_ID
                ? t('editor.autocomplete.create', { title: p.title })
                : p.title.trim() || t('editor.autocomplete.untitled'),
            hint: p.id === CREATE_ROW_ID ? undefined : isLinkableTitle(p.title) ? undefined : '⚠',
          }))
        : linkRows.map((r) => ({ id: r.id, label: r.label, hint: r.hint }))
    activeDescendant = rows.length ? `editor-link-list-${index}` : null
    const anchorsLoading =
      stage !== 'title' && !!targetId && (!anchors || anchors.pageId !== targetId || !anchors.data)
    let empty = t('editor.autocomplete.empty')
    if (stage === 'heading') empty = t('editor.autocomplete.noHeading')
    if (stage === 'block') empty = t('editor.autocomplete.noBlock')
    if (target.why === 'ambiguous') empty = t('editor.autocomplete.ambiguous')
    if (target.why === 'none') empty = t('editor.autocomplete.empty')
    const status =
      notice ??
      (target.why === 'loading' || anchorsLoading || (stage === 'title' && hits === null)
        ? t('editor.autocomplete.loading')
        : rows.length === 0
          ? empty
          : undefined)
    menu = (
      <EditorMenuPopup
        listId="editor-link-list"
        title={t('editor.autocomplete.title')}
        rows={rows}
        activeIndex={index}
        anchor={event.anchor}
        dir={event.dir}
        status={status}
        onPick={(i) => choose(i)}
        onHover={setIndex}
      />
    )
  }

  return { handlers, menu, activeDescendant }
}
