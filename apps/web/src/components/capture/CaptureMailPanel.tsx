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
import { maskAddress } from '@learning-hub/core/capture/mail-address'
import { formatMoment } from '@/lib/app-locale'
import { useAppTranslator } from '@/lib/use-app-translator'
import { destinationEntries, useDestinationPrefs } from '@/lib/capture-destination-store'
import { apiGet, apiSend } from '@/lib/transport'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'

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
}

export interface MailRuleRow {
  rule: string
  items: number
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

export function CaptureMailPanel() {
  const t = useAppTranslator()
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
      .then((reply) => live && setDecks(reply?.decks ?? []))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [])

  const destinations = useMemo(() => destinationEntries(decks, prefs), [decks, prefs])

  useEffect(() => {
    void load().catch(() => setNote(t.t('capture.mail.loadFailed')))
  }, [load, t])

  const main = useMemo(() => settings?.addresses.find((entry) => entry.main) ?? null, [settings])
  const aliases = useMemo(
    () => (settings?.addresses ?? []).filter((entry) => !entry.main),
    [settings],
  )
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

      {settings.mailLive === false ? (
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
          {t.t('capture.mail.aliasLimit', { max: settings.aliasLimit })}
        </p>
      )}
      {aliasRoom.allowed && (
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="text-sm">
            {t.t('capture.mail.aliasLabel')}
            <input
              aria-label={t.t('capture.mail.aliasLabel')}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              className="ms-2 rounded border px-2 py-1"
            />
          </label>
          <label className="text-sm">
            {t.t('capture.mail.aliasDestination')}
            <select
              aria-label={t.t('capture.mail.aliasDestination')}
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              className="ms-2 rounded border px-2 py-1"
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
          <label className="text-sm">
            {t.t('capture.mail.aliasTags')}
            <input
              aria-label={t.t('capture.mail.aliasTags')}
              placeholder={t.t('capture.mail.aliasTagsHint')}
              value={tagText}
              onChange={(event) => setTagText(event.target.value)}
              className="ms-2 rounded border px-2 py-1"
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
                {entry.items > 0 && (
                  <span className="text-sm opacity-70">
                    {t.t('capture.mail.ruleItems', { count: entry.items })}
                  </span>
                )}
                <Button
                  variant="ghost"
                  onClick={() => void send({ action: 'remove-rule', list, rule: entry.rule })}
                >
                  {list === 'block' ? t.t('capture.mail.unblock') : t.t('capture.mail.remove')}
                </Button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <label className="text-sm">
              {t.t('capture.mail.ruleInput')}
              <input
                aria-label={`${t.t('capture.mail.ruleInput')} ${list}`}
                value={list === 'block' ? blockInput : allowInput}
                onChange={(event) =>
                  list === 'block'
                    ? setBlockInput(event.target.value)
                    : setAllowInput(event.target.value)
                }
                className="ms-2 rounded border px-2 py-1"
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
          used: settings.usage.messages.used,
          limit: settings.usage.messages.limit,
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
