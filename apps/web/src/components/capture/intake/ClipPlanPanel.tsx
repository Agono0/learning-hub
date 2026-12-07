'use client'

/**
 * The clip tab on `/ingest` (spec 17.01, CLP-001 and CLP-002).
 *
 * Paste what you would have clipped, and the panel answers the two questions a clipper has to answer
 * before it saves: how much of it you keep, and where it goes.
 *
 * The mode is a contract, not a label: `modeContract` says what that mode keeps and drops, and the
 * preview shows the first twenty lines of the result, so "simplified" is something a person can see
 * before saving rather than discover after. Selection mode is disabled with its reason when there is
 * no selection to keep.
 *
 * The destination is remembered the way the clipper remembers it: the choice for this site wins over
 * the last one used, and a remembered destination that no longer exists is dropped with one line
 * instead of selecting nothing. Only destinations the account can write to are offered, and a
 * read-only one stays visible with its reason rather than disappearing.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  CLIP_MODES,
  modeAvailability,
  modeContract,
  previewOf,
  type ClipMode,
} from '@learning-hub/core/capture/modes'
import {
  inboxClip,
  resolveDestination,
  pageDestinationPath,
  type Destination,
  type DestinationMemory,
} from '@learning-hub/core/capture/destinations'
import { apiGet, apiSend } from '@/lib/transport'
import { loadActiveWorkspaceId } from '@/lib/active-workspace'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, Panel, SelectField, TextArea } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../capture-lane-catalogs'

const MEMORY_KEY = 'lh.capture.dest.v1'

function readMemory(): DestinationMemory {
  try {
    const raw = window.localStorage.getItem(MEMORY_KEY)
    if (raw === null) return { lastDestinationId: null, bySite: {} }
    const parsed = JSON.parse(raw) as Partial<DestinationMemory>
    return {
      lastDestinationId:
        typeof parsed.lastDestinationId === 'string' ? parsed.lastDestinationId : null,
      bySite: typeof parsed.bySite === 'object' && parsed.bySite !== null ? parsed.bySite : {},
    }
  } catch {
    return { lastDestinationId: null, bySite: {} }
  }
}

function writeMemory(memory: DestinationMemory): void {
  try {
    window.localStorage.setItem(MEMORY_KEY, JSON.stringify(memory))
  } catch {
    // A destination that cannot be remembered is still a destination.
  }
}

export function ClipPlanPanel({ onCaptured }: { onCaptured?: () => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [text, setText] = useState('')
  const [mode, setMode] = useState<ClipMode>('article')
  const [pages, setPages] = useState<Destination[]>([])
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const [notice, setNotice] = useState<string | null>(null)
  const [workspaceId, setWorkspaceId] = useState('')

  // `/api/pages` and `/api/databases` refuse any request without a workspace id (`pageScope`,
  // pages/route.ts:81; `databaseScope`, databases/route.ts:100), so the picker only ever offered
  // the inbox (#3004). The id comes from the house resolver the sites and glossary screens use:
  // the remembered workspace when it is one the account can see, else the first visible one.
  useEffect(() => {
    let alive = true
    void loadActiveWorkspaceId()
      .then((id) => {
        if (alive) setWorkspaceId(id)
      })
      .catch(() => {
        if (alive) setWorkspaceId('')
      })
    return () => {
      alive = false
    }
  }, [])

  // The destinations the account can clip into. The inbox always exists; pages and databases come
  // from the workspace, and a failed read leaves the inbox rather than an empty picker.
  useEffect(() => {
    if (!workspaceId) return
    let cancelled = false
    void (async () => {
      const found: Destination[] = []
      try {
        const res = await apiGet<{
          pages: { id: string; title?: string; parentId?: string | null }[]
        }>(`/api/pages?workspaceId=${encodeURIComponent(workspaceId)}`)
        // The subtitle is the page's place in the tree, not the route: every page used to say
        // "/pages", so two pages with one title read the same and the filter could not reach a
        // page by its folder's name.
        const rows = (res.pages ?? []).map((page) => ({
          id: page.id,
          title: page.title ?? page.id,
          parentId: page.parentId ?? null,
        }))
        for (const page of rows)
          found.push({
            id: `page:${page.id}`,
            kind: 'page',
            title: page.title,
            path: pageDestinationPath(rows, page.id),
            writable: true,
            reason: null,
          })
      } catch {
        // A workspace with no readable pages is not an error worth a red box here.
      }
      try {
        const res = await apiGet<{ databases: { id: string; title?: string }[] }>(
          `/api/databases?workspaceId=${encodeURIComponent(workspaceId)}`,
        )
        for (const database of res.databases ?? [])
          found.push({
            id: `database:${database.id}`,
            kind: 'database',
            title: database.title ?? database.id,
            path: '/databases',
            writable: true,
            reason: null,
          })
      } catch {
        // Same: the inbox is still a destination.
      }
      if (!cancelled) setPages(found)
    })()
    return () => {
      cancelled = true
    }
  }, [workspaceId])

  const site = typeof window === 'undefined' ? '' : window.location.hostname
  const destinations = pages
  const resolved = useMemo(
    () => resolveDestination(destinations, readMemory(), site),
    [destinations, site],
  )
  const [chosen, setChosen] = useState<string | null>(null)
  const selected = chosen ?? resolved.selectedId ?? inboxClip().kind

  const availability = modeAvailability(mode, '')
  const contract = modeContract(mode)
  const preview = previewOf(mode, text)

  const save = useCallback(async () => {
    setStatus('saving')
    const destination = destinations.find((d) => d.id === selected)
    try {
      await apiSend('/api/hud/capture', 'POST', {
        text,
        ...(destination && destination.kind !== 'inbox' ? { sourceTitle: destination.title } : {}),
      })
      writeMemory({
        lastDestinationId: selected,
        bySite: { ...readMemory().bySite, [site]: selected },
      })
      setText('')
      setStatus('saved')
      setNotice(destination ? t('capture.clip.savedTo') + ' ' + destination.title : null)
      onCaptured?.()
    } catch {
      setStatus('failed')
    }
  }, [destinations, onCaptured, selected, site, t, text])

  return (
    <Panel title={t('capture.clip.heading')}>
      <div className="space-y-3">
        <TextArea
          label={t('capture.clip.text')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
        />

        <SelectField
          label={t('capture.clip.mode')}
          value={mode}
          onChange={(e) => setMode(e.target.value as ClipMode)}
        >
          {CLIP_MODES.map((entry) => (
            <option key={entry} value={entry} disabled={!modeAvailability(entry, '').available}>
              {t(`capture.clip.mode.${entry}`)}
            </option>
          ))}
        </SelectField>
        <p className="text-xs opacity-70">
          {t('capture.clip.keeps')}: {contract.keeps.join(', ')}
          {contract.drops.length > 0
            ? ` · ${t('capture.clip.drops')}: ${contract.drops.join(', ')}`
            : ''}
        </p>
        {!availability.available && (
          <Callout tone="warning">{t('capture.clip.needsSelection')}</Callout>
        )}

        <SelectField
          label={t('capture.clip.destination')}
          value={selected}
          onChange={(e) => setChosen(e.target.value)}
        >
          <option value="inbox">{t('capture.clip.inbox')}</option>
          {destinations.map((destination) => (
            <option key={destination.id} value={destination.id} disabled={!destination.writable}>
              {destination.title}
            </option>
          ))}
        </SelectField>
        {destinations
          .filter((destination) => !destination.writable)
          .map((destination) => (
            <p key={destination.id} className="text-xs opacity-70">
              {destination.title}: {t('capture.clip.readOnly')}
            </p>
          ))}

        <div className="rounded-[14px] border border-black/10 p-3 text-xs dark:border-white/15">
          <div className="flex items-center gap-2">
            <Badge tone="neutral">{t('capture.clip.words', { count: preview.wordCount })}</Badge>
            {preview.truncated && <Badge tone="warning">{t('capture.clip.truncated')}</Badge>}
            {preview.note !== null && <Badge tone="warning">{t('capture.clip.visibleOnly')}</Badge>}
          </div>
          <pre className="mt-2 whitespace-pre-wrap opacity-80">
            {preview.lines.join('\n') || t('capture.clip.emptyPreview')}
          </pre>
        </div>

        <div className="flex items-center gap-2">
          <Button
            loading={status === 'saving'}
            disabled={text.trim() === ''}
            onClick={() => void save()}
          >
            {t('capture.clip.save')}
          </Button>
          {status === 'saved' && (
            <span className="text-sm opacity-80">{notice ?? t('capture.quick.saved')}</span>
          )}
          {status === 'failed' && (
            <span role="alert" className="text-sm text-danger-text">
              {t('capture.quick.failed')}
            </span>
          )}
        </div>
      </div>
    </Panel>
  )
}
