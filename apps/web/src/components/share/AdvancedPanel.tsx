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
import { writeFailureText } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'

export function AdvancedPanel() {
  const t = useAppTranslator().t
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
    setError(writeFailureText(err, 'failure.what.change'))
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
      setNotice(`Channel ${res.manifest.channelId} created at version 1.`)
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
        setError(res.error ?? 'Could not host that manifest.')
        return
      }
      setNotice(`Hosting ${manifest.channelId}. Its manifest is served to subscribers.`)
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
      setNotice(`Subscribed to ${manifest.title} at version ${manifest.currentVersion}.`)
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
        `Merged offline: now at version ${res.result.newVersion}, ${res.result.addedCount} added, ${res.result.updatedCount} updated, ${res.result.conflictCount} kept yours.`,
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
      <Panel title="Create a channel from item JSON">
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            className="input"
            aria-label={t('l11b.share.channelId.aria')}
            placeholder="Channel id"
            value={channelId}
            onChange={(e) => setChannelId(e.target.value)}
          />
          <input
            className="input"
            aria-label={t('l11b.share.title.aria')}
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            className="input"
            aria-label={t('l11b.share.handle.aria')}
            placeholder={t('studios.share.handleLabel')}
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
          />
        </div>
        <TextArea
          label='Items JSON, e.g. [{"id":"c1","content":{"front":"Q","back":"A"}}]'
          value={itemsJson}
          onChange={(e) => setItemsJson(e.target.value)}
          rows={5}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={busy || !itemsJson.trim() || !channelId || !title || !handle}
            onClick={() => void createChannel()}
          >
            Create channel
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => void hostManifest()}>
            Host a manifest
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => void subscribe()}>
            Subscribe by manifest
          </Button>
        </div>
        <TextArea
          label="Manifest JSON"
          value={manifestText}
          onChange={(e) => setManifestText(e.target.value)}
          rows={8}
        />
      </Panel>
      <Panel title="Apply a manifest offline">
        <TextArea
          label="Updated manifest JSON"
          value={updateText}
          onChange={(e) => setUpdateText(e.target.value)}
          rows={6}
        />
        <Button disabled={busy || !updateText.trim()} onClick={() => void applyManifest()}>
          Merge into my copy
        </Button>
      </Panel>
    </div>
  )
}
