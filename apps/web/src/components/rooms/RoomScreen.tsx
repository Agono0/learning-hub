'use client'

/**
 * One live study room at /rooms/[code] (spec SOC-1301 to SOC-1304, SOC-1306).
 *
 * The room object owns every decision: seats, the queue, the lock, mute, remove and the host
 * handover. This screen shows the state it broadcasts and sends requests back over the same
 * socket, so nothing here can put someone in a room the server refused them.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { RoomMessage, StudyRoomState } from '@learning-hub/core/online'
import {
  canControlTimer,
  estimateOffsetMs,
  offsetStale,
  type OffsetSample,
} from '@learning-hub/core/ambient/shared-timer'
import {
  NO_ROOM_MEMBERSHIP,
  ROOM_LEFT_NOTE_KEY,
  ROOM_MEMBERSHIP_HEARTBEAT_MS,
  seatedMembership,
} from '@learning-hub/core/focus/resume/room-presence'

import { apiGet } from '@/lib/transport'
import {
  OnlineSocket,
  joinRefusalKey,
  type ConnectionStatus,
  type QueuedFrame,
  type SeatOfferFrame,
} from '@/lib/online-socket'
import { createOpenJoiner } from '@/lib/room-join'
import { roomErrorKey } from '@/lib/room-error'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, Panel, TextField } from '@/ui'
import { SharedTimerChip } from '@/components/ambient/SharedTimerChip'
import { timerFromRoom, timerRefusalKey } from '@/lib/shared-timer-view'
import { ROOM_MEMBERSHIP_KEY, readRoomMembership, writeRoomMembership } from '@/lib/room-membership'
import { RoomHostPanel, type RoomHostAction } from './RoomHostPanel'
import { mayUseHostTools, seatCounts } from '@/lib/rooms-host-view'
import { useAppTranslator } from '@/lib/use-app-translator'
import './rooms-lane-catalogs'

interface RoomInfo {
  ok: boolean
  room: StudyRoomState
  server: string
  joinAssertion?: unknown
  /** The room object's clock when it answered, for measuring this device's offset. */
  serverNowMs?: number
}

/** The offset samples kept; the one with the shortest round trip wins (AMB-803). */
const OFFSET_SAMPLES_KEPT = 5

export function RoomScreen({ code }: { code: string }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [room, setRoom] = useState<StudyRoomState | null>(null)
  const [ownId, setOwnId] = useState<string | null>(null)
  const [messages, setMessages] = useState<RoomMessage[]>([])
  const [status, setStatus] = useState<ConnectionStatus>('connecting')
  const [notice, setNotice] = useState<string | null>(null)
  const [refusal, setRefusal] = useState<string | null>(null)
  const [waiting, setWaiting] = useState<QueuedFrame | null>(null)
  const [offer, setOffer] = useState<SeatOfferFrame | null>(null)
  const [chatInput, setChatInput] = useState('')
  const socketRef = useRef<OnlineSocket<StudyRoomState, RoomMessage> | null>(null)
  const [offsetMs, setOffsetMs] = useState(0)
  const [following, setFollowing] = useState(true)
  const [timerNotice, setTimerNotice] = useState<string | null>(null)
  const samplesRef = useRef<OffsetSample[]>([])
  const measuredAtRef = useRef<number | null>(null)

  const identity = useQuery({
    queryKey: ['online-identity'],
    queryFn: () =>
      apiGet<{ identity: { userId?: string; alias?: string } }>('/api/online/identity'),
  })

  /**
   * Reads the room and, from the same round trip, one clock sample: the server clock it stamped
   * against when the request left and when the answer arrived. Server minus client, never a guess.
   */
  const fetchInfo = useCallback(async () => {
    const sentMs = Date.now()
    const data = await apiGet<RoomInfo>(`/api/online/rooms?code=${encodeURIComponent(code)}`)
    const receivedMs = Date.now()
    if (typeof data.serverNowMs === 'number') {
      samplesRef.current = [
        ...samplesRef.current.slice(-(OFFSET_SAMPLES_KEPT - 1)),
        { sentMs, serverMs: data.serverNowMs, receivedMs },
      ]
      const next = estimateOffsetMs(samplesRef.current)
      if (next !== null) {
        measuredAtRef.current = receivedMs
        setOffsetMs(next)
      }
    }
    return data
  }, [code])

  const info = useQuery({
    queryKey: ['room', code, 'info'],
    queryFn: fetchInfo,
  })

  // The offset is measured again every 60 seconds, without touching the socket.
  useEffect(() => {
    const id = setInterval(() => {
      if (offsetStale(measuredAtRef.current, Date.now(), false)) void fetchInfo().catch(() => {})
    }, 15_000)
    return () => clearInterval(id)
  }, [fetchInfo])

  /** The host refusal codes, said in the reader's language. */
  const hostNotice = useCallback(
    (refused: string) => {
      switch (refused) {
        case 'not_allowed':
          return t('rooms.host.notAllowed')
        case 'capacity_out_of_range':
          return t('rooms.host.refusedCapacity')
        case 'not_a_participant':
        case 'cannot_target_host':
          return t('rooms.host.refusedTarget')
        case 'co_host_limit':
          return t('rooms.host.refusedCoHostLimit')
        case 'no_change':
          return t('rooms.host.refusedNoChange')
        case 'room_full':
          return t('rooms.host.refusedFull')
        case 'removed_by_host':
          return t('rooms.host.refusedRemoved')
        default:
          return t('rooms.host.refusedGeneric')
      }
    },
    [t],
  )

  const connect = useCallback(
    (data: RoomInfo) => {
      socketRef.current?.disconnect()
      const wsUrl = `${data.server.replace(/^http/, 'ws')}/api/v1/rooms/${data.room.code}/ws`
      const joinOnOpen = createOpenJoiner({
        identity: identity.data?.identity,
        initialAssertion: data.joinAssertion,
        fetchAssertion: async () =>
          (
            await apiGet<{ joinAssertion?: unknown }>(
              `/api/online/rooms?code=${encodeURIComponent(data.room.code)}`,
            )
          ).joinAssertion,
      })
      const socket = new OnlineSocket<StudyRoomState, RoomMessage>({
        url: wsUrl,
        onState: (state) => setRoom(state),
        onStatusChange: setStatus,
        onChat: (message) => setMessages((prev) => [...prev.slice(-60), message]),
        onWelcome: (welcome) => {
          setOwnId(welcome.participantId)
          // One-way and unmeasured: used only until a round-trip sample exists.
          if (measuredAtRef.current === null) setOffsetMs(welcome.serverNowMs - Date.now())
          setWaiting(null)
          setOffer(null)
        },
        onQueued: (frame) => setWaiting(frame),
        onSeatOffered: (frame) => setOffer(frame),
        onHostRefused: (refused) => setNotice(hostNotice(refused)),
        onTimerRefused: (refused) => setTimerNotice(t(timerRefusalKey(refused))),
        onChatRefused: () => setNotice(t('rooms.chat.muted')),
        onQueueRefused: () => setNotice(t('rooms.queue.refused')),
        onFrameRefused: () => setNotice(t('rooms.frame.failed')),
        onRefused: (refused) => {
          setRefusal(joinRefusalKey(refused))
          setOwnId(null)
        },
        onOpen: (sock) => void joinOnOpen((frame) => sock.send(frame)),
      })
      setRefusal(null)
      setNotice(null)
      socket.connect()
      socketRef.current = socket
    },
    [hostNotice, identity.data?.identity, t],
  )

  useEffect(() => {
    if (info.data?.room) connect(info.data)
  }, [info.data, connect])

  useEffect(() => {
    return () => {
      socketRef.current?.disconnect()
    }
  }, [])

  /**
   * The room object owns the timer and checks who may start, pause or resume it. Nothing is
   * applied here: the server broadcasts the new block, and a refusal leaves the room as it was.
   */
  const sendTimerFrame = (
    type: 'timer_start' | 'timer_pause' | 'timer_resume',
    isBreak?: boolean,
  ) => {
    setTimerNotice(null)
    socketRef.current?.send(isBreak === undefined ? { type } : { type, isBreak })
  }

  const sendAction = (action: RoomHostAction) => {
    setNotice(null)
    socketRef.current?.send({ type: 'host_action', ...action })
  }

  const sendChat = (event: React.FormEvent) => {
    event.preventDefault()
    if (!chatInput.trim()) return
    socketRef.current?.send({ type: 'chat', content: chatInput.trim() })
    setChatInput('')
  }

  const seated = room !== null && ownId !== null && room.participants.some((p) => p.id === ownId)
  const ownIsHost = room !== null && ownId !== null && room.hostId === ownId

  // This device may say it is in this room only while the socket holds a seat. The record is
  // refreshed on a heartbeat and cleared the moment the seat or the screen goes.
  useEffect(() => {
    if (!seated || status !== 'connected') return
    const write = () => writeRoomMembership(seatedMembership(code, ownIsHost, Date.now()))
    write()
    const id = setInterval(write, ROOM_MEMBERSHIP_HEARTBEAT_MS)
    return () => {
      clearInterval(id)
      const stored = readRoomMembership()
      if (stored.roomCode === code) writeRoomMembership(NO_ROOM_MEMBERSHIP)
    }
  }, [seated, status, code, ownIsHost])

  // Leaving from the focus screen clears the record; this screen then really leaves the room.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== ROOM_MEMBERSHIP_KEY) return
      let stored = NO_ROOM_MEMBERSHIP
      try {
        if (event.newValue) stored = JSON.parse(event.newValue)
      } catch {
        return
      }
      if (stored.roomCode === code) return
      socketRef.current?.disconnect()
      setOwnId(null)
      setNotice(t(ROOM_LEFT_NOTE_KEY))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [code, t])

  const roomTimer = room ? timerFromRoom(room) : null
  const canControl =
    room !== null &&
    roomTimer !== null &&
    ownId !== null &&
    canControlTimer(roomTimer.permission, ownId, room.hostId)

  const counts = room ? seatCounts(room) : null
  const tools = room ? mayUseHostTools(room, ownId) : false
  const errorText = useMemo(() => {
    if (info.error) return t(roomErrorKey(info.error))
    return null
  }, [info.error, t])

  if (errorText) {
    return (
      <Callout tone="danger" title={t('rooms.error.title')}>
        {errorText}
      </Callout>
    )
  }

  if (!room || !counts) {
    return (
      <Panel title={t('rooms.screen.loading')}>
        <p className="text-sm text-tertiary">{t('rooms.screen.connecting')}</p>
      </Panel>
    )
  }

  return (
    <div className="space-y-4">
      <Panel
        title={room.title}
        actions={
          <span className="flex flex-wrap items-center gap-2 text-xs text-tertiary">
            <span className="font-mono font-bold">{room.code}</span>
            <span>
              {t('rooms.screen.seats', { filled: counts.filled, capacity: counts.capacity })}
            </span>
            {room.locked ? <span>{t('rooms.host.locked')}</span> : null}
            <span>{t(`rooms.status.${status}`)}</span>
          </span>
        }
      >
        {room.topic ? <p className="text-sm text-secondary">{room.topic}</p> : null}
        {refusal ? (
          <Callout tone="danger" title={t('rooms.refused.title')}>
            {t(refusal)}
          </Callout>
        ) : null}
        {waiting ? (
          <div className="space-y-2" role="status">
            <p className="text-sm">
              {t('rooms.queue.you', {
                position: waiting.position + 1,
                waiting: waiting.waiting,
              })}
            </p>
            <Button
              variant="ghost"
              onClick={() => socketRef.current?.send({ type: 'queue_leave' })}
            >
              {t('rooms.queue.leave')}
            </Button>
          </div>
        ) : null}
        {offer ? (
          <div className="space-y-2" role="status">
            <p className="text-sm">
              {t('rooms.queue.offer', { seconds: Math.round(offer.expiresInMs / 1000) })}
            </p>
            <Button
              onClick={() =>
                socketRef.current?.send({
                  type: 'queue_accept',
                  participant: { alias: identity.data?.identity.alias ?? 'Learner' },
                })
              }
            >
              {t('rooms.queue.accept')}
            </Button>
          </div>
        ) : null}
        {notice ? (
          <p className="text-xs text-danger-text" role="status">
            {notice}
          </p>
        ) : null}
      </Panel>

      {roomTimer ? (
        <Panel title={t('rooms.timer.label', { room: room.title })}>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={room.isBreak ? 'accent' : 'success'}>
              {room.isBreak ? t('rooms.timer.phase.break') : t('rooms.timer.phase.focus')}
            </Badge>
            <SharedTimerChip
              roomName={room.title}
              timer={roomTimer}
              offsetMs={offsetMs}
              following={following}
              onFollowingChange={setFollowing}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {roomTimer.status === 'running' ? (
              <Button
                variant="ghost"
                disabled={!canControl}
                onClick={() => sendTimerFrame('timer_pause')}
              >
                {t('rooms.timer.action.pause')}
              </Button>
            ) : roomTimer.status === 'paused' ? (
              <Button
                variant="ghost"
                disabled={!canControl}
                onClick={() => sendTimerFrame('timer_resume')}
              >
                {t('rooms.timer.action.resume')}
              </Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  disabled={!canControl}
                  onClick={() => sendTimerFrame('timer_start', false)}
                >
                  {t('rooms.timer.action.start')}
                </Button>
                <Button
                  variant="ghost"
                  disabled={!canControl}
                  onClick={() => sendTimerFrame('timer_start', true)}
                >
                  {t('rooms.timer.action.startBreak')}
                </Button>
              </>
            )}
          </div>
          {!canControl ? (
            <p className="text-xs text-tertiary">{t('rooms.timer.hostOnly')}</p>
          ) : null}
          {timerNotice ? (
            <p className="text-xs text-danger-text" role="status">
              {timerNotice}
            </p>
          ) : null}
        </Panel>
      ) : null}

      {tools ? <RoomHostPanel room={room} ownId={ownId} t={t} onAction={sendAction} /> : null}

      <Panel title={t('rooms.chat.title')}>
        <div className="h-48 space-y-2 overflow-y-auto rounded-lg bg-neutral-100 p-3 text-xs dark:bg-(--hub-sunken)">
          {messages.length === 0 ? (
            <p className="py-12 text-center text-tertiary">{t('rooms.chat.empty')}</p>
          ) : (
            messages.map((message) => (
              <p key={message.id} className="text-start">
                <span className="font-semibold text-secondary">{message.senderAlias}</span>{' '}
                {message.content}
              </p>
            ))
          )}
        </div>
        <form onSubmit={sendChat} className="flex items-end gap-2">
          <TextField
            label={t('rooms.chat.title')}
            value={chatInput}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
              setChatInput(event.target.value)
            }
            placeholder={t('rooms.chat.placeholder')}
            maxLength={500}
          />
          <Button type="submit" disabled={!chatInput.trim()}>
            {t('rooms.chat.send')}
          </Button>
        </form>
      </Panel>
    </div>
  )
}
