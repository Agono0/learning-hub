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
 * Import (AMB-1904) lands here: a pack zip or a manifest plus picked
 * files goes through core validation (licence required, hashes verified),
 * a decode-all-or-refuse gate, and local-only storage (IndexedDB bytes +
 * localStorage records), with the validation report shown in place.
 */

import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { Trash2, Upload } from 'lucide-react'
import {
  fallbackMixerForPackRemoval,
  packStorageSummary,
  type InstalledPackRecord,
} from '@learning-hub/core/audio/packs'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { type PackImportReport } from '@learning-hub/core/audio/pack-import'
import { type Scene } from '@learning-hub/core/ambient/scene'
import { SectionHeader } from '@/components/ui/section-header'
import { Button } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { importPackUnpacked, importPackZip } from '@/lib/pack-import'
import { createPackImportAdapters, readInstalledPacks, writeInstalledPacks } from '@/lib/pack-store'
import { useStoredSetting } from '@/lib/settings-store'
import { reportWriteFailure } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { VaultAtRestPanel } from '@/components/VaultAtRestPanel'
import { StorageSizePanel } from '@/components/settings/StorageSizePanel'
import { disableAtRest, enableAtRest, readAtRestState, resumeAtRest } from '@/lib/vault-at-rest'
import '../settings-lane-catalogs'
import { currentNumerals } from '@/lib/format'
import { GlassPanel } from '@/components/ui/glass-panel'

interface SceneRow {
  id: string
  name: string
  document: Scene
  builtIn: boolean
}

/** Human-readable byte size with Latin digits (spec 13.11). */
function formatBytes(bytes: number, locale: string): string {
  if (bytes >= 1024 * 1024) {
    return `\u2066${formatNumber(bytes / (1024 * 1024), locale, { maximumFractionDigits: 1 }, currentNumerals())} MB\u2069`
  }
  return `\u2066${formatNumber(Math.ceil(bytes / 1024), locale, undefined, currentNumerals())} KB\u2069`
}

export default function StorageSettingsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const qc = useQueryClient()
  const [packs, setPacks] = useState<InstalledPackRecord[] | null>(null)
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)
  const [report, setReport] = useState<PackImportReport | null>(null)
  const [importing, setImporting] = useState(false)
  const [removeNotStored, setRemoveNotStored] = useState(false)
  // Pending manifest for the unpacked form: the manifest is picked first,
  // then the audio files it lists (matched by file name).
  const pendingManifest = useRef<unknown>(null)
  const zipInput = useRef<HTMLInputElement | null>(null)
  const manifestInput = useRef<HTMLInputElement | null>(null)
  const filesInput = useRef<HTMLInputElement | null>(null)

  // The at-rest switch (ENC-055): the panel is controlled, the route owns the setting and the
  // conversion cursor; a failed run resumes where it stopped (ENC-062).
  const atRest = useQuery({ queryKey: ['vault-at-rest'], queryFn: readAtRestState })
  const [atRestBusy, setAtRestBusy] = useState(false)
  const runAtRest = async (work: () => Promise<unknown>) => {
    setAtRestBusy(true)
    try {
      await work()
    } catch (err) {
      reportWriteFailure(err, 'failure.what.storageChange')
    } finally {
      setAtRestBusy(false)
      void atRest.refetch()
    }
  }

  /** Shared tail for both import forms: report + refresh the list. */
  const finishReport = (next: PackImportReport) => {
    setReport(next)
    setImporting(false)
    setPacks(readInstalledPacks())
  }

  const onZipChosen = async (file: File) => {
    setImporting(true)
    setReport(null)
    const bytes = new Uint8Array(await file.arrayBuffer())
    finishReport(await importPackZip(bytes, createPackImportAdapters()))
  }

  const onManifestChosen = async (file: File) => {
    try {
      pendingManifest.current = JSON.parse(await file.text())
      filesInput.current?.click()
    } catch {
      finishReport({ ok: false, errors: ['manifest is not valid JSON'], warnings: [] })
    }
  }

  const onFilesChosen = async (picked: FileList) => {
    setImporting(true)
    setReport(null)
    // Picked files carry base names only; match them to manifest paths by
    // trailing name (documented in the PR; exact paths need a folder pick).
    const files = new Map<string, Uint8Array>()
    for (const file of Array.from(picked)) {
      files.set(file.name, new Uint8Array(await file.arrayBuffer()))
    }
    const manifest = pendingManifest.current as { files?: { path: string }[] } | null
    const byPath = new Map<string, Uint8Array>()
    for (const entry of manifest?.files ?? []) {
      const match = [...files.entries()].find(
        ([name]) => entry.path === name || entry.path.endsWith(`/${name}`),
      )
      if (match) byPath.set(entry.path, match[1])
    }
    finishReport(await importPackUnpacked(manifest, byPath, createPackImportAdapters()))
  }

  // Hydration-safe local read (packs are device-local): the server renders
  // the loading state, the effect fills the list after mount.
  useEffect(() => {
    setPacks(readInstalledPacks())
  }, [])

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
    onError: (err) => reportWriteFailure(err, 'failure.what.storageChange'),
    mutationFn: async (packId: string) => {
      // Return every affected scene to synthesized equivalents (rule 4),
      // then drop the local pack record. Built-in scenes are left alone:
      // they never reference packs by construction.
      //
      // The scene list is what names the scenes this pack feeds, and the dialog above shows it.
      // Without it loaded there is no scene to return, so the loop below would find none and the
      // pack would be dropped with its scenes still pointing at it.
      if (!scenes.isSuccess) throw new Error('The scene list is not loaded yet.')
      for (const row of affectedScenes(packId)) {
        if (row.builtIn) continue
        const fallback = fallbackMixerForPackRemoval(row.document.mixer as never, packId)
        await apiSend('/api/scenes', 'POST', {
          ...row.document,
          mixer: { ...row.document.mixer, channels: fallback.channels },
        })
      }
      const next = (packs ?? []).filter((p) => p.id !== packId)
      // The record is gone from this device for the visit either way. If the write failed, the page
      // says so rather than letting the list look saved; the import report would be the wrong place,
      // because its failure heading is about an import.
      setRemoveNotStored(!writeInstalledPacks(next))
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
    <div className="w-full space-y-4">
      {atRest.isError && (
        <LocalizedLoadFailure
          error={atRest.error}
          what={t('failure.what.encryptionSetting')}
          onRetry={() => void atRest.refetch()}
        />
      )}
      {atRest.data && (
        <VaultAtRestPanel
          mode={atRest.data.mode}
          job={atRest.data.job}
          locale={locale}
          busy={atRestBusy}
          onEnable={(passphrase) => void runAtRest(() => enableAtRest(passphrase))}
          onDisable={(passphrase) =>
            void runAtRest(() =>
              atRest.data?.params
                ? disableAtRest(passphrase, atRest.data.params)
                : Promise.resolve(),
            )
          }
        />
      )}
      {atRest.data?.job.state === 'failed' && (
        <Button variant="ghost" onClick={() => void runAtRest(resumeAtRest)} disabled={atRestBusy}>
          {t('vaultkeys.atrest.resume')}
        </Button>
      )}
      <StorageSizePanel />
      <SectionHeader title={t('settings.packs.title')} />
      <p className="text-sm text-tertiary">
        {t('settings.packs.totalUsed')}: {formatBytes(summary.totalBytes, locale)}
      </p>
      <p className="text-sm">
        <Link href="/settings/about" className="text-ac-text underline">
          {t('settings.packs.aboutLink')}
        </Link>
      </p>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={importing}
          onClick={() => zipInput.current?.click()}
          className="[@media(pointer:coarse)]:min-h-11 inline-flex items-center gap-1.5 rounded-lg bg-hub-accent px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          {importing ? t('settings.packs.importing') : t('settings.packs.importZip')}
        </button>
        <button
          type="button"
          disabled={importing}
          onClick={() => manifestInput.current?.click()}
          className="[@media(pointer:coarse)]:min-h-11 inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700 disabled:opacity-50"
        >
          {t('settings.packs.importUnpacked')}
        </button>
        <input
          ref={zipInput}
          type="file"
          accept=".zip,application/zip"
          className="hidden"
          onChange={(e) => {
            const file = (e.target as HTMLInputElement).files?.[0]
            e.target.value = ''
            if (file) void onZipChosen(file)
          }}
        />
        <input
          ref={manifestInput}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = (e.target as HTMLInputElement).files?.[0]
            e.target.value = ''
            if (file) void onManifestChosen(file)
          }}
        />
        <input
          ref={filesInput}
          type="file"
          multiple
          accept="audio/*"
          className="hidden"
          onChange={(e) => {
            const files = (e.target as HTMLInputElement).files
            e.target.value = ''
            if (files?.length) void onFilesChosen(files)
          }}
        />
      </div>

      {report && (
        <div
          className={`panel space-y-1 p-4 text-sm ${
            report.ok
              ? 'border-green-300 dark:border-green-800'
              : 'border-rose-300 dark:border-rose-800'
          }`}
          role="status"
          aria-live="polite"
        >
          {report.ok ? (
            <>
              <p>{t('settings.packs.importOk')}</p>
              {report.replacedVersion !== undefined && (
                <p className="text-tertiary">
                  {t('settings.packs.replacedVersion', {
                    version: String(report.replacedVersion),
                  })}
                </p>
              )}
            </>
          ) : (
            <>
              <p role="alert" className="font-medium text-rose-600 dark:text-rose-400">
                {t('settings.packs.importFailed')}
              </p>
              <ul className="list-disc ps-5 text-xs text-tertiary">
                {report.errors.map((err) => (
                  <li dir="auto" key={err}>
                    {err}
                  </li>
                ))}
              </ul>
            </>
          )}
          {report.warnings.length > 0 && (
            <ul className="list-disc ps-5 text-xs text-tertiary">
              {report.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {removeNotStored ? (
        <p role="status" className="text-sm text-tertiary">
          {t('storage.failure.write')}
        </p>
      ) : null}

      {list.length === 0 ? (
        <GlassPanel as="p" radius={18} className="p-4 text-sm text-tertiary">
          {t('settings.packs.empty')}
        </GlassPanel>
      ) : (
        <ul className="space-y-2">
          {list.map((pack) => (
            <GlassPanel
              as="li"
              key={pack.id}
              radius={18}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div>
                <div className="font-medium">
                  {pack.id} <span className="text-xs text-tertiary">v{pack.version}</span>
                  {pack.imported && (
                    <span className="ms-2 rounded-full bg-neutral-200/60 px-2 py-0.5 text-11 dark:bg-neutral-700/60">
                      {t('settings.packs.imported')}
                    </span>
                  )}
                </div>
                <div className="text-xs text-tertiary">
                  {formatBytes(pack.bytes, locale)} ·{' '}
                  <bdi dir="ltr">{pack.licenses.join(', ')}</bdi>
                  {pack.author && (
                    <>
                      {' '}
                      · {t('settings.packs.author')}: <bdi>{pack.author}</bdi>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmRemove(pack.id)}
                className="[@media(pointer:coarse)]:min-h-11 inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-medium text-danger-text hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t('settings.packs.remove')}
              </button>
            </GlassPanel>
          ))}
        </ul>
      )}

      {confirmRemove && (
        <GlassPanel
          radius={18}
          className="space-y-3 border-rose-300 p-4 dark:border-rose-800"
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
              disabled={remove.isPending || !scenes.isSuccess}
              className="[@media(pointer:coarse)]:min-h-11 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {t('settings.packs.remove')}
            </button>
            <button
              type="button"
              onClick={() => setConfirmRemove(null)}
              className="[@media(pointer:coarse)]:min-h-11 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700"
            >
              {t('settings.packs.cancel')}
            </button>
          </div>
        </GlassPanel>
      )}

      <p className="text-xs text-tertiary">
        <Link href="/settings" className="underline">
          {t('settings.packs.backToSettings')}
        </Link>
      </p>
    </div>
  )
}
