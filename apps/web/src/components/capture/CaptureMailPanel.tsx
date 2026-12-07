'use client'

/**
 * Settings → Capture → the capture address (spec 17.07 CST-005, 17.04 EML-001..004, 17.12 WFD-007).
 *
 * The address is shown masked and Copy puts the whole one on the clipboard with a two second
 * confirmation. When the deployment's mail-in is off the panel says so in one line and offers no
 * address to copy, because a copied address that would bounce is how mail gets lost. Aliases are
 * listed with their labels, the deck they file into and their tags, and can be turned off, up to
 * the ten cap. The alias form takes an optional destination and optional tags (CAP-20). Both
 * sender lists accept an address or a domain, a domain shows how many senders it covers, and a
 * blocked sender is unblocked from the same row. Held mail shows sender, subject and time with Keep
 * it and Delete per row, and the day's usage sits above it so a held message is never a surprise.
 *
 * Every rule behind this screen is in `@learning-hub/core/capture/*` (`maskAddress`, `copyAddress`,
 * `ruleKind`, `domainCount`, `heldRows`, `usageLine`, `canAddAlias`); this component renders them.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { copyAddress, ruleKind } from '@learning-hub/core/capture/address-settings'
import { canAddAlias } from '@learning-hub/core/capture/addresses'
import {
  HELD_NOTICE_REASON_KEYS,
  heldNoticeDue,
} from '@learning-hub/core/capture/capture-notifications'
import { addressVisible } from '@learning-hub/core/capture/shared-device'
import { maskAddress } from '@learning-hub/core/capture/mail-address'
import { formatMoment } from '@/lib/app-locale'
import { offeredDecks, useSessionKind } from '@/lib/capture-session'
import { useAppTranslator } from '@/lib/use-app-translator'
import { destinationEntries, useDestinationPrefs } from '@/lib/capture-destination-store'
import { apiGet, apiSend } from '@/lib/transport'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'
import './capture-lane-catalogs'

export interface MailAddressRow {
  id: string
  address: string
  label: string
  tags: string[]
  /** The deck the alias files into; null files into the inbox. */
  destinationId?: string | null
  main: boolean
  revokedAt: string | null
  createdAt: string
  /** The end of a rotated-away address's grace period; null or absent for one that is not leaving. */
  expiresAt?: string | null
}

export interface MailRuleRow {
  rule: string
  items: number
  /** The sender addresses the count covers; absent on an older server. */
  senders?: string[]
}

/** What the client needs to show the held-mail notice once (CAP-21). */
export interface MailHeldNotice {
  at: number
  reason: string
}

/** What the held-mail notice carries: a count and a reason, never message content. */
export interface HeldNoticePayload {
  count: number
  reasonKey: string
  title: string
}

/** The last time this browser showed the held-mail notice, so a reload does not show it again. */
const HELD_SHOWN_KEY = 'capture.mail.heldNoticeShownAt'

/**
 * The default route to the notification path: a window event the notification worker's owner
 * listens for. A caller with the real path passes `onHeldNotice` instead.
 */
function dispatchHeldNotice(payload: HeldNoticePayload): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('capture:held-notice', { detail: payload }))
}

function readShownAt(): number | null {
  try {
    const raw = window.localStorage.getItem(HELD_SHOWN_KEY)
    const at = raw === null ? NaN : Number(raw)
    return Number.isFinite(at) ? at : null
  } catch {
    return null
  }
}

export interface MailHeldRow {
  id: string
  sender: string
  subject: string
  receivedAt: number
  /** Why it was held, as a catalog key; null when the receiver gave a reason with no wording. */
  reason: { key: string; namesSender: boolean } | null
  release: true
  delete: true
}

export interface MailSettings {
  addresses: MailAddressRow[]
  rules: { allow: MailRuleRow[]; block: MailRuleRow[] }
  held: MailHeldRow[]
  heldCount: number
  /** When the receiver decided a held-mail notice was due, and why; null when none is. */
  heldNotice?: MailHeldNotice | null
  usage: {
    messages: { used: number; limit: number }
    megabytes: { used: number; limit: number }
  }
  abuse: { reported: boolean; count: number }
  rotation: { hours: number }
  aliasLimit: number
  senderCount: number
  /** Whether the deployment's mail-in would actually take mail sent to an address. */
  mailLive: boolean
}

export interface CaptureMailPanelProps {
  /** Whether the person has notifications on. Off shows nothing; the held count stays. */
  notificationsEnabled?: boolean
  /** The notification path; defaults to a `capture:held-notice` window event. */
  onHeldNotice?: (payload: HeldNoticePayload) => void
  /** The clock, so a test can pin it. */
  now?: () => number
}

export function CaptureMailPanel({
  notificationsEnabled = true,
  onHeldNotice = dispatchHeldNotice,
  now = Date.now,
}: CaptureMailPanelProps = {}) {
  const t = useAppTranslator()
  const sessionKind = useSessionKind()
  const [settings, setSettings] = useState<MailSettings | null>(null)
  const [copied, setCopied] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [label, setLabel] = useState('')
  const [destination, setDestination] = useState('')
  const [tagText, setTagText] = useState('')
  const [decks, setDecks] = useState<{ id: number | string; name: string }[]>([])
  const prefs = useDestinationPrefs()
  const [rotating, setRotating] = useState(false)
  const [blockInput, setBlockInput] = useState('')
  const [allowInput, setAllowInput] = useState('')

  const load = useCallback(async () => {
    const next = await apiGet<MailSettings>('/api/capture/mail/settings')
    setSettings(next)
  }, [])

  useEffect(() => {
    let live = true
    apiGet<{ decks?: { id: number | string; name: string }[] }>('/api/decks')
      .then((reply) => live && setDecks(offeredDecks(sessionKind, reply?.decks ?? [])))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [sessionKind])

  const destinations = useMemo(() => destinationEntries(decks, prefs), [decks, prefs])

  useEffect(() => {
    void load().catch(() => setNote(t.t('capture.mail.loadFailed')))
  }, [load, t])

  // CAP-21: the receiver records when a notice was due; this shows it once, through the cadence gate.
  useEffect(() => {
    if (settings === null) return
    const notice = settings.heldNotice ?? null
    const shownAt = readShownAt()
    const due = heldNoticeDue({
      notifiedAt: notice?.at ?? null,
      shownAt,
      heldCount: settings.heldCount,
      notificationsEnabled,
      now: now(),
    })
    if (!due.show || notice === null) return
    const reasonKey =
      HELD_NOTICE_REASON_KEYS[notice.reason as keyof typeof HELD_NOTICE_REASON_KEYS] ??
      HELD_NOTICE_REASON_KEYS['daily-messages']
    try {
      window.localStorage.setItem(HELD_SHOWN_KEY, String(now()))
    } catch {
      // A browser that cannot store this may show the notice again on the next load, which is
      // better than never showing it.
    }
    onHeldNotice({
      count: settings.heldCount,
      reasonKey,
      title: t.t(
        settings.heldCount === 1 ? 'capture.mail.heldNoticeOne' : 'capture.mail.heldNotice',
        {
          count: settings.heldCount,
          reason: t.t(reasonKey),
        },
      ),
    })
    // Only a new settings read can change what is due.
  }, [settings])

  // A kiosk session has no capture address to show (CAP-34, CAP-007 rule 2): the address would be
  // handed to whoever walks up next. Read with the other hooks, above the early returns.
  const showAddress = addressVisible(sessionKind).address
  const main = useMemo(() => settings?.addresses.find((entry) => entry.main) ?? null, [settings])
  const aliases = useMemo(
    () => (settings?.addresses ?? []).filter((entry) => !entry.main && !entry.expiresAt),
    [settings],
  )
  // The address a rotation replaced keeps taking mail until its grace period ends (WFD-007 rule 7).
  const previous = useMemo(
    () =>
      (settings?.addresses ?? []).filter(
        (entry) =>
          entry.revokedAt === null &&
          !entry.main &&
          entry.expiresAt != null &&
          Date.parse(entry.expiresAt) > now(),
      ),
    [settings],
  )
  const [openRules, setOpenRules] = useState<string[]>([])
  const live = useMemo(
    () => (settings?.addresses ?? []).filter((entry) => entry.revokedAt === null),
    [settings],
  )
  const aliasRoom = canAddAlias(
    live.map((entry) => ({
      id: entry.id,
      localPart: entry.address.split('@')[0],
      label: entry.label,
      destinationId: null,
      tags: entry.tags,
      revokedAt: entry.revokedAt === null ? null : Date.parse(entry.revokedAt),
      createdAt: Date.parse(entry.createdAt),
    })),
  )

  const send = useCallback(
    async (body: Record<string, unknown>) => {
      setNote(null)
      try {
        await apiSend('/api/capture/mail/settings', 'POST', body)
        await load()
      } catch {
        setNote(t.t('capture.mail.actionFailed'))
      }
    },
    [load, t],
  )

  if (settings === null) {
    return (
      <Panel title={t.t('capture.mail.title')}>
        {note === null ? (
          <p>{t.t('capture.mail.loading')}</p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <p role="alert">{note}</p>
            <Button
              onClick={() => {
                setNote(null)
                void load().catch(() => setNote(t.t('capture.mail.loadFailed')))
              }}
            >
              {t.t('capture.mail.retry')}
            </Button>
          </div>
        )}
      </Panel>
    )
  }

  const copy = main === null ? null : copyAddress(main.address)

  return (
    <Panel title={t.t('capture.mail.title')}>
      <p className="text-sm opacity-70">{t.t('capture.mail.consequence')}</p>

      {showAddress === false ? (
        <p className="mt-2 text-sm" data-testid="capture-mail-kiosk">
          {t.t('capture.device.kioskNoAddress')}
        </p>
      ) : settings.mailLive === false ? (
        <p className="mt-2 text-sm">{t.t('capture.mail.off')}</p>
      ) : main === null ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <p>{t.t('capture.mail.noAddress')}</p>
          <Button onClick={() => void send({ action: 'create-address' })}>
            {t.t('capture.mail.createAddress')}
          </Button>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <code data-testid="capture-mail-address">{maskAddress(main.address).shown}</code>
          <Button
            onClick={() => {
              if (copy === null) return
              void navigator.clipboard?.writeText(copy.clipboard)
              setCopied(true)
              setTimeout(() => setCopied(false), copy.confirmMs)
            }}
          >
            {copied ? t.t('capture.mail.copied') : t.t('capture.mail.copy')}
          </Button>
          <span className="text-sm opacity-70">{t.t('capture.mail.maskedHint')}</span>
          <p className="basis-full text-sm" data-testid="capture-mail-warning">
            {t.t('capture.mail.addressWarning')}
          </p>
          {previous.map((entry) => (
            <p
              key={entry.id}
              className="basis-full text-sm opacity-70"
              data-testid="capture-mail-previous"
            >
              {t.t('capture.mail.previousAddress', {
                address: maskAddress(entry.address).shown,
                time: formatMoment(entry.expiresAt, t.locale, 'date-time') ?? '',
              })}{' '}
              {t.t('capture.mail.afterGrace')}
            </p>
          ))}
          {!rotating ? (
            <Button variant="ghost" onClick={() => setRotating(true)}>
              {t.t('capture.mail.changeAddress')}
            </Button>
          ) : (
            <span className="flex flex-wrap items-center gap-2 text-sm">
              {t.t('capture.settings.rotationWarning', { hours: settings.rotation.hours })}
              <Button
                onClick={() => {
                  setRotating(false)
                  void send({ action: 'rotate-address' })
                }}
              >
                {t.t('capture.mail.rotateConfirm')}
              </Button>
              <Button variant="ghost" onClick={() => setRotating(false)}>
                {t.t('capture.mail.cancel')}
              </Button>
            </span>
          )}
        </div>
      )}

      <h3 className="mt-4 text-sm font-semibold">{t.t('capture.mail.aliases')}</h3>
      <ul className="flex flex-col gap-1">
        {aliases.map((entry) => (
          <li key={entry.id} className="flex flex-wrap items-center gap-2">
            <span>{entry.label}</span>
            <code className="text-sm">{maskAddress(entry.address).shown}</code>
            {entry.destinationId != null && (
              <span className="text-sm opacity-70" data-testid="capture-mail-alias-destination">
                {destinations.find((d) => d.id === entry.destinationId)
                  ? t.t('capture.mail.filesTo', {
                      name: destinations.find((d) => d.id === entry.destinationId)?.label ?? '',
                    })
                  : t.t('capture.mail.filesToGone')}
              </span>
            )}
            {entry.tags.length > 0 && (
              <span className="text-sm opacity-70" data-testid="capture-mail-alias-tags">
                {t.t('capture.mail.tagsShown', { tags: entry.tags.join(', ') })}
              </span>
            )}
            {entry.revokedAt !== null ? (
              <span className="text-sm opacity-70">{t.t('capture.mail.revoked')}</span>
            ) : (
              <Button
                variant="ghost"
                onClick={() => void send({ action: 'revoke-address', id: entry.id })}
              >
                {t.t('capture.mail.revoke')}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {!aliasRoom.allowed && (
        <p className="text-sm opacity-70">
          {t.t('capture.mail.aliasLimit', { max: settings.aliasLimit ?? 0 })}
        </p>
      )}
      {aliasRoom.allowed && (
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="max-w-full text-sm">
            {t.t('capture.mail.aliasLabel')}
            <input
              aria-label={t.t('capture.mail.aliasLabel')}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              className="ms-2 max-w-full rounded border px-2 py-1 [@media(pointer:coarse)]:min-h-11"
            />
          </label>
          <label className="max-w-full text-sm">
            {t.t('capture.mail.aliasDestination')}
            <select
              aria-label={t.t('capture.mail.aliasDestination')}
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              className="ms-2 max-w-full rounded border px-2 py-1 [@media(pointer:coarse)]:min-h-11"
            >
              <option value="">{t.t('capture.mail.aliasDestinationInbox')}</option>
              {destinations
                .filter((entry) => entry.remembered)
                .map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.label}
                  </option>
                ))}
            </select>
          </label>
          <label className="max-w-full text-sm">
            {t.t('capture.mail.aliasTags')}
            <input
              aria-label={t.t('capture.mail.aliasTags')}
              placeholder={t.t('capture.mail.aliasTagsHint')}
              value={tagText}
              onChange={(event) => setTagText(event.target.value)}
              className="ms-2 max-w-full rounded border px-2 py-1 [@media(pointer:coarse)]:min-h-11"
            />
          </label>
          <Button
            disabled={label.trim() === ''}
            onClick={() => {
              const tags = [
                ...new Set(
                  tagText
                    .split(',')
                    .map((tag) => tag.trim())
                    .filter((tag) => tag !== ''),
                ),
              ].slice(0, 5)
              void send({
                action: 'add-alias',
                label: label.trim(),
                ...(destination !== '' ? { destinationId: destination } : {}),
                ...(tags.length > 0 ? { tags } : {}),
              })
              setLabel('')
              setDestination('')
              setTagText('')
            }}
          >
            {t.t('capture.mail.addAlias')}
          </Button>
        </div>
      )}

      {(['block', 'allow'] as const).map((list) => (
        <div key={list} className="mt-4">
          <h3 className="text-sm font-semibold">
            {list === 'block' ? t.t('capture.mail.blockTitle') : t.t('capture.mail.allowTitle')}
          </h3>
          <p className="text-sm opacity-70">
            {list === 'block' ? t.t('capture.mail.blockHint') : t.t('capture.mail.allowHint')}
          </p>
          <ul className="flex flex-col gap-1">
            {settings.rules[list].map((entry) => (
              <li key={entry.rule} className="flex flex-wrap items-center gap-2">
                <span>{entry.rule}</span>
                {entry.items > 0 &&
                  (entry.senders === undefined || entry.senders.length === 0 ? (
                    <span className="text-sm opacity-70">
                      {t.t('capture.mail.ruleItems', { count: entry.items })}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="text-sm underline opacity-70"
                      aria-expanded={openRules.includes(`${list}:${entry.rule}`)}
                      onClick={() =>
                        setOpenRules((open) =>
                          open.includes(`${list}:${entry.rule}`)
                            ? open.filter((key) => key !== `${list}:${entry.rule}`)
                            : [...open, `${list}:${entry.rule}`],
                        )
                      }
                    >
                      {t.t('capture.mail.ruleItems', { count: entry.items })}
                    </button>
                  ))}
                <Button
                  variant="ghost"
                  onClick={() => void send({ action: 'remove-rule', list, rule: entry.rule })}
                >
                  {list === 'block' ? t.t('capture.mail.unblock') : t.t('capture.mail.remove')}
                </Button>
                {openRules.includes(`${list}:${entry.rule}`) && (
                  <ul className="basis-full ps-4 text-sm" data-testid="capture-mail-rule-senders">
                    {(entry.senders ?? []).map((sender) => (
                      <li key={sender}>{sender}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <label className="max-w-full text-sm">
              {t.t('capture.mail.ruleInput')}
              <input
                aria-label={`${t.t('capture.mail.ruleInput')} ${list}`}
                value={list === 'block' ? blockInput : allowInput}
                onChange={(event) =>
                  list === 'block'
                    ? setBlockInput(event.target.value)
                    : setAllowInput(event.target.value)
                }
                className="ms-2 max-w-full rounded border px-2 py-1 [@media(pointer:coarse)]:min-h-11"
              />
            </label>
            <Button
              disabled={
                (list === 'block' ? blockInput : allowInput).trim() === '' ||
                ruleKind(list === 'block' ? blockInput : allowInput).kind === 'invalid'
              }
              onClick={() => {
                const rule = (list === 'block' ? blockInput : allowInput).trim()
                void send({ action: 'add-rule', list, rule })
                if (list === 'block') setBlockInput('')
                else setAllowInput('')
              }}
            >
              {t.t('capture.mail.addRule')}
            </Button>
          </div>
        </div>
      ))}

      <h3 className="mt-4 text-sm font-semibold">
        {t.t('capture.mail.heldTitle')} ({settings.heldCount})
      </h3>
      <p className="text-sm opacity-70">
        {t.t('capture.mail.usage', {
          used: settings.usage.messages.used ?? 0,
          limit: settings.usage.messages.limit ?? 0,
          mb: settings.usage.megabytes.used,
          mbLimit: settings.usage.megabytes.limit,
        })}
      </p>
      {settings.held.length === 0 ? (
        <p className="text-sm opacity-70">{t.t('capture.mail.heldEmpty')}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {settings.held.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-2">
              <span>{item.sender}</span>
              <span className="text-sm opacity-70">{item.subject}</span>
              {item.reason === null ? null : (
                <span className="text-sm opacity-70">
                  {t.t(item.reason.key, item.reason.namesSender ? { sender: item.sender } : {})}
                </span>
              )}
              <span className="text-sm opacity-70">
                {formatMoment(item.receivedAt, t.locale, 'date')}
              </span>
              <Button
                variant="ghost"
                onClick={() => void send({ action: 'release-held', id: Number(item.id) })}
              >
                {t.t('capture.mail.release')}
              </Button>
              <Button
                variant="ghost"
                onClick={() => void send({ action: 'delete-held', id: Number(item.id) })}
              >
                {t.t('capture.mail.delete')}
              </Button>
            </li>
          ))}
        </ul>
      )}

      {settings.abuse.reported && (
        <p role="status" className="mt-2 text-sm">
          {t.t('capture.mail.abuse', { count: settings.abuse.count })}
        </p>
      )}
      {note !== null && (
        <p role="alert" className="mt-2 text-sm">
          {note}
        </p>
      )}
    </Panel>
  )
}
