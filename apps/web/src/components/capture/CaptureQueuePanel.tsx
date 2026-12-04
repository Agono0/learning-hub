'use client'

/**
 * The offline clip queue and the capture upload status list (spec 17.01 CLP-010, 17.68 RTY-001).
 *
 * Two rule modules meet here. `queue` holds clips made with no connection: fifty items, ten megabytes,
 * four states, one failed item retried or deleted on its own, and a full queue that still accepts the
 * new clip and names what it dropped. `retry` decides when the next attempt happens: five attempts,
 * 800 ms doubling to a 15 s cap with jitter, a `Retry-After` header that wins, and a pause while the
 * page has been hidden for more than a minute.
 *
 * Both are driven from the screen rather than described by it: the queue is real localStorage, the
 * send is a real request, and the row actions come from the item's own error code.
 */
import { useCallback, useEffect, useState } from 'react'
import { ListChecks } from 'lucide-react'
import {
  QUEUE_MAX_BYTES,
  QUEUE_MAX_ITEMS,
  deleteItem,
  duplicatesOnSend,
  enqueue,
  markState,
  nextToSend,
  restore,
  retryItem,
  type QueuedClip,
} from '@learning-hub/core/capture/queue'
import {
  captureRetryDelayMs,
  manualRetry,
  newCaptureItem,
  recordAttemptFailure,
  recordUploaded,
  retryPausedWhileHidden,
  rowAction,
  type CaptureUploadItem,
} from '@learning-hub/core/capture/retry'
import type { AppError } from '@learning-hub/core/errors/index'
import { apiSend } from '@/lib/transport'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { TextField } from '@/ui/Field'
import { Panel } from '@/ui/Panel'

const QUEUE_KEY = 'lh.clip.queue.v1'
const UPLOADS_KEY = 'lh.clip.uploads.v1'
const SAVED_KEY = 'lh.clip.saved.v1'
const CAPTURE_PATH = '/api/hud/capture'

function readQueue(): QueuedClip[] {
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY)
    return raw === null ? [] : (JSON.parse(raw) as QueuedClip[])
  } catch {
    return []
  }
}

function writeQueue(queue: readonly QueuedClip[]): void {
  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
  } catch {
    // A queue that cannot be written stays in memory for this session.
  }
}

function readUploads(): Record<string, CaptureUploadItem> {
  try {
    const raw = window.localStorage.getItem(UPLOADS_KEY)
    return raw === null ? {} : (JSON.parse(raw) as Record<string, CaptureUploadItem>)
  } catch {
    return {}
  }
}

function readSaved(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY)
    return raw === null ? [] : (JSON.parse(raw) as string[])
  } catch {
    return []
  }
}

/** One failed request, as the retry rules want it. A 5xx can retry; a 4xx cannot. */
function errorFor(status: number): AppError {
  if (status >= 500) {
    return {
      code: 'server',
      title: 'The server did not take the clip',
      recovery: 'Try again in a moment.',
      canRetry: true,
    }
  }
  if (status === 413) {
    return {
      code: 'too_large',
      title: 'The clip is too large',
      recovery: 'Clip a smaller page.',
      canRetry: false,
    }
  }
  if (status === 422) {
    return {
      code: 'validation',
      title: 'The clip was refused',
      recovery: 'Edit the clip and save it again.',
      canRetry: false,
    }
  }
  return {
    code: 'offline',
    title: 'No connection',
    recovery: 'The clip waits until the connection returns.',
    canRetry: true,
  }
}

export function CaptureQueuePanel() {
  const [queue, setQueue] = useState<QueuedClip[]>([])
  const [uploads, setUploads] = useState<Record<string, CaptureUploadItem>>({})
  const [url, setUrl] = useState('')
  const [mode, setMode] = useState('reader')
  const [status, setStatus] = useState<string | null>(null)
  const [recovered, setRecovered] = useState(0)
  const [hiddenSince, setHiddenSince] = useState<number | null>(null)

  useEffect(() => {
    const stored = readQueue()
    const restored = restore(stored)
    setQueue([...restored.queue])
    setRecovered(restored.recovered)
    setUploads(readUploads())
    const onVisibility = () => setHiddenSince(document.hidden ? Date.now() : null)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const persist = useCallback((next: readonly QueuedClip[]) => {
    setQueue([...next])
    writeQueue(next)
  }, [])

  const add = () => {
    const trimmed = url.trim()
    if (trimmed === '') return
    const clip: QueuedClip = {
      id: `clip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      url: trimmed,
      mode,
      bytes: Math.max(1, new TextEncoder().encode(trimmed).length),
      queuedAt: Date.now(),
      state: 'pending',
      reason: null,
    }
    const result = enqueue(queue, clip)
    persist(result.queue)
    setUrl('')
    setStatus(
      result.reported === null
        ? 'Queued. It sends when the connection allows.'
        : `Queued, and the oldest item (${result.reported.url}) had to go to make room.`,
    )
  }

  const send = async (clip: QueuedClip) => {
    if (retryPausedWhileHidden(hiddenSince, Date.now())) {
      setStatus('Retries are paused while the page has been hidden for more than a minute.')
      return
    }
    persist(markState(queue, clip.id, 'sending'))
    const item = uploads[clip.id] ?? newCaptureItem(clip.id, clip.id, clip.queuedAt)
    try {
      await apiSend(CAPTURE_PATH, 'POST', {
        text: clip.url,
        sourceUrl: clip.url,
        clientId: clip.id,
      })
      const uploaded = recordUploaded(item)
      setUploads((prev) => {
        const next = { ...prev, [clip.id]: uploaded }
        window.localStorage.setItem(UPLOADS_KEY, JSON.stringify(next))
        return next
      })
      persist(markState(queue, clip.id, 'sent'))
      const saved = [...readSaved(), clip.url].slice(-100)
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(saved))
      setStatus('Sent.')
    } catch (e) {
      const code =
        e instanceof Error && 'status' in e ? Number((e as { status?: number }).status ?? 0) : 0
      const failure = recordAttemptFailure(item, errorFor(code), Date.now(), {
        random: Math.random(),
      })
      setUploads((prev) => {
        const next = { ...prev, [clip.id]: failure }
        window.localStorage.setItem(UPLOADS_KEY, JSON.stringify(next))
        return next
      })
      persist(markState(queue, clip.id, 'failed', code >= 500 ? 'server' : 'offline'))
      setStatus(
        failure.state === 'retrying' && failure.nextAt !== null
          ? `Attempt ${failure.attempts} failed; the next one is in ${Math.round((failure.nextAt - Date.now()) / 1000)} s.`
          : `Attempt ${failure.attempts} failed and the retries are spent; the clip stays here.`,
      )
    }
  }

  const duplicates = duplicatesOnSend(queue, readSaved())
  const totalBytes = queue.reduce((sum, clip) => sum + clip.bytes, 0)
  const next = nextToSend(queue)

  return (
    <Panel
      title="Clip queue"
      actions={
        <>
          <Badge tone={queue.length === 0 ? 'neutral' : 'warning'}>{queue.length} held</Badge>
          <ListChecks className="h-4 w-4 text-indigo-400" />
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-tertiary">
          At most {QUEUE_MAX_ITEMS} clips and {Math.round(QUEUE_MAX_BYTES / (1024 * 1024))} MB are
          held ({totalBytes} bytes now). A full queue still accepts a new clip and names what it
          dropped.
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <TextField
            label="Clip address"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/article"
          />
          <TextField
            label="Mode"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            hint="reader saves the page, bookmark saves the link only."
          />
          <Button onClick={add}>Add to queue</Button>
        </div>
        {recovered > 0 && (
          <Callout tone="neutral">
            {recovered} clip{recovered === 1 ? '' : 's'} were left mid-send by a crash and went back
            to pending.
          </Callout>
        )}
        {status !== null && <Callout tone="neutral">{status}</Callout>}
        {queue.length === 0 ? (
          <p className="text-sm text-tertiary">The queue is empty.</p>
        ) : (
          <ul className="space-y-2">
            {queue.map((clip) => {
              const upload = uploads[clip.id]
              const action = upload === undefined ? 'none' : rowAction(upload)
              return (
                <li
                  key={clip.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-black/10 dark:border-white/10 p-2 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate" dir="ltr">
                    {clip.url}
                  </span>
                  <Badge
                    tone={
                      clip.state === 'failed'
                        ? 'danger'
                        : clip.state === 'sent'
                          ? 'success'
                          : 'neutral'
                    }
                  >
                    {clip.state}
                    {clip.reason !== null ? ` · ${clip.reason}` : ''}
                  </Badge>
                  {upload !== undefined &&
                    upload.state === 'retrying' &&
                    upload.nextAt !== null && (
                      <span className="text-xs text-tertiary">
                        next attempt in{' '}
                        {Math.max(0, Math.round((upload.nextAt - Date.now()) / 1000))} s
                      </span>
                    )}
                  <div className="flex gap-2">
                    {clip.state !== 'sent' && (
                      <Button variant="secondary" onClick={() => void send(clip)}>
                        {clip.state === 'failed' ? 'Retry' : 'Send now'}
                      </Button>
                    )}
                    {action === 'edit' && (
                      <span className="text-xs text-tertiary">
                        edit the clip, a retry will not fix it
                      </span>
                    )}
                    <Button variant="ghost" onClick={() => persist(retryItem(queue, clip.id))}>
                      Requeue
                    </Button>
                    <Button variant="ghost" onClick={() => persist(deleteItem(queue, clip.id))}>
                      Delete
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        {next !== null && (
          <p className="text-xs text-tertiary">
            The next item to send is the oldest pending one: {next.url}. The first retry waits{' '}
            {captureRetryDelayMs(1, 0.5)} ms and the delay doubles to a 15 s cap.
          </p>
        )}
        {duplicates.length > 0 && (
          <Callout tone="warning">
            {duplicates.length} queued clip{duplicates.length === 1 ? '' : 's'} point at a page that
            already saved, so they go the duplicate path instead of saving twice.
          </Callout>
        )}
        {uploads !== undefined &&
          Object.values(uploads).some((item) => item.state === 'failed') && (
            <Button
              variant="secondary"
              onClick={() => {
                const nextUploads = { ...uploads }
                for (const [id, item] of Object.entries(nextUploads)) {
                  if (item.state === 'failed') nextUploads[id] = manualRetry(item)
                }
                setUploads(nextUploads)
                window.localStorage.setItem(UPLOADS_KEY, JSON.stringify(nextUploads))
                setStatus('A manual retry starts a fresh count for every failed clip.')
              }}
            >
              Retry all failed
            </Button>
          )}
      </div>
    </Panel>
  )
}
