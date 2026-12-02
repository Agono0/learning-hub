/**
 * Runtime-neutral WebSocket client for Learning HUB Live Study Rooms & Raids.
 *
 * Runs seamlessly in Web, Tauri WebView, and Android Web Workers.
 * Features auto-reconnect with exponential backoff and message typing.
 */

export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error'
  /** A retry is scheduled; see onReconnecting for the attempt number. */
  | 'reconnecting'
  /** Every retry failed. The socket stays down until retry() is called. */
  | 'gave_up'

/** Retries before the socket gives up and tells the UI. */
export const MAX_RECONNECT_ATTEMPTS = 5

/** What the room object tells a socket about itself right after a successful join. */
export interface WelcomeFrame {
  /** The participant id the server chose for this socket (anonymous joins are named there). */
  participantId: string
  /** The participant who may control the timer while the room permission is 'host'. */
  hostId: string | null
  /** Server clock at the moment of the join, for measuring the client offset. */
  serverNowMs: number
}

/** The room put this socket in the queue for a seat (spec SOC-1301). */
export interface QueuedFrame {
  /** Zero-based place in the queue. The screen shows it as position + 1. */
  position: number
  capacity: number
  waiting: number
  /** True when a seat is already offered to this person, so the accept button can show now. */
  canAccept?: boolean
}

/** A seat was freed for this waiting socket and is held for a short window. */
export interface SeatOfferFrame {
  expiresInMs: number
  capacity: number
}

export interface OnlineSocketOptions<TState, TChat> {
  url: string
  onState: (state: TState) => void
  onChat?: (message: TChat) => void
  onStatusChange?: (status: ConnectionStatus) => void
  /** A retry was scheduled: which attempt (1-based), the maximum and the wait in ms. */
  onReconnecting?: (attempt: number, max: number, delayMs: number) => void
  /** The server refused this client (for example an unverified or replayed join). */
  onRefused?: (code: string) => void
  /**
   * Called on EVERY open (first connect and each reconnect). Build and send the
   * join payload here so it is fresh each time; nothing is cached or queued.
   */
  onOpen?: (socket: OnlineSocket<TState, TChat>) => void
  /** This socket's own participant id and the room's host, sent once per successful join. */
  onWelcome?: (welcome: WelcomeFrame) => void
  /**
   * A timer frame was refused (not the host, or the block was not in that state). The room
   * stays connected: this is not a join refusal and must not close the socket.
   */
  onTimerRefused?: (code: string) => void
  /** This socket is waiting for a seat, with its place in the queue. */
  onQueued?: (frame: QueuedFrame) => void
  /** A seat was freed for this socket; the room holds it for `expiresInMs`. */
  onSeatOffered?: (frame: SeatOfferFrame) => void
  /** A host action was refused. The room is unchanged and the socket stays open. */
  onHostRefused?: (code: string) => void
  /** This socket's message was refused, for example because the host muted them. */
  onChatRefused?: (code: string) => void
  /** The room failed to handle a frame. The screen says so rather than waiting for a state frame. */
  onFrameRefused?: (code: string, frame: string) => void
  /** Taking an offered seat or leaving the queue was refused. */
  onQueueRefused?: (code: string) => void
}

/**
 * TState / TChat are the server's room-state and chat-message shapes. They are
 * not validated here — the socket only routes frames by `type`.
 */
export class OnlineSocket<TState = unknown, TChat = unknown> {
  private ws: WebSocket | null = null
  private url: string
  private onState: (state: TState) => void
  private onChat?: (message: TChat) => void
  private onStatusChange?: (status: ConnectionStatus) => void
  private onRefused?: (code: string) => void
  private onReconnecting?: (attempt: number, max: number, delayMs: number) => void
  private onOpen?: (socket: OnlineSocket<TState, TChat>) => void
  private onWelcome?: (welcome: WelcomeFrame) => void
  private onTimerRefused?: (code: string) => void
  private onQueued?: (frame: QueuedFrame) => void
  private onSeatOffered?: (frame: SeatOfferFrame) => void
  private onHostRefused?: (code: string) => void
  private onChatRefused?: (code: string) => void
  private onFrameRefused?: (code: string, frame: string) => void
  private onQueueRefused?: (code: string) => void
  private reconnectAttempts = 0
  private maxReconnectAttempts = MAX_RECONNECT_ATTEMPTS
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null
  private closedExplicitly = false

  constructor(options: OnlineSocketOptions<TState, TChat>) {
    this.url = options.url
    this.onState = options.onState
    this.onChat = options.onChat
    this.onStatusChange = options.onStatusChange
    this.onRefused = options.onRefused
    this.onReconnecting = options.onReconnecting
    this.onOpen = options.onOpen
    this.onWelcome = options.onWelcome
    this.onTimerRefused = options.onTimerRefused
    this.onQueued = options.onQueued
    this.onSeatOffered = options.onSeatOffered
    this.onHostRefused = options.onHostRefused
    this.onChatRefused = options.onChatRefused
    this.onFrameRefused = options.onFrameRefused
    this.onQueueRefused = options.onQueueRefused
  }

  /** Detach handlers so a stale socket cannot call back after close/reconnect. */
  private detach(): void {
    const ws = this.ws
    if (!ws) return
    ws.onopen = null
    ws.onmessage = null
    ws.onclose = null
    ws.onerror = null
  }

  connect(): void {
    this.closedExplicitly = false
    this.setStatus('connecting')

    try {
      this.detach()
      const ws = new WebSocket(this.url)
      this.ws = ws

      this.ws.onopen = () => {
        if (this.closedExplicitly || this.ws !== ws) return
        this.setStatus('connected')
        this.reconnectAttempts = 0
        this.startHeartbeat()
        this.onOpen?.(this)
      }

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.type === 'state' && (data.room || data.raid)) {
            this.onState(data.room || data.raid)
          } else if (data.type === 'welcome' && typeof data.participantId === 'string') {
            this.onWelcome?.({
              participantId: data.participantId,
              hostId: typeof data.hostId === 'string' ? data.hostId : null,
              serverNowMs: typeof data.serverNowMs === 'number' ? data.serverNowMs : Date.now(),
            })
          } else if (data.type === 'timer_refused' && typeof data.code === 'string') {
            // Not fatal: the socket keeps its join and the room stays usable.
            this.onTimerRefused?.(data.code)
          } else if (data.type === 'error' && typeof data.code === 'string') {
            // A refusal is final: do not reconnect and retry the same join.
            this.closedExplicitly = true
            this.onRefused?.(data.code)
          } else if (data.type === 'chat' && data.message && this.onChat) {
            this.onChat(data.message)
          } else if (data.type === 'queued' && typeof data.position === 'number') {
            // Waiting for a seat is not a refusal: the socket stays open for the seat offer.
            this.onQueued?.({
              position: data.position,
              capacity: typeof data.capacity === 'number' ? data.capacity : 0,
              waiting: typeof data.waiting === 'number' ? data.waiting : data.position + 1,
              canAccept: data.canAccept === true,
            })
          } else if (data.type === 'seat_offered' && typeof data.expiresInMs === 'number') {
            this.onSeatOffered?.({
              expiresInMs: data.expiresInMs,
              capacity: typeof data.capacity === 'number' ? data.capacity : 0,
            })
          } else if (data.type === 'host_refused' && typeof data.code === 'string') {
            this.onHostRefused?.(data.code)
          } else if (data.type === 'chat_refused' && typeof data.code === 'string') {
            this.onChatRefused?.(data.code)
          } else if (data.type === 'queue_refused' && typeof data.code === 'string') {
            this.onQueueRefused?.(data.code)
          } else if (data.type === 'queue_left') {
            this.onQueueRefused?.('left')
          } else if (data.type === 'frame_refused' && typeof data.code === 'string') {
            this.onFrameRefused?.(data.code, typeof data.frame === 'string' ? data.frame : '')
          }
        } catch {
          // ignore
        }
      }

      this.ws.onclose = () => {
        this.stopHeartbeat()
        this.setStatus('disconnected')
        if (!this.closedExplicitly) {
          this.scheduleReconnect()
        }
      }

      this.ws.onerror = () => {
        this.setStatus('error')
      }
    } catch {
      this.setStatus('error')
      this.scheduleReconnect()
    }
  }

  /** Closes the socket and stops reconnection (leave room / unmount). */
  close(): void {
    this.closedExplicitly = true
    this.stopHeartbeat()
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    try {
      this.detach()
      this.ws?.close()
    } catch {
      // ignore double-close
    }
    this.ws = null
  }

  send(data: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data))
    }
  }

  disconnect(): void {
    this.closedExplicitly = true
    this.stopHeartbeat()
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.ws) {
      this.detach()
      this.ws.close()
      this.ws = null
    }
    this.setStatus('disconnected')
  }

  private setStatus(status: ConnectionStatus): void {
    this.onStatusChange?.(status)
  }

  private startHeartbeat(): void {
    this.stopHeartbeat()
    this.heartbeatTimer = setInterval(() => {
      this.send({ type: 'ping' })
    }, 25000)
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }

  /** After a give-up: start over with a fresh retry budget. No-op after an explicit close. */
  retry(): void {
    if (this.closedExplicitly) return
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.reconnectAttempts = 0
    this.connect()
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.setStatus('gave_up')
      return
    }

    this.reconnectAttempts++
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 15000)
    this.setStatus('reconnecting')
    this.onReconnecting?.(this.reconnectAttempts, this.maxReconnectAttempts, delay)
    this.reconnectTimer = setTimeout(() => {
      this.connect()
    }, delay)
  }
}

/** What the user sees when the server refuses a join. */
export function joinRefusalMessage(code: string): string {
  switch (code) {
    case 'register_required':
      return 'This device is not registered with the online server yet. Register it in Identity, then join again.'
    case 'audience_unconfigured':
    case 'identity_unavailable':
      return 'The online server is not set up for verified joins yet.'
    case 'already_joined':
      return 'You are already in this room on another connection.'
    case 'room_full':
      return 'This room is full.'
    case 'room_not_found':
      return 'That room has closed. Ask your study buddy for the current code.'
    case 'server_unreachable':
      return 'The study room server is unreachable right now. Try again in a moment.'
    default:
      return 'The server could not verify this join. Try again.'
  }
}

/** The catalog key for a join refusal, so the same codes read correctly in every locale. */
export function joinRefusalKey(code: string): string {
  switch (code) {
    case 'register_required':
      return 'rooms.refused.registerRequired'
    case 'audience_unconfigured':
    case 'identity_unavailable':
      return 'rooms.refused.serverSetup'
    case 'already_joined':
      return 'rooms.refused.alreadyJoined'
    case 'room_full':
      return 'rooms.refused.full'
    case 'room_not_found':
      return 'rooms.refused.notFound'
    case 'server_unreachable':
      return 'rooms.refused.serverUnreachable'
    default:
      return 'rooms.refused.generic'
  }
}
