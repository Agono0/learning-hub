/** The offline clip queue and the quick capture box (CLP-010, QCP-001). */
import { describe, expect, it } from 'vitest'
import {
  QUEUE_MAX_BYTES,
  QUEUE_MAX_ITEMS,
  blocksNewClip,
  deleteItem,
  duplicatesOnSend,
  enqueue,
  markState,
  nextToSend,
  restore,
  retryItem,
  type QueuedClip,
} from '../src/capture/queue'
import {
  OPEN_BUDGET_MS,
  afterLocalWrite,
  emptyBox,
  opensWithinBudget,
  quickAction,
  shortcutAccepted,
  showsSpinner,
} from '../src/capture/quick'

function clip(id: string, bytes = 10, state: QueuedClip['state'] = 'pending'): QueuedClip {
  return {
    id,
    url: `https://example.com/${id}`,
    mode: 'reader',
    bytes,
    queuedAt: 1,
    state,
    reason: null,
  }
}

describe('the queue holds what it says it holds (CLP-010)', () => {
  it('keeps fifty items and reports the oldest it had to drop', () => {
    let queue: readonly QueuedClip[] = []
    for (let i = 0; i < QUEUE_MAX_ITEMS; i += 1) queue = enqueue(queue, clip(`c${i}`)).queue
    const result = enqueue(queue, clip('new'))
    expect(result.accepted).toBe(true)
    expect(result.queue).toHaveLength(QUEUE_MAX_ITEMS)
    expect(result.reported?.id).toBe('c0')
  })

  it('drops the oldest until the byte cap holds', () => {
    const big = Math.ceil(QUEUE_MAX_BYTES / 2) + 1
    const first = enqueue([], clip('a', big))
    expect(first.reported).toBeNull()
    const second = enqueue(first.queue, clip('b', big))
    expect(second.reported?.id).toBe('a')
    const result = enqueue(second.queue, clip('c', big))
    expect(result.queue.map((item) => item.id)).toEqual(['c'])
    expect(result.reported?.id).toBe('b')
  })

  it('never refuses a new clip, whatever the queue holds', () => {
    expect(blocksNewClip()).toBe(false)
    expect(enqueue([clip('a', 1, 'sending')], clip('b', QUEUE_MAX_BYTES + 1)).accepted).toBe(true)
  })

  it('sends the oldest pending item and keeps a failure reason', () => {
    const queue = [clip('a', 1, 'sent'), clip('b', 1), clip('c', 1)]
    expect(nextToSend(queue)?.id).toBe('b')
    const failed = markState(queue, 'b', 'failed', 'server')
    expect(failed.find((item) => item.id === 'b')).toMatchObject({
      state: 'failed',
      reason: 'server',
    })
  })

  it('retries and deletes one item without touching the rest', () => {
    const queue = [clip('a', 1, 'failed'), clip('b', 1)]
    expect(retryItem(queue, 'a').find((item) => item.id === 'a')?.state).toBe('pending')
    expect(deleteItem(queue, 'a').map((item) => item.id)).toEqual(['b'])
  })

  it('recovers an item left mid-send by a crash', () => {
    const restored = restore([clip('a', 1, 'sending'), clip('b', 1)])
    expect(restored.recovered).toBe(1)
    expect(restored.queue[0]).toMatchObject({ state: 'pending', reason: 'offline' })
  })

  it('sends an item that already saved down the duplicate path', () => {
    const queue = [clip('a'), clip('b')]
    const duplicates = duplicatesOnSend(queue, ['https://example.com/a'])
    expect(duplicates.map((item) => item.id)).toEqual(['a'])
  })
})

describe('the quick box decides before it saves (QCP-001)', () => {
  it('opens inside its budget on desktop and phone', () => {
    expect(opensWithinBudget('desktop', OPEN_BUDGET_MS.desktop)).toBe(true)
    expect(opensWithinBudget('desktop', OPEN_BUDGET_MS.desktop + 1)).toBe(false)
    expect(opensWithinBudget('phone', OPEN_BUDGET_MS.phone + 1)).toBe(false)
  })

  it('saves locally first, and saves nothing from an empty box', () => {
    expect(quickAction(emptyBox, 'save')).toBeNull()
    expect(quickAction({ ...emptyBox, text: '  ' }, 'save')).toBeNull()
    expect(quickAction({ ...emptyBox, text: 'a thought' }, 'save')).toEqual({
      kind: 'save-local-first',
      text: 'a thought',
    })
  })

  it('keeps the text as a draft on escape', () => {
    expect(quickAction(emptyBox, 'escape')).toBeNull()
    expect(quickAction({ ...emptyBox, text: 'half' }, 'escape')).toEqual({
      kind: 'close-and-keep-draft',
      draft: 'half',
    })
  })

  it('leaves the text in place when the local write fails', () => {
    const failed = afterLocalWrite({ ...emptyBox, text: 'x' }, false, 'storage-full')
    expect(failed.state).toBe('failed')
    expect(failed.reason).toBe('storage-full')
    expect(failed.text).toBe('x')
    expect(quickAction(failed, 'save')).toEqual({ kind: 'refuse', reason: 'storage-full' })
    expect(afterLocalWrite({ ...emptyBox, text: 'x' }, true).state).toBe('saved')
  })

  it('never shows a spinner before the text is safe, and reports a shortcut clash', () => {
    expect(showsSpinner('saving')).toBe(true)
    expect(showsSpinner('editing')).toBe(false)
    expect(showsSpinner('saved')).toBe(false)
    expect(shortcutAccepted(['mod+k'], 'MOD+K')).toEqual({
      accepted: false,
      conflict: 'mod+k',
    })
    expect(shortcutAccepted(['mod+k'], 'mod+j')).toEqual({ accepted: true, conflict: null })
  })
})
