'use client'

/**
 * Announcements (ANC-001 to ANC-003, spec 15.43), on `/workspace-admin`.
 *
 * The owner saying one thing to everyone at once. The rules are core's
 * (`publishAnnouncement`, `bannerState`, `announcementRecord`) and this panel runs them before it
 * sends anything, so a refusal appears next to the form instead of arriving as a failed request.
 *
 * What a person can do here, and what it does:
 * - publish a titled, signed announcement with an optional expiry: the write goes through the
 *   settings endpoint, which validates the same rule and audits it;
 * - see the banner exactly as a member sees it, dismiss it as this member (a dismissal is
 *   per-member and deletes nothing), and read the record of everything published before.
 */
import { useCallback, useEffect, useState } from 'react'
import { Megaphone } from 'lucide-react'
import {
  ANNOUNCEMENT_BODY_MAX,
  ANNOUNCEMENT_TITLE_MAX,
  announcementRecord,
  bannerState,
  publishAnnouncement,
  type Announcement,
} from '@learning-hub/core/workspace/announcements'
import { Button, Callout, Panel, Skeleton, TextArea, TextField } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import type { PanelProps } from './WorkspaceAdminConsole'
import './workspace-admin-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

interface AnnouncementValue {
  live: Announcement | null
  record: Announcement[]
}

interface SettingsResponse {
  values?: Array<{ key: string; value: unknown }>
}

const DISMISS_PREFIX = 'lh.announcement.dismissed.'

/** A dismissal is this member's, so it is kept on this device and never on the record. */
function readDismissed(id: string): boolean {
  try {
    return window.localStorage.getItem(DISMISS_PREFIX + id) === '1'
  } catch {
    return false
  }
}

function writeDismissed(id: string): void {
  try {
    window.localStorage.setItem(DISMISS_PREFIX + id, '1')
  } catch {
    // A device that refuses storage simply shows the banner again; nothing is lost.
  }
}

const today = () => new Date().toISOString().slice(0, 10)

export function AnnouncementsPanel({ workspaceId, members, selfMemberId, t, reload }: PanelProps) {
  const [value, setValue] = useState<AnnouncementValue | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [refusal, setRefusal] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [expiresOn, setExpiresOn] = useState('')
  const [dismissed, setDismissed] = useState(false)

  const self = members.find((member) => member.id === selfMemberId) ?? null
  const isOwner = self?.role === 'owner'

  const load = useCallback(async () => {
    try {
      const payload = await apiGet<SettingsResponse>('/api/admin/settings', { workspaceId })
      const stored = (payload.values ?? []).find((row) => row.key === 'workspace.announcement')
        ?.value as AnnouncementValue | undefined
      const next = { live: stored?.live ?? null, record: stored?.record ?? [] }
      setValue(next)
      setDismissed(next.live ? readDismissed(next.live.id) : false)
      setFailed(false)
    } catch {
      setFailed(true)
    } finally {
      setLoaded(true)
    }
  }, [workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const publish = async () => {
    if (!value) return
    const decision = publishAnnouncement({
      actorIsOwner: isOwner,
      actorId: selfMemberId ?? '',
      authorName: self?.displayName ?? '',
      id: crypto.randomUUID(),
      title,
      body,
      publishedOn: today(),
      expiresOn: expiresOn === '' ? null : expiresOn,
      liveAnnouncementId: value.live?.id ?? null,
    })
    if (!decision.ok) {
      setSaved(false)
      setRefusal(decision.reason)
      return
    }
    // Rule 2: the new one is the banner, the one it replaced stays in the record.
    const next: AnnouncementValue = {
      live: decision.announcement,
      record: value.live ? [value.live, ...value.record] : value.record,
    }
    try {
      await apiSend<unknown>('/api/admin/settings', 'PATCH', {
        workspaceId,
        key: 'workspace.announcement',
        value: next,
      })
      setValue(next)
      setRefusal(null)
      setSaved(true)
      setTitle('')
      setBody('')
      setExpiresOn('')
      setDismissed(false)
      reload()
    } catch (error) {
      setSaved(false)
      setRefusal(writeFailureText(error, 'failure.what.change'))
    }
  }

  if (!loaded) return <Skeleton className="h-32 w-full" />
  if (failed)
    return (
      <div className="space-y-2">
        {/* A failed read is not a refusal: this says what did not load, not who may see it. */}
        <Callout tone="warning">{t('security.readFailed')}</Callout>
        <Button variant="secondary" onClick={() => void load()}>
          {t('security.readFailed.retry')}
        </Button>
      </div>
    )
  if (!value) return null

  const banner = bannerState({
    announcement: value.live,
    dismissedByMember: dismissed,
    today: today(),
  })
  const record = announcementRecord({
    announcements: [...(value.live ? [value.live] : []), ...value.record],
  })

  return (
    <div className="space-y-4">
      {refusal ? <Callout tone="warning">{refusal}</Callout> : null}
      {saved && !refusal ? <Callout tone="success">{t('c8.saved')}</Callout> : null}

      <Panel title={t('c8.ann.title')}>
        <p className="text-sm text-tertiary">{t('c8.ann.body')}</p>
        {!isOwner ? <Callout tone="info">{t('security.adminOnly')}</Callout> : null}
        <TextField
          label={t('c8.ann.titleField')}
          value={title}
          maxLength={ANNOUNCEMENT_TITLE_MAX}
          onChange={(event) => setTitle(event.target.value)}
        />
        <TextArea
          label={t('c8.ann.bodyField')}
          value={body}
          maxLength={ANNOUNCEMENT_BODY_MAX}
          onChange={(event) => setBody(event.target.value)}
        />
        <TextField
          label={t('c8.ann.expires')}
          type="date"
          value={expiresOn}
          onChange={(event) => setExpiresOn(event.target.value)}
        />
        {value.live ? (
          <p className="text-xs text-tertiary">
            {t('c8.ann.replaces', { date: value.live.publishedOn })}
          </p>
        ) : null}
        <Button onClick={() => void publish()} disabled={!isOwner}>
          <Megaphone className="h-4 w-4" aria-hidden />
          {t('c8.ann.publish')}
        </Button>
      </Panel>

      <Panel title={t('c8.ann.live')}>
        {value.live === null ? (
          <p className="text-sm">{t('c8.ann.none')}</p>
        ) : (
          <div className="space-y-2 rounded-lg border border-[var(--border)] p-3">
            <p className="font-semibold">{value.live.title}</p>
            <p className="text-sm">{value.live.body}</p>
            <p className="text-xs text-tertiary">
              {t('c8.ann.signed', {
                name: value.live.authorName,
                date: value.live.publishedOn,
              })}
            </p>
            <p className="text-xs text-tertiary">{banner.reason}</p>
            {banner.show ? (
              <Button
                variant="ghost"
                onClick={() => {
                  writeDismissed(value.live!.id)
                  setDismissed(true)
                }}
              >
                {t('c8.ann.dismiss')}
              </Button>
            ) : dismissed ? (
              <p className="text-xs text-tertiary">{t('c8.ann.dismissed')}</p>
            ) : null}
          </div>
        )}
      </Panel>

      <Panel title={t('c8.ann.record')}>
        {record.entries.length === 0 ? (
          <p className="text-sm">{t('c8.ann.recordEmpty')}</p>
        ) : (
          <ul className="space-y-2">
            {record.entries.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">{entry.title}</span>
                <span className="text-xs text-tertiary">
                  {t('c8.ann.signed', { name: entry.authorName, date: entry.publishedOn })}
                  {entry.expired ? ` · ${t('c8.ann.expired')}` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-tertiary">
          {record.dismissalDeletesNothing ? t('c8.ann.dismissed') : null}
        </p>
      </Panel>
    </div>
  )
}
