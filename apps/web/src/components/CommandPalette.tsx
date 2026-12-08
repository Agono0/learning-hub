'use client'

/**
 * ⌘K / Ctrl+K command palette (M5): jump to any page, run quick actions, and
 * full-text search across all 17 knowledge surfaces (FTS5 via /api/search,
 * with an honest "no results" state and the engine mode surfaced per group).
 * Recent searches are device-local (capped at 5, clearable) — loaded only
 * after mount so SSR never reads localStorage. Mounted by `OnDemandDialogs`
 * the first time someone asks for it, never on first paint.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { Command } from 'cmdk'
import { GlassPanel } from './ui/glass-panel'
import {
  BellRing,
  Bookmark,
  Box,
  Boxes,
  FileCheck,
  Headphones,
  History,
  LockKeyhole,
  Mic,
  Moon,
  Radar,
  Repeat as ReviewIcon,
  Search as SearchIcon,
  Sparkles,
  Timer,
  X,
  Zap,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { frecencyBonus, topCommands } from '@learning-hub/core/commands/frecency'
import type { UsageMap } from '@learning-hub/core/commands/frecency'
import { effectiveKeymap } from '@learning-hub/core/commands/keymap'
import { navGroupLabel, navItemLabel } from './nav'
import { useVisibleNav } from './nav/use-visible-nav'
import { Highlight } from './notes/Highlight'
import { TagChip } from './TagChip'
import type { TagChip as TagChipModel } from '@learning-hub/core/search/tag-chips'
import { commandBus } from '@/lib/command-bus'
import { OPEN_PALETTE_EVENT, consumePaletteRequest } from '@/lib/on-demand-dialogs'
import { loadUsage, runCommand } from '@/lib/command-usage'
import { buildCommandGroups, parsePaletteQuery } from '@/lib/palette-commands'
import { useOverrides } from '@/lib/use-hotkeys'
import { detectPlatform } from '@/lib/platform'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet } from '@/lib/transport'
import { clearRecentSearches, getRecentSearches, rememberSearch } from '@/lib/recent-searches'
import { cutSearchQuery, searchOutcomeText, truncationNotice } from '@/lib/palette-search'
import { useAnnounce } from '@/ui/LiveAnnouncer'
import { searchKindLabel, type SearchHitKind } from '@/lib/search-kinds'
import { Marked, type SearchMarkRange } from './SearchMarks'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

interface SearchHit {
  kind: SearchHitKind
  id: number
  title: string
  snippet: string
  href: string
  /** QRY-005: the engine's match ranges inside `snippet`; the palette marks these, not the words. */
  snippetRanges?: SearchMarkRange[]
}

export function CommandPalette() {
  const sections = useVisibleNav()
  const router = useRouter()
  // A request that arrived while this chunk was loading still opens the dialog (see
  // src/lib/on-demand-dialogs.ts); the shell mounts this component on the first ⌘K or button press.
  const [open, setOpen] = useState(() => consumePaletteRequest())
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [recents, setRecents] = useState<string[]>([])
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const announce = useAnnounce()
  const announcedRef = useRef('')

  const toggle = useCallback(() => setOpen((o) => !o), [])

  // Registry commands (notes.*): only those with a live handler are listed.
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const overrides = useOverrides()
  const [usage, setUsage] = useState<UsageMap>({})
  const registryVersion = useSyncExternalStore(
    (l) => commandBus.subscribe(l),
    () => commandBus.snapshot(),
    () => 0,
  )
  const parsed = parsePaletteQuery(query)
  const recentCommandIds = useMemo(
    () => topCommands(usage, Date.now(), 3, new Set(commandBus.available().map((d) => d.id))),
    // registryVersion: availability changes as lanes mount.
    [usage, registryVersion],
  )
  const commandGroups = useMemo(
    () =>
      buildCommandGroups(
        commandBus.available(),
        effectiveKeymap(commandBus.all(), overrides),
        parsed.query,
        (def) => t(def.titleKey),
        detectPlatform(),
        (id) => frecencyBonus(usage, id, Date.now()),
      ),
    // registryVersion changes whenever a handler is (un)registered.
    [registryVersion, overrides, parsed.query, t, usage],
  )

  // global shortcut + imperative button trigger
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        toggle()
      }
    }
    const onOpen = () => setOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen)
    }
  }, [toggle])

  // debounce the search query
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setDebounced(query.trim()), 200)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])

  // Recent searches are device-local (localStorage): never read during render —
  // load after mount / each open so SSR and the first pass stay honest ([]).
  useEffect(() => {
    if (open) {
      setRecents(getRecentSearches())
      setUsage(loadUsage())
    }
  }, [open])

  const { data: contributions } = useQuery<{
    paletteActions: Array<{ id: string; label: string; href?: string; hud?: string }>
  }>({
    queryKey: ['plugin-contributions'],
    queryFn: () => apiGet('/api/plugins/contributions'),
    staleTime: 60_000,
  })
  const paletteActions = contributions?.paletteActions

  // Saved filters: the synced saved searches as chips (PGS-041). A dead-tag
  // warning chip rides on a saved filter whose tag was deleted; choosing it
  // still runs the rest of the query on /search.
  const { data: savedData } = useQuery<{
    searches: Array<{ name: string; query: string; tagChips?: TagChipModel[] }>
  }>({
    queryKey: ['saved-searches', 'palette'],
    queryFn: () => apiGet('/api/saved-searches'),
    enabled: open,
    staleTime: 30_000,
  })
  const savedFilters = (savedData?.searches ?? []).filter(
    (s) =>
      debounced.length === 0 ||
      s.name.toLowerCase().includes(debounced.toLowerCase()) ||
      s.query.toLowerCase().includes(debounced.toLowerCase()),
  )

  // The query travels in a URL, so it is cut here, before it leaves the browser: what the server
  // and its access log ever see is at most SEARCH_QUERY_MAX characters.
  const cut = cutSearchQuery(debounced)
  const cutNotice = truncationNotice(cut.truncated)

  const { data, isFetching, isError } = useQuery<{ hits: SearchHit[]; mode: 'fts5' | 'like' }>({
    queryKey: ['search', cut.query],
    queryFn: () => apiGet(`/api/search?q=${encodeURIComponent(cut.query)}`),
    // commands-only mode (leading ">") never hits the server search
    enabled: open && cut.query.length > 0 && !cut.query.startsWith('>'),
  })

  // The count is visible but not audible: say it once per settled query, and say a failure as a
  // failure rather than letting the empty state blame the learner's words.
  useEffect(() => {
    if (!open || cut.query.length === 0 || cut.query.startsWith('>')) return
    if (isFetching) return
    const settledKey = `${cut.query}|${isError ? 'error' : (data?.hits?.length ?? 0)}`
    if (announcedRef.current === settledKey) return
    if (!isError && !data) return
    announcedRef.current = settledKey
    announce(searchOutcomeText(isError ? null : (data?.hits?.length ?? 0)))
  }, [announce, open, cut.query, isFetching, isError, data])

  /*
   * The list is taller than the pane whenever a group has a few rows, and the pane's bottom edge used
   * to slice the last row through the middle of its text. The mask fades the rows into the padding
   * ring instead, so the list resolves. It is applied only while there is more to scroll to: at the
   * end of the list the last row is a row, not a fade. The height is measured rather than assumed,
   * because the content is search results and changes on every keystroke.
   */
  const [listFades, setListFades] = useState(false)
  // A callback ref, not an effect: cmdk portals the list, so the node does not exist until the dialog
  // opens. Setting it up on attach is the only point where the element is guaranteed to be there.
  const listRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return
    const update = () => setListFades(el.scrollHeight - el.scrollTop - el.clientHeight > 2)
    update()
    el.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    const mo = new MutationObserver(update)
    mo.observe(el, { childList: true, subtree: true })
  }, [])
  const listMask = listFades
    ? {
        maskImage: 'linear-gradient(to bottom, #000 calc(100% - 44px), transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to bottom, #000 calc(100% - 44px), transparent 100%)',
      }
    : undefined

  const go = (href: string) => {
    setOpen(false)
    setQuery('')
    setDebounced('')
    router.push(href)
  }

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label={t('palette.label')}
      className="fixed inset-0 z-[60]"
      shouldFilter={false} // server-side search; nav items filtered by cmdk is redundant here
    >
      <div className="fixed inset-0 bg-black/50" onMouseDown={() => setOpen(false)} aria-hidden />
      {/*
       * The palette is the one surface in the app that is always over content - a list, a card, a
       * reader - so it is the one place the material's bend has something to refract. It is a
       * `GlassPanel` with a heavier tint than a card (0.28): the palette carries a text input and a
       * result list, and a clear pane over a busy page would cost the reader contrast. `positioned`
       * drops the wrapper's own `relative`, because the palette is `fixed` already.
       */}
      <GlassPanel
        radius={16}
        tint={0.1}
        frost={1}
        positioned
        className="fixed inset-x-4 top-[12dvh] mx-auto max-w-xl overflow-hidden shadow-2xl"
      >
        {/*
         * The padding ring. The rim band bends whatever sits inside it, and anything with an edge of
         * its own - the search input's bottom border, a selected row's rounded background - gets that
         * edge folded by the displacement, which reads as a drawn line inside the border. iOS and macOS
         * solve it the same way: the material owns a ring of empty space and the content starts inside
         * the refraction. The ring is the band (14) plus two, so nothing edge-like is in the band at
         * all. Anything that must reach the edge of a glass panel cannot use this and has to accept
         * the folded edges.
         */}
        <div className="p-3.5">
          {/*
           * A short block at the top of the pane, so the material has something with an edge in it. Two
           * lines, no more: the point is that the refraction has something to bend and the panel reads as
           * glass rather than as a frosted rectangle, not that the palette becomes a landing page. The
           * menu follows underneath and is what the reader came for.
           */}
          <div className="palette-surface rounded-xl">
            <div className="px-4 pb-1 pt-2">
              <p className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-100">
                {t('palette.headerTitle')}
              </p>
              <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                {t('palette.headerSubtitle')}
              </p>
            </div>
            {/*
             * The focus treatment is not a class here. The app's focus standard in globals.css is
             * unlayered, so it outranks every Tailwind utility: `outline-none` and any `ring-*` on this
             * input paint underneath a 2px accent stroke that is already there, which is why two earlier
             * attempts to change the class changed nothing on screen. `data-glass-field` is the hook the
             * scoped rule in globals.css targets instead.
             */}
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder={t('palette.placeholder')}
              data-glass-field
              className="palette-search w-full rounded-lg bg-transparent px-4 py-3 text-sm outline-none"
            />
            <p className="px-4 pt-2 text-11 text-tertiary">{t('palette.commandsHint')}</p>
            {cutNotice && <p className="px-4 pt-1 text-11 text-tertiary">{cutNotice}</p>}
            <Command.List
              ref={listRef}
              className="max-h-[50dvh] overflow-y-auto p-2"
              style={listMask}
            >
              <Command.Empty className="px-3 py-6 text-center text-sm text-tertiary">
                {isFetching
                  ? t('palette.searching')
                  : isError
                    ? t('palette.searchUnavailable')
                    : debounced
                      ? t('palette.noMatches')
                      : null}
              </Command.Empty>

              {parsed.query === '' && recentCommandIds.length > 0 && (
                <Command.Group
                  heading={
                    <span className="px-2 text-10 uppercase tracking-widest text-faint">
                      {t('palette.recentCommands')}
                    </span>
                  }
                >
                  {recentCommandIds.map((id) => (
                    <Command.Item
                      key={`recent-cmd-${id}`}
                      value={`recent command ${id}`}
                      onSelect={() => {
                        setOpen(false)
                        setQuery('')
                        setDebounced('')
                        void runCommand(id, { source: 'palette' })
                      }}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/10 data-[selected=true]:text-ac-text"
                    >
                      <History className="h-4 w-4 shrink-0 text-faint" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">
                        {t(commandBus.get(id)?.titleKey ?? id)}
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {commandGroups.map((g) => (
                <Command.Group
                  key={`cmd-${g.group}`}
                  heading={
                    <span className="px-2 text-10 uppercase tracking-widest text-faint">
                      {t(g.headingKey)}
                    </span>
                  }
                >
                  {g.rows.map((row) => (
                    <Command.Item
                      key={row.def.id}
                      value={`command ${row.def.id}`}
                      onSelect={() => {
                        setOpen(false)
                        setQuery('')
                        setDebounced('')
                        void runCommand(row.def.id, { source: 'palette' })
                      }}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/10 data-[selected=true]:text-ac-text"
                    >
                      <span className="min-w-0 flex-1 truncate">
                        <Highlight text={row.title} indices={row.indices} />
                      </span>
                      {row.hotkey && (
                        <kbd className="ms-2 shrink-0 rounded border border-neutral-200 px-1.5 py-0.5 font-mono text-10 text-tertiary dark:border-(--hub-border)">
                          {row.hotkey}
                        </kbd>
                      )}
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
              {parsed.commandsOnly && commandGroups.length === 0 && (
                <p className="px-3 py-6 text-center text-sm text-tertiary">
                  {t('palette.noCommands')}
                </p>
              )}

              {debounced && !parsed.commandsOnly && (
                <Command.Group
                  heading={
                    <span className="px-2 text-10 uppercase tracking-widest text-faint">
                      {t('palette.groupSearch')}
                    </span>
                  }
                >
                  <Command.Item
                    value={`search everything ${cut.query}`}
                    onSelect={() => {
                      setRecents(rememberSearch(cut.query))
                      go(`/search?q=${encodeURIComponent(cut.query)}`)
                    }}
                    className="cursor-pointer rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <SearchIcon className="h-4 w-4 shrink-0 text-faint" />
                    {t('palette.searchAllFor', { query: cut.query })}
                  </Command.Item>
                </Command.Group>
              )}

              {!parsed.commandsOnly && (data?.hits?.length ?? 0) > 0 && (
                <Command.Group
                  heading={
                    <span className="px-2 text-10 uppercase tracking-widest text-faint">
                      {data!.mode === 'fts5'
                        ? t('palette.resultsFullText')
                        : t('palette.resultsSubstring')}
                    </span>
                  }
                >
                  {data!.hits.map((hit) => (
                    <Command.Item
                      key={`${hit.kind}-${hit.id}`}
                      value={`${searchKindLabel(hit.kind, t)} ${hit.title} ${hit.snippet}`}
                      onSelect={() => {
                        setRecents(rememberSearch(cut.query))
                        // The opened page answers `?q=`: it marks the words and scrolls to the first.
                        go(
                          `${hit.href}${hit.href.includes('?') ? '&' : '?'}q=${encodeURIComponent(cut.query)}`,
                        )
                      }}
                      className="cursor-pointer rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{hit.title}</span>
                        {hit.snippet && hit.snippet !== hit.title && (
                          <span className="block truncate text-xs text-tertiary">
                            <Marked text={hit.snippet} ranges={hit.snippetRanges} />
                          </span>
                        )}
                      </span>
                      <span className="ms-2 shrink-0 text-10 uppercase text-faint">
                        {searchKindLabel(hit.kind, t)}
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}

              {!parsed.commandsOnly && savedFilters.length > 0 && !debounced.startsWith('>') && (
                <Command.Group
                  heading={
                    <span className="px-2 text-10 uppercase tracking-widest text-faint">
                      {t('search.saved-filters.title')}
                    </span>
                  }
                >
                  {savedFilters.slice(0, 8).map((s) => (
                    <Command.Item
                      key={`saved-${s.name}`}
                      value={`saved filter ${s.name} ${s.query}`}
                      onSelect={() => {
                        setRecents(rememberSearch(s.query))
                        go(`/search?q=${encodeURIComponent(s.query)}`)
                      }}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                    >
                      <Bookmark className="h-4 w-4 shrink-0 text-faint" />
                      <span className="min-w-0 flex-1 truncate" dir="auto">
                        {s.name}
                        <span className="ms-2 text-xs text-tertiary" dir="auto">
                          {s.query}
                        </span>
                      </span>
                      {(s.tagChips ?? [])
                        .filter((c) => c.status === 'dead')
                        .map((c) => (
                          <TagChip
                            key={c.value}
                            chip={c}
                            deadLabel={t('tags.chip.dead', { tag: c.value })}
                          />
                        ))}
                    </Command.Item>
                  ))}
                </Command.Group>
              )}

              {debounced.length === 0 && !parsed.commandsOnly && recents.length > 0 && (
                <Command.Group
                  heading={
                    <span className="px-2 text-10 uppercase tracking-widest text-faint">
                      {t('palette.groupRecent')}
                    </span>
                  }
                >
                  {recents.map((q, i) => (
                    <Command.Item
                      key={`recent-${i}-${q}`}
                      value={`recent search ${q}`}
                      onSelect={() => {
                        setRecents(rememberSearch(q))
                        go(`/search?q=${encodeURIComponent(q)}`)
                      }}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                    >
                      <History className="h-4 w-4 shrink-0 text-faint" />
                      <span className="min-w-0 flex-1 truncate">{q}</span>
                    </Command.Item>
                  ))}
                  <Command.Item
                    value="clear recent searches"
                    onSelect={() => {
                      clearRecentSearches()
                      setRecents([])
                    }}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-tertiary data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <X className="h-3 w-3 shrink-0" /> {t('palette.clearRecents')}
                  </Command.Item>
                </Command.Group>
              )}

              {debounced.length === 0 && !parsed.commandsOnly && (
                <Command.Group
                  heading={
                    <span className="px-2 text-10 uppercase tracking-widest text-faint">
                      {t('palette.groupActions')}
                    </span>
                  }
                >
                  <Command.Item
                    value="action start review session"
                    onSelect={() => go('/review')}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <ReviewIcon className="h-4 w-4 shrink-0 text-faint" /> {t('palette.review')}
                  </Command.Item>
                  <Command.Item
                    value="action start focus session"
                    onSelect={() => go('/focus')}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <Timer className="h-4 w-4 shrink-0 text-faint" /> {t('palette.focus')}
                  </Command.Item>
                  <Command.Item
                    value="action capture a thought quick hud"
                    onSelect={() => {
                      setOpen(false)
                      window.dispatchEvent(new Event('toggle-quick-hud'))
                    }}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <Zap className="h-4 w-4 shrink-0 text-faint" /> {t('palette.capture')}
                  </Command.Item>
                  <Command.Item
                    value="action start commute audio hands free"
                    onSelect={() => go('/audio-commute')}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <Headphones className="h-4 w-4 shrink-0 text-faint" />{' '}
                    {t('palette.commuteAudio')}
                  </Command.Item>
                  <Command.Item
                    value="action start sleep targeted memory reactivation tmr"
                    onSelect={() => go('/sleep-tmr')}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <Moon className="h-4 w-4 shrink-0 text-faint" /> {t('palette.sleepTmr')}
                  </Command.Item>
                  <Command.Item
                    value="action enter 3d memory palace loci"
                    onSelect={() => go('/palace-3d')}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <Box className="h-4 w-4 shrink-0 text-faint" /> {t('palette.memoryPalace3d')}
                  </Command.Item>
                  <Command.Item
                    value="action view knowledge constellation galaxy"
                    onSelect={() => go('/constellation')}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 text-faint" />{' '}
                    {t('palette.constellation')}
                  </Command.Item>
                  <Command.Item
                    value="action start socratic voice tutor oral exam"
                    onSelect={() => go('/voice-tutor')}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <Mic className="h-4 w-4 shrink-0 text-faint" /> {t('palette.voiceTutor')}
                  </Command.Item>
                  <Command.Item
                    value="action take timed mock exam simulator"
                    onSelect={() => go('/exam-sim')}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <FileCheck className="h-4 w-4 shrink-0 text-faint" /> {t('palette.mockExam')}
                  </Command.Item>
                  <Command.Item
                    value="action open weakness radar v2 confusion pairs"
                    onSelect={() => go('/weakness')}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <Radar className="h-4 w-4 shrink-0 text-faint" /> {t('palette.weaknessRadar')}
                  </Command.Item>
                  <Command.Item
                    value="action open notification center inbox alerts"
                    onSelect={() => go('/notifications')}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <BellRing className="h-4 w-4 shrink-0 text-faint" />{' '}
                    {t('palette.notificationCenter')}
                  </Command.Item>
                  <Command.Item
                    value="action open permission center access"
                    onSelect={() => go('/permissions')}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <LockKeyhole className="h-4 w-4 shrink-0 text-faint" />{' '}
                    {t('palette.permissionCenter')}
                  </Command.Item>
                  <Command.Item
                    value="action browse all decks library"
                    onSelect={() => go('/decks')}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                  >
                    <Boxes className="h-4 w-4 shrink-0 text-faint" /> {t('palette.decks')}
                  </Command.Item>
                  {(paletteActions ?? []).map((a) => (
                    <Command.Item
                      key={a.id}
                      value={`action plugin ${a.label}`}
                      onSelect={() => {
                        if (a.href) go(a.href)
                        else if (a.hud) {
                          setOpen(false)
                          window.dispatchEvent(new Event('toggle-quick-hud'))
                        }
                      }}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                    >
                      <Zap className="h-4 w-4 shrink-0 text-faint" /> {a.label}
                    </Command.Item>
                  ))}
                </Command.Group>
              )}

              {!parsed.commandsOnly &&
                sections.map((section) => {
                  // The nav list is data, not copy: `group` and `label` in it are stable ids, and the
                  // words come from the catalog through the same two helpers every other nav surface
                  // reads (sidebar, tablet rail, phone bar). The cmdk filter string carries the
                  // reader's words as well, so typing an Arabic page name finds it.
                  const groupLabel = navGroupLabel(section.group, t)
                  return (
                    <Command.Group
                      key={section.group}
                      heading={
                        <span className="px-2 text-10 uppercase tracking-widest text-faint">
                          {groupLabel}
                        </span>
                      }
                    >
                      {section.items.map((item) => {
                        const Icon = item.icon
                        const itemLabel = navItemLabel(item, t)
                        return (
                          <Command.Item
                            key={item.href}
                            value={`${itemLabel} ${groupLabel}`}
                            onSelect={() => go(item.href)}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-indigo-600/8 data-[selected=true]:text-neutral-900 dark:data-[selected=true]:bg-indigo-600/10 dark:data-[selected=true]:text-indigo-300"
                          >
                            <Icon className="h-4 w-4 shrink-0 text-faint" />
                            {itemLabel}
                          </Command.Item>
                        )
                      })}
                    </Command.Group>
                  )
                })}
            </Command.List>
          </div>
        </div>
      </GlassPanel>
    </Command.Dialog>
  )
}
