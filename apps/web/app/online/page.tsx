'use client'

import { SharedTimerChip } from '@/components/ambient/SharedTimerChip'
import { writeClipboardText } from '@/lib/clipboard'
import { timerFromRoom, timerRefusalKey } from '@/lib/shared-timer-view'
import { canControlTimer } from '@learning-hub/core/ambient/shared-timer'
import { formatDate, formatNumber, formatTime } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import React from 'react'

/**
 * Online Engagement Hub: Live study rooms with pomodoro sync & chat,
 * cooperative party boss raids, community deck/course library, and accountability buddies.
 *
 * CLIENT component — core imports via SUBPATHS only (never the barrel).
 */
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import {
  Bell,
  BookOpen,
  Check,
  Copy,
  Download,
  Heart,
  Key,
  MessageSquare,
  Plus,
  Radio,
  RefreshCw,
  Send,
  Shield,
  Swords,
  Timer,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react'
import { BOSS_ROSTER } from '@learning-hub/core/boss'
import {
  type CommunityItem,
  type PartyRaidState,
  type RoomMessage,
  type StudyRoomState,
} from '@learning-hub/core/online'
import { apiGet, apiSend } from '@/lib/transport'
import { OnlineSocket, joinRefusalKey, type ConnectionStatus } from '@/lib/online-socket'
import { ConnectionChip } from '@/components/online/ConnectionChip'
import { createOpenJoiner } from '@/lib/room-join'
import { roomErrorKey } from '@/lib/room-error'
import { readRoomMembership, writeRoomMembership } from '@/lib/room-membership'
import { OnlineIdentityLabel } from '@/components/OnlineIdentityLabel'
import type { HostAction, HostActionFrame } from '@learning-hub/core/groups/room-host'
import { RoomHostPanel } from '@/components/rooms/RoomHostPanel'
import { hostRefusalKey, mayUseHostTools } from '@/lib/rooms-host-view'
import {
  NO_ROOM_MEMBERSHIP,
  ROOM_MEMBERSHIP_HEARTBEAT_MS,
  seatedMembership,
} from '@learning-hub/core/focus/resume/room-presence'
import {
  BundleImportPanel,
  GovernanceChecklistPanel,
  InstalledThemesPanel,
  LibraryPublishPanel,
  LibraryRating,
  LibraryStatusChip,
  PublisherInsightsPanel,
  licenceLabel,
} from '@/components/online/LibraryPanels'
// Direct module imports rather than the '@/ui' barrel: the barrel re-exports Markdown, which
// pulls the maths renderer (katex) into this page's eager graph for a page that renders none.
import { Badge, Callout, EmptyState, Skeleton } from '@/ui/Feedback'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'
import { PageHeader } from '@/ui/PageHeader'
import { ProgressBar } from '@/ui/Progress'
import { SelectField, TextField } from '@/ui/Field'
import { Tabs } from '@/ui/Tabs'
import { ChipPicker } from '@/components/ui/chip-picker'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import { GuildInvitesPanel } from '@/components/GuildInvitesPanel'
import { StudyBuddiesPanel } from '@/components/StudyBuddiesPanel'
import { GuildRolesPanel } from '@/components/GuildRolesPanel'
import { SharedDecksPanel } from '@/components/SharedDecksPanel'
import { TutorsPanel } from '@/components/TutorsPanel'
import { GuildWaitlistPanel } from '@/components/GuildWaitlistPanel'
import { GuildJoinRequestsPanel } from '@/components/GuildJoinRequestsPanel'
import { SafeguardingPanel } from '@/components/SafeguardingPanel'
import { TutorSessionsPanel } from '@/components/TutorSessionsPanel'
import { TutorAttendancePanel } from '@/components/TutorAttendancePanel'
import { TutorCounterPanel } from '@/components/TutorCounterPanel'
import { TutorStatementsNote } from '@/components/TutorStatementsNote'
import { TutorLifecyclePanel } from '@/components/TutorLifecyclePanel'
import { GuildReportsPanel } from '@/components/GuildReportsPanel'
import { TutorRequestsPanel } from '@/components/TutorRequestsPanel'
import { ModerationLogPanel } from '@/components/ModerationLogPanel'
import { EnforcementPanel } from '@/components/EnforcementPanel'
import { SocialLimitsPanel } from '@/components/SocialLimitsPanel'
import { CommunityItemsPanel } from '@/components/CommunityItemsPanel'
import { GroupMessagesPanel } from '@/components/GroupMessagesPanel'
import { PresencePanel } from '@/components/PresencePanel'
import { GuildLeavePanel } from '@/components/GuildLeavePanel'
import { SubjectReportPanel } from '@/components/SubjectReportPanel'
import { CopyrightPanel } from '@/components/CopyrightPanel'
import { queryKeys } from '@/lib/query-keys'
import { reportWriteFailure } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import './online-lane-catalogs'
import { currentNumerals } from '@/lib/format'

type OnlineTab = 'rooms' | 'raids' | 'guilds' | 'library' | 'buddies'

interface IdentityResponse {
  ok: boolean
  identity: {
    id: number
    mode: 'device_key' | 'magic_link' | 'offline'
    userId: string
    alias: string
    pubKey: string | null
    registeredAt: string | null
  }
  prefs: {
    showOnLeaderboard: boolean
    allowBuddyRequests: boolean
    sharePresence: boolean
  }
  server: string
}

export default function OnlinePage() {
  const [activeTab, setActiveTab] = useState<OnlineTab>('rooms')
  const { t } = useAppTranslator()

  const identityQuery = useQuery<IdentityResponse>({
    queryKey: ['online-identity'],
    queryFn: () => apiGet('/api/online/identity'),
  })

  const identity = identityQuery.data?.identity

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('shell.nav.online')}
        subtitle={t('online.hub.subtitle')}
        actions={
          <div className="flex items-center gap-2">
            <Badge
              tone={
                identity?.mode === 'device_key'
                  ? 'success'
                  : identity?.mode === 'offline'
                    ? 'neutral'
                    : 'accent'
              }
            >
              {identity?.mode === 'device_key'
                ? t('online.hub.identity.devicekey')
                : identity?.mode === 'offline'
                  ? t('settings.online.mode.offline.title')
                  : t('settings.online.badge.magicLink')}
            </Badge>
            <span className="text-xs text-tertiary font-mono">
              {identity?.alias ?? t('settings.online.defaultAlias')}
            </span>
          </div>
        }
      />

      <Tabs<OnlineTab>
        label={t('online.hub.tabs.label')}
        value={activeTab}
        onChange={setActiveTab}
        items={[
          { key: 'rooms', label: t('online.hub.tab.rooms'), icon: <Radio className="h-4 w-4" /> },
          { key: 'raids', label: t('online.hub.tab.raids'), icon: <Swords className="h-4 w-4" /> },
          {
            key: 'guilds',
            label: t('online.hub.tab.guilds'),
            icon: <Shield className="h-4 w-4" />,
          },
          {
            key: 'library',
            label: t('online.hub.tab.library'),
            icon: <BookOpen className="h-4 w-4" />,
          },
          {
            key: 'buddies',
            label: t('online.hub.tab.buddies'),
            icon: <Users className="h-4 w-4" />,
          },
        ]}
      />

      {activeTab === 'rooms' && <StudyRoomsSection identity={identity} />}
      {activeTab === 'raids' && <PartyRaidsSection identity={identity} />}
      {activeTab === 'guilds' && <GuildsSection identity={identity} />}
      {activeTab === 'library' && <CommunityLibrarySection />}
      {activeTab === 'buddies' && <BuddiesInboxSection identity={identity} />}
    </div>
  )
}

/* ========================================================================= */
/* 1. Live Study Rooms (Pomodoro sync & Chat)                                */
/* ========================================================================= */

function StudyRoomsSection({ identity }: { identity?: IdentityResponse['identity'] }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [joinCode, setJoinCode] = useState('')
  // The room title starts empty and falls back to the translated default on create: a value
  // captured in state at first paint keeps whichever language the first render resolved.
  const [roomTitle, setRoomTitle] = useState('')
  const [workMinutes, setWorkMinutes] = useState(25)
  const [activeRoom, setActiveRoom] = useState<StudyRoomState | null>(null)
  const [joinRefused, setJoinRefused] = useState<string | null>(null)
  // A failed room open (wrong code, server down) is an error, never a room: the rooms route
  // answers 404/502 and nothing here may fall back to a fabricated empty room.
  const [roomError, setRoomError] = useState<{ panel: 'join' | 'create'; key: string } | null>(null)
  const [chatMessages, setChatMessages] = useState<RoomMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const [followingRoomTimer, setFollowingRoomTimer] = useState(true)
  const socketRef = useRef<OnlineSocket<StudyRoomState, RoomMessage> | null>(null)
  const [connStatus, setConnStatus] = useState<ConnectionStatus>('connecting')
  const [connAttempt, setConnAttempt] = useState<{ n: number; max: number } | null>(null)
  // The server names this socket's participant (anonymous joins included) and the room host.
  const [ownId, setOwnId] = useState<string | null>(null)
  // Server clock minus this device's clock, measured on every join.
  const [serverOffsetMs, setServerOffsetMs] = useState(0)
  const [timerNotice, setTimerNotice] = useState<string | null>(null)
  // A host action the room refused, said in the reader's language (spec SOC-1303).
  const [hostNotice, setHostNotice] = useState<string | null>(null)

  const createRoomMutation = useMutation({
    mutationFn: (data: { title: string; pomodoroWorkMinutes: number }) =>
      apiSend<{
        ok: boolean
        code: string
        room: StudyRoomState
        wsUrl: string
        joinAssertion?: unknown
      }>('/api/online/rooms', 'POST', data),
    onSuccess: (data) => {
      setRoomError(null)
      setActiveRoom(data.room)
      connectRoomSocket(data.wsUrl, data.room, data.joinAssertion)
    },
    onError: (err) => setRoomError({ panel: 'create', key: roomErrorKey(err) }),
  })

  const joinRoomMutation = useMutation({
    mutationFn: (code: string) =>
      apiGet<{
        ok: boolean
        room: StudyRoomState
        server: string
        joinAssertion?: unknown
      }>(`/api/online/rooms?code=${code}`),
    onSuccess: (data) => {
      if (data.room) {
        setRoomError(null)
        setActiveRoom(data.room)
        const wsUrl = `${data.server.replace(/^http/, 'ws')}/api/v1/rooms/${data.room.code}/ws`
        connectRoomSocket(wsUrl, data.room, data.joinAssertion)
      }
    },
    onError: (err) => setRoomError({ panel: 'join', key: roomErrorKey(err) }),
  })

  const connectRoomSocket = (wsUrl: string, room: StudyRoomState, assertion?: unknown) => {
    socketRef.current?.disconnect()

    // One join frame per open, with the assertion on the first open and a fresh one on reconnects.
    const joinOnOpen = createOpenJoiner({
      identity,
      initialAssertion: assertion,
      fetchAssertion: async () =>
        (
          await apiGet<{ joinAssertion?: unknown }>(
            `/api/online/rooms?code=${encodeURIComponent(room.code)}`,
          )
        ).joinAssertion,
    })
    const socket = new OnlineSocket<StudyRoomState, RoomMessage>({
      url: wsUrl,
      onState: (state) => setActiveRoom(state),
      onStatusChange: (status) => {
        setConnStatus(status)
        if (status === 'connected') setConnAttempt(null)
      },
      onReconnecting: (n, max) => setConnAttempt({ n, max }),
      onChat: (msg) => setChatMessages((prev) => [...prev.slice(-40), msg]),
      onWelcome: (welcome) => {
        setOwnId(welcome.participantId)
        setServerOffsetMs(welcome.serverNowMs - Date.now())
      },
      onTimerRefused: (code) => setTimerNotice(t(timerRefusalKey(code))),
      onHostRefused: (code) => setHostNotice(t(hostRefusalKey(code))),
      onRefused: (code) => {
        setJoinRefused(t(joinRefusalKey(code)))
        setOwnId(null)
        setActiveRoom(null)
      },
      onOpen: (sock) => void joinOnOpen((frame) => sock.send(frame)),
    })
    setJoinRefused(null)
    setConnAttempt(null)

    socket.connect()
    socketRef.current = socket
  }

  useEffect(() => {
    return () => {
      socketRef.current?.disconnect()
    }
  }, [])

  /**
   * A room this socket holds a seat in is the room this device is in (F21). The focus screen reads
   * this record to name the room, and the session's own record carries its id through
   * `roomIdForSession`. Written only while the seat is live, refreshed on the heartbeat
   * `liveMembership` expects, and cleared when the seat or the screen goes, so no screen claims a
   * room the person is not in - the same rule the room screen keeps for itself.
   */
  const seated =
    activeRoom !== null && ownId !== null && activeRoom.participants.some((p) => p.id === ownId)
  const ownIsHost = activeRoom !== null && ownId !== null && activeRoom.hostId === ownId
  const seatedCode = activeRoom?.code ?? null
  useEffect(() => {
    if (!seated || seatedCode === null || connStatus !== 'connected') return
    const write = () => writeRoomMembership(seatedMembership(seatedCode, ownIsHost, Date.now()))
    write()
    const id = setInterval(write, ROOM_MEMBERSHIP_HEARTBEAT_MS)
    return () => {
      clearInterval(id)
      // Only this room's record is cleared: a second tab in another room keeps its own.
      if (readRoomMembership().roomCode === seatedCode) writeRoomMembership(NO_ROOM_MEMBERSHIP)
    }
  }, [seated, seatedCode, ownIsHost, connStatus])

  const handleLeave = () => {
    socketRef.current?.disconnect()
    socketRef.current = null
    setActiveRoom(null)
    setChatMessages([])
    setOwnId(null)
    setTimerNotice(null)
    setHostNotice(null)
  }

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatInput.trim() || !socketRef.current) return
    socketRef.current.send({
      type: 'chat',
      content: chatInput.trim(),
    })
    setChatInput('')
  }

  const handleCopyCode = async () => {
    if (!activeRoom) return
    const ok = await writeClipboardText(activeRoom.code)
    setCopied(ok)
    setCopyFailed(!ok)
    setTimeout(() => {
      setCopied(false)
      setCopyFailed(false)
    }, 2000)
  }

  /**
   * Timer frames the room object enforces. Nothing is applied locally: the server decides and
   * broadcasts the new block, so a refused frame leaves the room exactly as it was.
   */
  const sendTimerFrame = (
    type: 'timer_start' | 'timer_pause' | 'timer_resume',
    isBreak?: boolean,
  ) => {
    setTimerNotice(null)
    socketRef.current?.send(isBreak === undefined ? { type } : { type, isBreak })
  }

  /** Host tools ask the room object, which applies the rule and broadcasts: nothing is local. */
  const sendHostAction = (action: HostAction) => {
    setHostNotice(null)
    const frame: HostActionFrame = { type: 'host_action', ...action }
    socketRef.current?.send(frame)
  }

  const roomTimer = activeRoom ? timerFromRoom(activeRoom) : null
  const canControl =
    roomTimer !== null &&
    ownId !== null &&
    canControlTimer(roomTimer.permission, ownId, activeRoom?.hostId ?? null)

  return (
    <div className="space-y-6">
      {!activeRoom ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {/* Create Room */}
          <Panel className="space-y-4">
            <h3 className="font-bold flex items-center gap-2">
              <Plus className="h-4 w-4" /> {t('rooms.create.title')}
            </h3>
            <p className="text-xs text-tertiary">{t('rooms.create.description')}</p>
            <div className="space-y-3">
              <TextField
                label={t('rooms.field.title')}
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                placeholder={t('rooms.field.titlePlaceholder')}
              />
              <SelectField
                label={t('rooms.field.workInterval')}
                value={String(workMinutes)}
                onChange={(e) => setWorkMinutes(Number(e.target.value))}
              >
                <option value="15">{t('rooms.option.minutes', { count: 15 })}</option>
                <option value="25">{t('rooms.option.minutesStandard', { count: 25 })}</option>
                <option value="45">{t('rooms.option.minutesDeep', { count: 45 })}</option>
                <option value="60">{t('rooms.option.minutesIntensive', { count: 60 })}</option>
              </SelectField>
              <Button
                variant="primary"
                className="w-full"
                disabled={createRoomMutation.isPending}
                onClick={() =>
                  createRoomMutation.mutate({
                    title: roomTitle.trim() || t('online.hub.rooms.defaultTitle'),
                    pomodoroWorkMinutes: workMinutes,
                  })
                }
              >
                <Radio className="h-4 w-4" /> {t('rooms.create.action')}
              </Button>
              {createRoomMutation.isPending && (
                <p role="status" className="text-xs text-tertiary">
                  {t('rooms.create.creating')}
                </p>
              )}
              {roomError?.panel === 'create' && <Callout tone="danger">{t(roomError.key)}</Callout>}
            </div>
          </Panel>

          {/* Join Room */}
          <Panel className="space-y-4">
            <h3 className="font-bold flex items-center gap-2">
              <Key className="h-4 w-4" /> {t('rooms.join.title')}
            </h3>
            <p className="text-xs text-tertiary">{t('rooms.join.description')}</p>
            <div className="space-y-3">
              <TextField
                label={t('rooms.field.code')}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder={t('rooms.field.codePlaceholder')}
                maxLength={6}
              />
              <Button
                variant="primary"
                className="w-full"
                disabled={joinCode.trim().length !== 6 || joinRoomMutation.isPending}
                onClick={() => joinRoomMutation.mutate(joinCode.trim())}
              >
                <Users className="h-4 w-4" /> {t('rooms.join.action')}
              </Button>
              {joinRoomMutation.isPending && (
                <p role="status" className="text-xs text-tertiary">
                  {t('rooms.join.checking')}
                </p>
              )}
              {roomError?.panel === 'join' && <Callout tone="danger">{t(roomError.key)}</Callout>}
              {joinRefused && (
                <p role="alert" className="text-xs text-danger-text">
                  {joinRefused}
                </p>
              )}
            </div>
          </Panel>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active Room Header & Timer */}
          <Panel className="space-y-4 border-indigo-500/30">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold">{activeRoom.title}</h2>
                  <ConnectionChip
                    status={connStatus}
                    attempt={connAttempt}
                    onRetry={() => socketRef.current?.retry()}
                  />
                  <Badge tone={activeRoom.isBreak ? 'accent' : 'success'}>
                    {activeRoom.isBreak
                      ? t('rooms.timer.phase.break')
                      : t('rooms.timer.phase.focus')}
                  </Badge>
                </div>
                <div className="mt-2">
                  <SharedTimerChip
                    roomName={activeRoom.title}
                    timer={timerFromRoom(activeRoom)}
                    offsetMs={serverOffsetMs}
                    following={followingRoomTimer}
                    onFollowingChange={setFollowingRoomTimer}
                  />
                </div>
                {!canControl ? (
                  <p className="mt-1 text-xs text-tertiary">{t('rooms.timer.hostOnly')}</p>
                ) : null}
                {timerNotice ? (
                  <p role="status" className="mt-1 text-xs text-danger-text">
                    {timerNotice}
                  </p>
                ) : null}
                <div className="flex items-center gap-2 text-xs text-faint mt-1">
                  <span>{t('rooms.code.label')}</span>
                  <button
                    onClick={() => void handleCopyCode()}
                    aria-label={t('rooms.code.copy')}
                    className="flex items-center gap-1 font-mono font-bold text-indigo-400 hover:underline"
                  >
                    {activeRoom.code}
                    {copied ? (
                      <Check className="h-3 w-3 text-status-success-text" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copyFailed ? (
                      <span role="status" className="text-xs font-normal text-status-danger-text">
                        {t('clipboard.copyFailed')}
                      </span>
                    ) : null}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {roomTimer?.status === 'running' ? (
                  <Button
                    variant="ghost"
                    disabled={!canControl}
                    onClick={() => sendTimerFrame('timer_pause')}
                  >
                    <Timer className="h-4 w-4" /> {t('rooms.timer.action.pause')}
                  </Button>
                ) : roomTimer?.status === 'paused' ? (
                  <Button
                    variant="ghost"
                    disabled={!canControl}
                    onClick={() => sendTimerFrame('timer_resume')}
                  >
                    <Timer className="h-4 w-4" /> {t('rooms.timer.action.resume')}
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="ghost"
                      disabled={!canControl}
                      onClick={() => sendTimerFrame('timer_start', false)}
                    >
                      <Timer className="h-4 w-4" /> {t('rooms.timer.action.start')}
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
                <Button variant="danger" onClick={handleLeave}>
                  {t('rooms.leave')}
                </Button>
              </div>
            </div>

            {/* Participants Bar */}
            <div className="border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
              <div className="label mb-2">
                {t('rooms.participants', { count: activeRoom.participants?.length || 1 })}
              </div>
              <div className="flex flex-wrap gap-2">
                {(activeRoom.participants || []).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-100 px-3 py-1.5 text-xs dark:border-(--hub-border) dark:bg-(--hub-panel)"
                  >
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <OnlineIdentityLabel alias={p.alias} verified={p.verified} />
                    <span className="text-tertiary">
                      {t('rooms.participants.cards', { count: p.cardsReviewed })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          {/* The host tools (SOC-1301 to SOC-1304): seats, the lock, the roster with mute, remove
              and co-host, and the people waiting for a seat. A room created here used to have no
              way into them: the panel was only reachable through the study session page. */}
          {mayUseHostTools(activeRoom, ownId) ? (
            <div className="space-y-2">
              {hostNotice ? (
                <p role="status" className="text-xs text-danger-text">
                  {hostNotice}
                </p>
              ) : null}
              <RoomHostPanel room={activeRoom} ownId={ownId} t={t} onAction={sendHostAction} />
            </div>
          ) : null}

          {/* Room Chat & Activity */}
          <Panel className="space-y-4">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <MessageSquare className="h-4 w-4" /> {t('rooms.chat.title')}
            </h3>

            <div className="h-48 overflow-y-auto space-y-2 rounded-lg bg-neutral-100 p-3 text-xs dark:bg-(--hub-sunken)">
              {chatMessages.length === 0 ? (
                <div className="text-tertiary text-center py-12">{t('rooms.chat.empty')}</div>
              ) : (
                chatMessages.map((msg) => (
                  <div key={msg.id} className="flex flex-col">
                    <div className="flex items-center gap-1 text-xs text-tertiary">
                      <OnlineIdentityLabel
                        alias={msg.senderAlias}
                        verified={msg.senderVerified}
                        className="font-semibold text-secondary"
                      />
                      <span>·</span>
                      <span>{formatTime(new Date(msg.sentAt), locale)}</span>
                    </div>
                    <div className="mt-0.5 text-secondary">{msg.content}</div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendChat} className="flex gap-2">
              <div className="flex-1">
                <TextField
                  label=""
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={t('rooms.chat.placeholder')}
                  maxLength={500}
                />
              </div>
              <Button
                variant="primary"
                disabled={!chatInput.trim()}
                aria-label={t('rooms.chat.send')}
              >
                <Send className="h-4 w-4" aria-hidden />
              </Button>
            </form>
          </Panel>
        </div>
      )}
    </div>
  )
}

/* ========================================================================= */
/* 2. Multiplayer Party Boss Raids                                           */
/* ========================================================================= */

function PartyRaidsSection({ identity }: { identity?: IdentityResponse['identity'] }) {
  const { t } = useAppTranslator()
  const [selectedBoss, setSelectedBoss] = useState('chronos')
  const [activeRaid, setActiveRaid] = useState<PartyRaidState | null>(null)
  const [raidLive, setRaidLive] = useState(false)
  const raidSocketRef = useRef<OnlineSocket<PartyRaidState> | null>(null)
  const [raidConn, setRaidConn] = useState<ConnectionStatus>('connecting')
  const [raidAttempt, setRaidAttempt] = useState<{ n: number; max: number } | null>(null)

  const createRaidMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.onlineAction'),
    mutationFn: (bossKey: string) =>
      apiSend<{
        ok: boolean
        offline: boolean
        raidId?: string
        raid?: PartyRaidState | null
        wsUrl?: string
        reason?: string
      }>('/api/online/raids', 'POST', { bossKey }),
    onSuccess: (res) => {
      const boss = BOSS_ROSTER[selectedBoss] ?? BOSS_ROSTER['chronos']!

      if (res.offline || !res.raidId || !res.wsUrl) {
        // Honest offline fallback: clearly-labelled local simulation until the
        // worker is deployed (`npm run worker:deploy`).
        setRaidLive(false)
        const initial: PartyRaidState = {
          id: `raid_${Date.now()}`,
          bossKey: boss.key,
          bossName: boss.name,
          bossHp: boss.maxHp * 3,
          bossMaxHp: boss.maxHp * 3,
          partyHp: 400,
          partyMaxHp: 400,
          status: 'fighting',
          members: [
            {
              id: identity?.userId ?? 'usr_self',
              alias: identity?.alias ?? 'You',
              damageDealt: 0,
              isAlive: true,
            },
          ],
          combatLog: [
            t('online.hub.raid.offlineNotice'),
            t('online.hub.raid.log.localStart', { boss: boss.name }),
          ],
        }
        setActiveRaid(initial)
        return
      }

      // Real raid: connect the Durable Object WebSocket and join as ourselves.
      setRaidLive(true)
      const socket = new OnlineSocket<PartyRaidState>({
        url: res.wsUrl,
        onState: (state) => {
          if (state && typeof state === 'object' && 'bossHp' in state) {
            setActiveRaid(state as PartyRaidState)
          }
        },
        onStatusChange: (status) => {
          setRaidConn(status)
          if (status === 'connected') setRaidAttempt(null)
        },
        onReconnecting: (n, max) => setRaidAttempt({ n, max }),
        onOpen: (sock) =>
          sock.send({
            type: 'join',
            member: { id: identity?.userId ?? 'usr_self', alias: identity?.alias ?? 'You' },
          }),
      })
      raidSocketRef.current?.close()
      raidSocketRef.current = socket
      socket.connect()

      const seeded: PartyRaidState =
        res.raid ??
        ({
          id: res.raidId,
          bossKey: boss.key,
          bossName: boss.name,
          bossHp: boss.maxHp * 2,
          bossMaxHp: boss.maxHp * 2,
          partyHp: 500,
          partyMaxHp: 500,
          status: 'waiting',
          members: [],
          combatLog: [t('online.hub.raid.log.created', { id: res.raidId })],
        } as PartyRaidState)
      setActiveRaid(seeded)
    },
  })

  // Leaving the section closes a live raid socket so the member does not stay in the raid.
  useEffect(() => {
    return () => {
      raidSocketRef.current?.close()
      raidSocketRef.current = null
    }
  }, [])

  const handleEndRaid = () => {
    raidSocketRef.current?.close()
    raidSocketRef.current = null
    setRaidLive(false)
    setActiveRaid(null)
  }

  const handleSyncPartyDamage = () => {
    if (!activeRaid) return

    // Live raid: every strike is broadcast to the Durable Object and echoed
    // back through onState — the server is the source of truth.
    if (raidLive && raidSocketRef.current) {
      raidSocketRef.current.send({
        type: 'attack',
        damage: 10 + Math.min(40, Math.floor((identity?.userId.length ?? 4) * 2)),
      })
      return
    }

    const damage = Math.floor(Math.random() * 25) + 15
    const newBossHp = Math.max(0, activeRaid.bossHp - damage)
    const isVictory = newBossHp === 0

    setActiveRaid({
      ...activeRaid,
      bossHp: newBossHp,
      status: isVictory ? 'victory' : activeRaid.status,
      members: activeRaid.members.map((m) =>
        m.id === (identity?.userId ?? 'usr_self')
          ? { ...m, damageDealt: m.damageDealt + damage }
          : m,
      ),
      combatLog: [
        ...activeRaid.combatLog,
        t('online.hub.raid.log.crit', { who: identity?.alias ?? t('online.hub.you'), damage }),
        ...(isVictory ? [t('online.hub.raid.log.victory', { boss: activeRaid.bossName })] : []),
      ].slice(-20),
    })
  }

  return (
    <div className="space-y-6">
      {!activeRaid ? (
        <div className="space-y-4">
          <Panel className="space-y-3">
            <h3 className="font-bold flex items-center gap-2">
              <Swords className="h-4 w-4" /> {t('online.hub.raid.title')}
            </h3>
            <p className="text-xs text-tertiary">{t('online.hub.raid.subtitle')}</p>

            <div className="pt-2">
              <ChipPicker<string>
                label={t('online.hub.raid.boss.label')}
                items={Object.values(BOSS_ROSTER).map((boss) => ({
                  value: boss.key,
                  label: boss.name,
                  hint: t('online.hub.raid.bossMeta', { title: boss.title, hp: boss.maxHp * 3 }),
                  icon: (
                    <span className="text-lg leading-none" aria-hidden="true">
                      {boss.avatar}
                    </span>
                  ),
                }))}
                value={selectedBoss}
                onChange={setSelectedBoss}
              />
            </div>

            <Button
              variant="primary"
              className="mt-4"
              disabled={createRaidMutation.isPending}
              onClick={() => createRaidMutation.mutate(selectedBoss)}
            >
              <Swords className="h-4 w-4" /> {t('online.hub.raid.launch')}
            </Button>
          </Panel>
        </div>
      ) : (
        <Panel className="space-y-6 border-indigo-500/30">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Swords className="h-5 w-5 text-indigo-400" />
                Party Raid: {activeRaid.bossName}
              </h2>
              <p className="text-xs text-tertiary">
                Multiplayer encounter: coordinate review sprints with party members.
                {raidLive ? t('online.hub.raid.live') : t('online.hub.raid.offline')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {raidLive && (
                <ConnectionChip
                  status={raidConn}
                  attempt={raidAttempt}
                  onRetry={() => raidSocketRef.current?.retry()}
                />
              )}
              <Badge
                tone={
                  activeRaid.status === 'victory'
                    ? 'success'
                    : activeRaid.status === 'defeat'
                      ? 'danger'
                      : 'accent'
                }
              >
                {activeRaid.status.toUpperCase()}
              </Badge>
              {activeRaid.status === 'fighting' && (
                <Button variant="primary" onClick={handleSyncPartyDamage}>
                  <RefreshCw className="h-4 w-4" /> {t('online.hub.raid.deal')}
                </Button>
              )}
              <Button variant="ghost" onClick={handleEndRaid}>
                {t('online.hub.raid.end')}
              </Button>
            </div>
          </div>

          {/* Health Bars */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 rounded-lg border border-rose-500/20 bg-rose-500/5 p-3">
              <div className="flex justify-between text-xs font-medium text-danger-text">
                <span className="flex items-center gap-1">
                  <Swords className="h-3.5 w-3.5" /> {t('online.hub.raid.bossHp')}
                </span>
                <span>
                  <bdi dir="ltr">
                    {activeRaid.bossHp} / {activeRaid.bossMaxHp}
                  </bdi>{' '}
                  HP
                </span>
              </div>
              <ProgressBar
                value={activeRaid.bossHp / (activeRaid.bossMaxHp || 1)}
                className="[&>div]:bg-rose-500"
              />
            </div>

            <div className="space-y-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
              <div className="flex justify-between text-xs font-medium text-status-success-text">
                <span className="flex items-center gap-1">
                  <Heart className="h-3.5 w-3.5" /> {t('online.hub.raid.partyHp')}
                </span>
                <span>
                  <bdi dir="ltr">
                    {activeRaid.partyHp} / {activeRaid.partyMaxHp}
                  </bdi>{' '}
                  HP
                </span>
              </div>
              <ProgressBar
                value={activeRaid.partyHp / (activeRaid.partyMaxHp || 1)}
                className="[&>div]:bg-emerald-500"
              />
            </div>
          </div>

          {/* Members */}
          <div className="space-y-2">
            <div className="label">{t('online.hub.raid.members')}</div>
            <div className="grid gap-2 sm:grid-cols-4">
              {activeRaid.members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-lg bg-neutral-100 p-2.5 text-xs dark:bg-(--hub-panel)"
                >
                  <OnlineIdentityLabel alias={m.alias} />
                  <span className="text-status-warning-text font-mono">
                    {t('online.hub.raid.dmg', { n: m.damageDealt })}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Combat Log */}
          <div className="space-y-2 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
            <div className="label">{t('online.hub.raid.log')}</div>
            <div className="max-h-36 overflow-y-auto space-y-1 text-xs text-faint">
              {activeRaid.combatLog.map((log, i) => (
                <div key={i} className="rounded bg-neutral-100 p-1.5 dark:bg-(--hub-sunken)">
                  {log}
                </div>
              ))}
            </div>
          </div>
        </Panel>
      )}
    </div>
  )
}

/* ========================================================================= */
/* 3. Community Library (Decks & Courses Browser)                            */
/* ========================================================================= */

function CommunityLibrarySection() {
  const { t } = useAppTranslator()
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState<string>('')
  const [importedId, setImportedId] = useState<string | null>(null)

  const libraryQuery = useQuery<{ ok: boolean; items: CommunityItem[] }>({
    queryKey: ['community-library', search, filterType],
    queryFn: () => {
      const p = new URLSearchParams()
      if (search) p.set('q', search)
      if (filterType) p.set('type', filterType)
      return apiGet(`/api/online/library?${p.toString()}`)
    },
  })

  const importMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.onlineAction'),
    mutationFn: (item: CommunityItem) =>
      apiSend('/api/share/import', 'POST', { payload: item.shareString }),
    onSuccess: (_data, item) => {
      setImportedId(item.id)
      setTimeout(() => setImportedId(null), 3000)
      void qc.invalidateQueries({ queryKey: queryKeys.decks })
      void qc.invalidateQueries({ queryKey: ['curriculum-courses'] })
    },
  })

  const items = libraryQuery.data?.items ?? []

  return (
    <div className="space-y-6">
      <Panel className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-bold">{t('online.hub.tab.library')}</h3>
            <p className="text-xs text-tertiary">{t('online.hub.library.subtitle')}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <TextField
              label={t('online.hub.library.search.label')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('online.hub.library.search.placeholder')}
            />
          </div>
          <SelectField
            label={t('online.hub.library.filter.label')}
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="">{t('online.hub.library.filter.all')}</option>
            <option value="deck">{t('online.hub.library.filter.deck')}</option>
            <option value="course">{t('online.hub.library.filter.course')}</option>
          </SelectField>
        </div>
      </Panel>

      <LibraryStatusChip />

      <LibraryPublishPanel onPublished={() => void libraryQuery.refetch()} />

      <BundleImportPanel />

      <InstalledThemesPanel />

      <PublisherInsightsPanel />

      <GovernanceChecklistPanel />

      {/* Items Grid */}
      {libraryQuery.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2" aria-hidden="true">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : libraryQuery.isError ? (
        <Callout tone="danger" title={t('online.hub.library.unavailable.title')}>
          {t('online.hub.library.unavailable.body')}
        </Callout>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-8 w-8" />}
          title={t('online.hub.library.empty.title')}
        >
          {t('online.hub.library.empty.body')}
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <Panel key={item.id} className="flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Badge tone={item.type === 'deck' ? 'accent' : 'success'}>
                      {item.type === 'deck'
                        ? t('online.hub.library.panel.type.deck')
                        : t('online.hub.library.panel.type.course')}
                    </Badge>
                    <Badge tone="neutral">{licenceLabel(item.license, t)}</Badge>
                  </span>
                  <span className="flex items-center gap-1 text-xs text-tertiary">
                    {t('online.hub.library.panel.by')}{' '}
                    <OnlineIdentityLabel
                      alias={item.author}
                      verified={item.authorVerified}
                      className="text-xs text-tertiary"
                    />
                  </span>
                </div>
                <h4 className="mt-2 text-base font-bold">{item.title}</h4>
                <p className="mt-1 text-xs text-faint line-clamp-2">
                  {item.description || t('online.hub.library.noDescription')}
                </p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {item.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-tertiary dark:bg-(--hub-panel)"
                    >
                      <bdi dir="auto">#{t}</bdi>
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
                <LibraryRating
                  itemId={item.id}
                  authorKey={item.authorKey}
                  installed={importedId === item.id}
                />
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 text-xs text-tertiary">
                    <Download className="h-3.5 w-3.5" />{' '}
                    {t('online.hub.library.downloads', { n: item.downloads })}
                  </span>
                  <Button
                    variant={importedId === item.id ? 'ghost' : 'primary'}
                    disabled={importMutation.isPending}
                    onClick={() => importMutation.mutate(item)}
                  >
                    {importedId === item.id ? (
                      <>
                        <Check className="h-4 w-4 text-status-success-text" />{' '}
                        {t('online.hub.library.imported')}
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" /> {t('online.hub.library.import')}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  )
}

/* ========================================================================= */
/* 4. Accountability Buddies & Inbox                                         */
/* ========================================================================= */

function BuddiesInboxSection(_props: { identity?: IdentityResponse['identity'] }) {
  const qc = useQueryClient()
  const [targetAlias, setTargetAlias] = useState('')
  const [customMsg, setCustomMsg] = useState('')
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const inboxQuery = useQuery<{
    ok: boolean
    messages: Array<{
      id: number
      kind: 'nudge' | 'invite' | 'achievement'
      senderAlias: string
      content: string
      read: boolean
      receivedAt: string
    }>
  }>({
    queryKey: ['online-inbox'],
    queryFn: () => apiGet('/api/online/buddies'),
  })

  const sendNudgeMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.onlineAction'),
    mutationFn: (data: { action: 'nudge' | 'invite'; targetAlias: string; message: string }) =>
      apiSend('/api/online/buddies', 'POST', data),
    onSuccess: () => {
      setTargetAlias('')
      setCustomMsg('')
      void qc.invalidateQueries({ queryKey: ['online-inbox'] })
    },
  })

  const markReadMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.onlineAction'),
    mutationFn: (id: number) => apiSend('/api/online/buddies', 'POST', { action: 'mark_read', id }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['online-inbox'] })
    },
  })

  const messages = inboxQuery.data?.messages ?? []

  return (
    <div className="space-y-6">
      {/* Send Nudge Form */}
      <Panel className="space-y-4">
        <h3 className="font-bold flex items-center gap-2">
          <UserCheck className="h-4 w-4" /> {t('online.hub.buddies.title')}
        </h3>
        <p className="text-xs text-tertiary">{t('online.hub.buddies.subtitle')}</p>

        <form
          className="grid gap-3 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!targetAlias.trim()) return
            sendNudgeMutation.mutate({
              action: 'nudge',
              targetAlias: targetAlias.trim(),
              message: customMsg.trim(),
            })
          }}
        >
          <TextField
            label={t('online.hub.buddies.alias.label')}
            value={targetAlias}
            onChange={(e) => setTargetAlias(e.target.value)}
            placeholder={t('online.hub.buddies.alias.placeholder')}
          />
          <TextField
            label={t('online.hub.buddies.cheer.label')}
            value={customMsg}
            onChange={(e) => setCustomMsg(e.target.value)}
            placeholder={t('online.hub.buddies.cheer.placeholder')}
          />
          <div className="flex items-end">
            <Button
              variant="primary"
              className="w-full"
              disabled={!targetAlias.trim() || sendNudgeMutation.isPending}
            >
              <Send className="h-4 w-4" /> {t('online.hub.buddies.send')}
            </Button>
          </div>
        </form>
      </Panel>

      {/* Inbox */}
      <Panel className="space-y-3">
        <h4 className="font-bold text-sm flex items-center gap-2">
          <Bell className="h-4 w-4" /> {t('online.hub.inbox.title')}
        </h4>

        {inboxQuery.isPending ? (
          <div className="space-y-2" aria-hidden="true">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : inboxQuery.isError ? (
          <Callout tone="danger" title={t('online.hub.inbox.unavailable.title')}>
            {t('online.hub.inbox.unavailable.body')}
          </Callout>
        ) : messages.length === 0 ? (
          <EmptyState icon={<Bell className="h-8 w-8" />} title={t('online.hub.inbox.empty.title')}>
            {t('online.hub.inbox.empty.body')}
          </EmptyState>
        ) : (
          <div className="divide-y divide-neutral-200 dark:divide-(--hub-border)">
            {messages.map((msg) => (
              <div key={msg.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={msg.kind === 'nudge' ? 'warning' : 'accent'}>
                      {msg.kind.toUpperCase()}
                    </Badge>
                    <span className="font-semibold">{msg.senderAlias}</span>
                    <span className="text-tertiary">
                      {formatDate(new Date(msg.receivedAt), locale, { dateStyle: 'medium' })}
                    </span>
                  </div>
                  <p className="mt-1 text-secondary">{msg.content}</p>
                </div>

                {!msg.read && (
                  <Button variant="ghost" onClick={() => markReadMutation.mutate(msg.id)}>
                    {t('online.hub.inbox.markRead')}
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  )
}

/* ========================================================================= */
/* 5. Study Clans & Guild Houses (Pooled Clan XP & Level Perks)              */
/* ========================================================================= */

interface GuildItem {
  id: number
  name: string
  tag: string
  description?: string
  totalXp: number
  level: number
  avatarEmoji: string
}

function GuildsSection({ identity }: { identity?: IdentityResponse['identity'] }) {
  const qc = useQueryClient()
  const [selectedGuildId, setSelectedGuildId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [tag, setTag] = useState('')
  const [description, setDescription] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const guildsQuery = useQuery<{ ok: boolean; guilds: GuildItem[] }>({
    queryKey: ['guilds-list'],
    queryFn: () => apiGet<{ ok: boolean; guilds: GuildItem[] }>('/api/social/guilds'),
  })

  const guildDetailQuery = useQuery<{
    ok: boolean
    guild: GuildItem
    members: Array<{ id: number; alias: string; role: string; xpContributed: number }>
  }>({
    queryKey: ['guild-detail', selectedGuildId],
    queryFn: () => apiGet(`/api/social/guilds?id=${selectedGuildId}`),
    enabled: selectedGuildId !== null,
  })

  // The role the management panels are given is read from this roster. A failed read leaves it
  // empty, which every panel renders as "no rights": a leader loses every control and cannot tell
  // that anything is wrong. Say the read failed instead of drawing a permission state from nothing.
  const guildRoleFailed = guildDetailQuery.isError

  const createMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.onlineAction'),
    mutationFn: () =>
      apiSend('/api/social/guilds', 'POST', {
        action: 'create',
        name: name.trim(),
        tag: tag.trim().toUpperCase(),
        description: description.trim() || undefined,
        leaderAlias: identity?.alias || 'Leader',
      }),
    onSuccess: () => {
      setName('')
      setTag('')
      setDescription('')
      setShowCreate(false)
      void qc.invalidateQueries({ queryKey: ['guilds-list'] })
    },
  })

  const joinMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.onlineAction'),
    mutationFn: (guildId: number) =>
      apiSend('/api/social/guilds', 'POST', {
        action: 'join',
        guildId,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['guilds-list'] })
      void qc.invalidateQueries({ queryKey: ['guild-detail'] })
    },
  })

  const contributeMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.onlineAction'),
    mutationFn: (guildId: number) =>
      apiSend('/api/social/guilds', 'POST', {
        action: 'contribute',
        guildId,
        xp: 100,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['guilds-list'] })
      void qc.invalidateQueries({ queryKey: ['guild-detail'] })
    },
  })

  const guilds = guildsQuery.data?.guilds ?? []
  // GSAP moment: the selected clan's pooled XP counts up when its banner opens
  // (SSR renders the final number; reduced-motion keeps it static).
  const clanXp = guildDetailQuery.data?.guild.totalXp ?? 0
  const clanXpRef = useGsapCountUp(clanXp)

  return (
    <div className="space-y-6">
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">{t('online.hub.clans.title')}</h2>
            <p className="text-xs text-faint">{t('online.hub.clans.subtitle')}</p>
          </div>
          <Button onClick={() => setShowCreate(!showCreate)}>
            <Plus className="h-4 w-4" />{' '}
            {showCreate ? t('online.hub.clans.closeForm') : t('online.hub.clans.foundAction')}
          </Button>
        </div>

        {showCreate && (
          <div className="space-y-3 rounded-xl border border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-faint">
              {t('online.hub.clans.found')}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label={t('online.hub.clans.name.label')}
                placeholder={t('online.hub.clans.name.placeholder')}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <TextField
                label={t('online.hub.clans.tag.label')}
                placeholder={t('online.hub.clans.tag.placeholder')}
                value={tag}
                onChange={(e) => setTag(e.target.value)}
              />
            </div>
            <TextField
              label={t('online.hub.clans.mission.label')}
              placeholder={t('online.hub.clans.mission.placeholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Button
              disabled={!name.trim() || !tag.trim() || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              {t('online.hub.clans.foundAction')}
            </Button>
          </div>
        )}

        {/* Guilds List */}
        {guildsQuery.isPending ? (
          <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : guildsQuery.isError ? (
          <Callout tone="danger" title={t('online.hub.clans.unavailable.title')}>
            {t('online.hub.clans.unavailable.body')}
          </Callout>
        ) : guilds.length === 0 ? (
          <EmptyState
            icon={<Shield className="h-8 w-8" />}
            title={t('online.hub.clans.empty.title')}
          >
            {t('online.hub.clans.empty.body')}
          </EmptyState>
        ) : (
          <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3">
            {guilds.map((g) => (
              <div
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    e.currentTarget.click()
                  }
                }}
                key={g.id}
                onClick={() => setSelectedGuildId(g.id)}
                className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                  selectedGuildId === g.id
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) hover:border-indigo-400'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{g.avatarEmoji}</span>
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-semibold">
                        <span>{g.name}</span>
                        <span className="rounded bg-neutral-200 dark:bg-(--hub-border) px-1.5 py-0.5 font-mono text-xs text-tertiary">
                          [{g.tag}]
                        </span>
                      </div>
                      <div className="text-xs text-faint">
                        {t('online.hub.clans.level', { level: g.level })}
                      </div>
                    </div>
                  </div>
                  <Badge tone="accent">{t('online.hub.clans.xpBonus', { pct: g.level * 2 })}</Badge>
                </div>

                {g.description && (
                  <p className="mt-2 text-xs text-faint line-clamp-2">{g.description}</p>
                )}

                <div className="mt-3 flex items-center justify-between text-xs text-tertiary">
                  <span>
                    {t('rooms.guild.totalXp', {
                      xp: formatNumber(g.totalXp, locale, undefined, currentNumerals()),
                    })}
                  </span>
                  <span className="text-ac-text">{t('rooms.guild.viewRoster')}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {guildRoleFailed && (
        <LocalizedLoadFailure
          error={guildDetailQuery.error}
          what={t('failure.what.guildMembers')}
          onRetry={() => void guildDetailQuery.refetch()}
        />
      )}

      {!guildRoleFailed && (
        <GuildInvitesPanel
          guildId={selectedGuildId}
          locale={locale}
          alias={identity?.alias || 'Learner'}
          canManage={(guildDetailQuery.data?.members ?? []).some(
            (m) =>
              m.alias === (identity?.alias || 'Learner') &&
              (m.role === 'leader' || m.role === 'officer'),
          )}
        />
      )}

      <StudyBuddiesPanel locale={locale} />

      <GuildRolesPanel guildId={selectedGuildId} alias={identity?.alias || 'Learner'} />

      {!guildRoleFailed && (
        <SharedDecksPanel
          guildId={selectedGuildId}
          alias={identity?.alias || 'Learner'}
          canModerate={(guildDetailQuery.data?.members ?? []).some(
            (m) =>
              m.alias === (identity?.alias || 'Learner') &&
              (m.role === 'leader' || m.role === 'officer'),
          )}
        />
      )}

      {!guildRoleFailed && (
        <GuildWaitlistPanel
          guildId={selectedGuildId}
          alias={identity?.alias || 'Learner'}
          canManage={(guildDetailQuery.data?.members ?? []).some(
            (m) =>
              m.alias === (identity?.alias || 'Learner') &&
              (m.role === 'leader' || m.role === 'officer'),
          )}
        />
      )}

      {!guildRoleFailed && (
        <GuildJoinRequestsPanel
          guildId={selectedGuildId}
          alias={identity?.alias || 'Learner'}
          canManage={(guildDetailQuery.data?.members ?? []).some(
            (m) =>
              m.alias === (identity?.alias || 'Learner') &&
              (m.role === 'leader' || m.role === 'officer'),
          )}
        />
      )}

      <TutorStatementsNote />
      <TutorLifecyclePanel alias={identity?.alias || 'Learner'} />

      <TutorsPanel locale={locale} />

      <TutorSessionsPanel locale={locale} />

      <TutorAttendancePanel alias={identity?.alias || 'Learner'} />

      <TutorCounterPanel alias={identity?.alias || 'Learner'} />

      <SafeguardingPanel />

      <TutorRequestsPanel alias={identity?.alias || 'Learner'} locale={locale} />

      <ModerationLogPanel guildId={selectedGuildId} alias={identity?.alias || 'Learner'} />

      <EnforcementPanel
        guildId={selectedGuildId}
        alias={identity?.alias || 'Learner'}
        canModerate={(guildDetailQuery.data?.members ?? []).some(
          (m) =>
            m.alias === (identity?.alias || 'Learner') &&
            (m.role === 'leader' || m.role === 'officer'),
        )}
      />

      <SocialLimitsPanel
        guildId={selectedGuildId}
        alias={identity?.alias || 'Learner'}
        canModerate={(guildDetailQuery.data?.members ?? []).some(
          (m) =>
            m.alias === (identity?.alias || 'Learner') &&
            (m.role === 'leader' || m.role === 'officer'),
        )}
      />

      {/*
       * Eleven course panels used to be mounted here with null ids: an enrolment panel, the
       * authoring panel, the submission composer, the teacher's submission list, grading, the mark
       * scale, moderation, results, the gradebook, accommodations and the course lifecycle. Not one
       * of them ever appeared. Each needs a course, an assignment or a submission to render, and this
       * page has none of those - so the composer that a learner is supposed to hand work in with was
       * unreachable from the whole app while this block read as if it were wired.
       *
       * They are mounted where that context exists, and no component was deleted:
       *   /courses/assignments  authoring, teacher submissions, mark scale, grading (staff desk);
       *                         the learner's published work and the composer (learner branch)
       *   /courses/gradebook    gradebook, results, accommodations
       *   /courses/moderation   moderation, grading
       *   /courses/course       enrolment, course lifecycle
       */}
      <GuildLeavePanel
        guildId={selectedGuildId}
        alias={identity?.alias || 'Learner'}
        canModerate={(guildDetailQuery.data?.members ?? []).some(
          (m) =>
            m.alias === (identity?.alias || 'Learner') &&
            (m.role === 'leader' || m.role === 'officer'),
        )}
      />

      <SubjectReportPanel
        guildId={selectedGuildId}
        alias={identity?.alias || 'Learner'}
        locale={locale}
      />

      <PresencePanel
        guildId={selectedGuildId}
        alias={identity?.alias || 'Learner'}
        canModerate={(guildDetailQuery.data?.members ?? []).some(
          (m) =>
            m.alias === (identity?.alias || 'Learner') &&
            (m.role === 'leader' || m.role === 'officer'),
        )}
      />

      <GroupMessagesPanel
        guildId={selectedGuildId}
        alias={identity?.alias || 'Learner'}
        members={(guildDetailQuery.data?.members ?? []).map((m) => m.alias)}
      />

      <CommunityItemsPanel
        guildId={selectedGuildId}
        alias={identity?.alias || 'Learner'}
        canModerate={(guildDetailQuery.data?.members ?? []).some(
          (m) =>
            m.alias === (identity?.alias || 'Learner') &&
            (m.role === 'leader' || m.role === 'officer'),
        )}
      />

      <CopyrightPanel
        guildId={selectedGuildId}
        alias={identity?.alias || 'Learner'}
        canModerate={(guildDetailQuery.data?.members ?? []).some(
          (m) =>
            m.alias === (identity?.alias || 'Learner') &&
            (m.role === 'leader' || m.role === 'officer'),
        )}
      />

      <GuildReportsPanel
        guildId={selectedGuildId}
        alias={identity?.alias || 'Learner'}
        canModerate={(guildDetailQuery.data?.members ?? []).some(
          (m) =>
            m.alias === (identity?.alias || 'Learner') &&
            (m.role === 'leader' || m.role === 'officer'),
        )}
      />

      {/* Selected Guild Detail Modal / Banner */}
      {selectedGuildId && guildDetailQuery.data?.guild && (
        <Panel className="space-y-4 border-indigo-500/40 bg-hub-accent/5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{guildDetailQuery.data.guild.avatarEmoji}</span>
              <div>
                <div className="flex items-center gap-2 text-lg font-bold">
                  <span>{guildDetailQuery.data.guild.name}</span>
                  <Badge tone="accent">[{guildDetailQuery.data.guild.tag}]</Badge>
                </div>
                <p className="text-xs text-faint">
                  Level {guildDetailQuery.data.guild.level} Clan ·{' '}
                  <span ref={clanXpRef} className="tabular-nums">
                    {guildDetailQuery.data.guild.totalXp}
                  </span>{' '}
                  Cumulative Study XP
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={() => contributeMutation.mutate(selectedGuildId)}
                disabled={contributeMutation.isPending}
              >
                <Zap className="h-3.5 w-3.5 text-status-warning-text" />{' '}
                {t('online.hub.clans.contribute', { n: 100 })}
              </Button>
              <Button
                onClick={() => joinMutation.mutate(selectedGuildId)}
                disabled={joinMutation.isPending}
              >
                <Shield className="h-3.5 w-3.5" /> {t('online.hub.clans.join')}
              </Button>
            </div>
          </div>

          {/* Members Table */}
          <div className="pt-2 space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">
              Clan Roster ({guildDetailQuery.data.members?.length ?? 0} Scholars)
            </h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {(guildDetailQuery.data.members ?? []).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-lg border border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) p-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-strong">{m.alias}</span>
                    <span className="rounded bg-neutral-200 dark:bg-(--hub-border) px-1.5 py-0.5 uppercase text-tertiary">
                      {m.role}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-ac-text">
                    {/* The Arabic line is a plural block, so it takes the number itself and the
                        translator applies the numerals preference; a pre-formatted string throws. */}
                    {t('rooms.guild.memberXp', { xp: m.xpContributed ?? 0 })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      )}
    </div>
  )
}
