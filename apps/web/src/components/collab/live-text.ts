/**
 * The live text of a page, as the editor sees it: a `CollabSession` plus the rules that turn a
 * field's new value into ops and a merged document into "this row changed" calls. No React and no
 * fetch here, so the same class runs in a test with a fake transport.
 *
 * Only text blocks go through this. Block structure (split, merge, move, delete, indent) and every
 * other block type stay on the saved-page path.
 */
import {
  CollabSession,
  diffText,
  type SessionTransport,
  type SyncReport,
} from '@learning-hub/core/collab-merge'

export interface RemoteText {
  blockId: string
  text: string
}

export class LiveText {
  readonly session: CollabSession
  /** What each row was last told its text is, so an unchanged row is not told again. */
  private readonly shown = new Map<string, string>()

  constructor(replica: string, transport: SessionTransport) {
    this.session = new CollabSession(replica, transport)
  }

  /** The row's field now holds `value`. Queues the ops that make the document say the same. */
  localEdit(blockId: string, value: string): void {
    const { doc } = this.session
    if (!doc.blockIds().includes(blockId)) {
      this.session.queue(doc.insertBlock(doc.blockIds().length, blockId))
    }
    const change = diffText(doc.textOf(blockId), value)
    this.shown.set(blockId, value)
    if (!change) return
    if (change.remove > 0) this.session.queue(doc.deleteText(blockId, change.index, change.remove))
    if (change.insert.length > 0) {
      this.session.queue(doc.insertText(blockId, change.index, change.insert))
    }
  }

  /** The text a row should hold now, for rows whose merged text differs from what they were shown. */
  changed(): RemoteText[] {
    const { doc } = this.session
    const out: RemoteText[] = []
    for (const blockId of doc.blockIds()) {
      const text = doc.textOf(blockId)
      if (this.shown.get(blockId) !== text) {
        this.shown.set(blockId, text)
        out.push({ blockId, text })
      }
    }
    return out
  }

  /** Send what is queued, read what others sent, and report the rows that changed. */
  async sync(): Promise<{ report: SyncReport; changed: RemoteText[] }> {
    const report = await this.session.sync()
    return { report, changed: this.changed() }
  }

  get queued(): number {
    return this.session.queued
  }
}
