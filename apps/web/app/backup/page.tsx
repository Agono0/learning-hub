'use client'

/**
 * Backup, Cloud Sync & Import/Export — one calm hub for data portability:
 * - Serverless free Cloud Sync (Dropbox, GitHub Secret Gist / Private Repo,
 *   Google Drive, WebDAV) with optional client-side AES-256-GCM E2EE
 * - Non-destructive Smart Merge (`?mode=merge`) alongside full Replace restore
 * - Drag-drop import (.apkg / Anki .txt / deck .json / whole-DB backup .json)
 * - Per-deck export buttons (Anki txt + JSON)
 *
 * CLIENT component — talks exclusively via `@/lib/transport` (Hard Rule #1).
 */
import { useEffect, useRef, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiDownload, apiGet, apiSend } from '@/lib/transport'
import { refusalCode, refusalKeyForCode } from '@/lib/server-refusal'
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  DatabaseBackup,
  Download,
  FileJson,
  FileUp,
  GitMerge,
  Laptop,
  Lock,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react'
import { Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { getDeviceIdentity } from '@/lib/device'
import { queryKeys } from '@/lib/query-keys'
import { useStoredSetting } from '@/lib/settings-store'
import { summarizeImport, summarizePreview } from '@/lib/import-summary'
import { rememberLastImport } from '@/lib/last-import'
import { ImportUndoPanel } from '@/components/backup/ImportUndoPanel'
import { StatusLineView, type StatusLine } from '@/components/StatusLineView'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { ImportRejections } from '@/components/ImportRejections'
import { ImportPreview } from '@/components/ImportPreview'
import { SectionHeader } from '@/components/ui/section-header'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { BackupInspectionPanel } from '@/components/backup/BackupInspectionPanel'
import { SyncActivityCard } from '@/components/backup/SyncActivityCard'
import {
  canRestoreBackup,
  finishInspection,
  startInspection,
  type BackupInspection,
  type InspectionState,
} from '@/lib/backup-inspection-state'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import '../shell-lane-catalogs'
import { localizedFailureText } from '@/lib/localized-failure'

type SyncProviderKind = 'none' | 'dropbox' | 'github' | 'gdrive' | 'webdav'

interface SyncDeviceRow {
  deviceId: string
  name: string
  platform: string | null
  lastPushAt: string | null
  lastPullAt: string | null
  lastRevision: string | null
  isThisDevice: boolean
}

interface SyncConfigState {
  provider: SyncProviderKind
  config: Record<string, string>
  encryptionEnabled: boolean
  hasPassphrase: boolean
  lastSyncedAt: string | null
  lastSyncRevision: string | null
  updatedAt: string
}

interface SyncActionResponse {
  ok: boolean
  action?: 'test' | 'pull' | 'push' | 'sync'
  provider?: SyncProviderKind
  encrypted?: boolean
  pulled?: boolean
  pushed?: boolean
  mergeResult?: {
    tablesProcessed: number
    inserted: number
    updated: number
    tombstoned: number
    rescheduledCards: number
  } | null
  revision?: string | null
  syncedAt?: string | null
  sync?: SyncConfigState
  devices?: SyncDeviceRow[]
  error?: string
  /** The server's stable reason, when it named one (#6445). */
  code?: string
}

interface DeckInfo {
  id: number
  name: string
  emoji: string | null
  total: number
  due: number
  newCards: number
}

/** What a dry run answers (IRS-003): the counts and the first cards, with no deck written. */
interface ImportPreviewResult {
  dryRun: true
  deckName: string
  wouldImport: number
  wouldReject: number
  rejections?: { index: number; reason: string; codes?: string[]; path?: string }[]
  rejectionsTruncated?: boolean
  duplicateCards?: number
  samples: { type: string; front: string }[]
  skippedModels: string[]
}

interface ImportResult {
  ok?: boolean
  deckId?: number
  deckName?: string
  imported?: number
  rejectedCards?: number
  skippedModels?: string[]
  /** The first refusals with the validator's own reasons (spec 17.70, IRS-001 rule 8). */
  rejections?: { index: number; reason: string; codes?: string[]; path?: string }[]
  rejectionsTruncated?: boolean
  error?: string
  /** The server's stable reason, when it named one (#6445). */
  code?: string
}

interface RestoreResult {
  ok?: boolean
  mode?: 'merge' | 'replace'
  tables?: number
  rows?: number
  tablesProcessed?: number
  inserted?: number
  updated?: number
  tombstoned?: number
  rescheduledCards?: number
  error?: string
  /** The server's stable reason, when it named one (#6445). */
  code?: string
}

const APKG_MAX_BYTES = 50 * 1024 * 1024

/**
 * The refusals `/api/backup` can name, in the person's language (#6445). The server's `code` is the
 * contract; its English `error` is not, and this page no longer renders it - `data.error ?? t(...)`
 * handed an Arabic reader an English sentence the moment the server had one to offer.
 *
 * The name says KEY because `scripts/gen-surface-catalogs.mjs` reads a map of dotted strings by its
 * binding name; without it these two keys reach no subset and the page paints the raw key.
 */
const BACKUP_REFUSAL_KEYS: Record<string, string | undefined> = {
  backup_passphrase_required: 's4.el.backup.restore.passphraseNeeded',
  backup_decrypt_failed: 's4.el.backup.restore.wrongPassphrase',
}

function isBackupEnvelope(
  parsed: unknown,
): parsed is { version: number; exportedAt: string; tables: Record<string, unknown[]> } {
  if (!parsed || typeof parsed !== 'object') return false
  const candidate = parsed as { tables?: unknown; exportedAt?: unknown }
  return (
    typeof candidate.tables === 'object' &&
    candidate.tables !== null &&
    !Array.isArray(candidate.tables) &&
    typeof candidate.exportedAt === 'string'
  )
}

function isEncryptedEnvelope(
  parsed: unknown,
): parsed is { encrypted: true; cipher: string; exportedAt: string } {
  if (!parsed || typeof parsed !== 'object') return false
  const candidate = parsed as { encrypted?: unknown; cipher?: unknown; ciphertext?: unknown }
  return candidate.encrypted === true && typeof candidate.ciphertext === 'string'
}

export default function BackupPage() {
  // The page's own copy is plain English; these two labels go through the lane catalog because the
  // import rejection list is shared wording with the translated surfaces (spec 17.70 IRS-001 rule 8).
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  /**
   * A refusal the server named, in the person's language, or the caller's own sentence when it named
   * none this page knows. The server's English `error` is never consulted (#6445).
   */
  const refusalSentence = (code: string | undefined, fallback: string) => {
    const key = refusalKeyForCode(code, BACKUP_REFUSAL_KEYS)
    return key ? t(key) : fallback
  }
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement | null>(null)
  const restoreRef = useRef<HTMLInputElement | null>(null)
  const [dragging, setDragging] = useState(false)
  const [deckName, setDeckName] = useState('')
  const [status, setStatus] = useState<StatusLine[]>([])
  const [downloading, setDownloading] = useState(false)
  const [restorePassphrase, setRestorePassphrase] = useState('')
  const [pendingBackup, setPendingBackup] = useState<{
    name: string
    tables: number
    rows: number
    encrypted: boolean
    data: unknown
  } | null>(null)

  const inspectionSequence = useRef(0)
  const [inspection, setInspection] = useState<InspectionState>({ id: 0, status: 'idle' })
  const invalidateInspection = () => {
    const id = ++inspectionSequence.current
    setInspection({ id, status: 'idle' })
  }
  const inspectPendingBackup = async () => {
    if (!pendingBackup || restoreMutation.isPending) return
    const id = ++inspectionSequence.current
    setInspection(startInspection(id))
    try {
      const body = restorePassphrase
        ? { envelope: pendingBackup.data, passphrase: restorePassphrase }
        : pendingBackup.data
      const result = await apiSend<{ ok: boolean; inspection: BackupInspection }>(
        '/api/backup?action=inspect',
        'POST',
        body,
      )
      setInspection((state) => finishInspection(state, id, { inspection: result.inspection }))
    } catch (error) {
      setInspection((state) =>
        finishInspection(state, id, {
          error: localizedFailureText('load', error, t('s4.el.failure.what.this'), t),
        }),
      )
    }
  }

  // Cloud sync form state
  const [provider, setProvider] = useState<SyncProviderKind>('none')
  const [cfg, setCfg] = useState<Record<string, string>>({})
  const [encryptionEnabled, setEncryptionEnabled] = useState(false)
  const [passphrase, setPassphrase] = useState('')
  const [syncFeedback, setSyncFeedback] = useState<StatusLine | null>(null)

  const syncQuery = useQuery<{ ok: boolean; sync: SyncConfigState; devices: SyncDeviceRow[] }>({
    queryKey: ['sync-config'],
    queryFn: () => {
      // Client-side device id marks the roster's "this device" row (hydration-safe:
      // the localStorage read happens inside the query fn, after mount).
      const { deviceId } = getDeviceIdentity()
      return apiGet<{ ok: boolean; sync: SyncConfigState; devices: SyncDeviceRow[] }>(
        `/api/sync${deviceId ? `?deviceId=${encodeURIComponent(deviceId)}` : ''}`,
      )
    },
  })

  // This query is the form's only source of truth. A failed load used to leave `provider` at
  // 'none' and `cfg` empty, which looked exactly like "no provider chosen" and let the next save
  // write that empty state over the stored config (issue #2364). Everything that writes now
  // waits for `syncConfigLoaded`.
  const syncConfigLoaded = syncQuery.isSuccess && syncQuery.data != null
  const syncConfigError = syncQuery.isError ? syncQuery.error : null
  const syncConfigUnavailable = syncConfigError != null && !syncConfigLoaded

  useEffect(() => {
    const s = syncQuery.data?.sync
    if (!s) return
    setProvider(s.provider)
    setCfg(s.config ?? {})
    setEncryptionEnabled(s.encryptionEnabled)
  }, [syncQuery.data])

  const decks = useQuery<{ decks: DeckInfo[] }>({
    queryKey: queryKeys.decks,
    queryFn: () => apiGet<{ decks: DeckInfo[] }>('/api/decks'),
  })

  const log = (line: StatusLine) => setStatus((prev) => [line, ...prev].slice(0, 8))

  const updateCfg = (key: string, value: string) => {
    setCfg((prev) => ({ ...prev, [key]: value }))
  }

  const saveSyncMutation = useMutation({
    mutationFn: () => {
      // A form the server never filled must never be written back (issue #2364).
      if (!syncConfigLoaded) throw new Error('sync config not loaded')
      return apiSend<{ ok: boolean; sync: SyncConfigState }>('/api/sync', 'PUT', {
        provider,
        config: cfg,
        encryptionEnabled,
        ...(passphrase.trim() ? { passphrase: passphrase.trim() } : {}),
      })
    },
    onSuccess: (res) => {
      setPassphrase('')
      void qc.invalidateQueries({ queryKey: ['sync-config'] })
      setSyncFeedback({
        kind: 'ok',
        text:
          res.sync.provider === 'none'
            ? t('s4.el.backup.feedback.saved.disabled')
            : t('s4.el.backup.feedback.saved.enabled', { provider: res.sync.provider }),
      })
    },
    onError: (e) =>
      setSyncFeedback({
        kind: 'error',
        text: localizedFailureText('write', e, t('s4.el.failure.what.change'), t),
      }),
  })

  const runSyncMutation = useMutation({
    mutationFn: async (action: 'test' | 'pull' | 'push' | 'sync') => {
      // Save unsaved config changes first if running a live sync/pull/push. Never from a form
      // the server never filled (issue #2364).
      if (action !== 'test') {
        if (!syncConfigLoaded) throw new Error('sync config not loaded')
        await apiSend('/api/sync', 'PUT', {
          provider,
          config: cfg,
          encryptionEnabled,
          ...(passphrase.trim() ? { passphrase: passphrase.trim() } : {}),
        })
      }
      return apiSend<SyncActionResponse>('/api/sync', 'POST', {
        action,
        device: getDeviceIdentity(),
        override: {
          provider,
          config: cfg,
          encryptionEnabled,
          ...(passphrase.trim() ? { passphrase: passphrase.trim() } : {}),
        },
      })
    },
    onSuccess: (res, action) => {
      if (!res.ok) {
        setSyncFeedback({
          kind: 'error',
          text: refusalSentence(res.code, t('s4.el.backup.feedback.failed')),
        })
        return
      }
      setPassphrase('')
      void qc.invalidateQueries()
      if (action === 'test') {
        setSyncFeedback({
          kind: 'ok',
          text: res.pulled
            ? t('s4.el.backup.feedback.test.found', { provider: res.provider ?? '' })
            : t('s4.el.backup.feedback.test.ready', { provider: res.provider ?? '' }),
        })
        return
      }
      const m = res.mergeResult
      const mergeSummary = m
        ? t('s4.el.backup.feedback.mergeSummary', {
            inserted: m.inserted ?? 0,
            updated: m.updated ?? 0,
            rescheduledSuffix: m.rescheduledCards
              ? t('s4.el.backup.feedback.mergeSummary.rescheduled', { count: m.rescheduledCards })
              : '',
          })
        : t('s4.el.backup.feedback.noSnapshot')
      const label =
        action === 'sync'
          ? t('s4.el.backup.feedback.synced', {
              mergeSummary,
              encryptedSuffix: res.encrypted ? t('s4.el.backup.feedback.synced.e2ee') : '',
            })
          : action === 'pull'
            ? t('s4.el.backup.feedback.pulled', { mergeSummary })
            : t('s4.el.backup.feedback.pushed', {
                encryptedSuffix: res.encrypted ? t('s4.el.backup.feedback.pushed.e2ee') : '',
              })
      setSyncFeedback({ kind: 'ok', text: label })
    },
    onError: (e) =>
      setSyncFeedback({
        kind: 'error',
        text: localizedFailureText('write', e, t('s4.el.failure.what.change'), t),
      }),
  })

  /** The last import's refusals, kept so the reasons stay readable after the status line scrolls away. */
  const [lastRejections, setLastRejections] = useState<{
    rows: { index: number; reason: string }[]
    truncated: boolean
    total: number
  } | null>(null)

  /** The file waiting for a preview, and the preview itself (IRS-003: no import before a preview). */
  const [pending, setPending] = useState<{
    kind: 'apkg' | 'txt' | 'json'
    payload: string
    fileName: string
  } | null>(null)
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null)

  const previewMutation = useMutation({
    mutationFn: (vars: { kind: 'apkg' | 'txt' | 'json'; payload: string; fileName: string }) =>
      apiSend<ImportPreviewResult>('/api/import', 'POST', {
        kind: vars.kind,
        payload: vars.payload,
        deckName: deckName || undefined,
        dryRun: true,
      }),
    onSuccess: (data) => setPreview(data),
    onError: (e) => {
      setPreview(null)
      log({ kind: 'error', text: localizedFailureText('load', e, t('s4.el.failure.what.this'), t) })
    },
  })

  /** The preview's sentences, in the same wording as the result that will follow (IRS-003 rule 3). */
  const previewSummary = preview
    ? summarizePreview({
        imported: preview.wouldImport,
        rejectedCards: preview.wouldReject,
        rejections: preview.rejections,
        rejectionsTruncated: preview.rejectionsTruncated,
        duplicateCards: preview.duplicateCards,
        skippedModels: preview.skippedModels,
      })
    : null

  const importMutation = useMutation({
    mutationFn: (body: { kind: 'apkg' | 'txt' | 'json'; payload: string; deckName?: string }) =>
      apiSend<ImportResult>('/api/import', 'POST', body),
    onSuccess: (data, vars) => {
      if (data.ok) {
        const summary = summarizeImport(data)
        log({
          kind: summary.warning ? 'warn' : 'ok',
          text: t('s4.el.backup.import.log', {
            headline: summary.headline,
            deck: vars.deckName || data.deckName || '',
            warningSuffix: summary.warning ? ` ${summary.warning}` : '',
          }),
        })
        setLastRejections(
          data.rejections && data.rejections.length > 0
            ? {
                rows: data.rejections,
                truncated: data.rejectionsTruncated === true,
                total: data.rejectedCards ?? data.rejections.length,
              }
            : null,
        )
        // Remember it on this device so "Undo import" survives a reload (spec 17.70 IRS-002).
        if (typeof data.deckId === 'number') {
          rememberLastImport({
            deckId: data.deckId,
            deckName: data.deckName ?? vars.deckName ?? '',
            imported: data.imported ?? 0,
            at: new Date().toISOString(),
          })
        }
        void qc.invalidateQueries({ queryKey: queryKeys.decks })
        setPending(null)
        setPreview(null)
      } else {
        log({ kind: 'error', text: refusalSentence(data.code, t('s4.el.backup.import.failed')) })
      }
    },
    onError: (e) =>
      log({
        kind: 'error',
        text: localizedFailureText('write', e, t('s4.el.failure.what.change'), t),
      }),
  })

  const restoreMutation = useMutation({
    mutationFn: (vars: { mode: 'merge' | 'replace'; data: unknown; passphrase?: string }) => {
      const url = vars.mode === 'merge' ? '/api/backup?mode=merge' : '/api/backup'
      const body = vars.passphrase
        ? { envelope: vars.data, passphrase: vars.passphrase }
        : vars.data
      return apiSend<RestoreResult>(url, 'POST', body)
    },
    onSuccess: (data, vars) => {
      setPendingBackup(null)
      setRestorePassphrase('')
      if (data.ok) {
        if (vars.mode === 'merge') {
          log({
            kind: 'ok',
            text: t('s4.el.backup.restore.mergeDone', {
              inserted: data.inserted ?? 0,
              updated: data.updated ?? 0,
              rescheduledSuffix: data.rescheduledCards
                ? t('s4.el.backup.restore.mergeDone.rescheduled', { count: data.rescheduledCards })
                : '',
            }),
          })
        } else {
          log({
            kind: 'ok',
            text: t('s4.el.backup.restore.done', {
              rows: data.rows ?? 0,
              tables: data.tables ?? 0,
            }),
          })
        }
        void qc.invalidateQueries()
      } else {
        log({ kind: 'error', text: refusalSentence(data.code, t('s4.el.backup.restore.failed')) })
      }
    },
    onError: (e) =>
      log({
        kind: 'error',
        // A named refusal ("this passphrase does not unlock this backup") is worth more than the
        // classified recovery line, which can only say the write did not go through.
        text: refusalSentence(
          refusalCode(e),
          localizedFailureText('write', e, t('s4.el.failure.what.change'), t),
        ),
      }),
  })

  const bytesToBase64 = (bytes: Uint8Array): string => {
    let binary = ''
    const chunk = 0x8000
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
    }
    return btoa(binary)
  }

  /**
   * Show what an import would do before it does it (IRS-003). A deck file goes through the dry run; a
   * whole-DB backup still goes to its own inspection step, because that flow asks its own questions.
   */
  const startPreview = (vars: {
    kind: 'apkg' | 'txt' | 'json'
    payload: string
    fileName: string
  }) => {
    setPending(vars)
    setPreview(null)
    previewMutation.mutate(vars)
  }

  /** Route one dropped/picked file by extension (json is sniffed: backup vs encrypted vs deck). */
  const handleFile = async (file: File) => {
    if (restoreMutation.isPending) return
    invalidateInspection()
    const selection = inspectionSequence.current
    setPendingBackup(null)
    setRestorePassphrase('')
    if (file.name.endsWith('.apkg')) {
      if (file.size > APKG_MAX_BYTES) {
        log({
          kind: 'error',
          text: t('s4.el.backup.import.apkgTooLarge', { mb: 50, name: file.name }),
        })
        return
      }
      const payload = bytesToBase64(new Uint8Array(await file.arrayBuffer()))
      startPreview({ kind: 'apkg', payload, fileName: file.name })
      return
    }

    if (file.size > 64 * 1024 * 1024) {
      log({ kind: 'error', text: t('s4.el.backup.import.tooLarge', { mb: 64 }) })
      return
    }
    const text = await file.text()
    if (file.name.endsWith('.txt')) {
      startPreview({ kind: 'txt', payload: text, fileName: file.name })
      return
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(text)
    } catch {
      log({ kind: 'error', text: t('s4.el.backup.import.notJson', { name: file.name }) })
      return
    }
    if (isEncryptedEnvelope(parsed)) {
      if (selection !== inspectionSequence.current) return
      setPendingBackup({
        name: file.name,
        tables: 0,
        rows: 0,
        encrypted: true,
        data: parsed,
      })
      return
    }
    if (isBackupEnvelope(parsed)) {
      if (selection !== inspectionSequence.current) return
      const tables = Object.keys(parsed.tables)
      const rows = tables.reduce(
        (n, t) => n + (Array.isArray(parsed.tables[t]) ? parsed.tables[t]!.length : 0),
        0,
      )
      setPendingBackup({
        name: file.name,
        tables: tables.length,
        rows,
        encrypted: false,
        data: parsed,
      })
      return
    }
    startPreview({ kind: 'json', payload: text, fileName: file.name })
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    for (const file of Array.from(e.dataTransfer.files)) void handleFile(file)
  }

  const lastSynced = syncQuery.data?.sync.lastSyncedAt

  // GSAP count-up (per-page motion mandate): the export-deck counter. Rewrites
  // textContent in a client effect — SSR/tests keep the static number.
  const deckCountRef = useGsapCountUp(decks.data?.decks.length ?? 0)

  return (
    <MotionSurface id="backup.page" as="div" className="space-y-5">
      <PageHeader
        title={t('s4.el.backup.title')}
        subtitle={t('s4.el.backup.subtitle')}
        actions={
          <button
            className="btn"
            disabled={downloading}
            onClick={() => {
              setDownloading(true)
              apiDownload('/api/backup', 'learning-hub-backup.json')
                .catch((e: unknown) =>
                  log({
                    kind: 'error',
                    text: localizedFailureText('write', e, t('s4.el.failure.what.change'), t),
                  }),
                )
                .finally(() => setDownloading(false))
            }}
          >
            <DatabaseBackup className="h-4 w-4" />{' '}
            {downloading ? t('s4.el.backup.download.preparing') : t('s4.el.backup.download')}
          </button>
        }
      />

      {/* #2383: the vault is not in this file and the page never said so. */}
      <p className="text-sm text-tertiary">{t('s4.el.backup.vault.note')}</p>

      {/* Free Serverless Cloud Sync */}
      <div className="panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-indigo-400" />
            <span className="text-sm font-semibold">{t('s4.el.backup.sync.title')}</span>
            {encryptionEnabled && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-status-success-text">
                <Lock className="h-3 w-3" /> AES-256-GCM E2EE
              </span>
            )}
          </div>
          <span className="text-xs text-tertiary">
            {/* A failed load is not "not synced yet": say nothing rather than something false. */}
            {!syncConfigUnavailable &&
              (lastSynced
                ? t('s4.el.backup.sync.lastSynced', {
                    when: formatMoment(new Date(lastSynced), currentAppLocale(), 'date-time') ?? '',
                  })
                : t('s4.el.backup.sync.notSynced'))}
          </span>
        </div>

        {(syncQuery.data?.devices?.length ?? 0) > 0 && (
          <div className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
            <div className="text-xs font-semibold text-tertiary">
              {t('s4.el.backup.sync.devices', { count: syncQuery.data!.devices.length })}
            </div>
            <ul className="mt-2 space-y-1.5">
              {syncQuery.data!.devices.map((d) => (
                <li
                  key={d.deviceId}
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Laptop className="h-3.5 w-3.5 shrink-0 text-faint" />
                    <span dir="auto" className="truncate font-medium">
                      {d.name}
                    </span>
                    {d.platform && (
                      <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-tertiary dark:bg-(--hub-panel-2)">
                        {d.platform}
                      </span>
                    )}
                    {d.isThisDevice && (
                      <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-xs font-medium text-ac-text">
                        {t('s4.el.backup.sync.thisDevice')}
                      </span>
                    )}
                  </span>
                  <span className="text-xs text-tertiary">
                    {d.lastPushAt
                      ? t('s4.el.backup.sync.pushed', {
                          when:
                            formatMoment(new Date(d.lastPushAt), currentAppLocale(), 'date-time') ??
                            '',
                        })
                      : d.lastPullAt
                        ? t('s4.el.backup.sync.pulled', {
                            when:
                              formatMoment(
                                new Date(d.lastPullAt),
                                currentAppLocale(),
                                'date-time',
                              ) ?? '',
                          })
                        : t('s4.el.backup.sync.registered')}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {syncConfigUnavailable ? (
          <LocalizedLoadFailure
            error={syncConfigError}
            what={t('s4.el.backup.sync.title')}
            onRetry={() => void syncQuery.refetch()}
          />
        ) : !syncConfigLoaded ? (
          <Skeleton className="h-16" />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-faint">{t('s4.el.backup.sync.provider')}</span>
              <select
                className="input w-full"
                value={provider}
                onChange={(e) => setProvider(e.target.value as SyncProviderKind)}
              >
                <option value="none">{t('s4.el.backup.sync.provider.none')}</option>
                <option value="github">{t('s4.el.backup.sync.provider.github')}</option>
                <option value="dropbox">
                  {t('s4.el.backup.sync.provider.dropbox', { gb: 2 })}
                </option>
                <option value="gdrive">{t('s4.el.backup.sync.provider.gdrive', { gb: 15 })}</option>
                <option value="webdav">{t('s4.el.backup.sync.provider.webdav')}</option>
              </select>
            </label>

            <div className="space-y-1 text-xs">
              <label className="flex items-center gap-2 font-medium text-faint py-0.5 [@media(pointer:coarse)]:min-h-11">
                <input
                  type="checkbox"
                  checked={encryptionEnabled}
                  onChange={(e) => setEncryptionEnabled(e.target.checked)}
                />
                {t('s4.el.backup.sync.encrypt')}
              </label>
              <input
                type="password"
                className="input w-full"
                disabled={!encryptionEnabled}
                aria-label={t('s4.el.backup.sync.passphrase.new')}
                placeholder={
                  syncQuery.data?.sync.hasPassphrase
                    ? t('s4.el.backup.sync.passphrase.saved')
                    : t('s4.el.backup.sync.passphrase.new')
                }
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
              />
            </div>
          </div>
        )}

        {provider === 'github' && (
          <div className="grid gap-3 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border) sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="text-faint">{t('s4.el.backup.github.token')}</span>
              <input
                type="password"
                className="input w-full"
                placeholder={cfg['token'] || t('s4.el.backup.github.token.placeholder')}
                value={cfg['token']?.includes('••••') ? '' : (cfg['token'] ?? '')}
                onChange={(e) => updateCfg('token', e.target.value)}
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-faint">{t('s4.el.backup.github.target')}</span>
              <select
                className="input w-full"
                value={cfg['target'] || 'gist'}
                onChange={(e) => updateCfg('target', e.target.value)}
              >
                <option value="gist">{t('s4.el.backup.github.target.gist')}</option>
                <option value="repo">{t('s4.el.backup.github.target.repo')}</option>
              </select>
            </label>
            {(cfg['target'] || 'gist') === 'gist' ? (
              <>
                <label className="space-y-1 text-xs">
                  <span className="text-faint">{t('s4.el.backup.github.gistId')}</span>
                  <input
                    className="input w-full"
                    placeholder={t('s4.el.backup.github.gistId.placeholder')}
                    value={cfg['gistId'] ?? ''}
                    onChange={(e) => updateCfg('gistId', e.target.value)}
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-faint">{t('s4.el.backup.github.filename')}</span>
                  <input
                    className="input w-full"
                    placeholder="learning-hub-sync.json"
                    value={cfg['filename'] ?? ''}
                    onChange={(e) => updateCfg('filename', e.target.value)}
                  />
                </label>
              </>
            ) : (
              <>
                <label className="space-y-1 text-xs">
                  <span className="text-faint">{t('s4.el.backup.github.repo')}</span>
                  <input
                    className="input w-full"
                    placeholder="alice/my-learning-sync"
                    value={cfg['repo'] ?? ''}
                    onChange={(e) => updateCfg('repo', e.target.value)}
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-faint">{t('s4.el.backup.github.path')}</span>
                  <input
                    className="input w-full"
                    placeholder="learning-hub-sync.json"
                    value={cfg['path'] ?? ''}
                    onChange={(e) => updateCfg('path', e.target.value)}
                  />
                </label>
              </>
            )}
          </div>
        )}

        {provider === 'dropbox' && (
          <div className="grid gap-3 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border) sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="text-faint">{t('s4.el.backup.dropbox.token')}</span>
              <input
                type="password"
                className="input w-full"
                placeholder={cfg['accessToken'] || 'sl....'}
                value={cfg['accessToken']?.includes('••••') ? '' : (cfg['accessToken'] ?? '')}
                onChange={(e) => updateCfg('accessToken', e.target.value)}
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-faint">{t('s4.el.backup.dropbox.path')}</span>
              <input
                className="input w-full"
                placeholder="/learning-hub-sync.json"
                value={cfg['path'] ?? ''}
                onChange={(e) => updateCfg('path', e.target.value)}
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-faint">{t('s4.el.backup.dropbox.appKey')}</span>
              <input
                className="input w-full"
                placeholder={t('s4.el.backup.dropbox.appKey.placeholder')}
                value={cfg['appKey'] ?? ''}
                onChange={(e) => updateCfg('appKey', e.target.value)}
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-faint">{t('s4.el.backup.dropbox.refresh')}</span>
              <input
                type="password"
                className="input w-full"
                placeholder={cfg['refreshToken'] || t('s4.el.backup.dropbox.refresh.placeholder')}
                value={cfg['refreshToken']?.includes('••••') ? '' : (cfg['refreshToken'] ?? '')}
                onChange={(e) => updateCfg('refreshToken', e.target.value)}
              />
            </label>
          </div>
        )}

        {provider === 'gdrive' && (
          <div className="grid gap-3 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border) sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="text-faint">{t('s4.el.backup.gdrive.token')}</span>
              <input
                type="password"
                className="input w-full"
                placeholder={cfg['accessToken'] || 'ya29....'}
                value={cfg['accessToken']?.includes('••••') ? '' : (cfg['accessToken'] ?? '')}
                onChange={(e) => updateCfg('accessToken', e.target.value)}
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-faint">{t('s4.el.backup.gdrive.space')}</span>
              <select
                className="input w-full"
                value={cfg['space'] || 'appDataFolder'}
                onChange={(e) => updateCfg('space', e.target.value)}
              >
                <option value="appDataFolder">{t('s4.el.backup.gdrive.space.appdata')}</option>
                <option value="drive">{t('s4.el.backup.gdrive.space.drive')}</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-faint">{t('s4.el.backup.gdrive.clientId')}</span>
              <input
                className="input w-full"
                placeholder="...apps.googleusercontent.com"
                value={cfg['clientId'] ?? ''}
                onChange={(e) => updateCfg('clientId', e.target.value)}
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-faint">{t('s4.el.backup.gdrive.refresh')}</span>
              <input
                type="password"
                className="input w-full"
                placeholder={cfg['refreshToken'] || '1//...'}
                value={cfg['refreshToken']?.includes('••••') ? '' : (cfg['refreshToken'] ?? '')}
                onChange={(e) => updateCfg('refreshToken', e.target.value)}
              />
            </label>
          </div>
        )}

        {provider === 'webdav' && (
          <div className="grid gap-3 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border) sm:grid-cols-2">
            <label className="space-y-1 text-xs sm:col-span-2">
              <span className="text-faint">{t('s4.el.backup.webdav.url')}</span>
              <input
                className="input w-full"
                placeholder="https://cloud.example.com/remote.php/dav/files/me/learning-hub-sync.json"
                value={cfg['url'] ?? ''}
                onChange={(e) => updateCfg('url', e.target.value)}
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-faint">{t('s4.el.backup.webdav.username')}</span>
              <input
                className="input w-full"
                placeholder={t('s4.el.backup.webdav.username.placeholder')}
                value={cfg['username'] ?? ''}
                onChange={(e) => updateCfg('username', e.target.value)}
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-faint">{t('s4.el.backup.webdav.password')}</span>
              <input
                type="password"
                className="input w-full"
                placeholder={cfg['password'] || t('s4.el.backup.webdav.password.placeholder')}
                value={cfg['password']?.includes('••••') ? '' : (cfg['password'] ?? '')}
                onChange={(e) => updateCfg('password', e.target.value)}
              />
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            className="btn"
            disabled={!syncConfigLoaded || provider === 'none' || runSyncMutation.isPending}
            onClick={() => runSyncMutation.mutate('sync')}
          >
            <RefreshCw className={`h-4 w-4 ${runSyncMutation.isPending ? 'animate-spin' : ''}`} />{' '}
            {runSyncMutation.isPending
              ? t('s4.el.backup.sync.now.pending')
              : t('s4.el.backup.sync.now')}
          </button>
          <button
            className="btn-ghost"
            disabled={!syncConfigLoaded || saveSyncMutation.isPending}
            onClick={() => saveSyncMutation.mutate()}
          >
            {saveSyncMutation.isPending
              ? t('s4.el.backup.sync.save.pending')
              : t('s4.el.backup.sync.save')}
          </button>
          {syncConfigLoaded && provider !== 'none' && (
            <>
              <button
                className="btn-ghost"
                disabled={runSyncMutation.isPending}
                onClick={() => runSyncMutation.mutate('test')}
              >
                {t('s4.el.backup.sync.test')}
              </button>
              <button
                className="btn-ghost"
                disabled={runSyncMutation.isPending}
                onClick={() => runSyncMutation.mutate('pull')}
              >
                {t('s4.el.backup.sync.pull')}
              </button>
              <button
                className="btn-ghost"
                disabled={runSyncMutation.isPending}
                onClick={() => runSyncMutation.mutate('push')}
              >
                {t('s4.el.backup.sync.push')}
              </button>
            </>
          )}
        </div>

        {syncFeedback && (
          <div
            className={`flex items-center gap-2 rounded-lg border p-2.5 text-xs ${
              syncFeedback.kind === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-status-success-text'
                : 'border-rose-500/40 bg-rose-500/10 text-danger-text'
            }`}
          >
            {syncFeedback.kind === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span>{syncFeedback.text}</span>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-tertiary">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-status-success-text" />
          <span>{t('s4.el.backup.sync.footnote')}</span>
        </div>
      </div>

      <SyncActivityCard />

      {/* import drop zone */}
      <div className="panel space-y-3">
        <SectionHeader
          title={t('s4.el.backup.import.title')}
          action={
            <input
              className="input max-w-[240px] text-xs"
              aria-label={t('s4.el.backup.import.deckName.placeholder')}
              placeholder={t('s4.el.backup.import.deckName.placeholder')}
              value={deckName}
              onChange={(e) => setDeckName(e.target.value)}
            />
          }
        />
        <div
          className={`flex flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
            dragging
              ? 'border-indigo-500 bg-indigo-600/10'
              : 'border-neutral-300 text-tertiary dark:border-(--hub-border)'
          }`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <Upload className="h-6 w-6" />
          <div className="text-sm">
            {t('s4.el.backup.import.drop.lead')}{' '}
            <code
              dir="ltr"
              className="rounded bg-neutral-100 px-1.5 py-0.5 dark:bg-(--hub-panel-2)"
            >
              .apkg
            </code>
            ,{' '}
            <code
              dir="ltr"
              className="rounded bg-neutral-100 px-1.5 py-0.5 dark:bg-(--hub-panel-2)"
            >
              .txt
            </code>{' '}
            {t('s4.el.backup.import.drop.or')}{' '}
            <code
              dir="ltr"
              className="rounded bg-neutral-100 px-1.5 py-0.5 dark:bg-(--hub-panel-2)"
            >
              .json
            </code>{' '}
            {t('s4.el.backup.import.drop.tail')}
          </div>
          <div className="text-xs text-tertiary">{t('s4.el.backup.import.drop.hint')}</div>
          <button
            className="btn-ghost [@media(pointer:coarse)]:min-h-11"
            onClick={() => fileRef.current?.click()}
            disabled={importMutation.isPending}
          >
            <FileUp className="h-4 w-4" />{' '}
            {importMutation.isPending
              ? t('s4.el.backup.import.choose.pending')
              : t('s4.el.backup.import.choose')}
          </button>
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            accept=".apkg,.txt,.json"
            onChange={(e) => {
              for (const file of Array.from(e.target.files ?? [])) void handleFile(file)
              e.target.value = ''
            }}
          />
        </div>
        {pending && (
          <ImportPreview
            fileName={pending.fileName}
            deckName={preview?.deckName ?? (deckName || t('s4.el.backup.import.newDeck'))}
            headline={previewSummary?.headline ?? t('s4.el.backup.import.reading')}
            warning={previewSummary?.warning ?? null}
            samples={preview?.samples ?? []}
            rejections={preview?.rejections}
            confirmLabel={t('s4.el.backup.import.confirm')}
            cancelLabel={t('s4.el.backup.import.cancel')}
            busy={!preview || importMutation.isPending}
            importing={importMutation.isPending}
            onConfirm={() =>
              importMutation.mutate({
                kind: pending.kind,
                payload: pending.payload,
                deckName: deckName || undefined,
              })
            }
            onCancel={() => {
              setPending(null)
              setPreview(null)
              previewMutation.reset()
            }}
          />
        )}
        <ImportUndoPanel />
        {status.length > 0 && (
          <div className="space-y-1">
            {status.map((line, i) => (
              <StatusLineView key={i} line={line} />
            ))}
          </div>
        )}
        {lastRejections && (
          <ImportRejections
            rejections={lastRejections.rows}
            truncated={lastRejections.truncated}
            total={lastRejections.total}
            title={t('l6.importRejections.title')}
            moreLabel={t('l6.importRejections.more', {
              n: lastRejections.total - lastRejections.rows.length,
            })}
            reasonFieldLabel={(field) => t('l6.importRejections.reason.field', { field })}
            reasonWholeLabel={t('l6.importRejections.reason.whole')}
            reasonUnknownLabel={t('l6.importRejections.reason.unknownFormat')}
          />
        )}
      </div>

      {/* per-deck export */}
      <div className="panel space-y-3">
        <SectionHeader
          icon={Download}
          title={t('s4.el.backup.export.title')}
          action={
            decks.isError || decks.isLoading ? undefined : (
              <span className="text-xs text-tertiary">
                {/* The number is drawn once, by the count-up span; the message after it is the
                    word only. Using the counted message here printed the number twice ("3 3 decks"),
                    and the count-up animation is not this fix's business. */}
                <span ref={deckCountRef}>{decks.data?.decks.length ?? 0}</span>{' '}
                {t('s4.el.backup.export.decks', { count: decks.data?.decks.length ?? 0 })}
              </span>
            )
          }
        />
        {decks.isLoading ? (
          <div className="space-y-2" aria-hidden>
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
          </div>
        ) : decks.isError ? (
          <Callout tone="danger" title={t('s4.el.backup.export.loadError')}>
            {localizedFailureText('load', decks.error, t('s4.el.failure.what.decks'), t)}
          </Callout>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-(--hub-panel-2)">
            {(decks.data?.decks ?? []).map((d) => (
              <div key={d.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                <span className="min-w-0 flex-1 truncate">
                  {d.emoji} {d.name}
                </span>
                <span className="text-xs text-tertiary">
                  {t('s4.el.backup.export.cards', { count: d.total })}
                </span>
                <button
                  className="btn-ghost [@media(pointer:coarse)]:min-h-11"
                  onClick={() =>
                    void apiDownload(`/api/export?deckId=${d.id}&format=txt`, `${d.name}.anki.txt`)
                  }
                >
                  <FileUp className="h-3.5 w-3.5" /> {t('s4.el.backup.export.ankiTxt')}
                </button>
                <button
                  className="btn-ghost [@media(pointer:coarse)]:min-h-11"
                  onClick={() =>
                    void apiDownload(
                      `/api/export?deckId=${d.id}&format=json`,
                      `${d.name}.deck.json`,
                    )
                  }
                >
                  <FileJson className="h-3.5 w-3.5" /> JSON
                </button>
              </div>
            ))}
            {decks.data && decks.data.decks.length === 0 && (
              <EmptyState
                icon={<Download className="h-6 w-6" aria-hidden />}
                title={t('s4.el.backup.export.empty.title')}
              >
                {t('s4.el.backup.export.empty.pre')}
                <Link href="/decks" className="underline">
                  {t('s4.el.backup.export.empty.link')}
                </Link>
                {t('s4.el.backup.export.empty.post')}
              </EmptyState>
            )}
          </div>
        )}
      </div>

      {/* whole-db merge / restore */}
      <div className="panel space-y-3">
        <SectionHeader icon={DatabaseBackup} title={t('s4.el.backup.restore.title')} />
        <p className="flex flex-wrap gap-3 text-sm">
          <Link className="underline" href="/backup/safety">
            {t('s4.el.backup.link.safety')}
          </Link>
          <Link className="underline" href="/backup/legacy-scan">
            {t('s4.el.backup.link.legacy')}
          </Link>
        </p>
        <p className="text-xs text-tertiary">
          {t('s4.el.backup.restore.body.pre')}
          <code dir="ltr" className="rounded px-1">
            .json
          </code>
          {t('s4.el.backup.restore.body.mid')}
        </p>
        <div>
          <button
            className="btn-ghost [@media(pointer:coarse)]:min-h-11"
            onClick={() => restoreRef.current?.click()}
            disabled={restoreMutation.isPending}
          >
            <Upload className="h-4 w-4" /> {t('s4.el.backup.restore.choose')}
          </button>
          <input
            ref={restoreRef}
            type="file"
            className="hidden"
            accept=".json,application/json"
            onChange={(e) => {
              for (const file of Array.from(e.target.files ?? [])) void handleFile(file)
              e.target.value = ''
            }}
          />
        </div>
        {restoreMutation.isPending && (
          <div className="text-xs text-tertiary">{t('s4.el.backup.restore.processing')}</div>
        )}
      </div>

      {/* confirm dialog with Smart Merge (Recommended) + Replace All */}
      <AlertDialog
        open={pendingBackup !== null}
        onOpenChange={(open) => {
          if (!open && !restoreMutation.isPending) {
            setPendingBackup(null)
            setRestorePassphrase('')
            invalidateInspection()
          }
        }}
      >
        <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-lg font-bold">
              <GitMerge className="h-5 w-5 text-indigo-400" /> {t('s4.el.backup.dialog.title')}
            </AlertDialogTitle>
            {pendingBackup?.encrypted ? (
              <AlertDialogDescription>
                <bdi dir="auto" className="font-medium text-strong">
                  {pendingBackup.name}
                </bdi>
                {t('s4.el.backup.dialog.encrypted.pre')}
                <span className="text-status-success-text">AES-256-GCM E2EE</span>
                {t('s4.el.backup.dialog.encrypted.post')}
              </AlertDialogDescription>
            ) : (
              <AlertDialogDescription>
                <bdi dir="auto" className="font-medium text-strong">
                  {pendingBackup?.name}
                </bdi>
                {t('s4.el.backup.dialog.plain.mid')}
                {pendingBackup?.rows ?? 0}
                {t('s4.el.backup.dialog.plain.post', { tables: pendingBackup?.tables ?? 0 })}
              </AlertDialogDescription>
            )}
          </AlertDialogHeader>

          {pendingBackup?.encrypted && (
            <div className="space-y-2 text-sm">
              <input
                type="password"
                className="input w-full"
                placeholder={t('s4.el.backup.dialog.passphrase.placeholder')}
                value={restorePassphrase}
                aria-label={t('s4.el.backup.dialog.passphrase.aria')}
                disabled={restoreMutation.isPending}
                onChange={(e) => {
                  setRestorePassphrase(e.target.value)
                  invalidateInspection()
                }}
              />
            </div>
          )}

          <BackupInspectionPanel
            key={inspection.id}
            state={inspection}
            busy={restoreMutation.isPending}
            onInspect={() => void inspectPendingBackup()}
            onRestore={(mode) => {
              if (!pendingBackup || !canRestoreBackup(inspection, restoreMutation.isPending)) return
              restoreMutation.mutate({
                mode,
                data: pendingBackup.data,
                passphrase: restorePassphrase || undefined,
              })
            }}
          />
          <AlertDialogCancel disabled={restoreMutation.isPending}>
            {t('s4.el.backup.dialog.cancel')}
          </AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    </MotionSurface>
  )
}
