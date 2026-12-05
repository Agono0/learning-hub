import { describe, expect, it } from 'vitest'
import { LOG_FIELDS, LOG_KEEPS_OUT, type LogLine } from '../src/vault/logs'
import { exportCleanup, exportManifest, exportText } from '../src/vault/log-export'

const line = (over: Partial<LogLine> = {}): LogLine => ({
  itemId: 'item-1',
  action: 'vault.open',
  actorId: 'user-1',
  at: '2026-11-30T07:00:00Z',
  resultCode: 'ok',
  ...over,
})

describe('ENC-463 exporting the log for support', () => {
  it('rules 1 and 4: the screen lists what is in and what is out, with no hidden section', () => {
    const manifest = exportManifest()
    expect(manifest.included).toEqual(['app version', 'platform', 'device label', 'log lines'])
    expect(manifest.excluded).toEqual([...LOG_KEEPS_OUT])
    expect(manifest.excluded).toContain('title')
    expect(manifest.excluded).toContain('query')
    expect(manifest.hasAHiddenSection).toBe(false)
    expect(manifest.worksOffline).toBe(true)
  })

  it('rule 2: the text carries the version, platform, device label and the five fields, nothing else', () => {
    const result = exportText({
      version: '1.4.0',
      platform: 'ios',
      deviceLabel: 'iPhone 14',
      lines: [line(), line({ action: 'vault.reveal', resultCode: 'revealed' })],
    })
    expect(result.text.split('\n').slice(0, 3)).toEqual([
      'version: 1.4.0',
      'platform: ios',
      'device: iPhone 14',
    ])
    expect(result.text.split('\n')[3]).toBe(
      LOG_FIELDS.map((field) => `${field}=${line()[field]}`).join(' '),
    )
    expect(result.lineCount).toBe(2)
    expect(result.sizeBytes).toBe(result.text.length)
    expect(result.filteredLines).toBe(0)
  })

  it('rule 6: a line carrying a value, a note or a message is rebuilt without it', () => {
    const dirty = {
      ...line(),
      value: 'the secret value',
      note: 'a private note',
      message: 'a request body',
    } as LogLine
    const result = exportText({
      version: '1.4.0',
      platform: 'ios',
      deviceLabel: 'iPhone 14',
      lines: [dirty, line({ itemId: 'item-2' })],
    })
    expect(result.text).not.toContain('the secret value')
    expect(result.text).not.toContain('a private note')
    expect(result.text).not.toContain('a request body')
    expect(result.filteredLines).toBe(1)
    expect(result.lineCount).toBe(2)
  })

  it('rule 7: the file is temporary and deleted after the share sheet returns', () => {
    const cleanup = exportCleanup()
    expect(cleanup.writtenToATemporaryLocation).toBe(true)
    expect(cleanup.deletedAfterTheShareSheetReturns).toBe(true)
  })
})
