'use client'

/**
 * Settings > Storage: sound packs (AMB-102 rules 3 and 6, AMB-1906).
 *
 * Lists installed packs with size, licence and install state, the total
 * they occupy, and a Remove action per pack. Removal follows the spec
 * fallback: every scene channel that used the pack returns to the
 * synthesized equivalent (the built-in generator for the same sound id;
 * never silence, never a different pack) via fallbackMixerForPackRemoval,
 * and the affected scenes are listed before removal is confirmed.
 *
 * Packs are local-only records for now (the manifest/download pipeline is
 * the asset-pipeline follow-up); the page is the management surface those
 * downloads will land on.
 */

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { Trash2 } from 'lucide-react'
import {
  createTranslator,
  fallbackMixerForPackRemoval,
  formatNumber,
  packStorageSummary,
  type InstalledPackRecord,
  type Scene,
} from '@learning-hub/core'
import { SectionHeader } from '@/components/ui/section-header'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

const PACKS_KEY = 'ambient.packs.v1'

function readInstalledPacks(): InstalledPackRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(PACKS_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed) ? (parsed as InstalledPackRecord[]) : []
  } catch {
    return []
  }
}

interface SceneRow {
  id: string
  name: string
  document: Scene
  builtIn: boolean
}

/** Human-readable byte size with Latin digits (spec 13.11). */
function formatBytes(bytes: number, locale: string): string {
  if (bytes >= 1024 * 1024) {
    return `${formatNumber(bytes / (1024 * 1024), locale, { maximumFractionDigits: 1 })} MB`
  }
  return `${formatNumber(Math.ceil(bytes / 1024), locale)} KB`
}

export default function StorageSettingsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const qc = useQueryClient()
  const [packs, setPacks] = useState<InstalledPackRecord[] | null>(null)
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)

  // Hydration-safe local read (packs are device-local).
  if (packs === null && typeof window !== 'undefined') {
    // eslint-disable-next-line react-hooks/set-state-in-render
    setPacks(readInstalledPacks())
  }

  const scenes = useQuery({
    queryKey: ['scenes'],
    queryFn: () => apiGet<{ scenes: SceneRow[] }>('/api/scenes'),
    enabled: confirmRemove !== null,
  })

  const affectedScenes = (packId: string) =>
    (scenes.data?.scenes ?? []).filter((row) =>
      row.document.mixer.channels.some(
        (c) => (c as { source?: { kind: string; packId?: string } }).source?.packId === packId,
      ),
    )

  const remove = useMutation({
    mutationFn: async (packId: string) => {
      // Return every affected scene to synthesized equivalents (rule 4),
      // then drop the local pack record. Built-in scenes are left alone:
      // they never reference packs by construction.
      for (const row of affectedScenes(packId)) {
        if (row.builtIn) continue
        const fallback = fallbackMixerForPackRemoval(row.document.mixer as never, packId)
        await apiSend('/api/scenes', 'POST', {
          ...row.document,
          mixer: { ...row.document.mixer, channels: fallback.channels },
        })
      }
      const next = (packs ?? []).filter((p) => p.id !== packId)
      window.localStorage.setItem(PACKS_KEY, JSON.stringify(next))
      return next
    },
    onSuccess: (next) => {
      setPacks(next)
      setConfirmRemove(null)
      void qc.invalidateQueries({ queryKey: ['scenes'] })
    },
  })

  const list = packs ?? []
  const summary = packStorageSummary(list)

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-6">
      <SectionHeader title={t('settings.packs.title')} />
      <p className="text-sm text-tertiary">
        {t('settings.packs.totalUsed')}: {formatBytes(summary.totalBytes, locale)}
      </p>

      {list.length === 0 ? (
        <p className="panel p-4 text-sm text-tertiary">{t('settings.packs.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {list.map((pack) => (
            <li
              key={pack.id}
              className="panel flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div>
                <div className="font-medium">
                  {pack.id} <span className="text-xs text-tertiary">v{pack.version}</span>
                  {pack.imported && (
                    <span className="ms-2 rounded-full bg-neutral-200/60 px-2 py-0.5 text-[11px] dark:bg-neutral-700/60">
                      {t('settings.packs.imported')}
                    </span>
                  )}
                </div>
                <div className="text-xs text-tertiary">
                  {formatBytes(pack.bytes, locale)} · {pack.licenses.join(', ')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmRemove(pack.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t('settings.packs.remove')}
              </button>
            </li>
          ))}
        </ul>
      )}

      {confirmRemove && (
        <div
          className="panel space-y-3 border-red-300 p-4 dark:border-red-800"
          role="alertdialog"
          aria-label={t('settings.packs.remove')}
        >
          <p className="text-sm">{t('settings.packs.removeConfirm', { id: confirmRemove })}</p>
          {affectedScenes(confirmRemove).length > 0 && (
            <ul className="list-disc ps-5 text-sm text-tertiary">
              {affectedScenes(confirmRemove).map((row) => (
                <li key={row.id}>{row.name}</li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => remove.mutate(confirmRemove)}
              disabled={remove.isPending}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {t('settings.packs.remove')}
            </button>
            <button
              type="button"
              onClick={() => setConfirmRemove(null)}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700"
            >
              {t('settings.packs.cancel')}
            </button>
          </div>
        </div>
      )}

      <p className="text-xs text-tertiary">
        <Link href="/settings" className="underline">
          {t('settings.packs.backToSettings')}
        </Link>
      </p>
    </div>
  )
}
