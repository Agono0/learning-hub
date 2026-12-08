'use client'

/**
 * The power-user fallbacks: raw manifest JSON for publish, subscribe, manual
 * updates and hosting, plus proposals with explicit operations. Everything
 * here writes through the same handlers as the guided flows.
 */
import { useState } from 'react'
import { Button, Callout, Panel, TextArea } from '@/ui'
import { shareAction } from './api'
import type { ChannelManifestView } from './types'
import { localizedFailureText } from '@/lib/localized-failure'
import { formatAppNumber } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'

export function AdvancedPanel() {
  const { t } = useAppTranslator()
  const [itemsJson, setItemsJson] = useState('')
  const [channelId, setChannelId] = useState('')
  const [title, setTitle] = useState('')
  const [handle, setHandle] = useState('')
  const [manifestText, setManifestText] = useState('')
  const [updateText, setUpdateText] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function fail(err: unknown) {
    setError(localizedFailureText('write', err, t('share.advanced.what'), t))
  }

  async function createChannel() {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const items = JSON.parse(itemsJson) as { id: string; content: Record<string, unknown> }[]
      const res = await shareAction<{ manifest: ChannelManifestView }>({
        action: 'create',
        channelId,
        type: 'deck',
        title,
        authorHandle: handle,
        visibility: 'link',
        items,
        changelog: 'Initial publication',
      })
      setManifestText(JSON.stringify(res.manifest, null, 2))
      setNotice(`${t('share.advanced.notice.created')} ${formatAppNumber(1)}`)
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  async function hostManifest() {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const manifest = JSON.parse(manifestText) as ChannelManifestView
      const res = await shareAction<{ ok: boolean; error?: string }>({ action: 'host', manifest })
      if (!res.ok) {
        setError(res.error ?? t('share.advanced.notice.hostFailed'))
        return
      }
      setNotice(t('share.advanced.notice.hosting'))
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  async function subscribe() {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const manifest = JSON.parse(manifestText) as ChannelManifestView
      await shareAction({ action: 'subscribe', manifest })
      setNotice(
        `${t('share.advanced.notice.subscribed')} ${manifest.title} ${t('share.advanced.notice.atVersion')} ${formatAppNumber(manifest.currentVersion)}.`,
      )
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  async function applyManifest() {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const manifest = JSON.parse(updateText) as ChannelManifestView
      const res = await shareAction<{
        ok: boolean
        result: {
          newVersion: number
          addedCount: number
          updatedCount: number
          conflictCount: number
        }
      }>({ action: 'apply-manifest', manifest })
      setNotice(
        [
          `${t('share.advanced.notice.merged')} ${formatAppNumber(res.result.newVersion)}`,
          `${formatAppNumber(res.result.addedCount)} ${t('share.advanced.notice.added')}`,
          `${formatAppNumber(res.result.updatedCount)} ${t('share.advanced.notice.updated')}`,
          `${formatAppNumber(res.result.conflictCount)} ${t('share.advanced.notice.keptYours')}`,
        ].join(' · '),
      )
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      {notice && <Callout tone="success">{notice}</Callout>}
      {error && <Callout tone="warning">{error}</Callout>}
      <Panel title={t('share.advanced.panel.create')}>
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            className="input"
            aria-label={t('share.advanced.channelId')}
            placeholder={t('share.advanced.channelId')}
            value={channelId}
            onChange={(e) => setChannelId(e.target.value)}
          />
          <input
            className="input"
            aria-label={t('share.advanced.title')}
            placeholder={t('share.advanced.title')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            className="input"
            aria-label={t('share.advanced.handle')}
            placeholder={t('share.advanced.handle')}
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
          />
        </div>
        <TextArea
          label={t('share.advanced.items')}
          value={itemsJson}
          onChange={(e) => setItemsJson(e.target.value)}
          rows={5}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={busy || !itemsJson.trim() || !channelId || !title || !handle}
            onClick={() => void createChannel()}
          >
            {t('share.advanced.create')}
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => void hostManifest()}>
            {t('share.advanced.host')}
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => void subscribe()}>
            {t('share.advanced.subscribe')}
          </Button>
        </div>
        <TextArea
          label={t('share.advanced.manifest')}
          value={manifestText}
          onChange={(e) => setManifestText(e.target.value)}
          rows={8}
        />
      </Panel>
      <Panel title={t('share.advanced.panel.apply')}>
        <TextArea
          label={t('share.advanced.update')}
          value={updateText}
          onChange={(e) => setUpdateText(e.target.value)}
          rows={6}
        />
        <Button disabled={busy || !updateText.trim()} onClick={() => void applyManifest()}>
          {t('share.advanced.merge')}
        </Button>
      </Panel>
    </div>
  )
}
