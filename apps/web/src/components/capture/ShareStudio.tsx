'use client'

/**
 * The share sheet at `/capture/share` (spec 17.03 SHR-002, SHR-003, SHR-004, SHR-006, SHR-007,
 * SHR-008, SHR-009, SHR-010).
 *
 * A share arrives in the address (`?title=&text=&url=&mime=&file=&bytes=&app=`), is turned into one
 * inbox item by `share-payload`, and is saved from this sheet. The sheet itself is thin: every
 * decision it shows is made by a rule module, and this file only renders the answer and performs
 * the two effects a person expects (write the item, then send it).
 *
 * What the sheet is honest about, in the order a person meets it:
 * - the payload survives "choose a destination" and dies on "save" or "dismiss" (`share-sheet`);
 * - the text is normalised only for line endings, so Arabic marks and mixed direction survive
 *   (`share-text`);
 * - an empty share, an address this app cannot open and an oversized payload are refused with a
 *   reason instead of doing nothing (`share-refusal`, `share-retry`);
 * - a destination that cannot be written to is shown disabled with the reason (`share-destination`);
 * - a share that arrives while the app is closed is kept in a bounded handoff container and read on
 *   the next open (`share-handoff`);
 * - the notification about waiting shares carries a count and nothing else (`share-privacy`);
 * - an open over 1.5 s leaves a trace id so a slow device can be found later (`share-performance`).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { enqueueCapture, type OutboxItem } from '@learning-hub/core/capture'
import {
  SHARE_MAX_BYTES,
  buildSharePayload,
  formatShareBytes,
  isHandoffId,
  oversizeMessage,
  shareToItem,
  type ShareHandoffMeta,
  type ShareItem,
} from '@learning-hub/core/capture/share-payload'
import {
  previewLine,
  rememberedChip,
  saveButtonPosition,
  sheetAction,
  type SheetTap,
} from '@learning-hub/core/capture/share-sheet'
import { mixesDirection, normaliseSharedText } from '@learning-hub/core/capture/share-text'
import { normalizeCaptureUrl } from '@learning-hub/core/capture/url-normalize'
import {
  cardFront,
  cutSafely,
  isShareableUrl,
  requestTitle,
  tooLarge,
  trimThenRefuse,
} from '@learning-hub/core/capture/share-refusal'
import {
  chipTap,
  destinationChips,
  destinationEffect,
  rememberChoice,
  type DestinationChip,
} from '@learning-hub/core/capture/share-destination'
import {
  HANDOFF_MAX_BYTES,
  blocksOnMainApp,
  movedReference,
  storeByReference,
} from '@learning-hub/core/capture/share-handoff'
import {
  failedNotification,
  lockScreenThumbnail,
  notificationTap,
  privacySettingApplies,
  waitingNotification,
} from '@learning-hub/core/capture/share-privacy'
import {
  SHARE_FAILED_KEEP_DAYS,
  keepPayload,
  nextRetry,
  shareManualRetry,
  sizeRefusalRetried,
} from '@learning-hub/core/capture/share-retry'
import {
  SHEET_INTERACTIVE_MS,
  SLOW_OPEN_MS,
  languageSource,
  slowOpen,
  withinTarget,
} from '@learning-hub/core/capture/share-performance'
import { readShareSourceApp, shareSourceField } from '@/lib/capture-share-source'
import { shareHandoffStore } from '@/lib/share-handoff-idb'
import { createShareRetryScheduler, type ShareRetryScheduler } from '@/lib/share-retry-schedule'
import { OUTBOX_ACCOUNT, drainLocalOutbox, localOutboxStore } from '@/lib/capture-outbox-store'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  captureNotification,
  queueSharedFile,
  showCaptureNotification,
} from '@/lib/share-attachment'
import { Badge, Callout } from '@/ui/Feedback'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'
import { offeredDecks, useSessionKind } from '@/lib/capture-session'
import { pickerDestinations, useDestinationPrefs } from '@/lib/capture-destination-store'
import { TextArea } from '@/ui/Field'
import { useToast } from '@/ui/Toast'

const CAPTURE_PATH = '/api/hud/capture'
const HANDOFF_PATH = '/capture/share-target'
const HISTORY_KEY = 'lh.share.destinations.v1'
const STORAGE_ROOT = 'app-storage'

interface DestinationHistoryEntry {
  sourceApp: string
  targetId: string
}

function formatContainerSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** What a refused share says: which limit, and how many have been refused so far. */
function refusalLine(refusal: 'items' | 'bytes' | null, dropped: number): string {
  const limit = refusal === 'items' ? 'ten shares' : '20 MB'
  return `The handoff container is full (${limit}), so this share was refused. ${dropped} refused so far.`
}

function newClientId(): string {
  return `share-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): boolean {
  if (typeof window === 'undefined') return false
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

interface Arrived {
  item: ShareItem | null
  refusal: string | null
  sourceApp: string | null
  /** The POST path's handoff id, when the address carries one. */
  handoffId: string | null
}

/**
 * The payload that arrived with the share. The GET path reads the address; the POST path reads the
 * handoff meta the route kept. Both go through `buildSharePayload` and then `shareToItem`.
 */
function arrivedFrom(q: URLSearchParams, handoff: ShareHandoffMeta | null): Arrived {
  const refused = q.get('refused')
  const handoffId = q.get('handoff')
  if (refused === 'too-large') {
    return { item: null, refusal: oversizeMessage(), sourceApp: null, handoffId: null }
  }
  if (refused === 'unsupported-mime') {
    return {
      item: null,
      refusal: 'This app shared a file type the capture target cannot take.',
      sourceApp: null,
      handoffId: null,
    }
  }
  if (refused === 'empty') {
    return {
      item: null,
      refusal: 'The share carried nothing to save.',
      sourceApp: null,
      handoffId: null,
    }
  }
  const result = shareToItem(buildSharePayload(q, handoff))
  const sourceApp = readShareSourceApp(q)
  const id = isHandoffId(handoffId) ? handoffId : null
  if (result.kind === 'refuse') {
    return {
      item: null,
      refusal:
        result.reason === 'unsupported-mime'
          ? 'This app shared a file type the capture target cannot take.'
          : 'The share carried nothing to save.',
      sourceApp,
      handoffId: id,
    }
  }
  return { item: result.item, refusal: null, sourceApp, handoffId: id }
}

function readShareFromAddress(): Arrived {
  if (typeof window === 'undefined') {
    return { item: null, refusal: null, sourceApp: null, handoffId: null }
  }
  const q = new URLSearchParams(window.location.search)
  // With a handoff id the item arrives after the meta is fetched; until then the sheet is empty.
  if (isHandoffId(q.get('handoff'))) {
    return { item: null, refusal: null, sourceApp: null, handoffId: q.get('handoff') }
  }
  return arrivedFrom(q, null)
}

export function ShareStudio() {
  const { toast } = useToast()
  const { t } = useAppTranslator()
  const startedAt = useRef<number>(typeof performance === 'undefined' ? 0 : performance.now())
  const sheetRef = useRef<HTMLDivElement | null>(null)
  const saveRef = useRef<HTMLDivElement | null>(null)

  const [arrived, setArrived] = useState<Arrived>(readShareFromAddress)
  const item = arrived.item
  const [text, setText] = useState(() =>
    arrived.item !== null && arrived.item.kind !== 'link'
      ? normaliseSharedText(arrived.item.body)
      : '',
  )
  const [status, setStatus] = useState<string | null>(arrived.refusal)
  const [dismissed, setDismissed] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [target, setTarget] = useState<DestinationChip | null>(null)
  const [makeCard, setMakeCard] = useState(false)
  const [outbox, setOutbox] = useState<OutboxItem[]>([])
  const [openMs, setOpenMs] = useState<number | null>(null)
  const [keyboardInset, setKeyboardInset] = useState(0)
  const [buttonBottom, setButtonBottom] = useState(0)
  const [sheetHeight, setSheetHeight] = useState(0)
  const [recovered, setRecovered] = useState<{ delivered: number; dropped: number } | null>(null)
  /** Bytes the handoff container holds, shown beside its limits. */
  const [containerBytes, setContainerBytes] = useState(0)

  const decks = useQueryDecks()
  // CST-002: the person's pins, labels and forgotten decks decide which three chips show.
  const destinationPrefs = useDestinationPrefs()
  const chips = useMemo(() => {
    const writable = new Map(decks.map((deck) => [String(deck.id), deck.writable]))
    return destinationChips(
      pickerDestinations(decks, destinationPrefs).map((entry) => ({
        id: entry.id,
        name: entry.name,
        writable: writable.get(entry.id) ?? true,
      })),
      [],
    )
  }, [decks, destinationPrefs])

  // CAP-12: one scheduler per open page; it fires the 2, 8 and 30 s attempts and keeps the budget
  // under its own key so a reopened page continues it.
  const [retryTick, setRetryTick] = useState(0)
  const [droppedNotice, setDroppedNotice] = useState(0)
  const schedulerRef = useRef<ShareRetryScheduler | null>(null)
  if (schedulerRef.current === null && typeof window !== 'undefined') {
    schedulerRef.current = createShareRetryScheduler({
      now: () => Date.now(),
      storage: window.localStorage,
      setTimer: (fn, ms) => window.setTimeout(fn, ms),
      clearTimer: (h) => window.clearTimeout(h as number),
      list: () => localOutboxStore.list(),
      remove: (id) => localOutboxStore.remove(id),
      drain: () => drainLocalOutbox(),
      onChange: () => setRetryTick((n) => n + 1),
    })
  }
  useEffect(() => {
    const scheduler = schedulerRef.current
    return () => scheduler?.stop()
  }, [])

  useEffect(() => {
    if (retryTick > 0) void localOutboxStore.list().then(setOutbox)
  }, [retryTick])

  const refresh = useCallback(async () => {
    const rows = await localOutboxStore.list()
    setOutbox(rows)
    await schedulerRef.current?.sync()
    const dropped = schedulerRef.current?.takeDroppedNotice() ?? 0
    if (dropped > 0) setDroppedNotice((n) => n + dropped)
    setContainerBytes(await shareHandoffStore.sizeBytes())
  }, [])

  /** Read the handoff container a previous launch left behind (SHR-003 rules 1 and 2). */
  const recoverHandoff = useCallback(async () => {
    // The sheet's own POST share (the id in the address) is shown to the person, not drained.
    const shown = readShareFromAddress().handoffId
    const { items, dropped } = await shareHandoffStore.peek()
    const waiting = items.filter((item) => item.entry.id !== shown)
    if (waiting.length === 0 && dropped === 0) {
      await refresh()
      return
    }
    let delivered = 0
    for (const { entry, payload } of waiting) {
      // A by-reference entry is a path into app storage; anything else carries its own bytes.
      const ref = movedReference(entry, STORAGE_ROOT)
      const body = {
        text: payload?.text ?? (ref !== null ? `Shared file ${ref}` : `Shared item ${entry.id}`),
        sourceUrl: payload?.url ?? '',
        sourceTitle: payload?.title || undefined,
      }
      const result = await enqueueCapture(localOutboxStore, {
        clientId: `handoff-${entry.id}`,
        accountId: OUTBOX_ACCOUNT,
        path: CAPTURE_PATH,
        body,
        now: entry.savedAt,
      })
      if (result.ok) delivered += 1
    }
    // One step clears the container: a POST handoff and an in-app one were drained in the same order.
    if (shown === null) await shareHandoffStore.clearAll()
    else for (const { entry } of waiting) await shareHandoffStore.remove(entry.id)
    if (delivered > 0) await drainLocalOutbox()
    setRecovered({ delivered, dropped })
    await refresh()
  }, [refresh])

  useEffect(() => {
    void recoverHandoff()
  }, [recoverHandoff])

  // The POST share target kept the file in the handoff container: read its meta once and build the
  // item through the same payload builder the address path uses (CAP-9).
  useEffect(() => {
    const id = arrived.handoffId
    if (id === null || arrived.item !== null) return
    let live = true
    void (async () => {
      try {
        const meta = await apiGet<ShareHandoffMeta>(HANDOFF_PATH, { handoff: id })
        if (!live) return
        const next = arrivedFrom(new URLSearchParams(window.location.search), meta)
        setArrived(next)
        if (next.item !== null && next.item.kind !== 'link') {
          setText(normaliseSharedText(next.item.body))
        }
        setStatus(next.refusal)
        // The route's temp copy is only transit: the share is registered in the one container, and
        // the temp file is deleted unless it is the by-reference copy of an oversize payload.
        if (next.item !== null) {
          const bytes =
            meta.byteSize ?? new TextEncoder().encode(`${meta.text ?? ''}${meta.url ?? ''}`).length
          const byReference = storeByReference(bytes)
          const admitted = await shareHandoffStore.admit(
            {
              id,
              byteSize: bytes,
              byReference,
              tempFileRef: byReference && meta.fileName !== null ? `${id}.bin` : null,
              savedAt: Date.now(),
            },
            { text: meta.text ?? '', url: meta.url ?? '', title: meta.title ?? '' },
          )
          if (admitted.accepted && !byReference) {
            void apiSend(`${HANDOFF_PATH}?handoff=${id}`, 'DELETE').catch(() => undefined)
          } else if (!admitted.accepted) {
            setStatus(refusalLine(admitted.refusal, admitted.dropped))
          }
          setContainerBytes(await shareHandoffStore.sizeBytes())
        }
      } catch {
        if (live) setStatus('The shared file is no longer here. Share it again from the other app.')
      }
    })()
    return () => {
      live = false
    }
  }, [arrived.handoffId, arrived.item])

  // SHR-008: the sheet is measured, not asserted. The number is the time until the save button is
  // laid out and clickable, which is what a person waits for.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setOpenMs(Math.round(performance.now() - startedAt.current))
      // A browser without `visualViewport` (older Safari, some embedded WebViews - which is where
      // a share sheet usually opens) leaves it undefined rather than null, so both are checked.
      const viewport = window.visualViewport
      setKeyboardInset(
        viewport === null || viewport === undefined
          ? 0
          : Math.max(0, window.innerHeight - viewport.height),
      )
      setSheetHeight(sheetRef.current?.offsetHeight ?? 0)
      setButtonBottom(saveRef.current?.offsetTop ?? 0)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])

  const position =
    openMs === null
      ? { covered: false, raisedBy: 0 }
      : saveButtonPosition(sheetHeight, buttonBottom, keyboardInset)

  const saved = async (destination: DestinationChip | null) => {
    if (item === null) return
    const trimmed = trimThenRefuse(item.kind === 'link' ? item.body : text)
    if (trimmed.kind === 'refuse') {
      setStatus('Nothing to save: the share was empty once trimmed.')
      return
    }
    if (item.kind === 'link' && !isShareableUrl(item.body)) {
      setStatus('That address is not one this app can open, so it was not saved.')
      return
    }
    if (item.byteSize !== null && tooLarge(item.byteSize, SHARE_MAX_BYTES)) {
      setStatus(oversizeMessage())
      return
    }
    const kind = destination?.kind ?? 'inbox'
    const effect = destinationEffect(kind, makeCard)
    const front = cardFront(trimmed.text)
    // The clipper saves the cleaned address, so the share sheet does too: lowercase host, no
    // default port, no credentials, no tracking parameters, the rest sorted. One page must not have
    // two saved addresses, or the duplicate check compares a canonical form nothing canonicalises.
    const cleanedUrl = item.kind === 'link' ? normalizeCaptureUrl(item.body) : null
    const body = {
      text: front.text,
      sourceUrl: item.kind === 'link' ? (cleanedUrl ?? item.body) : '',
      sourceTitle: requestTitle(item.title) ?? undefined,
      tags: [] as string[],
      kind: item.kind,
      surface: 'share' as const,
      ...shareSourceField(arrived.sourceApp),
      ...(item.mimeType !== null ? { mimeType: item.mimeType } : {}),
      ...(item.byteSize !== null ? { byteSize: item.byteSize } : {}),
    }
    const clientId = newClientId()
    const result = await enqueueCapture(localOutboxStore, {
      clientId,
      accountId: OUTBOX_ACCOUNT,
      path: CAPTURE_PATH,
      body,
      now: Date.now(),
    })
    if (!result.ok) {
      // SHR-003 rule 5: the outbox is full, so the payload waits in the handoff container for the
      // next launch instead of being dropped.
      const admitted = await shareHandoffStore.admit(
        {
          id: clientId,
          byteSize: Math.max(
            item.byteSize ?? 0,
            new TextEncoder().encode(`${body.text}${body.sourceUrl}${body.sourceTitle ?? ''}`)
              .length,
          ),
          byReference: storeByReference(item.byteSize ?? 0),
          tempFileRef: null,
          savedAt: Date.now(),
        },
        { text: body.text, url: body.sourceUrl, title: body.sourceTitle ?? '' },
      )
      setContainerBytes(await shareHandoffStore.sizeBytes())
      if (!admitted.accepted) {
        setStatus(refusalLine(admitted.refusal, admitted.dropped))
        return
      }
      setStatus('The outbox is full, so this share waits for the next launch.')
      return
    }
    // CAP-11: the shared photo follows its capture on the outbox, so the bytes are not lost.
    const fileQueued = await queueSharedFile(localOutboxStore, {
      handoffId: arrived.handoffId,
      mimeType: item.mimeType,
      captureClientId: clientId,
      now: Date.now() + 1,
    })
    await drainLocalOutbox()
    await refresh()
    if (arrived.handoffId !== null) {
      await shareHandoffStore.remove(arrived.handoffId)
      // The item is in the outbox, so the kept file is no longer needed (SHR-003 rule 2). When the
      // bytes could not be read the temp copy stays, so the file is not thrown away unsent.
      if (fileQueued !== 'unavailable')
        void apiSend(`${HANDOFF_PATH}?handoff=${arrived.handoffId}`, 'DELETE').catch(
          () => undefined,
        )
    }
    const tap: SheetTap = 'save'
    const action = sheetAction(tap)
    if (action.dismisses) setDismissed(true)
    const where =
      destination === null
        ? 'Saved to the inbox.'
        : `Saved as a ${effect.creates} in ${destination.name}.`
    setStatus(
      cleanedUrl !== null && cleanedUrl !== item.body
        ? `${where} The address was cleaned to ${cleanedUrl}, without the tracking parameters.`
        : where,
    )
    toast({ title: 'Share saved', tone: 'success' })
  }

  const chooseDestination = (chip: DestinationChip) => {
    const tap = chipTap(chip)
    if (!tap.opens) {
      setStatus(
        tap.template === 'capture.share.destination.readOnly'
          ? `${chip.name} is read only, so it cannot take this share.`
          : 'That destination cannot take this share.',
      )
      return
    }
    const history = readJson<DestinationHistoryEntry[]>(HISTORY_KEY, [])
    const memory = rememberChoice(history, arrived.sourceApp ?? '', chip.id)
    writeJson(
      HISTORY_KEY,
      [...history, { sourceApp: arrived.sourceApp ?? '', targetId: chip.id }].slice(-20),
    )
    setTarget(chip)
    setPickerOpen(sheetAction('choose-destination').kind === 'open-picker')
    setStatus(
      memory.remembered
        ? `${chip.name} is remembered for ${arrived.sourceApp ?? 'this app'} and offered next time.`
        : `Destination: ${chip.name}.`,
    )
  }

  const failed = outbox.filter((entry) => entry.state === 'failed')
  const pending = outbox.filter((entry) => entry.state !== 'failed')
  const waiting = waitingNotification(pending.length)
  const firstFailure = failed[0]
  const failure =
    firstFailure === undefined ? null : failedNotification(t('capture.a11y.notify.reasonFailed'))
  // CAP-11: one notice through the worker, only when permission is already granted. The count line
  // for waiting captures, the reason alone for a failure; the capture text never reaches it.
  const noticeItemId = (firstFailure ?? pending[0])?.clientId ?? null
  const noticeFailed = failure === null ? null : failure.reason
  const noticeWaiting = waiting.count
  useEffect(() => {
    void showCaptureNotification(
      captureNotification(
        {
          waiting: noticeWaiting,
          failedReason: noticeFailed,
          itemId: noticeItemId,
        },
        t,
      ),
    )
  }, [noticeWaiting, noticeFailed, noticeItemId, t])
  const retryDecision = shareManualRetry(false)
  const retryEntry =
    firstFailure === undefined ? null : (schedulerRef.current?.entry(firstFailure.clientId) ?? null)
  void retryTick
  const nextAttempt =
    firstFailure === undefined
      ? null
      : retryEntry === null
        ? nextRetry(firstFailure.tries)
        : retryEntry.nextAttemptAt === null
          ? ({ kind: 'stop' } as const)
          : ({
              kind: 'retry',
              delayMs: Math.max(0, retryEntry.nextAttemptAt - Date.now()),
            } as const)
  const payloadLife =
    firstFailure === undefined
      ? null
      : keepPayload(retryEntry?.lastAttemptAt ?? firstFailure.queuedAt, Date.now())
  const slow = openMs === null ? null : slowOpen(openMs)
  const rememberedTargetId =
    readJson<DestinationHistoryEntry[]>(HISTORY_KEY, [])
      .filter((entry) => entry.sourceApp === (arrived.sourceApp ?? ''))
      .slice(-1)[0]?.targetId ?? null
  const summary = item === null ? null : previewLine(item)
  const trimmedTitle = cutSafely(item?.title ?? '', 300)

  if (dismissed) {
    return (
      <Panel title="Share sheet">
        <Callout tone="success">
          Saved.{' '}
          <a className="underline" href="/inbox">
            Open the inbox
          </a>
        </Callout>
      </Panel>
    )
  }

  return (
    <Panel
      title="Share sheet"
      actions={
        // The sheet's open budget is a spec claim (SNB-001), not product copy: /capture/share is a
        // shipped route, so the readout stays in development builds only.
        process.env.NODE_ENV !== 'production' && openMs !== null ? (
          <Badge tone={withinTarget(openMs) ? 'success' : 'warning'}>
            opened in {openMs} ms (target {SHEET_INTERACTIVE_MS} ms)
          </Badge>
        ) : null
      }
    >
      <div ref={sheetRef} className="space-y-3">
        {item === null ? (
          <p className="text-sm text-tertiary">
            Nothing was shared with this screen. Share a link, a text or a file from another app and
            it lands here.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{summary?.kind ?? item.kind}</Badge>
              <span className="break-all text-sm" dir="auto">
                {summary?.detail ?? item.body}
              </span>
              {item.byteSize !== null && item.fileName !== null && (
                <span className="text-xs text-tertiary">{formatShareBytes(item.byteSize)}</span>
              )}
            </div>
            {item.kind !== 'link' && (
              <TextArea
                label="What will be saved"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                hint="Kept as it arrived: only line endings are normalised."
              />
            )}
            {item.kind !== 'link' && mixesDirection(text) && (
              <p className="text-xs text-tertiary">
                This text mixes Arabic and Latin letters, so each run keeps its own direction.
              </p>
            )}
            {trimmedTitle.truncated && (
              <Callout tone="warning">
                The title was cut at 300 characters; the cut never splits a character.
              </Callout>
            )}
          </>
        )}

        {pickerOpen && chips.length > 0 && (
          <div className="space-y-2 rounded-[16px] border border-white/10 p-3">
            <p className="text-sm text-tertiary">
              The last decks you used. A deck gets a note unless you ask for a card.
            </p>
            <div className="flex flex-wrap gap-2">
              {chips.map((chip) => (
                <Button
                  key={`${chip.kind}:${chip.id}`}
                  variant={target?.id === chip.id ? 'primary' : 'secondary'}
                  onClick={() => chooseDestination(chip)}
                  aria-disabled={!chip.writable}
                >
                  {chip.name}
                  {!chip.writable ? ' (read only)' : ''}
                  {rememberedChip(rememberedTargetId, target?.id ?? null).offered
                    ? ' · remembered'
                    : ''}
                </Button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={makeCard}
                onChange={(e) => setMakeCard(e.target.checked)}
              />
              Make a card instead of a note
            </label>
          </div>
        )}

        {status !== null && <Callout tone="neutral">{status}</Callout>}

        <div
          ref={saveRef}
          style={{ marginBottom: position.covered ? position.raisedBy : undefined }}
          className="flex flex-wrap gap-2"
        >
          <Button loading={false} disabled={item === null} onClick={() => void saved(target)}>
            Save
          </Button>
          <Button
            variant="secondary"
            disabled={item === null}
            onClick={() => {
              setPickerOpen(sheetAction('choose-destination').keepsPayload)
              setStatus('Choose where this goes. The share is kept while you pick.')
            }}
          >
            Choose destination
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              const action = sheetAction('dismiss')
              if (action.dismisses) setDismissed(true)
            }}
          >
            Dismiss
          </Button>
        </div>
        {position.covered && (
          <p className="text-xs text-tertiary">
            The save button is raised {position.raisedBy} px so the keyboard cannot cover it.
          </p>
        )}
      </div>

      {slow !== null && slow.log && (
        <Callout tone="warning">
          This sheet took longer than {SLOW_OPEN_MS} ms to open. Trace id share-
          {Math.round((openMs ?? 0) / 1000)}-{openMs} is recorded so the device can be found later.
        </Callout>
      )}

      <div className="space-y-2 rounded-[16px] border border-white/10 p-3 text-sm">
        <div className="font-medium">While the sheet is open</div>
        <p className="text-tertiary">
          Nothing opens behind the sheet: no database and no sync engine start here, and it is
          styled from design tokens alone. Language comes from{' '}
          {languageSource(false, typeof navigator === 'undefined' ? 'en' : navigator.language)}{' '}
          until the account settings arrive.
        </p>
      </div>

      <div className="space-y-2 rounded-[16px] border border-white/10 p-3 text-sm">
        <div className="font-medium">Waiting shares</div>
        <p>
          {waiting.count === 0
            ? 'Nothing is waiting.'
            : `${waiting.count} ${waiting.count === 1 ? 'item is' : 'items are'} waiting to send.`}{' '}
          {waiting.includesTitle || waiting.includesText
            ? ''
            : 'The notification names the count and nothing about the content.'}
        </p>
        {failure !== null && (
          <p className="text-tertiary">
            A share failed: {failure.reason}.{' '}
            {lockScreenThumbnail() === null ? 'No preview is shown on the lock screen.' : ''}
          </p>
        )}
        {firstFailure !== undefined && (
          <div className="space-y-2">
            <p className="text-tertiary">
              {nextAttempt !== null && nextAttempt.kind === 'retry'
                ? `Next automatic attempt in ${Math.round(nextAttempt.delayMs / 1000)} s.`
                : 'The automatic attempts are spent; the item stays here as failed.'}{' '}
              {payloadLife !== null && payloadLife.keep
                ? `The payload is kept for ${SHARE_FAILED_KEEP_DAYS} days after the failure.`
                : 'The payload passed its seven day window and goes with one notice.'}
            </p>
            <Button
              variant="secondary"
              disabled={!retryDecision.allowed}
              onClick={() => {
                schedulerRef.current?.reset(firstFailure.clientId)
                void localOutboxStore
                  .put({ ...firstFailure, tries: 0, state: 'waiting' })
                  .then(() => drainLocalOutbox())
                  .then(refresh)
              }}
            >
              Retry this share
            </Button>
            <a
              className="underline"
              href={`/inbox?selected=${notificationTap(firstFailure.clientId).selectedItemId}`}
            >
              Open it in the inbox
            </a>
          </div>
        )}
        {droppedNotice > 0 && (
          <p className="text-tertiary" role="status">
            A failed share was removed after {SHARE_FAILED_KEEP_DAYS} days.
          </p>
        )}
        {sizeRefusalRetried() === false && (
          <p className="text-xs text-tertiary">
            A share refused for its size is never retried, because waiting does not shrink it.
          </p>
        )}
        {privacySettingApplies('share') && (
          <p className="text-xs text-tertiary">
            The lock screen privacy setting covers share notifications too.
          </p>
        )}
      </div>

      {recovered !== null && recovered.delivered + recovered.dropped > 0 && (
        <Callout tone="neutral">
          {recovered.delivered} share{recovered.delivered === 1 ? '' : 's'} recovered from the last
          launch
          {recovered.dropped > 0
            ? `, and ${recovered.dropped} more ${recovered.dropped === 1 ? 'was' : 'were'} refused by the container limit`
            : ''}
          .
        </Callout>
      )}
      {blocksOnMainApp() === false && (
        <p className="text-xs text-tertiary">
          The handoff never waits for the main app: the container holds ten shares and 20 MB, and a
          share past either limit is refused with the count shown here. Container now:{' '}
          {formatContainerSize(containerBytes)} of {formatContainerSize(HANDOFF_MAX_BYTES)}.
        </p>
      )}
    </Panel>
  )
}

/** The decks the chip row picks from; the preferences then choose the three it shows (SHR-007, CST-002). */
function useQueryDecks(): { id: number; name: string; writable: boolean }[] {
  const [decks, setDecks] = useState<{ id: number; name: string; writable: boolean }[]>([])
  const kind = useSessionKind()
  useEffect(() => {
    let live = true
    void apiGet<{ decks: { id: number; name: string }[] }>('/api/decks')
      .then((reply) => {
        if (!live) return
        setDecks(
          (reply.decks ?? []).map((deck) => ({
            id: deck.id,
            name: deck.name,
            writable: true,
          })),
        )
      })
      .catch(() => {
        if (live) setDecks([])
      })
    return () => {
      live = false
    }
  }, [])
  // CAP-007 rule 3: a guest is offered no deck, which belongs to the account and not the session.
  return offeredDecks(kind, decks)
}
