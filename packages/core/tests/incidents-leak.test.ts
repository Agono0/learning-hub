import { describe, expect, it } from 'vitest'
import {
  PLATFORM_KEY_RESPONSE,
  classifyLeak,
  classificationReviewedEachRelease,
  noticeLine,
} from '../src/privacy/incidents'

describe('leak classification', () => {
  it('makes a database credential a confirmed incident with notice', () => {
    const leak = classifyLeak({ kind: 'databaseCredential', previewsWereOn: false })
    expect(leak.incident).toBe(true)
    expect(leak.personNotice).toBe(true)
    expect(leak.exposesVaultPlaintext).toBe(false)
    expect(leak.response).toEqual(PLATFORM_KEY_RESPONSE)
  })

  it('gives a push credential no notice unless previews were on', () => {
    expect(classifyLeak({ kind: 'pushCredential', previewsWereOn: false }).personNotice).toBe(false)
    expect(classifyLeak({ kind: 'pushCredential', previewsWereOn: true }).personNotice).toBe(true)
  })

  it('treats a webhook key as a workspace event', () => {
    const leak = classifyLeak({ kind: 'webhookSigning', previewsWereOn: false })
    expect(leak.handledAsAWorkspaceEvent).toBe(true)
    expect(leak.incident).toBe(false)
    expect(leak.response).toEqual([])
  })

  it('never exposes vault plaintext for any kind', () => {
    for (const kind of [
      'tlsCertificate',
      'databaseCredential',
      'objectStoreCredential',
      'sessionSigning',
      'pushCredential',
      'webhookSigning',
    ]) {
      expect(classifyLeak({ kind, previewsWereOn: false }).exposesVaultPlaintext).toBe(false)
    }
  })
})

describe('notice line', () => {
  it('says no vault plaintext was exposed and asks nobody to change a thing', () => {
    const line = noticeLine()
    expect(line.saysNoVaultPlaintextWasExposed).toBe(true)
    expect(line.tellsPeopleToChangeSomething).toBe(false)
    expect(line.lineKey).toBe('privacy.incident.noVaultPlaintext')
  })

  it('keeps the table under review each release', () => {
    expect(classificationReviewedEachRelease()).toBe(true)
  })
})
