'use client'

/**
 * /inbox/organize — the organize page (spec 17.26 MSC-001 to MSC-005, spec 17.53 RNW-001 and
 * RNW-003, spec 17.57 PWR-001, PWR-002 and PWR-008). One working set of captures, selected with
 * checkboxes, and the tools that act on it: merge with preview and a 30-day undo, split with
 * preview, bulk tag/course/folder changes with undo, tag rename/merge/remove, folder move and
 * dissolve, a pasted list of links, and the stale list with archive and restore. Nothing on this
 * page deletes a capture: merges discard restorably, archive hides, and every bulk change returns
 * its own undo. All reads and writes go through /api/capture/organize/*.
 */
import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, FolderTree, Link2, Merge, RotateCcw, Split, Tags } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import {
  Button,
  Callout,
  EmptyState,
  PageHeader,
  SelectField,
  TextArea,
  TextField,
  useToast,
} from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { tagKey } from '@learning-hub/core/capture/folders-tags'
import {
  TAG_COUNT_REFRESH_MS,
  deletePlan,
  renamePlan,
  typedConfirmation,
} from '@learning-hub/core/capture/tag-settings'
import '../inbox-lane-catalogs'

interface OrganizeItem {
  id: number
  text: string
  sourceTitle: string | null
  sourceUrl: string | null
  tags: string[]
  createdAt: string
  course: string | null
  folder: string | null
  state: 'new' | 'accepted' | 'deferred' | 'discarded'
  archivedAt: string | null
}
interface MergePreview {
  title: string
  body: string
  tags: string[]
  sources: { id: number; label: string }[]
}
interface MergeEntry {
  mergeKey: string
  mergedAt: string
  count: number
  daysLeft: number
  noteId: number | null
}
interface TagCount {
  tag: string
  count: number
}
interface FolderNode {
  name: string
  path: string
  count: number
  total: number
  children: FolderNode[]
}
interface TagWrite {
  id: number
  before: string[]
  after: string[]
}
interface BulkWrite {
  id: number
  before: { tags: string[]; course: string | null }
}
interface StaleItem {
  id: number
  ageDays: number
}
interface LinkSkip {
  line: number
  text: string
  reason: string
}

const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

const parseTags = (raw: string) =>
  raw
    .split(/[،,]/)
    .map((s) => s.trim())
    .filter(Boolean)

export default function InboxOrganizePage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const { toast } = useToast()
  const qc = useQueryClient()

  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [error, setError] = useState<string | null>(null)

  const itemsQuery = useQuery({
    queryKey: ['capture-organize-items'],
    queryFn: () => apiGet<{ items: OrganizeItem[] }>('/api/capture/organize/items'),
  })
  const items = useMemo(
    () => (Array.isArray(itemsQuery.data?.items) ? itemsQuery.data.items : []),
    [itemsQuery.data],
  )

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['capture-organize-items'] })
    void qc.invalidateQueries({ queryKey: ['capture-organize-merges'] })
    void qc.invalidateQueries({ queryKey: ['capture-organize-tags'] })
    void qc.invalidateQueries({ queryKey: ['capture-organize-folders'] })
    void qc.invalidateQueries({ queryKey: ['capture-organize-stale'] })
    void qc.invalidateQueries({ queryKey: ['capture-organize-archived'] })
  }
  // Fixed copy, never e.message: the transport builds that from the response body, which can be
  // a fragment of the server's HTML error page. The load failure above already has its own copy
  // and retry; this is for the writes.
  const fail = () => setError(t('caporg.error'))

  const toggle = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const picked = [...selected]

  // ─── merge (MSC-001): preview first, then write, then 30 days of undo ────────────────────
  const [mergePreview, setMergePreview] = useState<MergePreview | null>(null)
  const previewMerge = useMutation({
    mutationFn: () =>
      apiSend<MergePreview>('/api/capture/organize/merge/preview', 'POST', { ids: picked }),
    onSuccess: (p) => {
      setMergePreview(p)
      setError(null)
    },
    onError: fail,
  })
  const merge = useMutation({
    mutationFn: () => apiSend<{ ok: true }>('/api/capture/organize/merge', 'POST', { ids: picked }),
    onSuccess: () => {
      toast({ title: t('caporg.mergeDone', { n: picked.length }) })
      setMergePreview(null)
      setSelected(new Set())
      refresh()
    },
    onError: fail,
  })
  const mergesQuery = useQuery({
    queryKey: ['capture-organize-merges'],
    queryFn: () => apiGet<{ merges: MergeEntry[] }>('/api/capture/organize/merges'),
  })
  const undoMerge = useMutation({
    mutationFn: (mergeKey: string) => apiSend('/api/capture/organize/merges', 'POST', { mergeKey }),
    onSuccess: () => {
      toast({ title: t('caporg.mergeUndone') })
      refresh()
    },
    onError: fail,
  })

  // ─── split (MSC-002) ──────────────────────────────────────────────────────────────────────
  const [splitId, setSplitId] = useState<number | null>(null)
  const [splitMode, setSplitMode] = useState<'paragraph' | 'heading' | 'marker'>('paragraph')
  const [splitParts, setSplitParts] = useState<{ text: string; preview: string }[] | null>(null)
  const previewSplit = useMutation({
    mutationFn: (id: number) =>
      apiSend<{ parts: { text: string; preview: string }[] }>(
        '/api/capture/organize/split/preview',
        'POST',
        { id, mode: splitMode },
      ),
    onSuccess: (r) => {
      setSplitParts(r.parts)
      setError(null)
    },
    onError: fail,
  })
  const split = useMutation({
    mutationFn: (id: number) =>
      apiSend<{ ok: true; ids: number[] }>('/api/capture/organize/split', 'POST', {
        id,
        mode: splitMode,
      }),
    onSuccess: (r) => {
      toast({ title: t('caporg.splitDone', { n: r.ids.length }) })
      setSplitId(null)
      setSplitParts(null)
      refresh()
    },
    onError: fail,
  })

  // ─── bulk (PWR-002, PWR-008) ────────────────────────────────────────────────────────────────
  const [addTags, setAddTags] = useState('')
  const [removeTags, setRemoveTags] = useState('')
  const [course, setCourse] = useState('')
  const [bulkUndo, setBulkUndo] = useState<BulkWrite[] | null>(null)
  const bulk = useMutation({
    mutationFn: () =>
      apiSend<{ ok: true; changed: number; writes: BulkWrite[] }>(
        '/api/capture/organize/bulk',
        'POST',
        {
          ids: picked,
          addTags: parseTags(addTags),
          removeTags: parseTags(removeTags),
          ...(course.trim() ? { course: course.trim() } : {}),
        },
      ),
    onSuccess: (r) => {
      toast({ title: t('caporg.bulkDone', { n: r.changed }) })
      setBulkUndo(r.writes)
      setSelected(new Set())
      refresh()
    },
    onError: fail,
  })
  const undoBulk = useMutation({
    mutationFn: (writes: BulkWrite[]) =>
      apiSend('/api/capture/organize/bulk/undo', 'POST', { writes }),
    onSuccess: () => {
      toast({ title: t('caporg.changeUndone') })
      setBulkUndo(null)
      refresh()
    },
    onError: fail,
  })
  // A bulk write with nothing in any of the three fields sends an empty change and then reports
  // "0 changed", which reads as a broken button. The folder control below already requires its
  // field; this is the same rule for the three that share one action.
  const bulkHasAChange = Boolean(addTags.trim() || removeTags.trim() || course.trim())

  // ─── folders (MSC-003) ─────────────────────────────────────────────────────────────────────
  const foldersQuery = useQuery({
    queryKey: ['capture-organize-folders'],
    queryFn: () => apiGet<{ root: FolderNode[]; unfiled: number }>('/api/capture/organize/folders'),
  })
  const [folderName, setFolderName] = useState('')
  const [folderFrom, setFolderFrom] = useState('')
  const [folderTo, setFolderTo] = useState('')
  const setFolder = useMutation({
    mutationFn: (folder: string | null) =>
      apiSend('/api/capture/organize/folders', 'PATCH', { ids: picked, folder }),
    onSuccess: () => {
      setSelected(new Set())
      refresh()
    },
    onError: fail,
  })
  const folderAction = useMutation({
    mutationFn: (
      action: { kind: 'move'; from: string; to: string } | { kind: 'dissolve'; folder: string },
    ) =>
      apiSend<{ ok: true; affected: number }>('/api/capture/organize/folders', 'POST', { action }),
    onSuccess: (r) => {
      toast({ title: t('caporg.folderDone', { n: r.affected }) })
      refresh()
    },
    onError: fail,
  })

  // ─── tags (MSC-004) ─────────────────────────────────────────────────────────────────────────
  const tagsQuery = useQuery({
    queryKey: ['capture-organize-tags'],
    queryFn: () => apiGet<{ tags: TagCount[] }>('/api/capture/organize/tags'),
    // CST-003 rule 5: the counts refresh at most once a minute. A change still refreshes them at
    // once, because the mutation invalidates the query.
    staleTime: TAG_COUNT_REFRESH_MS,
  })
  // CST-003 rules 1, 3 and 4: a rename or remove shows how many captures it touches first, and a
  // tag on more than a hundred captures needs its name typed.
  const [pendingTag, setPendingTag] = useState<
    { kind: 'rename'; from: string; to: string } | { kind: 'remove'; tag: string } | null
  >(null)
  const [typedTag, setTypedTag] = useState('')
  const [tagFrom, setTagFrom] = useState('')
  const [tagTo, setTagTo] = useState('')
  const [tagUndo, setTagUndo] = useState<TagWrite[] | null>(null)
  const tagAction = useMutation({
    mutationFn: (
      action: { kind: 'rename'; from: string; to: string } | { kind: 'remove'; tag: string },
    ) =>
      apiSend<{ ok: true; affected: number; writes: TagWrite[] }>(
        '/api/capture/organize/tags',
        'POST',
        {
          action,
        },
      ),
    onSuccess: (r) => {
      toast({ title: t('caporg.tagDone', { n: r.affected }) })
      setTagUndo(r.writes)
      refresh()
    },
    onError: fail,
  })
  const undoTags = useMutation({
    mutationFn: (writes: TagWrite[]) =>
      apiSend('/api/capture/organize/tags/undo', 'POST', {
        writes: writes.map((w) => ({ id: w.id, tags: w.before })),
      }),
    onSuccess: () => {
      toast({ title: t('caporg.changeUndone') })
      setTagUndo(null)
      refresh()
    },
    onError: fail,
  })

  // ─── stale and archive (RNW-001, RNW-003) ───────────────────────────────────────────────────
  const [days, setDays] = useState(14)
  const staleQuery = useQuery({
    queryKey: ['capture-organize-stale', days],
    queryFn: () =>
      apiGet<{ days: number; items: StaleItem[] }>('/api/capture/organize/stale', { days }),
  })
  const archivedQuery = useQuery({
    queryKey: ['capture-organize-archived'],
    queryFn: () => apiGet<{ archived: OrganizeItem[] }>('/api/capture/organize/archive'),
  })
  const archiveStale = useMutation({
    mutationFn: () =>
      apiSend<{ ok: true; archived: number }>('/api/capture/organize/stale', 'POST', { days }),
    onSuccess: (r) => {
      toast({ title: t('caporg.archiveDone', { n: r.archived }) })
      refresh()
    },
    onError: fail,
  })
  const restore = useMutation({
    mutationFn: (ids: number[]) => apiSend('/api/capture/organize/archive', 'POST', { ids }),
    onSuccess: (_data, ids) => {
      toast({ title: t('caporg.restored', { n: ids.length }) })
      refresh()
    },
    onError: fail,
  })
  // Each list below is read twice, once to decide "empty" and once to map. A body that carries the
  // key without a list passes the empty check and throws in the map, so each list is taken once,
  // behind an array check, and the render uses these.
  const archived = Array.isArray(archivedQuery.data?.archived) ? archivedQuery.data.archived : []
  const merges = Array.isArray(mergesQuery.data?.merges) ? mergesQuery.data.merges : []
  const tags = Array.isArray(tagsQuery.data?.tags) ? tagsQuery.data.tags : []
  const stale = Array.isArray(staleQuery.data?.items) ? staleQuery.data.items : []
  const folderRoot = Array.isArray(foldersQuery.data?.root) ? foldersQuery.data.root : []

  const textOf = (id: number) =>
    items.find((c) => c.id === id)?.text ?? archived.find((c) => c.id === id)?.text ?? ''

  // ─── links (PWR-001) ────────────────────────────────────────────────────────────────────────
  const [linksText, setLinksText] = useState('')
  const [linksTags, setLinksTags] = useState('')
  const [linkCheck, setLinkCheck] = useState<{ create: number; skipped: LinkSkip[] } | null>(null)
  const checkLinks = useMutation({
    mutationFn: () =>
      apiSend<{ create: unknown[]; skipped: LinkSkip[] }>('/api/capture/organize/links', 'POST', {
        text: linksText,
        tags: parseTags(linksTags),
        dryRun: true,
      }),
    onSuccess: (r) => {
      setLinkCheck({ create: r.create.length, skipped: r.skipped })
      setError(null)
    },
    onError: fail,
  })
  const addLinks = useMutation({
    mutationFn: () =>
      apiSend<{ created: number[]; skipped: LinkSkip[] }>('/api/capture/organize/links', 'POST', {
        text: linksText,
        tags: parseTags(linksTags),
      }),
    onSuccess: (r) => {
      toast({ title: t('caporg.linksAdded', { n: r.created.length }) })
      setLinksText('')
      setLinkCheck(null)
      refresh()
    },
    onError: fail,
  })

  return (
    <div dir={dir} className="mx-auto max-w-3xl space-y-4 p-4">
      <PageHeader title={t('caporg.title')} subtitle={t('caporg.subtitle')} />

      {error && <Callout tone="danger">{error}</Callout>}

      {itemsQuery.isLoading ? (
        <p role="status" className="text-sm text-tertiary">
          {t('caporg.loading')}
        </p>
      ) : itemsQuery.isError ? (
        <Callout tone="danger">
          <span>{t('caporg.loadError')}</span>{' '}
          <Button variant="ghost" type="button" onClick={() => void itemsQuery.refetch()}>
            {t('caporg.retry')}
          </Button>
        </Callout>
      ) : items.length === 0 ? (
        <EmptyState title={t('caporg.empty')} />
      ) : (
        <>
          {/* Working set */}
          <ul data-testid="organize-list" className="m-0 list-none space-y-2 p-0">
            {items.map((c) => (
              <li key={c.id} className={`flex items-start gap-2 p-3 ${GLASS}`}>
                <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={selected.has(c.id)}
                    onChange={() => toggle(c.id)}
                    aria-label={`#${c.id}`}
                  />
                </label>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm" dir="auto">
                    {c.text}
                  </p>
                  <p className="text-xs text-tertiary">
                    #{c.id} · {c.state}
                    {c.course ? ` · ${c.course}` : ''}
                    {c.folder ? ` · ${c.folder}` : ''}
                    {c.tags?.length ? ` · ${c.tags.map((tg) => `#${tg}`).join(' ')}` : ''}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  aria-label={t('caporg.split')}
                  onClick={() => {
                    setSplitId(splitId === c.id ? null : c.id)
                    setSplitParts(null)
                  }}
                >
                  <Split className="h-4 w-4" aria-hidden />
                </Button>
                {splitId === c.id && (
                  <div className="flex flex-wrap items-center gap-2">
                    <SelectField
                      label={t('caporg.split')}
                      value={splitMode}
                      onChange={(e) => setSplitMode(e.target.value as typeof splitMode)}
                    >
                      <option value="paragraph">{t('caporg.splitModeParagraph')}</option>
                      <option value="heading">{t('caporg.splitModeHeading')}</option>
                      <option value="marker">{t('caporg.splitModeMarker')}</option>
                    </SelectField>
                    <Button variant="ghost" type="button" onClick={() => previewSplit.mutate(c.id)}>
                      {t('caporg.splitPreview')}
                    </Button>
                    {splitParts && splitParts.length > 1 && (
                      <Button type="button" onClick={() => split.mutate(c.id)}>
                        {t('caporg.splitConfirm')} ({splitParts.length})
                      </Button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>

          {/* Selection actions: merge + bulk + folder */}
          <section className={`space-y-3 p-4 ${GLASS}`}>
            <p className="text-sm font-medium">{t('caporg.selected', { n: picked.length })}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={picked.length < 2}
                onClick={() => previewMerge.mutate()}
              >
                <Merge className="h-4 w-4" aria-hidden /> {t('caporg.mergePreview')}
              </Button>
              {picked.length < 2 && (
                <p className="text-xs text-tertiary">{t('caporg.mergePick')}</p>
              )}
              <Button variant="ghost" type="button" onClick={() => setSelected(new Set())}>
                {t('caporg.clearSelection')}
              </Button>
            </div>

            {mergePreview && (
              <div className={`space-y-2 p-3 ${GLASS}`}>
                <p className="text-sm font-medium" dir="auto">
                  {mergePreview.title}
                </p>
                <p className="max-h-40 overflow-auto whitespace-pre-wrap text-xs" dir="auto">
                  {mergePreview.body}
                </p>
                <div className="flex gap-2">
                  <Button type="button" onClick={() => merge.mutate()}>
                    {t('caporg.mergeConfirm')}
                  </Button>
                  <Button variant="ghost" type="button" onClick={() => setMergePreview(null)}>
                    {t('caporg.mergeCancel')}
                  </Button>
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <TextField
                label={t('caporg.bulkAddTags')}
                dir="auto"
                value={addTags}
                onChange={(e) => setAddTags(e.target.value)}
                data-testid="bulk-add-tags"
              />
              <TextField
                label={t('caporg.bulkRemoveTags')}
                dir="auto"
                value={removeTags}
                onChange={(e) => setRemoveTags(e.target.value)}
                data-testid="bulk-remove-tags"
              />
              <TextField
                label={t('caporg.bulkCourse')}
                dir="auto"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                data-testid="bulk-course"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                data-testid="bulk-apply"
                disabled={picked.length === 0 || !bulkHasAChange}
                onClick={() => bulk.mutate()}
              >
                {t('caporg.bulkApply')}
              </Button>
              {bulkUndo && (
                <Button variant="ghost" type="button" onClick={() => undoBulk.mutate(bulkUndo)}>
                  <RotateCcw className="h-4 w-4" aria-hidden /> {t('caporg.undoChange')}
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <TextField
                label={t('caporg.folderName')}
                dir="auto"
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
              />
              <Button
                variant="ghost"
                type="button"
                disabled={picked.length === 0 || !folderName.trim()}
                onClick={() => setFolder.mutate(folderName.trim())}
              >
                {t('caporg.setFolder')}
              </Button>
              <Button
                variant="ghost"
                type="button"
                disabled={picked.length === 0}
                onClick={() => setFolder.mutate(null)}
              >
                {t('caporg.unfile')}
              </Button>
            </div>
          </section>
        </>
      )}

      {/* Recent merges, undo window */}
      <section className={`space-y-2 p-4 ${GLASS}`}>
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Merge className="h-4 w-4" aria-hidden /> {t('caporg.mergesTitle')}
        </h2>
        {merges.length === 0 ? (
          <p className="text-xs text-tertiary">{t('caporg.mergesEmpty')}</p>
        ) : (
          <ul className="m-0 list-none space-y-1 p-0">
            {merges.map((m) => (
              <li key={m.mergeKey} className="flex items-center gap-2 text-sm">
                <span className="flex-1">
                  {t('caporg.mergeCount', { n: m.count })} ·{' '}
                  {t('caporg.mergeDaysLeft', { n: m.daysLeft })}
                </span>
                <Button variant="ghost" type="button" onClick={() => undoMerge.mutate(m.mergeKey)}>
                  <RotateCcw className="h-4 w-4" aria-hidden /> {t('caporg.undo')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Tags */}
      <section className={`space-y-3 p-4 ${GLASS}`}>
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Tags className="h-4 w-4" aria-hidden /> {t('caporg.tagsTitle')}
        </h2>
        {tags.length === 0 ? (
          <p className="text-xs text-tertiary">{t('caporg.tagsEmpty')}</p>
        ) : (
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {tags.map((tg) => (
              <li key={tg.tag} className="text-xs">
                #{tg.tag} · {t('caporg.tagCount', { n: tg.count })}
              </li>
            ))}
          </ul>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label={t('caporg.tagFrom')}
            dir="auto"
            value={tagFrom}
            onChange={(e) => setTagFrom(e.target.value)}
          />
          <TextField
            label={t('caporg.tagTo')}
            dir="auto"
            value={tagTo}
            onChange={(e) => setTagTo(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            type="button"
            disabled={!tagFrom.trim() || !tagTo.trim()}
            onClick={() => {
              setTypedTag('')
              setPendingTag({ kind: 'rename', from: tagFrom.trim(), to: tagTo.trim() })
            }}
          >
            {t('caporg.tagRename')}
          </Button>
          <Button
            variant="ghost"
            type="button"
            disabled={!tagFrom.trim()}
            onClick={() => {
              setTypedTag('')
              setPendingTag({ kind: 'remove', tag: tagFrom.trim() })
            }}
          >
            {t('caporg.tagRemove')}
          </Button>
          {tagUndo && (
            <Button variant="ghost" type="button" onClick={() => undoTags.mutate(tagUndo)}>
              <RotateCcw className="h-4 w-4" aria-hidden /> {t('caporg.undoChange')}
            </Button>
          )}
        </div>
        {pendingTag &&
          (() => {
            const name = pendingTag.kind === 'rename' ? pendingTag.from : pendingTag.tag
            const known = tags.find((entry) => tagKey(entry.tag) === tagKey(name))
            const count = known?.count ?? 0
            const label = known?.tag ?? name
            const plan =
              pendingTag.kind === 'rename'
                ? renamePlan(label, count, pendingTag.to)
                : deletePlan(label, count)
            const typed = typedConfirmation(label, count, typedTag)
            return (
              <div role="group" aria-label={t('caporg.tagConfirmTitle')} className="space-y-2">
                <p className="text-xs">
                  {pendingTag.kind === 'rename'
                    ? t('caporg.tagConfirmRename', { from: label, to: pendingTag.to, n: count })
                    : t('caporg.tagConfirmRemove', {
                        tag: label,
                        n: 'itemsUntagged' in plan ? plan.itemsUntagged : count,
                      })}
                </p>
                {typed.required && (
                  <TextField
                    label={t('caporg.tagTypeToConfirm', { tag: label })}
                    dir="auto"
                    value={typedTag}
                    onChange={(e) => setTypedTag(e.target.value)}
                  />
                )}
                <div className="flex gap-2">
                  <Button
                    type="button"
                    disabled={!typed.accepted}
                    onClick={() => {
                      tagAction.mutate(pendingTag)
                      setPendingTag(null)
                    }}
                  >
                    {t('caporg.tagConfirm')}
                  </Button>
                  <Button variant="ghost" type="button" onClick={() => setPendingTag(null)}>
                    {t('caporg.tagCancel')}
                  </Button>
                </div>
              </div>
            )
          })()}
      </section>

      {/* Folders */}
      <section className={`space-y-3 p-4 ${GLASS}`}>
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <FolderTree className="h-4 w-4" aria-hidden /> {t('caporg.foldersTitle')}
        </h2>
        {foldersQuery.isError && (
          <LocalizedLoadFailure
            error={foldersQuery.error}
            what={t('failure.what.folders')}
            onRetry={() => void foldersQuery.refetch()}
          />
        )}
        {foldersQuery.data && (
          <p className="text-xs text-tertiary">
            {t('caporg.unfiled')}: {foldersQuery.data.unfiled}
            {folderRoot.map((f) => ` · ${f.path} (${f.total})`).join('')}
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label={t('caporg.folderFrom')}
            dir="auto"
            value={folderFrom}
            onChange={(e) => setFolderFrom(e.target.value)}
          />
          <TextField
            label={t('caporg.folderTo')}
            dir="auto"
            value={folderTo}
            onChange={(e) => setFolderTo(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            type="button"
            disabled={!folderFrom.trim() || !folderTo.trim()}
            onClick={() =>
              folderAction.mutate({ kind: 'move', from: folderFrom.trim(), to: folderTo.trim() })
            }
          >
            {t('caporg.moveFolder')}
          </Button>
          <Button
            variant="ghost"
            type="button"
            disabled={!folderFrom.trim()}
            onClick={() => folderAction.mutate({ kind: 'dissolve', folder: folderFrom.trim() })}
          >
            {t('caporg.dissolveFolder')}
          </Button>
        </div>
      </section>

      {/* Links */}
      <section className={`space-y-3 p-4 ${GLASS}`}>
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Link2 className="h-4 w-4" aria-hidden /> {t('caporg.linksTitle')}
        </h2>
        <p className="text-xs text-tertiary">{t('caporg.linksHint')}</p>
        <TextArea
          label={t('caporg.linksTitle')}
          dir="auto"
          rows={4}
          value={linksText}
          onChange={(e) => setLinksText(e.target.value)}
        />
        <TextField
          label={t('caporg.linksTags')}
          dir="auto"
          value={linksTags}
          onChange={(e) => setLinksTags(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            type="button"
            disabled={!linksText.trim()}
            onClick={() => checkLinks.mutate()}
          >
            {t('caporg.linksCheck')}
          </Button>
          {linkCheck && linkCheck.create > 0 && (
            <Button type="button" onClick={() => addLinks.mutate()}>
              {t('caporg.linksAdd', { n: linkCheck.create })}
            </Button>
          )}
        </div>
        {linkCheck && (
          <p className="text-xs text-tertiary">
            {linkCheck.create === 0
              ? t('caporg.linksNone')
              : linkCheck.skipped.length > 0
                ? t('caporg.linksSkipped', { n: linkCheck.skipped.length })
                : ''}
          </p>
        )}
      </section>

      {/* Stale and archive */}
      <section className={`space-y-3 p-4 ${GLASS}`}>
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Archive className="h-4 w-4" aria-hidden /> {t('caporg.staleTitle')}
        </h2>
        <div className="flex flex-wrap items-end gap-2">
          <TextField
            label={t('caporg.staleDays')}
            type="number"
            min={3}
            max={365}
            value={String(days)}
            onChange={(e) => setDays(Number(e.target.value) || 14)}
          />
          {stale.length > 0 && (
            <Button variant="ghost" type="button" onClick={() => archiveStale.mutate()}>
              {t('caporg.archiveAll')} ({stale.length})
            </Button>
          )}
        </div>
        {/* The heading and the days control above draw whatever happens, so a failed read used to
            leave a section titled stale items with an empty body: the reader concludes nothing is
            stale, which is a statement about their data that was never read. */}
        {staleQuery.isError ? (
          <LocalizedLoadFailure
            error={staleQuery.error}
            what={t('failure.what.staleItems')}
            onRetry={() => void staleQuery.refetch()}
          />
        ) : staleQuery.data && stale.length === 0 ? (
          <p className="text-xs text-tertiary">{t('caporg.staleEmpty')}</p>
        ) : null}
        {stale.map((s) => (
          <p key={s.id} className="truncate text-xs" dir="auto">
            #{s.id} · {t('caporg.ageDays', { n: s.ageDays })} · {textOf(s.id)}
          </p>
        ))}
      </section>

      <section className={`space-y-2 p-4 ${GLASS}`}>
        <h2 className="text-sm font-medium">{t('caporg.archivedTitle')}</h2>
        {/* "Nothing archived." is a statement about the person's captures, and it was drawn from
            `archived.length === 0` - which is also what a failed read leaves behind, and what the
            list holds before the read answers at all. A failure now says so and offers a retry, and
            the empty line is drawn only from an answer. */}
        {archivedQuery.isError ? (
          <LocalizedLoadFailure
            error={archivedQuery.error}
            what={t('failure.what.archive')}
            onRetry={() => void archivedQuery.refetch()}
            retryLabel={t('caporg.retryArchived')}
          />
        ) : archivedQuery.data && archived.length === 0 ? (
          <p className="text-xs text-tertiary">{t('caporg.archivedEmpty')}</p>
        ) : (
          <ul className="m-0 list-none space-y-1 p-0">
            {archived.map((c) => (
              <li key={c.id} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate" dir="auto">
                  #{c.id} · {c.text}
                </span>
                <Button variant="ghost" type="button" onClick={() => restore.mutate([c.id])}>
                  {t('caporg.restore')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
