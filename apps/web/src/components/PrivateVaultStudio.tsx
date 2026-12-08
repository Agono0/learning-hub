'use client'

/**
 * Private vault screen (spec 27). Three states: no vault yet, locked, unlocked.
 * All crypto and rules live in `@/lib/private-vault-controller`; this file only
 * draws the state and forwards input. Calm by design: one primary action per
 * state, plain wording, an honest limits panel, keyboard and screen reader paths,
 * and mirrored layout in Arabic (logical spacing only, no left/right classes).
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ACCESS_LOG_KEY, SecretClipboard } from '@learning-hub/core/private-vault/clipboard'
import { WATERMARK_OPACITY, watermarkText } from '@learning-hub/core/private-vault/watermark'
import { captureLimitKeys } from '@learning-hub/core/private-vault/capture-note'
import { appendAccessRow, type AccessRow } from '@learning-hub/core/private-vault/access-log'
import { Copy, KeyRound, Lock, LockOpen, Plus, Settings2, ShieldAlert, Trash2 } from 'lucide-react'
import { VaultShredDialog } from './VaultShredDialog'
import {
  Button,
  Callout,
  EmptyState,
  PageHeader,
  Skeleton,
  TextArea,
  TextField,
  Toggle,
} from '@/ui'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { readDeviceStorage } from '@/lib/device-storage'
import { apiGet } from '@/lib/transport'
import { VaultActivity } from '@/components/VaultActivity'
import { RecoveryKeyDialog } from '@/components/RecoveryKeyDialog'
import { VaultSearch } from './VaultSearch'
import { useAppFormatters } from '@/lib/format'
import {
  MAX_BODY_LENGTH,
  MAX_TITLE_LENGTH,
  MIN_PASSPHRASE_LENGTH,
  PrivateVaultController,
  waitParts,
  type VaultItem,
  type VaultStatus,
} from '@/lib/private-vault-controller'
import { vaultEpochReporter } from '@/lib/vault-epoch-reporter'
import {
  pinVaultHistoryVersion,
  readVaultHistoryOutcome,
  setVaultHistoryLimit,
  toVersionRecords,
  vaultHistoryMirror,
  type VaultHistoryView,
} from '@/lib/vault-history-client'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { writeClipboardText } from '@/lib/clipboard'
import '@/ui/lane-catalogs/subsets/src-components--l5-security-vault'
import '@/ui/lane-catalogs/subsets/src-components--vlt-epoch'
import { VaultArchivePanel } from './VaultArchivePanel'
import { VaultHistoryPanel } from './VaultHistoryPanel'
import { type VersionRecord } from '@learning-hub/core/private-vault/versions'
import { type OutageKind } from '@learning-hub/core/private-vault/errors'
import { formatAppSize } from '@/lib/format'

/**
 * The sentence for an outage case (ENC-433), as three literal lookups.
 *
 * Written out rather than `t(errorCopy(kind).template)` for a reason that cost a day: the surface
 * catalog generator attributes the keys a component paints by reading `t('...')` literals, so a key
 * that arrives through a variable is painted and invisible at once, and the lane that owns it is
 * never added to this surface. A key with no registration renders as itself. If a fourth case is ever
 * added, it goes here as a literal too.
 */
function outageSentence(t: (key: string) => string, kind: OutageKind): string {
  switch (kind) {
    case 'network':
      return t('secrets.error.network')
    case 'service':
      return t('secrets.error.service')
    case 'refused':
      return t('secrets.error.refused')
  }
}
import { VaultCsvImport } from './VaultCsvImport'
import { VaultExpiryField } from './VaultExpiryField'
import { VaultTotpCode } from './VaultTotpCode'
import type { Expiry } from '@learning-hub/core/vault-items/lifecycle'
import { useSessionKind } from '@/lib/capture-session'

/**
 * The last name the shell gave for the signed-in person, kept on the device so a save made offline
 * still says who wrote it. Nothing writes this except a successful read of `/api/me`.
 */
const ACTOR_KEY = 'vault.actor.handle'

const IDLE_CHOICES = [30_000, 60_000, 120_000, 300_000, 900_000, 1_800_000]
const BACKGROUND_CHOICES = [0, 15_000, 60_000, 300_000]

let secretClipboard: SecretClipboard | null = null
/** One clipboard guard per page so a pending clear survives closing the editor (ENC-094). */
function getSecretClipboard(): SecretClipboard {
  if (!secretClipboard) {
    secretClipboard = new SecretClipboard({
      write: (text) =>
        writeClipboardText(text).then((ok) => {
          if (!ok) throw new Error()
        }),
      read: () => navigator.clipboard.readText(),
      sensitiveMarker: false,
      setTimer: (fn, ms) => window.setTimeout(fn, ms),
      clearTimer: (h) => window.clearTimeout(h as number),
      now: () => Date.now(),
      log: (row: AccessRow) => {
        appendAccessRow(window.localStorage, ACCESS_LOG_KEY, row)
      },
    })
  }
  return secretClipboard
}

function makeController(): PrivateVaultController {
  return new PrivateVaultController({
    storage: window.localStorage,
    now: () => Date.now(),
    mono: () => performance.now(),
    // A reload restarts the monotonic clock, so each page load is a new boot id and a saved wait applies in full.
    bootId: crypto.randomUUID(),
    newId: () => crypto.randomUUID(),
    // ENC-294: the device writes its wrap when the vault unlocks, so a removal has real wraps to
    // delete and move instead of reporting zero in the audit row.
    epoch: vaultEpochReporter,
    // ENC-388: the history this device already had is handed over once, at unlock, so a person who
    // saved versions before the server kept any does not lose them. The controller holds the key and
    // seals each version; this is only where the sealed batch goes.
    historyMirror: vaultHistoryMirror(),
  })
}

/**
 * The vault's lock and reveal-failure words as keys the surface generator can see:
 * it resolves a literal map bound to a name containing `KEY`, and it cannot see a
 * key that arrives in a state variable - which is why these painted as keys on an
 * Arabic screen, in the copy a person reads when the vault will not open.
 *
 * The state holds the controller's own code, not a catalog key, so the map is the
 * one place that knows the key.
 */
const LOCK_NOTE_KEYS: Record<string, string> = {
  idle: 'secrets.lock.idle',
  background: 'secrets.lock.background',
  manual: 'secrets.lock.manual',
}

const REVEAL_ERROR_KEYS: Record<string, string> = {
  locked: 'secrets.error.locked',
  not_found: 'secrets.error.locked',
  wrap_older_than_content: 'vaultepoch.reveal.behind',
}

export function PrivateVaultStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const fmt = useAppFormatters()
  const [ctl, setCtl] = useState<PrivateVaultController | null>(null)
  const [status, setStatus] = useState<VaultStatus>('none')
  const [unreadable, setUnreadable] = useState(false)
  const [tickWait, setTickWait] = useState(0)
  const [lockNote, setLockNote] = useState<string | null>(null)
  const [noteOpen, setNoteOpen] = useState(false)
  const [unlockNotice, setUnlockNotice] = useState<string | null>(null)
  /** The recovery key, held only while the one-shot dialog is open. Never stored. */
  const [recoveryDisplay, setRecoveryDisplay] = useState<string | null>(null)
  const [wiped, setWiped] = useState(false)

  /** The sealed envelope as a file (#2383). Nothing is decrypted, so the copy needs the passphrase. */
  const downloadEnvelope = () => {
    const raw = ctl?.exportEnvelope()
    if (!raw) return
    const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `private-vault-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  useEffect(() => {
    let c: PrivateVaultController
    try {
      c = makeController()
    } catch {
      // Storage blocked (private mode): the screen explains instead of failing silently.
      setUnreadable(true)
      return
    }
    setCtl(c)
    const sync = () => {
      setStatus(c.status())
      setUnreadable(c.isUnreadable())
      setTickWait(c.waitMs())
    }
    sync()
    const off = c.subscribe(sync)
    const touch = () => c.touch()
    const onVis = () => c.setBackground(document.visibilityState === 'hidden')
    window.addEventListener('pointerdown', touch)
    window.addEventListener('keydown', touch)
    document.addEventListener('visibilitychange', onVis)
    const timer = window.setInterval(() => {
      const reason = c.tick()
      if (reason) {
        setLockNote(reason === 'idle' ? 'idle' : reason === 'background' ? 'background' : 'manual')
      }
      setTickWait(c.waitMs())
    }, 1000)
    return () => {
      off()
      window.removeEventListener('pointerdown', touch)
      window.removeEventListener('keydown', touch)
      document.removeEventListener('visibilitychange', onVis)
      window.clearInterval(timer)
      // Leaving the page locks the vault: the key never outlives the screen.
      c.lock('manual')
    }
  }, [])

  // A guest or kiosk tab is a shared device (spec 27.14), so the vault keeps the shared lock times
  // there: a hidden tab locks in 30 s and an idle one in five minutes.
  const sessionKind = useSessionKind()
  useEffect(() => {
    ctl?.setSharedSession(sessionKind !== 'account')
  }, [ctl, sessionKind])

  if (!ctl) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('secrets.title')} subtitle={t('secrets.subtitle')} />
        {unreadable ? (
          <Callout tone="warning">{t('secrets.unlock.unreadable')}</Callout>
        ) : (
          <Skeleton className="h-48 w-full" />
        )}
      </div>
    )
  }

  return (
    <MotionSurface id="studio.private-vault" className="mx-auto w-full max-w-3xl space-y-6">
      <PageHeader
        title={t('secrets.title')}
        subtitle={t('secrets.subtitle')}
        icon={<KeyRound className="h-7 w-7 text-ac-text" aria-hidden />}
        actions={
          status === 'unlocked' ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="ghost"
                data-testid="pv-capture-toggle"
                icon={<ShieldAlert className="h-4 w-4" aria-hidden />}
                aria-expanded={noteOpen}
                onClick={() => setNoteOpen((o) => !o)}
              >
                {t('secrets.capture.action')}
              </Button>
              <Button
                variant="secondary"
                icon={<Lock className="h-4 w-4" aria-hidden />}
                onClick={() => {
                  setLockNote('manual')
                  ctl.lock('manual')
                }}
              >
                {t('secrets.toolbar.lock')}
              </Button>
            </div>
          ) : undefined
        }
      />

      {wiped && <Callout tone="warning">{t('secrets.unlock.wiped')}</Callout>}
      {unreadable && status !== 'unlocked' && (
        <Callout tone="warning">{t('secrets.unlock.unreadable')}</Callout>
      )}

      {status === 'unlocked' && noteOpen && <CaptureNote t={t} />}
      {status === 'none' && !unreadable && (
        <CreateForm
          ctl={ctl}
          t={t}
          onCreated={(recoveryDisplay) => {
            setWiped(false)
            setRecoveryDisplay(recoveryDisplay)
          }}
        />
      )}
      {recoveryDisplay ? (
        <RecoveryKeyDialog
          open
          recoveryKey={recoveryDisplay}
          locale={locale ?? 'en'}
          limit={t('secrets.recovery.limit')}
          onClose={({ confirmed }) => {
            if (confirmed) ctl.confirmRecovery()
            setRecoveryDisplay(null)
          }}
        />
      ) : null}
      {status === 'locked' && (
        // ENC-111 rule 3: the locked surface says locked. It is not an empty result set.
        <VaultSearch locked items={[]} />
      )}
      {status === 'locked' && (
        <UnlockForm
          ctl={ctl}
          t={t}
          fmtTime={(d) => fmt.time(d)}
          wait={tickWait}
          lockNote={lockNote}
          onNotice={setUnlockNotice}
          onWiped={() => setWiped(true)}
        />
      )}
      {status === 'unlocked' && (
        <Unlocked
          ctl={ctl}
          t={t}
          fmt={fmt}
          notice={unlockNotice}
          onDismissNotice={() => setUnlockNotice(null)}
        />
      )}

      <LimitsPanel t={t} onExport={downloadEnvelope} vault={status} />
    </MotionSurface>
  )
}

type T = (k: string, p?: Record<string, string | number>) => string

function waitText(t: T, ms: number): string {
  const p = waitParts(ms)
  return t(p.unit === 'seconds' ? 'secrets.settings.seconds' : 'secrets.settings.minutes', {
    n: p.n,
  })
}

function CreateForm({
  ctl,
  t,
  onCreated,
}: {
  ctl: PrivateVaultController
  t: T
  onCreated: (recoveryDisplay: string) => void
}) {
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const r = await ctl.create(pw, confirm)
    setBusy(false)
    if (r.ok) {
      setPw('')
      setConfirm('')
      onCreated(r.recoveryDisplay)
      return
    }
    setError(
      r.error === 'passphrase_short'
        ? t('secrets.error.short', { n: MIN_PASSPHRASE_LENGTH })
        : r.error === 'passphrase_mismatch'
          ? t('secrets.error.mismatch')
          : t('secrets.error.exists'),
    )
  }

  return (
    <form onSubmit={submit} className="panel space-y-4" aria-labelledby="pv-create-h">
      <div>
        <h2 id="pv-create-h" className="text-lg font-semibold text-strong">
          {t('secrets.create.heading')}
        </h2>
        <p className="mt-1 text-sm text-secondary">{t('secrets.create.intro')}</p>
      </div>
      <TextField
        label={t('secrets.field.passphrase')}
        data-testid="pv-passphrase"
        hint={t('secrets.field.passphraseHint', { n: MIN_PASSPHRASE_LENGTH })}
        type="password"
        autoComplete="new-password"
        autoFocus
        value={pw}
        onChange={(e) => setPw(e.target.value)}
      />
      <TextField
        label={t('secrets.field.confirm')}
        data-testid="pv-confirm"
        type="password"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        error={error ?? undefined}
      />
      <div aria-live="polite" className="sr-only">
        {error}
      </div>
      <Button
        type="submit"
        data-testid="pv-create"
        loading={busy}
        disabled={pw === '' || confirm === ''}
      >
        {t('secrets.create.action')}
      </Button>
    </form>
  )
}

function UnlockForm({
  ctl,
  t,
  fmtTime,
  wait,
  lockNote,
  onNotice,
  onWiped,
}: {
  ctl: PrivateVaultController
  t: T
  fmtTime: (d: Date) => string
  wait: number
  lockNote: string | null
  onNotice: (s: string | null) => void
  onWiped: () => void
}) {
  const [pw, setPw] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // The second way in (ENC-060). Shown only when the vault has a recovery slot, so a vault made
  // before the slot existed never offers a door that is not there.
  const [useRecovery, setUseRecovery] = useState(false)
  const [recoveryInput, setRecoveryInput] = useState('')
  const canUseRecovery = ctl.hasRecovery()
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const secret = useRecovery ? recoveryInput : pw
    if (wait > 0 || secret === '') return
    setBusy(true)
    setError(null)
    const r = useRecovery ? await ctl.unlockWithRecovery(secret) : await ctl.unlock(pw)
    setBusy(false)
    if (useRecovery) setRecoveryInput('')
    else setPw('')
    if (r.ok) {
      onNotice(
        r.notice
          ? t('secrets.unlock.notice', {
              count: r.notice.wrongCount,
              time: fmtTime(new Date(r.notice.lastWrongWallMs)),
            })
          : null,
      )
      return
    }
    if (r.error === 'wrong') {
      if (r.wiped) onWiped()
      else setError(useRecovery ? t('secrets.recovery.wrong') : t('secrets.unlock.wrong'))
    } else if (r.error === 'wait') setError(null)
    else if (r.error === 'no_recovery') setError(t('secrets.recovery.noSlot'))
    else if (r.error === 'unreadable') setError(t('secrets.unlock.unreadable'))
  }

  return (
    <form onSubmit={submit} className="panel space-y-4" aria-labelledby="pv-unlock-h">
      <h2 id="pv-unlock-h" className="flex items-center gap-2 text-lg font-semibold text-strong">
        <Lock className="h-5 w-5 text-tertiary" aria-hidden />
        {t('secrets.unlock.heading')}
      </h2>
      {lockNote && (
        <p className="text-sm text-secondary">{t(LOCK_NOTE_KEYS[lockNote] ?? lockNote)}</p>
      )}
      {useRecovery ? (
        <TextField
          autoFocus
          label={t('secrets.recovery.field')}
          dir="ltr"
          autoComplete="off"
          value={recoveryInput}
          disabled={wait > 0}
          onChange={(e) => setRecoveryInput(e.target.value)}
          hint={t('secrets.recovery.fieldHint')}
          error={error ?? undefined}
        />
      ) : (
        <TextField
          autoFocus
          label={t('secrets.field.passphrase')}
          type="password"
          autoComplete="current-password"
          value={pw}
          disabled={wait > 0}
          onChange={(e) => setPw(e.target.value)}
          error={error ?? undefined}
        />
      )}
      <div aria-live="polite" className="text-sm text-secondary">
        {wait > 0 ? t('secrets.unlock.wait', { time: waitText(t, wait) }) : ''}
      </div>
      <Button
        type="submit"
        loading={busy}
        disabled={wait > 0 || (useRecovery ? recoveryInput === '' : pw === '')}
        icon={<LockOpen className="h-4 w-4" aria-hidden />}
      >
        {wait > 0
          ? t('secrets.unlock.waitShort', { time: waitText(t, wait) })
          : useRecovery
            ? t('secrets.recovery.action')
            : t('secrets.unlock.action')}
      </Button>
      {canUseRecovery ? (
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setUseRecovery((v) => !v)
            setError(null)
          }}
        >
          {useRecovery ? t('secrets.recovery.back') : t('secrets.recovery.use')}
        </Button>
      ) : null}
    </form>
  )
}

function Unlocked({
  ctl,
  t,
  fmt,
  notice,
  onDismissNotice,
}: {
  ctl: PrivateVaultController
  t: T
  fmt: ReturnType<typeof useAppFormatters>
  notice: string | null
  onDismissNotice: () => void
}) {
  const [items, setItems] = useState<VaultItem[] | null>(null)
  const [damaged, setDamaged] = useState(0)
  const [editing, setEditing] = useState<VaultItem | 'new' | null>(null)
  const [showSettings, setShowSettings] = useState(false)

  const refresh = useCallback(async () => {
    setItems(await ctl.list())
    setDamaged(await ctl.damagedCount())
  }, [ctl])

  useEffect(() => {
    void refresh()
    return ctl.subscribe(() => void refresh())
  }, [ctl, refresh])

  return (
    <div className="space-y-4">
      {notice && (
        <Callout tone="warning">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{notice}</span>
            <Button variant="ghost" onClick={onDismissNotice}>
              {t('secrets.editor.cancel')}
            </Button>
          </div>
        </Callout>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-strong">{t('secrets.list.heading')}</h2>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            data-testid="pv-settings-toggle"
            icon={<Settings2 className="h-4 w-4" aria-hidden />}
            aria-expanded={showSettings}
            onClick={() => setShowSettings((s) => !s)}
          >
            {t('secrets.toolbar.settings')}
          </Button>
          <Button
            data-testid="pv-new"
            icon={<Plus className="h-4 w-4" aria-hidden />}
            onClick={() => setEditing('new')}
          >
            {t('secrets.toolbar.new')}
          </Button>
        </div>
      </div>

      {showSettings && <SettingsPanel ctl={ctl} t={t} />}

      {/* ENC-033/ENC-111: the search box lives in the unlocked session, over the items already
          decrypted here; nothing is indexed to disk and no query leaves the device. */}
      {items !== null && (
        <VaultSearch
          locked={false}
          items={items}
          onOpen={(id) => setEditing(items.find((item) => item.id === id) ?? null)}
        />
      )}

      {damaged > 0 && (
        <Callout tone="warning">{t('secrets.list.damaged', { count: damaged })}</Callout>
      )}

      {items === null ? (
        <Skeleton className="h-24 w-full" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ShieldAlert className="h-8 w-8" aria-hidden />}
          title={t('secrets.list.emptyTitle')}
          action={<Button onClick={() => setEditing('new')}>{t('secrets.toolbar.new')}</Button>}
        >
          {t('secrets.list.emptyBody')}
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {items.map((it) => (
            <li key={it.id}>
              <button
                type="button"
                data-testid="pv-item"
                onClick={() => setEditing(it)}
                className="panel-inset flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-start transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] hover:-translate-y-px focus-visible:outline-2"
              >
                <span className="min-w-0 truncate font-medium text-strong" dir="auto">
                  {it.title || t('secrets.list.untitled')}
                </span>
                <span className="shrink-0 text-xs text-tertiary">
                  {fmt.date(new Date(it.updatedAt), { dateStyle: 'medium' })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <Editor
          key={editing === 'new' ? 'new' : editing.id}
          ctl={ctl}
          t={t}
          fmt={fmt}
          item={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

function Editor({
  ctl,
  t,
  fmt,
  item,
  onClose,
}: {
  ctl: PrivateVaultController
  t: T
  fmt: ReturnType<typeof useAppFormatters>
  item: VaultItem | null
  onClose: () => void
}) {
  const [title, setTitle] = useState(item?.title ?? '')
  const [body, setBody] = useState(item?.body ?? '')
  const [expiry, setExpiry] = useState<Expiry | null>(item?.expiry ?? null)
  const vi = useAppTranslator()
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [id, setId] = useState<string | undefined>(item?.id)
  // An existing note opens masked (ENC-096). The body is not in the tree until the person
  // asks for it, and it leaves the tree again on close, lock or blur.
  const [revealed, setRevealed] = useState(item === null)
  const [revealedAt, setRevealedAt] = useState(() => Date.now())
  const { watermarkEnabled: markOn, watermarkHandle: markHandle } = ctl.settings()
  /** The message key a failed reveal shows, or null. Its own state, so "behind" is not "locked". */
  const [revealError, setRevealError] = useState<string | null>(null)
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'failed'>('idle')
  /**
   * The versions this item has, as the panel draws them.
   *
   * They come from the server when it answers, because a device-local list is a list that disagrees
   * with the database: a person on a second device, or one who restored this one, saw a history that
   * the store did not have. The device's own copy is the fallback for the case the vault is built
   * for - unlocked with no network - and the panel is told which of the two it is looking at.
   */
  const [versions, setVersions] = useState<VersionRecord[]>([])
  /** The server's answer for this item, or null when it did not answer (offline, no seat). */
  const [serverHistory, setServerHistory] = useState<VaultHistoryView | null>(null)
  /** Which of the three ENC-433 cases stopped the history read, or null when it answered. */
  const [historyOutage, setHistoryOutage] = useState<OutageKind | null>(null)
  /** The case the last save's upload failed on, so a save that never left the device says so. */
  const [syncOutage, setSyncOutage] = useState<OutageKind | null>(null)
  /**
   * A refusal the server reported for the count in force (ENC-1079 rule 1). It carries the same two
   * edges the panel's own clamp names, so the panel draws one sentence whichever side refused.
   */
  const [limitRefusal, setLimitRefusal] = useState<{ min: number; max: number } | null>(null)
  /** A pin the server refused, for the case a second device pinned first. */
  const [pinRefusal, setPinRefusal] = useState<{
    refusal: 'pin-limit' | 'missing'
    max: number
  } | null>(null)
  // The count this device asks an item to keep (ENC-1079 rule 7). It is the number as it was asked
  // for, not the number in force: the panel applies it and, when it is outside the range the rules
  // allow, shows the count in force with the sentence that says why. The server holds the number it
  // enforces; this one is what the settings screen shows and what is offered to the server once.
  const historyLimit = useStoredSetting<number>('vault.history.limit')
  /**
   * Who the shell says is signed in, so a version says who saved it. The vault is local, so this
   * cannot be a requirement: a read that fails leaves the cached name, and a device that has never
   * named anyone stamps nothing rather than inventing one.
   */
  const [actor, setActor] = useState<string | null>(() => readDeviceStorage(ACTOR_KEY))
  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const workspaceId =
          readDeviceStorage('pages-active-workspace') ??
          (await apiGet<{ memberships?: Array<{ workspaceId: string }> }>('/api/me'))
            .memberships?.[0]?.workspaceId
        if (!workspaceId) return
        const body = await apiGet<{ principal?: { handle?: string | null } | null }>(
          `/api/me?workspaceId=${encodeURIComponent(workspaceId)}`,
        )
        const handle = body.principal?.handle?.trim()
        if (!alive || !handle) return
        setActor(handle)
        try {
          window.localStorage.setItem(ACTOR_KEY, handle)
        } catch {
          // A device without storage still stamps this session's saves from memory.
        }
      } catch {
        // Offline, or a session with no seat: the cached name stands, or nothing does.
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  /**
   * Read one item's history: the server first, the device's own copy when the server did not answer.
   *
   * The two are told apart rather than merged. A merge would invent versions neither store holds, and
   * a silent fallback would show a stale list as if it were current.
   */
  const readHistoryFor = useCallback(
    async (itemId: string | undefined) => {
      if (!itemId) {
        setVersions([])
        setServerHistory(null)
        return
      }
      const vaultId = ctl.vaultId()
      if (!vaultId) {
        setServerHistory(null)
        setHistoryOutage(null)
        setVersions(ctl.versions(itemId))
        return
      }
      const outcome = await readVaultHistoryOutcome({ vaultId, itemId })
      if ('outage' in outcome) {
        // The device copy is still shown - the vault works offline - but the screen now says which
        // of the three things happened, because "no connection" and "the server refused" ask the
        // person for different next steps (ENC-433).
        setHistoryOutage(outcome.outage)
        setServerHistory(null)
        setVersions(ctl.versions(itemId))
        return
      }
      setHistoryOutage(null)
      setServerHistory(outcome.view)
      setVersions(toVersionRecords(outcome.view))
    },
    [ctl],
  )

  useEffect(() => {
    void readHistoryFor(id)
  }, [readHistoryFor, id])

  /**
   * Hand the count this device asks for to the server, once, when the server has never been told.
   *
   * Until it is, the count lives only on this device and the server applies its default: a person who
   * chose 50 versions would watch the store keep 200. The refusal the server answers with is kept, so
   * the panel can say which range the number left (ENC-1079 rule 1) instead of the choice quietly
   * becoming the nearest edge.
   */
  useEffect(() => {
    if (!serverHistory || serverHistory.limitStored) return
    if (typeof historyLimit !== 'number') return
    let alive = true
    void setVaultHistoryLimit(historyLimit).then((answer) => {
      if (!alive || !answer) return
      setLimitRefusal(answer.refusal === 'out-of-range' ? answer.params : null)
      void readHistoryFor(id)
    })
    return () => {
      alive = false
    }
  }, [serverHistory, historyLimit, id, readHistoryFor])
  const [copyNote, setCopyNote] = useState(false)

  const reveal = async () => {
    if (!id) return
    setRevealError(null)
    const r = await ctl.reveal(id)
    if (r.ok) {
      setTitle(r.item.title)
      setBody(r.item.body)
      setExpiry(r.item.expiry ?? null)
      setRevealedAt(Date.now())
      setRevealed(true)
      return
    }
    // A device behind the content is told so, with what to do about it; only a real lock says locked.
    setRevealError(r.error)
  }

  const hide = useCallback(() => {
    setRevealed(false)
    setBody('')
  }, [])

  useEffect(() => {
    if (!id) return
    const onBlur = () => hide()
    window.addEventListener('blur', onBlur)
    const unsub = ctl.subscribe(() => {
      if (ctl.status() !== 'unlocked') hide()
    })
    return () => {
      window.removeEventListener('blur', onBlur)
      unsub()
    }
  }, [ctl, hide, id])

  // Leaving the editor closes the item: a read-once item opened here is deleted now (ENC-075).
  useEffect(
    () => () => {
      if (id) void ctl.closeItem(id)
    },
    [ctl, id],
  )

  const copy = async () => {
    if (!id) return
    const r = await getSecretClipboard().copy(id, body)
    if (r.ok) {
      setCopyState('done')
      setCopyNote(r.showNote)
    } else {
      setCopyState('failed')
      setCopyNote(false)
    }
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setSaved(false)
    const r = await ctl.save({ id, title, body, expiry, author: actor })
    setBusy(false)
    if (r.ok) {
      setId(r.item.id)
      setSaved(true)
      // A save writes a version. The list below the editor is re-read after the new version is
      // handed to the server, so the row the save just wrote is in the list the panel draws rather
      // than appearing at the next unlock. A failed sync leaves the device copy as the fallback and
      // the item unstamped, so the next unlock uploads it.
      void (async () => {
        await ctl.syncItemHistory(r.item.id)
        // The save itself succeeded on this device. If the upload did not reach the server, the
        // person is told which case it was rather than left with a save that looks synced.
        setSyncOutage(ctl.lastSyncOutage())
        await readHistoryFor(r.item.id)
      })()
      return
    }
    const ERROR_KEYS: Record<string, string> = {
      title_empty: 'secrets.error.titleEmpty',
      too_long: 'secrets.error.tooLong',
      too_many: 'secrets.error.tooMany',
      not_found: 'secrets.error.notFound',
      locked: 'secrets.error.locked',
    }
    const own: Record<string, string> = {
      expiry_in_past: 'vaultitems.expiry.past',
      expiry_bad_date: 'vaultitems.expiry.badDate',
    }
    setError(own[r.error] ? vi.t(own[r.error]) : t(ERROR_KEYS[r.error] ?? 'secrets.error.locked'))
  }

  return (
    <form
      onSubmit={save}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
      className="panel space-y-4"
      aria-labelledby="pv-editor-h"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id="pv-editor-h" className="text-base font-semibold text-strong">
          {item ? t('secrets.editor.heading.edit') : t('secrets.editor.heading.new')}
        </h3>
        {item && (
          <span className="text-xs text-tertiary">
            {t('secrets.editor.updated', {
              time: fmt.date(new Date(item.updatedAt), { dateStyle: 'medium' }),
            })}
          </span>
        )}
      </div>
      <TextField
        label={t('secrets.editor.title')}
        data-testid="pv-title"
        value={title}
        maxLength={MAX_TITLE_LENGTH}
        autoFocus
        onChange={(e) => {
          setTitle(e.target.value)
          setSaved(false)
        }}
        error={error ?? undefined}
      />
      {revealed ? (
        <div className="relative">
          {markOn && (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 z-0 select-none whitespace-pre-line px-3 py-2 text-2xl font-semibold leading-tight"
              style={{ opacity: WATERMARK_OPACITY }}
              data-testid="pv-watermark"
            >
              {watermarkText({ handle: markHandle, atMs: revealedAt, locale: fmt.locale })}
            </span>
          )}
          <div className="relative z-10">
            <TextArea
              label={t('secrets.editor.body')}
              data-testid="pv-body"
              data-vault-secret=""
              value={body}
              rows={8}
              maxLength={MAX_BODY_LENGTH}
              onChange={(e) => {
                setBody(e.target.value)
                setSaved(false)
              }}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-2" data-testid="pv-masked">
          <span className="label">{t('secrets.editor.body')}</span>
          <p className="panel-inset rounded-2xl px-4 py-6 text-center text-sm text-secondary">
            {t('secrets.reveal.hidden')}
          </p>
          <Button
            type="button"
            variant="secondary"
            data-testid="pv-reveal"
            onClick={() => void reveal()}
          >
            {t('secrets.reveal.action')}
          </Button>
          {revealError && (
            <p data-testid="pv-reveal-error" className="text-sm text-[var(--danger-text)]">
              {t(REVEAL_ERROR_KEYS[revealError] ?? 'secrets.error.locked')}
            </p>
          )}
        </div>
      )}
      {revealed && <VaultTotpCode body={body} />}
      {historyOutage ? (
        <p role="status" data-testid="pv-history-outage" className="text-sm text-[var(--danger-text)]">
          {outageSentence(t, historyOutage)}
        </p>
      ) : null}
      {syncOutage ? (
        <p role="status" data-testid="pv-sync-outage" className="text-sm text-[var(--danger-text)]">
          {outageSentence(t, syncOutage)}
        </p>
      ) : null}
      {id && serverHistory === null ? (
        // The two lists are never merged and never silently swapped: a person looking at the copy
        // this device holds is told so, because that copy can be behind the one the server keeps.
        <p className="text-xs text-tertiary">{vi.t('vaultitems.history.localOnly')}</p>
      ) : null}
      {id ? (
        <VaultHistoryPanel
          itemId={id}
          versions={versions}
          // The server's count is the one a save applies, so it is the one the panel states. Without
          // an answer the device's own number stands, which is the only count an offline vault has.
          limit={serverHistory ? serverHistory.limit : historyLimit}
          limitRefusal={limitRefusal}
          pinRefusal={pinRefusal}
          canWrite
          locale={fmt.locale}
          formatSavedAt={(savedAt) =>
            fmt.date(new Date(savedAt), { dateStyle: 'medium', timeStyle: 'short' })
          }
          formatSize={formatAppSize}
          onPin={(version) => {
            if (!id) return
            const vaultId = ctl.vaultId()
            if (!vaultId) {
              if (ctl.pinVersion(id, version, true)) setVersions(ctl.versions(id))
              return
            }
            void (async () => {
              const answer = await pinVaultHistoryVersion({
                vaultId,
                itemId: id,
                version,
                pinned: true,
              })
              if (answer === null) {
                // The server did not answer: the device keeps the pin, and the next unlock mirrors it.
                if (ctl.pinVersion(id, version, true)) setVersions(ctl.versions(id))
                return
              }
              setPinRefusal(
                answer.refusal ? { refusal: answer.refusal, max: answer.params.max } : null,
              )
              // The device copy follows the server so an offline visit shows the same pins.
              ctl.pinVersion(id, version, answer.pinned)
              await ctl.syncItemHistory(id, { full: true })
              await readHistoryFor(id)
            })()
          }}
          // The range sentence is a standing message until the stored number is inside it, so it
          // carries the action that writes the count in force back and takes itself away. The count
          // in force is the server's now, so the accept writes it there as well as here.
          onAcceptLimit={(limit) => {
            writeStoredSetting('vault.history.limit', limit)
            void setVaultHistoryLimit(limit).then((answer) => {
              if (!answer) return
              setLimitRefusal(answer.refusal === 'out-of-range' ? answer.params : null)
              void readHistoryFor(id)
            })
          }}
          // A restore writes a new version of the note from the revision, so the editor shows what
          // the item now holds and the new version goes to the server like any other save.
          onRestore={(version) => {
            if (!id) return
            void ctl.restoreVersion(id, version).then(async (r) => {
              if (!r.ok) return
              setTitle(r.item.title)
              setBody(r.item.body)
              setExpiry(r.item.expiry ?? null)
              setRevealedAt(Date.now())
              setRevealed(true)
              await ctl.syncItemHistory(id)
              await readHistoryFor(id)
            })
          }}
        />
      ) : null}
      {revealed && (
        <VaultExpiryField
          value={expiry}
          onChange={(next) => {
            setExpiry(next)
            setSaved(false)
          }}
        />
      )}
      <div aria-live="polite" className="min-h-5 space-y-1 text-sm text-secondary">
        <div data-testid="pv-saved">{saved ? t('secrets.editor.saved') : ''}</div>
        {copyState === 'done' && <div>{t('secrets.copy.done', { n: 30 })}</div>}
        {copyState === 'done' && copyNote && <div>{t('secrets.copy.note')}</div>}
        {copyState === 'failed' && <div>{t('secrets.copy.failed')}</div>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <Button type="submit" data-testid="pv-save" loading={busy}>
            {busy ? t('secrets.editor.saving') : t('secrets.editor.save')}
          </Button>
          {id && revealed && (
            <Button
              type="button"
              variant="ghost"
              data-testid="pv-copy"
              icon={<Copy className="h-4 w-4" aria-hidden />}
              onClick={() => void copy()}
            >
              {t('secrets.copy.action')}
            </Button>
          )}
          <Button type="button" variant="ghost" data-testid="pv-close" onClick={onClose}>
            {t('secrets.editor.cancel')}
          </Button>
        </div>
        {id && !confirmDelete && (
          <Button
            type="button"
            variant="ghost"
            icon={<Trash2 className="h-4 w-4" aria-hidden />}
            onClick={() => setConfirmDelete(true)}
          >
            {t('secrets.editor.delete')}
          </Button>
        )}
        {id && confirmDelete && (
          <div
            className="flex items-center gap-2"
            role="alertdialog"
            aria-label={t('secrets.editor.deleteConfirm')}
          >
            <span className="text-sm text-secondary">{t('secrets.editor.deleteConfirm')}</span>
            <Button
              type="button"
              variant="danger"
              onClick={() => {
                ctl.remove(id)
                onClose()
              }}
            >
              {t('secrets.editor.deleteYes')}
            </Button>
            <Button type="button" variant="ghost" autoFocus onClick={() => setConfirmDelete(false)}>
              {t('secrets.editor.deleteNo')}
            </Button>
          </div>
        )}
      </div>
    </form>
  )
}

function SettingsPanel({ ctl, t }: { ctl: PrivateVaultController; t: T }) {
  const [, force] = useState(0)
  const { relock, wipeEnabled } = ctl.settings()
  const [oldPw, setOldPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)
  const [ack, setAck] = useState(false)
  const [shredOpen, setShredOpen] = useState(false)
  const { watermarkEnabled: watermarkOn, watermarkHandle: storedHandle } = ctl.settings()
  const [handle, setHandle] = useState(storedHandle)

  const label = useMemo(
    () => (ms: number) =>
      ms === 0
        ? t('secrets.settings.immediately')
        : ms < 60_000
          ? t('secrets.settings.seconds', { n: ms / 1000 })
          : t('secrets.settings.minutes', { n: ms / 60_000 }),
    [t],
  )

  const change = async (e: React.FormEvent) => {
    e.preventDefault()
    const r = await ctl.changePassphrase(oldPw, newPw, confirmPw)
    if (r.ok) {
      setOldPw('')
      setNewPw('')
      setConfirmPw('')
      setMsg({ tone: 'ok', text: t('secrets.settings.changed') })
      return
    }
    setMsg({
      tone: 'err',
      text:
        r.error === 'passphrase_short'
          ? t('secrets.error.short', { n: MIN_PASSPHRASE_LENGTH })
          : r.error === 'passphrase_mismatch'
            ? t('secrets.error.mismatch')
            : t('secrets.settings.changeWrong'),
    })
  }

  return (
    <section className="panel space-y-5" aria-labelledby="pv-settings-h">
      <h3 id="pv-settings-h" className="text-base font-semibold text-strong">
        {t('secrets.settings.heading')}
      </h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="label block">{t('secrets.settings.idle')}</span>
          <select
            className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-(--hub-border) dark:bg-(--hub-sunken)"
            value={relock.idleMs}
            onChange={(e) => {
              ctl.setRelock({ idleMs: Number(e.target.value) })
              force((n) => n + 1)
            }}
          >
            {IDLE_CHOICES.map((ms) => (
              <option key={ms} value={ms}>
                {label(ms)}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="label block">{t('secrets.settings.background')}</span>
          <select
            className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-(--hub-border) dark:bg-(--hub-sunken)"
            value={relock.backgroundMs}
            onChange={(e) => {
              ctl.setRelock({ backgroundMs: Number(e.target.value) })
              force((n) => n + 1)
            }}
          >
            {BACKGROUND_CHOICES.map((ms) => (
              <option key={ms} value={ms}>
                {label(ms)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <Toggle
        checked={wipeEnabled}
        label={t('secrets.settings.wipe', { n: 15 })}
        description={t('secrets.settings.wipeHint', { n: 15 })}
        onChange={(v: boolean) => {
          ctl.setWipeEnabled(v)
          force((n) => n + 1)
        }}
      />

      <form onSubmit={change} className="space-y-3">
        <h4 className="label">{t('secrets.settings.change')}</h4>
        <TextField
          label={t('secrets.settings.current')}
          type="password"
          autoComplete="current-password"
          value={oldPw}
          onChange={(e) => setOldPw(e.target.value)}
        />
        <TextField
          label={t('secrets.settings.new')}
          type="password"
          autoComplete="new-password"
          value={newPw}
          onChange={(e) => setNewPw(e.target.value)}
        />
        <TextField
          label={t('secrets.field.confirm')}
          type="password"
          autoComplete="new-password"
          value={confirmPw}
          onChange={(e) => setConfirmPw(e.target.value)}
        />
        <div aria-live="polite" className="min-h-5 text-sm text-secondary">
          {msg?.text}
        </div>
        <Button type="submit" variant="secondary" disabled={oldPw === '' || newPw === ''}>
          {t('secrets.settings.changeAction')}
        </Button>
      </form>

      <div className="space-y-2 border-t border-neutral-200/70 pt-4 dark:border-(--hub-border)">
        <h4 className="label">{t('secrets.settings.destroy')}</h4>
        <p className="text-sm text-tertiary">{t('secrets.settings.destroyHint')}</p>
        <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
          {t('secrets.settings.destroyAck')}
        </label>
        <Button variant="danger" disabled={!ack} onClick={() => setShredOpen(true)}>
          {t('secrets.settings.destroyAction')}
        </Button>
        <VaultShredDialog
          open={shredOpen}
          ctl={ctl}
          onClose={() => setShredOpen(false)}
          onErased={() => force((n) => n + 1)}
        />
      </div>
      <section className="space-y-2" aria-labelledby="pv-mark-h">
        <h4 id="pv-mark-h" className="text-sm font-semibold text-strong">
          {t('secrets.mark.heading')}
        </h4>
        <Toggle
          label={t('secrets.mark.toggle')}
          checked={watermarkOn}
          onChange={(on) => {
            ctl.setWatermarkEnabled(on)
            force((n) => n + 1)
          }}
        />
        {watermarkOn && (
          <TextField
            label={t('secrets.mark.handle')}
            value={handle}
            maxLength={40}
            onChange={(e) => {
              setHandle(e.target.value)
              ctl.setWatermarkHandle(e.target.value)
            }}
          />
        )}
        <p className="text-xs text-tertiary">{t('secrets.mark.hint')}</p>
      </section>
      <VaultCsvImport ctl={ctl} onImported={() => force((n) => n + 1)} />
      <VaultArchivePanel ctl={ctl} onImported={() => force((n) => n + 1)} />
      <VaultActivity ctl={ctl} t={t} />
    </section>
  )
}

/** What capture protection does not cover (ENC-093), one tap from the vault header. */
function CaptureNote({ t }: { t: T }) {
  return (
    <section
      className="panel-inset space-y-2 rounded-2xl px-4 py-4"
      aria-labelledby="pv-capture-h"
      data-testid="pv-capture-note"
    >
      <h2 id="pv-capture-h" className="label">
        {t('secrets.capture.action')}
      </h2>
      <p className="text-sm text-secondary">{t('secrets.capture.intro')}</p>
      <ul className="list-disc space-y-1 ps-5 text-sm text-secondary">
        {captureLimitKeys().map((key) => (
          <li key={key}>{t(key)}</li>
        ))}
      </ul>
      <p className="text-sm text-secondary">{t('secrets.capture.clipboard', { n: 30 })}</p>
      <p className="text-sm text-secondary">{t('secrets.capture.print')}</p>
    </section>
  )
}

function LimitsPanel({
  t,
  onExport,
  vault,
}: {
  t: T
  onExport?: () => void
  vault: VaultStatus
}) {
  return (
    <section className="panel-inset rounded-2xl px-4 py-4" aria-labelledby="pv-limits-h">
      <h2 id="pv-limits-h" className="label">
        {t('secrets.limits.heading')}
      </h2>
      <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-secondary">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <li key={n}>{t(`secrets.limits.${n}`)}</li>
        ))}
      </ul>
      {/* #2383: the one copy that survives clearing site data. #5936: the control stays on screen
          while the vault is locked, disabled, with the reason under it, rather than disappearing -
          a reader who is locked has to be able to see that the copy exists and what unlocks it. */}
      {onExport && vault !== 'none' && (
        <>
          <Button
            variant="secondary"
            className="mt-3"
            onClick={onExport}
            disabled={vault !== 'unlocked'}
            aria-describedby={vault === 'unlocked' ? 'pv-export-note' : 'pv-export-locked'}
          >
            {t('secrets.export.action')}
          </Button>
          <p
            id={vault === 'unlocked' ? 'pv-export-note' : 'pv-export-locked'}
            className="mt-2 text-xs text-tertiary"
          >
            {t(vault === 'unlocked' ? 'secrets.export.note' : 'secrets.export.locked')}
          </p>
        </>
      )}
    </section>
  )
}
