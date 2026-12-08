'use client'

/**
 * Quick switcher (Ctrl/Cmd+O by default, remappable): jump to any page, daily
 * note or legacy note by fuzzy title, alias or path. Separate from the Cmd+K
 * palette, which is for commands and search.
 *
 *   Enter           open the highlighted row
 *   Ctrl/Cmd+Enter  open in a new tab
 *   Shift+Enter     create a note titled with the query
 *   Escape          close
 *
 * Recents (last 20 opened ids) are device-local. Items load lazily on first
 * open and refresh each time the dialog opens (stale-while-revalidate).
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Command } from 'cmdk'
import { useQuery } from '@tanstack/react-query'
import { FilePlus2, FileText, CalendarDays, StickyNote } from 'lucide-react'
import {
  parseRecents,
  parseSwitcherQuery,
  pruneRecents,
  pushRecent,
  rankSwitcher,
  type SwitcherItem,
  type SwitcherResultRow,
} from '@learning-hub/core/commands/switcher'
import { apiGet } from '@/lib/transport'
import { readDeviceStorage } from '@/lib/device-storage'
import { pagesRequest } from '@/lib/pages-api'
import { pageLink } from '@/lib/page-navigation'
import { useStoredSetting } from '@/lib/settings-store'
import { OPEN_SWITCHER_EVENT, consumeSwitcherRequest } from '@/lib/on-demand-dialogs'
import {
  hrefForItem,
  mergeItems,
  notesToItems,
  pagesToItems,
  type NoteRowLike,
  type PageRowLike,
} from '@/lib/switcher-sources'
import { Highlight } from './Highlight'
import { useAppTranslator } from '@/lib/use-app-translator'
import './notes-lane-catalogs'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'

const RECENTS_KEY = 'lh:switcher-recents'
const WORKSPACE_KEY = 'pages-active-workspace'

const ICON = { page: FileText, daily: CalendarDays, note: StickyNote } as const

/** Resolve the workspace the /p page last used, else the first one. */
async function activeWorkspaceId(): Promise<string | null> {
  const stored = typeof window === 'undefined' ? null : readDeviceStorage(WORKSPACE_KEY)
  if (stored) return stored
  const r = await pagesRequest<{ workspaces: Array<{ id: string }> }>('workspaces')
  return r.workspaces[0]?.id ?? null
}

async function loadItems(): Promise<SwitcherItem[]> {
  // Neither read may be swallowed here. A rejected read used to arrive as an empty list, and the
  // dialog then said there was nothing to find; now the rejection reaches the dialog, which can
  // name the failure and offer a retry.
  const [pages, notes] = await Promise.all([
    activeWorkspaceId().then((ws) =>
      ws ? pagesRequest<{ pages: PageRowLike[] }>('pages', ws).then((r) => r.pages) : [],
    ),
    apiGet<{ notes: NoteRowLike[] }>('/api/notes').then((r) => r.notes),
  ])
  return mergeItems(pagesToItems(pages), notesToItems(notes))
}

export function QuickSwitcher() {
  const router = useRouter()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [open, setOpen] = useState(() => consumeSwitcherRequest())
  const [query, setQuery] = useState('')
  const [recents, setRecents] = useState<string[]>([])
  const [creating, setCreating] = useState(false)

  const close = useCallback(() => {
    setOpen(false)
    setQuery('')
  }, [])

  // Open via the window event (buttons, hotkey hook, palette command). The command itself is
  // registered by the always-mounted notes command host, so it stays listed in the palette before
  // this dialog has ever been loaded.
  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener(OPEN_SWITCHER_EVENT, onOpen)
    return () => {
      window.removeEventListener(OPEN_SWITCHER_EVENT, onOpen)
    }
  }, [])

  useEffect(() => {
    if (open) setRecents(parseRecents(readDeviceStorage(RECENTS_KEY)))
  }, [open])

  const {
    data: items,
    isFetching,
    error: itemsError,
    refetch: refetchItems,
  } = useQuery({
    queryKey: ['switcher-items'],
    queryFn: loadItems,
    enabled: open,
    staleTime: 15_000,
  })

  const rows = useMemo<SwitcherResultRow[]>(() => {
    const list = items ?? []
    const live = pruneRecents(recents, new Set(list.map((i) => i.id)))
    return rankSwitcher(list, query, { recents: live })
  }, [items, recents, query])

  const remember = (id: string) => {
    const next = pushRecent(recents, id)
    setRecents(next)
    try {
      window.localStorage.setItem(RECENTS_KEY, JSON.stringify(next))
    } catch {
      // recents are a convenience; storage failure is fine
    }
  }

  const openItem = (item: SwitcherItem, newTab: boolean) => {
    remember(item.id)
    const href = hrefForItem(item)
    close()
    if (newTab) window.open(href, '_blank', 'noopener')
    else router.push(href)
  }

  const createNote = async (title: string) => {
    if (creating) return
    setCreating(true)
    try {
      const ws = await activeWorkspaceId()
      if (!ws) return
      const r = await pagesRequest<{ page: { id: string } }>('pages', ws, 'POST', { title })
      remember(`page:${r.page.id}`)
      close()
      router.push(pageLink(r.page.id))
    } finally {
      setCreating(false)
    }
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter') return
    const title = parseSwitcherQuery(query).query
    if (e.shiftKey && title) {
      e.preventDefault()
      void createNote(title)
    } else if (e.metaKey || e.ctrlKey) {
      const selected = document.querySelector<HTMLElement>('[cmdk-item][data-selected="true"]')
      const id = selected?.getAttribute('data-item-id')
      const item = items?.find((i) => i.id === id)
      if (item) {
        e.preventDefault()
        openItem(item, true)
      }
    }
  }

  const showRecentHeading = query.trim() === '' && rows.some((r) => r.type === 'item' && r.recent)

  return (
    <Command.Dialog
      open={open}
      onOpenChange={(o) => (o ? setOpen(true) : close())}
      label={t('switcher.title')}
      className="fixed inset-0 z-[60]"
      shouldFilter={false}
      onKeyDown={onKeyDown}
    >
      <div className="fixed inset-0 bg-black/50" onMouseDown={close} aria-hidden />
      <div className="fixed inset-x-4 top-[12dvh] mx-auto max-w-xl overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl dark:border-(--hub-border) dark:bg-(--hub-panel)">
        <Command.Input
          autoFocus
          value={query}
          onValueChange={setQuery}
          placeholder={t('switcher.placeholder')}
          aria-label={t('switcher.title')}
          className="w-full border-b border-neutral-200 bg-transparent px-4 py-3 text-sm outline-none dark:border-(--hub-border) focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
        />
        <Command.List className="max-h-[50dvh] overflow-y-auto p-2">
          <Command.Empty className="px-3 py-6 text-center text-sm text-tertiary">
            {itemsError ? (
              <LocalizedLoadFailure
                error={itemsError}
                what={t('switcher.title')}
                onRetry={() => void refetchItems()}
              />
            ) : isFetching ? (
              t('switcher.loading')
            ) : (
              t('switcher.empty')
            )}
          </Command.Empty>
          <Command.Group
            heading={
              <span className="px-2 text-10 uppercase tracking-widest text-faint">
                {showRecentHeading ? t('switcher.recent') : t('switcher.results')}
              </span>
            }
          >
            {rows.map((row) => {
              if (row.type === 'create')
                return (
                  <Command.Item
                    key="create"
                    value={`create ${row.title}`}
                    onSelect={() => void createNote(row.title)}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/10 data-[selected=true]:text-ac-text"
                  >
                    <FilePlus2 className="h-4 w-4 shrink-0 text-faint" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">
                      {t('switcher.create', { title: row.title })}
                    </span>
                    <kbd className="shrink-0 text-10 text-faint">⇧↵</kbd>
                  </Command.Item>
                )
              const Icon = ICON[row.item.kind]
              const title = row.item.title || t('switcher.untitled')
              return (
                <Command.Item
                  key={row.item.id}
                  value={row.item.id}
                  data-item-id={row.item.id}
                  onSelect={() => openItem(row.item, false)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/10 data-[selected=true]:text-ac-text"
                >
                  <Icon className="h-4 w-4 shrink-0 text-faint" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">
                      {row.field === 'title' ? (
                        <Highlight text={title} indices={row.indices} />
                      ) : (
                        title
                      )}
                    </span>
                    {row.field === 'alias' && row.alias && (
                      <span className="block truncate text-xs text-tertiary">
                        {t('switcher.alias', { alias: row.alias })}
                      </span>
                    )}
                    {row.item.path && row.item.path.length > 0 && row.field !== 'alias' && (
                      <span className="block truncate text-xs text-tertiary">
                        {row.field === 'path' ? (
                          <Highlight text={row.item.path.join(' / ')} indices={row.indices} />
                        ) : (
                          row.item.path.join(' / ')
                        )}
                      </span>
                    )}
                  </span>
                  <span className="ms-2 shrink-0 text-10 uppercase text-faint">
                    {t(`switcher.kind.${row.item.kind}`)}
                  </span>
                </Command.Item>
              )
            })}
          </Command.Group>
        </Command.List>
        <div
          className="flex flex-wrap gap-x-4 gap-y-1 border-t border-neutral-200 px-4 py-2 text-11 text-tertiary dark:border-(--hub-border)"
          aria-hidden
        >
          <span>↵ {t('switcher.hint.open')}</span>
          <span>⌘↵ {t('switcher.hint.split')}</span>
          <span>⇧↵ {t('switcher.hint.create')}</span>
          <span>Esc {t('switcher.hint.dismiss')}</span>
          <span className="basis-full">{t('switcher.filterHint')}</span>
        </div>
      </div>
    </Command.Dialog>
  )
}

export default QuickSwitcher
