'use client'

/**
 * NotificationCenter — the user-managed delivery policy, on one screen.
 *
 * The catalog (channel names, descriptions, defaults) comes from
 * `@learning-hub/core/notification-center`; the server persists the policy;
 * decisions ("delivered" vs "suppressed: quiet hours") are recorded in an
 * append-only ledger and shown as the history feed. Every suppression reason
 * is inspectable — trust comes from transparency, not from pretending
 * nothing happened.
 *
 * Layout follows the UI signature: grouped channel sections (calm), one
 * master switch, one primary action per area, ≥44px targets, honest states.
 */
import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BellOff, Moon, SendHorizontal, Timer } from 'lucide-react'
import { Reveal } from '@/components/ui/reveal'
import { useArrivals } from '@/motion/use-arrivals'
import {
  DND_PRESETS,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CHANNEL_IDS,
  NOTIFICATION_CHANNELS,
  dndRemainingMs,
  nextDndUntil,
  type DndPreset,
  type NotificationChannelId,
  type NotificationPrefs,
} from '@learning-hub/core/notification-center'
import { Badge, Button, Callout, Panel, SelectField, TextField, Toggle, useAnnounce } from '@/ui'
import { PermissionGate } from '@/ui/PermissionGate'
import { apiGet, apiSend } from '@/lib/transport'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import {
  channelDescription as catalogChannelDescription,
  channelTitle as catalogChannelTitle,
} from '@/components/notification-channel-copy'
import { deliverLocalNotification } from '@/platform/permissions'
import { ChannelDetails, SuppressionFeed } from './NotificationExtras'
import { SnoozeButtons, SnoozedPanel } from './NotificationSnooze'
import { DigestPanel } from './NotificationDigest'
import { detectDeviceZone } from '@learning-hub/core/time-prefs/zone'
import { type NotificationLogEntry } from '@learning-hub/core/notification-center'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l3-designer-settings'

interface PrefsPayload {
  ok: boolean
  prefs: NotificationPrefs
  defaults: NotificationPrefs
  deliveredToday: number
}

interface LogPayload {
  ok: boolean
  /** The counts the delivery promise depends on, small samples kept as numbers. */
  counts?: {
    delivered?: { display: string; small: boolean; asOf: string }
    suppressed?: { display: string; small: boolean }
    byKey?: Record<string, { display: string; small: boolean }>
    sampleMinimum?: number
    boundary?: string
  }
  /** The words for each decision, in both app languages, from the one source the server reads. */
  reasons?: { en: Record<string, string>; ar: Record<string, string> }
  entries: Array<{
    /** The ledger row id, so a row keeps its identity across a refetch. */
    id?: number
    channel: NotificationChannelId
    title: string
    body: string
    decision: string
    createdAt: string
  }>
}

export function NotificationCenter() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  /**
   * The catalog's words, or the core English text when the family did not resolve.
   *
   * The template goes inside the `t(` call at the call site, never into a variable first: the
   * surface subset generator reads `t(`\`family.${x}\`)` and cannot see a key assembled before the
   * call, so a variable here drops `notif.cat.` from the subset and this fallback then paints the
   * English category id on a screen that is otherwise translated. An unresolved key comes back as
   * itself, which is how this tells the two apart without rebuilding the key a second time.
   */
  const copy = (value: string, namespace: string, fallback: string) =>
    value.startsWith(namespace) ? fallback : value
  const channelTitle = (id: NotificationChannelId) => catalogChannelTitle(t, id)
  const channelDescription = (id: NotificationChannelId) => catalogChannelDescription(t, id)
  const formatDecision = (decision: string): string => {
    const fromServer = reasonWords(decision)
    if (fromServer) return fromServer
    // Written inside the `t(` call so the subset generator sees the family (see `copy` above).
    const value = t(`notif.decision.${decision}`)
    if (!value.startsWith('notif.decision.')) return value
    return decision.replace(/^suppress_/, 'suppressed: ').replaceAll('_', ' ')
  }
  const formatRemaining = (ms: number): string => {
    const minutes = Math.max(1, Math.round(ms / 60_000))
    if (minutes < 60) return t('notif.left.m', { m: minutes })
    return t('notif.left.hm', { h: Math.floor(minutes / 60), m: minutes % 60 })
  }
  const queryClient = useQueryClient()
  const prefsQ = useQuery({
    queryKey: ['notifications', 'prefs'],
    queryFn: () => apiGet<PrefsPayload>('/api/notifications/prefs'),
  })
  const logQ = useQuery({
    queryKey: ['notifications', 'log'],
    queryFn: () => apiGet<LogPayload>('/api/notifications/log?limit=50'),
  })
  // A 200 is not a payload: `entries` is what this panel lists, so a body without it (a proxy, a
  // partial deploy, a handler answering `{}`) is a failed read that says so, instead of throwing on
  // `entries.length` one render later. The `?.` on the query data guarded the data, not the field.
  const logEntries = Array.isArray(logQ.data?.entries) ? logQ.data.entries : null

  // The history rows, keyed by the ledger row's own id. That is the identity the database already
  // gives each entry (`notification_log.id`), so a refetch that re-renders the list finds every row
  // it already had, and a row that appears while the panel is open is the only new key. The
  // composite fallback is for an entry that arrives without an id - older payloads, or a caller
  // building one client-side - and it is a guess: two entries can share a second, a channel and a
  // title, and then one of them would not animate.
  const rows = useMemo(
    () =>
      (logQ.data?.entries ?? []).slice(0, 20).map((entry) => ({
        entry,
        key:
          entry.id !== undefined
            ? `log:${entry.id}`
            : `${entry.createdAt}|${entry.channel}|${entry.title}`,
      })),
    [logQ.data],
  )
  const arrived = useArrivals(rows.map((row) => row.key))

  /**
   * How the delivery promise stands over the rows this feed just read. Below the stated sample
   * minimum a count stays a count, so a two-row day cannot read as a fifty percent failure rate.
   * The line is translated, so an Arabic reader does not get an English sentence under an Arabic
   * heading.
   */
  const countsLine = (() => {
    const counts = logQ.data?.counts
    if (!counts) return ''
    const delivered = counts.delivered?.display
    const suppressed = counts.suppressed?.display
    if (!delivered || !suppressed) return ''
    const asOf = counts.delivered?.asOf
    const when = asOf
      ? new Date(asOf).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : ''
    return when
      ? t('notif.counts.lineAsOf', { delivered, suppressed, at: when })
      : t('notif.counts.line', { delivered, suppressed })
  })()

  /**
   * The words a suppressed notification is explained with, in the reader's language. The server
   * sends them keyed by the decision it recorded, so the history feed and the settings copy cannot
   * say different things about the same decision, and an Arabic reader never sees the English
   * fallback below.
   */
  const reasonWords = (decision: string): string | undefined => {
    const reasons = logQ.data?.reasons
    if (!reasons) return undefined
    const words = (locale ?? 'en').startsWith('ar') ? reasons.ar : reasons.en
    return words[decision]
  }

  const [draft, setDraft] = useState<NotificationPrefs | null>(null)
  // The app's own live region, not a local one. A local `role="status"` string cannot re-announce
  // an outcome the reader has already heard: setting the same text twice leaves the DOM unchanged,
  // so a second save or a second test send to the same channel reached nobody. The app announcer
  // clears its region before each message and dedupes a repeat inside 1500 ms, which is the rule
  // this screen wants - a repeat a minute later is news, a repeat inside the same gesture is not.
  const announce = useAnnounce()
  const [now, setNow] = useState(() => new Date())

  // Sync draft when server state arrives; tick a 1-minute clock for the DND countdown.
  useEffect(() => {
    if (prefsQ.data?.prefs && draft === null) setDraft(prefsQ.data.prefs)
  }, [prefsQ.data, draft])
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const save = useMutation({
    mutationFn: (prefs: NotificationPrefs) => apiSend('/api/notifications/prefs', 'PUT', prefs),
    onSuccess: () => {
      announce(t('notif.announce.saved'))
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'prefs'] })
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'log'] })
    },
    onError: () => announce(t('notif.announce.saveFailed')),
  })

  const prefs = draft ?? prefsQ.data?.prefs ?? null
  const dirty = useMemo(() => {
    if (!draft || !prefsQ.data?.prefs) return false
    return JSON.stringify(draft) !== JSON.stringify(prefsQ.data.prefs)
  }, [draft, prefsQ.data])

  const dndMsLeft = prefs ? dndRemainingMs(prefs, now) : 0
  const dndActive = dndMsLeft > 0

  const patch = (p: Partial<NotificationPrefs>) => {
    if (!prefs) return
    setDraft({ ...prefs, ...p })
  }

  const patchChannel = (id: NotificationChannelId, p: { enabled?: boolean; viaOs?: boolean }) => {
    if (!prefs) return
    setDraft({
      ...prefs,
      channels: {
        ...prefs.channels,
        [id]: { ...NOTIFICATION_CHANNELS[id], ...prefs.channels[id], ...p },
      },
    })
  }

  const silence = (preset: DndPreset) => {
    if (!prefs) return
    // Pure helper handles all presets; `until_tomorrow_morning` is quiet-hours aware.
    const iso = nextDndUntil(preset, now, prefs.quietHours.enabled ? prefs.quietHours.end : '08:00')
    setDraft({ ...prefs, doNotDisturbUntil: iso })
    // A preset changes Do-Not-Disturb and nothing else, so what goes to the server is the prefs it
    // already holds plus this field: an unrelated edit the reader has not saved is not committed by
    // pressing a preset.
    save.mutate({ ...(prefsQ.data?.prefs ?? prefs), doNotDisturbUntil: iso })
  }

  const wake = () => {
    if (!prefs) return
    setDraft({ ...prefs, doNotDisturbUntil: null })
    // Same rule as `silence`: waking ends Do-Not-Disturb without committing unsaved edits.
    save.mutate({ ...(prefsQ.data?.prefs ?? prefs), doNotDisturbUntil: null })
  }

  const testChannel = async (id: NotificationChannelId) => {
    const name = channelTitle(id)
    const ok = await deliverLocalNotification(
      name,
      t('notif.test.body', { description: channelDescription(id) }),
    )
    announce(t(ok ? 'notif.announce.testSent' : 'notif.announce.testFailed', { name }))
  }

  if (prefsQ.isError) {
    return (
      <Callout tone="danger" title={t('notif.loadError.title')}>
        {t('notif.loadError.body')}
      </Callout>
    )
  }

  if (!prefs) {
    return (
      <div aria-hidden className="animate-pulse space-y-3">
        <div className="panel h-16 rounded-xl bg-neutral-200/80 dark:bg-(--hub-panel-2)" />
        <div className="panel h-40 rounded-xl bg-neutral-200/80 dark:bg-(--hub-panel-2)" />
        <div className="panel h-40 rounded-xl bg-neutral-200/80 dark:bg-(--hub-panel-2)" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PermissionGate permission="notifications" reason={t('notif.gate.reason')} />

      {/* Master switch + daily status */}
      <Panel title={t('notif.master.title')}>
        <Toggle
          checked={prefs.masterEnabled}
          onChange={(v) => patch({ masterEnabled: v })}
          label={t('notif.master.label')}
          description={t('notif.master.description')}
        />
        <p className="text-xs text-tertiary">
          {t('notif.usedToday', {
            used: prefsQ.data?.deliveredToday ?? 0,
            cap: prefs.dailyCap ?? 0,
          })}
        </p>
      </Panel>

      {/* Do not disturb */}
      <Panel
        title={t('notif.dnd.title')}
        icon={<Moon className="h-4 w-4 text-indigo-400" aria-hidden />}
        actions={
          dndActive ? (
            <Badge tone="warning" dot pulse>
              {t('notif.dnd.active', { left: formatRemaining(dndMsLeft) })}
            </Badge>
          ) : undefined
        }
      >
        {dndActive ? (
          <Button variant="secondary" onClick={wake} loading={save.isPending}>
            {t('notif.dnd.off')}
          </Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {DND_PRESETS.map((preset) => (
              <Button
                key={preset}
                variant="secondary"
                onClick={() => silence(preset)}
                loading={save.isPending}
              >
                {t(`notif.dnd.${preset}`, { hours: preset === '3h' ? 3 : 1 })}
              </Button>
            ))}
          </div>
        )}

        <Toggle
          checked={prefs.quietHours.enabled}
          onChange={(v) => patch({ quietHours: { ...prefs.quietHours, enabled: v } })}
          label={t('notif.quiet.label')}
          description={t('notif.quiet.description')}
        />
        {prefs.quietHours.enabled && (
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label={t('notif.quiet.from')}
              type="time"
              value={prefs.quietHours.start}
              onChange={(e) =>
                patch({ quietHours: { ...prefs.quietHours, start: e.target.value } })
              }
            />
            <TextField
              label={t('notif.quiet.until')}
              type="time"
              value={prefs.quietHours.end}
              onChange={(e) => patch({ quietHours: { ...prefs.quietHours, end: e.target.value } })}
            />
          </div>
        )}

        <TextField
          label={t('notif.cap.label')}
          type="number"
          min={1}
          max={30}
          value={String(prefs.dailyCap)}
          hint={t('notif.cap.hint')}
          onChange={(e) => {
            const n = Number(e.target.value)
            if (Number.isInteger(n) && n >= 1 && n <= 30) patch({ dailyCap: n })
          }}
        />
      </Panel>

      {/* Channels grouped by category */}
      {NOTIFICATION_CATEGORIES.map((category) => {
        const channels = NOTIFICATION_CHANNEL_IDS.filter(
          (id) => NOTIFICATION_CHANNELS[id].category === category,
        )
        if (channels.length === 0) return null
        return (
          <Panel key={category} title={copy(t(`notif.cat.${category}`), 'notif.cat.', category)}>
            {channels.map((id) => {
              const def = NOTIFICATION_CHANNELS[id]
              const cp = prefs.channels[id] ?? {
                enabled: def.defaultEnabled,
                viaOs: def.defaultViaOs,
              }
              return (
                <div
                  key={id}
                  className="space-y-2 border-t border-neutral-200 pt-3 first:border-t-0 first:pt-0 dark:border-(--hub-border)"
                >
                  <Toggle
                    checked={cp.enabled}
                    onChange={(v) => patchChannel(id, { enabled: v })}
                    label={channelTitle(id)}
                    description={channelDescription(id)}
                  />
                  {cp.enabled && (
                    <div className="flex flex-wrap items-center gap-2 ps-0 sm:ps-6">
                      <div className="w-40">
                        <SelectField
                          label={t('notif.delivery.label')}
                          aria-label={t('notif.delivery.aria', { name: channelTitle(id) })}
                          value={cp.viaOs ? 'os' : 'in_app'}
                          onChange={(e) => patchChannel(id, { viaOs: e.target.value === 'os' })}
                        >
                          <option value="os">{t('notif.delivery.os')}</option>
                          <option value="in_app">{t('notif.delivery.inApp')}</option>
                        </SelectField>
                      </div>
                      <Button
                        variant="ghost"
                        icon={<SendHorizontal className="h-3.5 w-3.5" aria-hidden />}
                        onClick={() => void testChannel(id)}
                      >
                        {t('notif.test')}
                      </Button>
                    </div>
                  )}
                </div>
              )
            })}
          </Panel>
        )
      })}

      {save.isError && (
        <Callout tone="danger" title={t('notif.save.failed.title')}>
          {t('notif.save.failed.body')}
        </Callout>
      )}

      {/* Save (one primary action for the whole policy) */}
      <div className="flex items-center gap-3">
        <Button
          variant="primary"
          onClick={() => prefs && save.mutate(prefs)}
          loading={save.isPending}
          disabled={!dirty}
        >
          {t('notif.save')}
        </Button>
        {dirty && <span className="text-xs text-tertiary">{t('notif.unsaved')}</span>}
        {!dirty && save.isSuccess && (
          <span className="text-xs text-status-success-text">{t('notif.saved')}</span>
        )}
      </div>

      {/* History */}
      <Panel
        title={t('notif.history.title')}
        icon={<Timer className="h-4 w-4 text-indigo-400" aria-hidden />}
        description={t('notif.history.sub')}
        actions={
          countsLine ? <span className="text-xs text-tertiary">{countsLine}</span> : undefined
        }
      >
        {logQ.isLoading ? (
          <div aria-hidden className="animate-pulse space-y-2">
            <div className="h-8 rounded bg-neutral-200/80 dark:bg-(--hub-panel-2)" />
            <div className="h-8 rounded bg-neutral-200/80 dark:bg-(--hub-panel-2)" />
          </div>
        ) : logQ.isError || logEntries === null ? (
          <LocalizedLoadFailure
            error={logQ.error ?? new Error('the log read answered without entries')}
            what={t('notif.history.title')}
            onRetry={() => void logQ.refetch()}
          />
        ) : logEntries.length === 0 ? (
          <p className="text-sm text-tertiary">{t('notif.history.empty')}</p>
        ) : (
          <ul className="divide-y divide-neutral-200 dark:divide-(--hub-border)">
            {rows.map(({ entry, key }) => (
              <li key={key}>
                {/* The row's own classes moved onto the wrapper so the markup is unchanged: the li
                    is a bare block and the flex row is the Reveal. A row that was already there when
                    the panel first painted renders plain; only a row that arrived while it was open
                    gets the entrance. */}
                <Reveal
                  animate={arrived(key)}
                  className="flex flex-wrap items-center gap-2 py-2 text-sm"
                >
                  <Badge tone={entry.decision === 'deliver' ? 'success' : 'neutral'}>
                    {formatDecision(entry.decision)}
                  </Badge>
                  <span className="min-w-0 flex-1 truncate">{entry.title}</span>
                  <time className="text-xs text-tertiary" dateTime={entry.createdAt}>
                    {new Date(entry.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>
                  {entry.decision === 'deliver' ? (
                    <div className="basis-full">
                      <SnoozeButtons
                        channel={entry.channel}
                        title={entry.title}
                        body={entry.body ?? ''}
                        actionUrl={null}
                      />
                    </div>
                  ) : null}
                </Reveal>
              </li>
            ))}
          </ul>
        )}
        {logQ.data && logQ.data.entries.length > 0 && (
          <p className="text-xs text-tertiary">
            <BellOff className="me-1 inline h-3 w-3" aria-hidden />
            {t('notif.history.note')}
          </p>
        )}
      </Panel>
      {prefs ? <DigestPanel prefs={prefs} onChange={(digest) => patch({ digest })} /> : null}
      {prefs ? (
        <ChannelDetails
          prefs={prefs}
          onHours={(id, hours) => {
            const next = { ...(prefs.channelHours ?? {}) }
            if (hours) next[id] = hours
            else delete next[id]
            patch({ channelHours: next })
          }}
        />
      ) : null}
      <SnoozedPanel />
      <SuppressionFeed
        entries={
          (logQ.data?.entries ?? []).map((e) => ({
            ...e,
            body: e.body ?? '',
            actionUrl: null,
          })) as NotificationLogEntry[]
        }
        zone={detectDeviceZone()}
      />
    </div>
  )
}
