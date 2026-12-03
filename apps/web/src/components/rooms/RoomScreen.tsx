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
import { Button, Callout, Panel, TextField } from '@/ui'
import { RoomHostPanel, type RoomHostAction } from './RoomHostPanel'
import { mayUseHostTools, seatCounts } from '@/lib/rooms-host-view'
import { useAppTranslator } from '@/lib/use-app-translator'

interface RoomInfo {
  ok: boolean
  room: StudyRoomState
  server: string
  joinAssertion?: unknown
}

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

  const identity = useQuery({
    queryKey: ['online-identity'],
    queryFn: () =>
      apiGet<{ identity: { userId?: string; alias?: string } }>('/api/online/identity'),
  })

  const info = useQuery({
    queryKey: ['room', code, 'info'],
    queryFn: () => apiGet<RoomInfo>(`/api/online/rooms?code=${encodeURIComponent(code)}`),
  })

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
          setWaiting(null)
          setOffer(null)
        },
        onQueued: (frame) => setWaiting(frame),
        onSeatOffered: (frame) => setOffer(frame),
        onHostRefused: (refused) => setNotice(hostNotice(refused)),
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
