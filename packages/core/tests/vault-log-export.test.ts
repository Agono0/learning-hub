import { describe, expect, it } from 'vitest'
import { exportCleanup, exportManifest, exportText } from '../src/vault/log-export'

describe('ENC-463 exporting the log for support', () => {
  it('rules 1 and 4: the screen lists what is in and what is out, with no hidden section', () => {
    const manifest = exportManifest()
    expect(manifest.included).toEqual(['app version', 'platform', 'device label', 'log lines'])
    expect(manifest.excluded).toContain('item title')
    expect(manifest.excluded).toContain('key')
    expect(manifest.hasAHiddenSection).toBe(false)
    expect(manifest.worksOffline).toBe(true)
  })

  it('rule 2: the text carries the version, platform, device label and the lines, nothing else', () => {
    const result = exportText({
      version: '1.4.0',
      platform: 'ios',
      deviceLabel: 'iPhone 14',
      lines: ['event=app.start', 'event=unlock.outcome state=ok'],
    })
    expect(result.text.split('\n').slice(0, 3)).toEqual([
      'version: 1.4.0',
      'platform: ios',
      'device: iPhone 14',
    ])
    expect(result.lineCount).toBe(2)
    expect(result.sizeBytes).toBe(result.text.length)
  })

  it('rule 6: a line written before a filter fix is filtered on the way out', () => {
    const result = exportText({
      version: '1.4.0',
      platform: 'ios',
      deviceLabel: 'iPhone 14',
      lines: ['contact someone@example.test', 'token ' + 'Z'.repeat(40)],
    })
    expect(result.text).not.toContain('someone@example.test')
    expect(result.text).not.toContain('Z'.repeat(40))
    expect(result.redactedLines).toBe(2)
  })

  it('rule 7: the file is temporary and deleted after the share sheet returns', () => {
    const cleanup = exportCleanup()
    expect(cleanup.writtenToATemporaryLocation).toBe(true)
    expect(cleanup.deletedAfterTheShareSheetReturns).toBe(true)
  })
})
