'use client'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Translator } from '@learning-hub/core/i18n/index'
import {
  SLASH_ITEMS,
  applyWikilink,
  applySlashItem,
  detectSlashTrigger,
  detectWikilinkTrigger,
  filterSlashItems,
  isLinkableTitle,
  moveMenuIndex,
  rankPageTitles,
  type SlashItem,
} from '@learning-hub/core/blocks/slash'
import { searchPages } from '@/lib/pages-api'
import type { TriggerEvent, TriggerHandlers, TriggerKind } from '../contract'
import { EditorMenuPopup, type MenuRow } from './EditorMenuPopup'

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

/**
 * The slash menu and the `[[` page autocomplete as editor trigger handlers.
 * Spread `handlers` onto the live preview editor and render `menu` next to
 * it. Page links are title only (`[[Title]]`); a query that holds `#`, `^` or
 * `|` closes the autocomplete, because the editor and these helpers agree on
 * those characters only for the title form.
 */
export function useEditorMenus({
  workspaceId,
  translator,
  readOnly = false,
}: {
  workspaceId: string
  translator: Translator
  readOnly?: boolean
}): { handlers: TriggerHandlers; menu: ReactNode; activeDescendant: string | null } {
  const { t } = translator
  const [event, setEvent] = useState<TriggerEvent | null>(null)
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

  const ranked = useMemo(
    () => (event?.kind === 'wikilink' && hits ? rankPageTitles(event.query, hits) : []),
    [event, hits],
  )
  hitsRef.current = ranked

  // A new query or a new trigger starts at the first row and clears any notice.
  const kind = event?.kind
  const query = event?.query
  useEffect(() => {
    setIndex(0)
    setNotice(null)
  }, [kind, query])

  // Page title search for `[[`, debounced, and a late answer never replaces a newer one.
  useEffect(() => {
    if (kind !== 'wikilink' || !workspaceId) {
      setHits(null)
      return
    }
    let live = true
    setHits(null)
    const timer = setTimeout(() => {
      searchPages(workspaceId, query ?? '')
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
  }, [kind, query, workspaceId])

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
      const hit = hitsRef.current[i]
      if (!hit) return false
      const trigger = detectWikilinkTrigger(e.text, e.caret)
      if (!trigger) return false
      const edit = applyWikilink(e.text, trigger, hit.title)
      if (!edit) {
        setNotice(translator.t('editor.autocomplete.unlinkable'))
        return true
      }
      e.replaceRange(trigger.start, trigger.closeEnd, `[[${hit.title.trim()}]]`)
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
        const count = k === 'slash' ? itemsRef.current.length : hitsRef.current.length
        if (count === 0) return false
        if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'Tab') {
          setIndex((i) => moveMenuIndex(i, count, key))
          return true
        }
        if (key === 'Enter') return choose(indexRef.current)
        return false
      },
    }),
    [choose, readOnly],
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
    const rows: MenuRow[] = ranked.map((p) => ({
      id: p.id,
      label: p.title.trim() || t('editor.autocomplete.untitled'),
      hint: isLinkableTitle(p.title) ? undefined : '⚠',
    }))
    activeDescendant = rows.length ? `editor-link-list-${index}` : null
    const status =
      notice ??
      (hits === null
        ? t('editor.autocomplete.loading')
        : rows.length === 0
          ? t('editor.autocomplete.empty')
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
