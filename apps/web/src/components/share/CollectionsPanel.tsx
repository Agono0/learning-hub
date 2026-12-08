'use client'

/**
 * Portable channel collections: bundle hosted channels into one JSON a
 * teacher can hand out, or import one and follow every channel in it.
 */
import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Callout, Panel, TextArea, TextField } from '@/ui'
import { shareAction } from './api'
import type { ChannelManifestView, HostedChannelView } from './types'
import { writeFailureText } from '@/lib/write-failure'

interface CollectionSummaryView {
  id: string
  title: string
  ownerHandle: string
  channelCount: number
  updatedAt: string
}

interface CollectionView {
  id: string
  title: string
  description: string
  ownerHandle: string
  channels: ChannelManifestView[]
}

export function CollectionsPanel() {
  const [collections, setCollections] = useState<CollectionSummaryView[]>([])
  const [hosted, setHosted] = useState<HostedChannelView[]>([])
  const [pick, setPick] = useState<string[]>([])
  const [id, setId] = useState('')
  const [title, setTitle] = useState('')
  const [handle, setHandle] = useState('')
  const [importJson, setImportJson] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [list, host] = await Promise.all([
        shareAction<{ ok: boolean; collections: CollectionSummaryView[] }>({
          action: 'collection-list',
        }),
        shareAction<{ ok: boolean; channels: HostedChannelView[] }>({ action: 'host-list' }),
      ])
      setCollections(list.collections ?? [])
      setHosted(host.channels ?? [])
    } catch (err) {
      setError(writeFailureText(err, 'failure.what.change'))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function save() {
    setError(null)
    setNotice(null)
    const channels: ChannelManifestView[] = []
    for (const channelId of pick) {
      const res = await shareAction<{ ok: boolean; manifest?: ChannelManifestView }>({
        action: 'host-get',
        channelId,
      })
      if (res.ok && res.manifest) channels.push(res.manifest)
    }
    if (channels.length === 0) {
      setError('Pick at least one hosted channel.')
      return
    }
    const res = await shareAction<{ ok: boolean; error?: string }>({
      action: 'collection-save',
      collection: {
        schema: 'lh-share-collection/v1',
        id,
        title,
        description: '',
        ownerHandle: handle,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        channels,
      },
    })
    if (!res.ok) {
      setError(res.error ?? 'Could not save the collection.')
      return
    }
    setNotice(`Collection ${id} saved with ${channels.length} channel(s).`)
    setId('')
    setTitle('')
    setPick([])
    await load()
  }

  async function importCollection() {
    setError(null)
    setNotice(null)
    try {
      const parsed = JSON.parse(importJson) as CollectionView
      await shareAction({ action: 'collection-save', collection: parsed })
      let joined = 0
      for (const manifest of parsed.channels) {
        try {
          await shareAction({ action: 'subscribe', manifest })
          joined += 1
        } catch (err) {
          const text = writeFailureText(err, 'failure.what.change')
          if (text.toLowerCase().includes('already subscribed')) continue
          throw err
        }
      }
      setNotice(
        `"${parsed.title}" imported. Joined ${joined} new channel(s); the rest were already yours.`,
      )
      setImportJson('')
      await load()
    } catch (err) {
      setError(writeFailureText(err, 'failure.what.change'))
    }
  }

  async function remove(collectionId: string) {
    await shareAction({ action: 'collection-delete', id: collectionId })
    setNotice(`Collection ${collectionId} deleted.`)
    await load()
  }

  return (
    <Panel title="Collections">
      {notice && <Callout tone="success">{notice}</Callout>}
      {error && <Callout tone="warning">{error}</Callout>}
      <div className="space-y-3">
        <p className="text-sm text-secondary">
          A collection is one portable JSON that carries several channels, for a whole term or a
          topic pack.
        </p>
        <div className="flex flex-wrap gap-2">
          {hosted.map((channel) => {
            const active = pick.includes(channel.channelId)
            return (
              <label
                key={channel.channelId}
                className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11"
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) =>
                    setPick((prev) =>
                      e.target.checked
                        ? [...prev, channel.channelId]
                        : prev.filter((c) => c !== channel.channelId),
                    )
                  }
                />
                {channel.title}
              </label>
            )
          })}
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <TextField label="Collection id" value={id} onChange={(e) => setId(e.target.value)} />
          <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <TextField
            label="Your handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
          />
        </div>
        <Button
          disabled={pick.length === 0 || id === '' || title === ''}
          onClick={() => void save()}
        >
          Save collection
        </Button>
      </div>
      <div className="space-y-2 border-t border-neutral-100 pt-3 dark:border-(--hub-border)">
        <TextArea
          label="Import a collection JSON"
          value={importJson}
          onChange={(e) => setImportJson(e.target.value)}
          rows={4}
        />
        <Button
          variant="secondary"
          disabled={importJson.trim() === ''}
          onClick={() => void importCollection()}
        >
          Import and join every channel
        </Button>
      </div>
      <ul className="space-y-2">
        {collections.map((collection) => (
          <li
            key={collection.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-neutral-200 p-3 text-sm dark:border-(--hub-border)"
          >
            <span>
              <span className="font-medium">{collection.title}</span>{' '}
              <Badge tone="neutral">{collection.channelCount} channels</Badge>
            </span>
            <Button variant="secondary" onClick={() => void remove(collection.id)}>
              Delete
            </Button>
          </li>
        ))}
        {collections.length === 0 && <li className="text-sm text-tertiary">No collections yet.</li>}
      </ul>
    </Panel>
  )
}
