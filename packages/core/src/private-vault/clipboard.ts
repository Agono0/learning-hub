/**
 * Clipboard handling for vault secrets (ENC-094). Pure rules with injected effects so the
 * timing and the hash check run in node tests.
 *
 * 1. A copy arms one clear timer for 30 seconds. A second copy re-arms it.
 * 2. When the timer fires the clipboard is read and cleared only if its hash still matches
 *    the copied value. If it cannot be read, nothing is cleared (we cannot tell whose it is).
 * 3. The sensitive marker is set where the platform has one. The web Clipboard API has none,
 *    so the screen shows the one line note instead.
 * 4. The clear writes an access log row with the item id and never the value.
 *
 * The hash is kept in memory only and is dropped once the timer has run.
 */
import { sha256Hex } from '../crypto-sync'
import type { AccessRow } from './access-log'

export const CLIPBOARD_CLEAR_MS = 30_000
/** Rows land in the local vault log (ENC-038); this is where it lives on the device. */
export const ACCESS_LOG_KEY = 'lh.private-vault.access-log.v1'

export type ClearOutcome = 'cleared' | 'changed' | 'unreadable' | 'failed'

export interface ClipboardEnv {
  write(text: string): Promise<void>
  read(): Promise<string | null>
  /** Platform sensitive marker support. False on the web. */
  sensitiveMarker: boolean
  setTimer(fn: () => void, ms: number): unknown
  clearTimer(handle: unknown): void
  now(): number
  log(row: AccessRow): void
}

export type CopyResult =
  { ok: true; marked: boolean; showNote: boolean } | { ok: false; error: 'write_failed' }

export class SecretClipboard {
  private timer: unknown = null
  private hash: string | null = null
  private itemId = ''

  constructor(
    private env: ClipboardEnv,
    private clearMs = CLIPBOARD_CLEAR_MS,
  ) {}

  /** True while a clear is waiting. */
  get armed(): boolean {
    return this.timer !== null
  }

  async copy(itemId: string, value: string, field = 'body'): Promise<CopyResult> {
    try {
      await this.env.write(value)
    } catch {
      return { ok: false, error: 'write_failed' }
    }
    if (this.timer !== null) this.env.clearTimer(this.timer)
    this.hash = sha256Hex(value)
    this.itemId = itemId
    this.env.log({ action: 'copy', itemId, field, at: this.env.now() })
    this.timer = this.env.setTimer(() => void this.fire(), this.clearMs)
    return { ok: true, marked: this.env.sensitiveMarker, showNote: !this.env.sensitiveMarker }
  }

  /** Runs the clear now. The timer calls it; a lock can call it early. */
  async fire(): Promise<ClearOutcome> {
    const hash = this.hash
    const itemId = this.itemId
    this.timer = null
    this.hash = null
    this.itemId = ''
    if (hash === null) return 'changed'
    let current: string | null
    try {
      current = await this.env.read()
    } catch {
      return 'unreadable'
    }
    if (current === null) return 'unreadable'
    if (sha256Hex(current) !== hash) return 'changed'
    try {
      await this.env.write('')
    } catch {
      return 'failed'
    }
    this.env.log({ action: 'clipboard_clear', itemId, field: 'body', at: this.env.now() })
    return 'cleared'
  }

  /** Drops the pending clear without touching the clipboard. */
  cancel() {
    if (this.timer !== null) this.env.clearTimer(this.timer)
    this.timer = null
    this.hash = null
    this.itemId = ''
  }
}
