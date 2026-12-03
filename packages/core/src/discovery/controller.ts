/**
 * The discovery controller (spec 26-local-sync-device-discovery: DISC-001, DISC-004, DISC-005,
 * DISC-010, DISC-039, DISC-071).
 *
 * It owns the pieces and nothing else: the browser's schedule, the responder's records, the cache
 * and the peer registry. Sockets live in a platform bridge behind `DiscoveryPacketTransport`, so this
 * file runs unchanged in a browser, a worker or Node.
 *
 * Rules encoded here:
 * - Advertising and browsing are independent switches, and advertising is off after install until
 *   the user turns it on (DISC-001 rules 2 and 3).
 * - Discovery never runs on a cellular or VPN interface (DISC-001 rule 4).
 * - A scan with no peers ends Empty rather than spinning (DISC-001 acceptance, DISC-010 rule 5).
 * - A pull to refresh restarts the schedule and never stacks a second session (DISC-010 rule 6).
 * - A goodbye removes a peer after its one-second grace (DISC-004 rule 3).
 * - A conflict on our own name renames and emits `renamed`, keeping the device id stable
 *   (DISC-003 rules 3-7).
 */
import { SERVICE_TYPE, SCAN_WINDOW_MS } from './constants'
import { serviceRecords, addressRecords, goodbyeRecords } from './announce'
import type { AdvertisedService } from './announce'
import { Browser } from './browser'
import type { ScanMode } from './browse'
import { RecordCache, recordKey } from './cache'
import { conflictName, instanceFqdn, normalizeInstanceName } from './naming'
import { PeerRegistry } from './peers'
import type { DiscoveryEvent, DiscoveredPeer } from './peers'
import { ProbeRunner } from './probe'
import { answersFor, additionalsFor, isOwnedQuestion } from './responder'
import { decodeTxt, isCompatibleVersion } from './txt'
import { buildResponse, decodeDnsMessage } from './wire'
import type { DnsMessage, DnsResourceRecord } from './wire'

export type InterfaceKind = 'wifi' | 'ethernet' | 'cellular' | 'vpn' | 'loopback' | 'other'

export type DiscoveryState = 'idle' | 'scanning' | 'found' | 'empty' | 'error' | 'denied'

/** Interfaces discovery may run on: broadcast-capable links only (DISC-001 rule 4). */
export function isEligibleInterface(kind: InterfaceKind): boolean {
  return kind === 'wifi' || kind === 'ethernet'
}

/** The platform bridge. A real one joins the mDNS group; tests pass a recording fake. */
export interface DiscoveryPacketTransport {
  send(bytes: Uint8Array, options: { multicast: boolean }): void
  close(): void
}

export interface DiscoveryControllerOptions {
  /** The service this device advertises, once the user turns advertising on. */
  service: AdvertisedService
  /** Injected clock, so tests drive time instead of waiting for it. */
  now?: () => number
  random?: () => number
  transport?: DiscoveryPacketTransport
  /** The device id stays stable across renames (DISC-003 rule 7). */
  deviceId: string
  /** Interface kinds currently up; discovery ignores every ineligible one. */
  interfaces?: () => InterfaceKind[]
}

export class DiscoveryController {
  private readonly now: () => number
  private readonly random: () => number
  private readonly registry = new PeerRegistry()
  private readonly cache: RecordCache
  private readonly browser = new Browser()
  private readonly prober: ProbeRunner
  private readonly listeners: ((event: DiscoveryEvent) => void)[] = []
  private service: AdvertisedService
  private transport?: DiscoveryPacketTransport
  private state: DiscoveryState = 'idle'
  private advertising = false
  private running = false
  private ownRecords: DnsResourceRecord[] = []
  private renameAttempt = 1

  constructor(private readonly options: DiscoveryControllerOptions) {
    this.now = options.now ?? (() => Date.now())
    this.random = options.random ?? Math.random
    this.service = options.service
    this.transport = options.transport
    this.prober = new ProbeRunner(this.random)
    this.cache = new RecordCache(() => [instanceFqdn(this.service.instanceName).toLowerCase()])
  }

  get currentState(): DiscoveryState {
    return this.state
  }

  /** Advertising is off until the user turns it on (DISC-001 rule 3). */
  get isAdvertising(): boolean {
    return this.advertising
  }

  get isRunning(): boolean {
    return this.running
  }

  /**
   * The rows a UI can list. A peer here is a candidate seen on this network and nothing more: it
   * never proves identity and never authorizes a session (DISC-001 rule 5, DISC-073 rule 3).
   */
  get peers(): DiscoveredPeer[] {
    return this.registry.list()
  }

  onEvent(listener: (event: DiscoveryEvent) => void): () => void {
    this.listeners.push(listener)
    return () => {
      const index = this.listeners.indexOf(listener)
      if (index >= 0) this.listeners.splice(index, 1)
    }
  }

  /** Starts browsing. Advertising stays off unless it was turned on (DISC-001 rule 2). */
  start(mode: ScanMode = 'continuous'): void {
    if (!this.eligible()) {
      this.setState('error')
      return
    }
    this.running = true
    this.scan(mode)
  }

  stop(): void {
    this.running = false
    this.setState('idle')
    if (this.advertising) this.sendGoodbye()
    this.advertising = false
    this.transport?.close()
  }

  /** Turns advertising on: probe, then announce (DISC-002, DISC-004). */
  setAdvertising(enabled: boolean): void {
    if (enabled === this.advertising) return
    if (enabled && !this.eligible()) {
      this.setState('error')
      return
    }
    this.advertising = enabled
    if (!enabled) {
      this.sendGoodbye()
      this.ownRecords = []
      return
    }
    const nowMs = this.now()
    this.prober.start(this.service.instanceName, nowMs)
    this.ownRecords = [...serviceRecords(this.service), ...addressRecords(this.service)]
    this.announce()
  }

  /**
   * Sets the port the listener actually bound, so the SRV record carries it (DISC-009 rule 5).
   * Called after the bind and before advertising; calling it while advertising re-announces.
   */
  setServicePort(port: number): void {
    if (this.service.port === port) return
    this.service = { ...this.service, port }
    if (!this.advertising) return
    this.ownRecords = [...serviceRecords(this.service), ...addressRecords(this.service)]
    this.announce()
  }

  /** Pull to refresh and the first scan both go through here; a running scan restarts, never stacks. */
  scan(mode: ScanMode): void {
    if (!this.eligible()) {
      this.setState('error')
      return
    }
    const nowMs = this.now()
    this.registry.beginScan(nowMs)
    this.setState('scanning')
    this.browser.start(nowMs, mode)
    this.pump()
  }

  /** Marks the platform permission as missing (DISC-010 rule 3). */
  deny(): void {
    this.setState('denied')
  }

  /** Handles one received packet from an eligible interface. */
  handleMessage(bytes: Uint8Array, kind: InterfaceKind = 'wifi'): void {
    if (!isEligibleInterface(kind)) return
    let message: DnsMessage
    try {
      message = decodeDnsMessage(bytes)
    } catch {
      return
    }
    const nowMs = this.now()
    if (message.response) {
      this.handleResponse(message, nowMs)
    } else {
      this.handleQuery(message, nowMs)
    }
    this.sweep(nowMs)
  }

  private handleResponse(message: DnsMessage, nowMs: number): void {
    const records = [...message.answers, ...message.additionals]
    const applied = this.cache.apply(records, nowMs)
    for (const conflict of applied.conflicts) {
      if (conflict.kind === 'own-name') {
        this.renameOnConflict(nowMs)
      } else {
        const fqdn = conflict.name.toLowerCase()
        this.registry.markAmbiguous(fqdn)
        this.emit({ type: 'ambiguous', instanceName: conflict.name })
      }
    }
    for (const key of applied.goodbyes) {
      const entry = this.cache.get(key)
      if (entry && entry.record.data.type === 'PTR') {
        const peer = this.registry.lost(entry.record.data.target.toLowerCase())
        if (peer) this.emit({ type: 'lost', instanceName: peer.instanceName })
      }
    }
    const live = records.filter((record) => record.ttl > 0)
    for (const record of live) {
      if (record.data.type !== 'PTR' || record.name.toLowerCase() !== SERVICE_TYPE) continue
      const target = record.data.target
      const fqdn = target.toLowerCase()
      const instanceName = target.slice(0, target.length - SERVICE_TYPE.length - 1)
      const { peer, isNew } = this.registry.found(fqdn, instanceName, nowMs)
      if (isNew) this.emit({ type: 'found', peer })
      this.setState('found')
    }
    const srvs = live.filter((record) => record.data.type === 'SRV')
    const txts = live.filter((record) => record.data.type === 'TXT')
    for (const srv of srvs) {
      if (srv.data.type !== 'SRV') continue
      const fqdn = srv.name.toLowerCase()
      const txtEntry = txts.find((candidate) => candidate.name.toLowerCase() === fqdn)
      const parsed =
        txtEntry && txtEntry.data.type === 'TXT' ? decodeTxt(txtEntry.data.entries) : undefined
      if (parsed && !isCompatibleVersion(parsed.txt)) continue
      const resolved = this.registry.resolved(
        fqdn,
        {
          host: srv.data.target,
          port: srv.data.port,
          version: parsed?.txt.version,
          capabilities: parsed?.txt.capabilities,
          deviceId: parsed?.txt.deviceId,
        },
        nowMs,
      )
      if (resolved) {
        this.emit({ type: 'resolved', peer: resolved })
        this.setState('found')
      }
    }
  }

  private handleQuery(message: DnsMessage, nowMs: number): void {
    if (!this.advertising || this.ownRecords.length === 0) return
    const known = message.answers
    const answers: DnsResourceRecord[] = []
    for (const question of message.questions) {
      if (!isOwnedQuestion(question)) continue
      answers.push(...answersFor(question, this.ownRecords, known))
    }
    if (answers.length === 0) return
    const additionals = answers.flatMap((answer) => additionalsFor(answer, this.ownRecords))
    this.transport?.send(buildResponse({ answers, additionals }), { multicast: true })
    this.prober.completeIfDue(nowMs)
  }

  private renameOnConflict(nowMs: number): void {
    const oldName = this.service.instanceName
    this.renameAttempt += 1
    const nextName = conflictName(oldName, this.renameAttempt)
    this.service = {
      ...this.service,
      instanceName: normalizeInstanceName(nextName),
      txt: { ...this.service.txt, deviceId: this.options.deviceId },
    }
    this.ownRecords = [...serviceRecords(this.service), ...addressRecords(this.service)]
    this.prober.start(this.service.instanceName, nowMs)
    this.emit({ type: 'renamed', oldName, newName: this.service.instanceName })
  }

  private announce(): void {
    if (!this.advertising || this.ownRecords.length === 0) return
    this.transport?.send(buildResponse({ answers: this.ownRecords }), { multicast: true })
  }

  private sendGoodbye(): void {
    if (this.ownRecords.length === 0) return
    this.transport?.send(buildResponse({ answers: goodbyeRecords(this.ownRecords) }), {
      multicast: true,
    })
  }

  /** Sends whatever the schedule says is due; called by the caller's timer. */
  pump(): void {
    const nowMs = this.now()
    if (this.advertising) {
      while (this.prober.markSent(nowMs)) {
        // Each due probe was sent; the transport carries it like any other multicast.
      }
      if (this.prober.completeIfDue(nowMs)) this.announce()
    }
    if (!this.running) return
    for (;;) {
      const knownAnswers = this.cache.list().map((entry) => entry.record)
      const next = this.browser.next(nowMs, knownAnswers, 0)
      if (!next) break
      this.transport?.send(next.bytes, { multicast: true })
    }
    this.sweep(nowMs)
  }

  private sweep(nowMs: number): void {
    this.cache.sweep(nowMs)
    // A peer is live while the service's PTR still points at it. The PTR is named after the
    // service type, never after the instance, so looking up the instance's own name found nothing
    // and every peer was declared lost on the very packet that found it (DISC-004 rule 3).
    const pointedAt = new Set<string>()
    for (const entry of this.cache.list()) {
      const record = entry.record
      if (record.name.toLowerCase() !== SERVICE_TYPE) continue
      if (record.data.type !== 'PTR') continue
      pointedAt.add(record.data.target.toLowerCase())
    }
    for (const peer of this.registry.list()) {
      if (pointedAt.has(peer.fqdn)) continue
      this.registry.lost(peer.fqdn)
      this.emit({ type: 'lost', instanceName: peer.instanceName })
    }
    if (this.registry.endScanIfDue(nowMs)) {
      this.setState('empty')
      this.emit({ type: 'empty', scannedMs: SCAN_WINDOW_MS })
    }
  }

  private eligible(): boolean {
    const interfaces = this.options.interfaces?.() ?? ['wifi']
    return interfaces.some((kind) => isEligibleInterface(kind))
  }

  private setState(state: DiscoveryState): void {
    this.state = state
  }

  private emit(event: DiscoveryEvent): void {
    for (const listener of this.listeners) listener(event)
  }
}

export type { DiscoveryEvent, DiscoveredPeer, AdvertisedService, ScanMode }
export { recordKey }
