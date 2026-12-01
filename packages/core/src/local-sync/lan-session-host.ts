/**
 * The host that ties discovery to the LAN listener (spec 26-local-sync DISC-009 rule 5,
 * LSYN-017, LSYN-019).
 *
 * One object owns the lifetime of a local session on the hosting device: it binds the listener,
 * publishes the port the OS granted in the SRV record, and takes the listener and the
 * advertisement down together. Splitting these across callers is how a fixed port or a stale SRV
 * record creeps in, so the ordering lives here and nowhere else.
 *
 * Order encoded here:
 * - Bind first, advertise second: the port is handed to discovery before advertising, so the SRV
 *   record can only carry a real port (DISC-009 rule 5).
 * - Stop in the reverse order: goodbye first, so peers drop the row within a second
 *   (DISC-004 rule 2), then close the listener and keep its port out of circulation
 *   (LSYN-017 rule 5).
 * - A session that never started cannot be stopped twice into a different state.
 */
import type { DiscoveryController } from '../discovery/controller'
import type { LanConnection, LanOutcome, LanPortBinder, LanSessionServer } from './lan-server'

export interface LanSessionHostOptions {
  server: LanSessionServer
  discovery: DiscoveryController
  binder: LanPortBinder
  /** The instance name this device advertises; the same one the listener serves under. */
  instanceName: string
}

export interface StartedSession {
  port: number
  instanceName: string
}

export class LanSessionHost {
  private started: StartedSession | null = null

  constructor(private readonly options: LanSessionHostOptions) {}

  get session(): StartedSession | null {
    return this.started
  }

  /** Binds port 0, then turns advertising on so the SRV record carries the granted port. */
  start(): StartedSession {
    if (this.started) return this.started
    const port = this.options.server.start(this.options.binder)
    this.options.discovery.setServicePort(port)
    this.options.discovery.setAdvertising(true)
    this.started = { port, instanceName: this.options.instanceName }
    return this.started
  }

  /** Goodbye, then close, then the port stays out of circulation (DISC-004, LSYN-017 rule 5). */
  stop(): void {
    if (!this.started) return
    this.options.discovery.setAdvertising(false)
    this.options.server.stop()
    this.started = null
  }

  /** Hands one accepted connection to the listener; refuses outright when no session is open. */
  async accept(connection: LanConnection): Promise<LanOutcome> {
    if (!this.started) {
      await connection.close()
      return 'refused_capacity'
    }
    return this.options.server.handleConnection(connection)
  }

  /** True while the listener is open, for the session UI (LSYN-019 rule 4). */
  get isServing(): boolean {
    return this.started !== null && this.options.server.isOpen
  }
}
