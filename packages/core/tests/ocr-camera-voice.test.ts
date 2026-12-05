import { describe, expect, it } from 'vitest'
import {
  AUDIO_SHARE_MAX_BYTES,
  AUDIO_SHARE_TYPES,
  CAMERA_BLUR_THRESHOLD,
  CAMERA_DARK_THRESHOLD,
  HANDWRITING_CER_THRESHOLD,
  OCR_PHOTO_CER_LIMIT,
  RETENTION_CHOICES,
  SCAN_CANDIDATES_MAX,
  TRANSCRIPTION_STEP_MINUTES,
  VOICE_NOTE_CAP_MS,
  VOICE_PLAYBACK_RATES,
  VOICE_REWIND_MS,
  WATCH_WAIT_MS,
  acceptCandidate,
  acceptSharedAudio,
  audioSourceApp,
  audioUsage,
  capPolicy,
  characterErrorRate,
  clozeFromScan,
  compareFixture,
  confidenceSummary,
  correctedText,
  deleteAudio,
  editDistance,
  failedScan,
  fixtureSetVersion,
  framingGuide,
  gated,
  handwritingDecision,
  handwritingOff,
  keepOriginal,
  monthlySummary,
  noteMoveTargets,
  noteStopsAtCap,
  noteTranscript,
  onBackground,
  permissionDenied,
  permissionPrompt,
  promoteHandwriting,
  providerRequired,
  providerStatement,
  raiseCap,
  readingOrder,
  rejectCandidate,
  reorderPages,
  retakeHint,
  retentionDue,
  scanCandidates,
  scanPlan,
  sharedAudioTranscription,
  suggestionIndexed,
  transcriptsKeptOnOff,
  trashCountsTowardStorage,
  voiceNoteFacts,
  voiceStorage,
  watchPath,
  type CapturedPage,
  type OcrBlock,
  type VoiceNote,
} from '../src/capture'

const T0 = 1_700_000_000_000
const DAY = 24 * 60 * 60 * 1000

const block = (id: string, column: number, confidence = 0.9): OcrBlock => ({
  id,
  text: id,
  confidence,
  column,
})

const page = (id: string, darkness = 0.1, blur = 0.1): CapturedPage => ({
  id,
  imageRef: `${id}.png`,
  darkness,
  blur,
})

describe('photo to text', () => {
  it('runs on device and uploads nothing by default', () => {
    expect(scanPlan({ onDeviceAvailable: true, uploadOptIn: false, language: 'ar' })).toEqual({
      engine: 'device',
      uploads: false,
      notice: null,
    })
  })

  it('uses the server only behind the opt in, and says the image leaves', () => {
    const plan = scanPlan({ onDeviceAvailable: false, uploadOptIn: true, language: 'en' })
    expect(plan.engine).toBe('server')
    expect(plan.uploads).toBe(true)
    expect(plan.notice).toBe('capture.ocr.uploadsImage')
    expect(scanPlan({ onDeviceAvailable: false, uploadOptIn: false, language: 'en' }).engine).toBe(
      'none',
    )
  })

  it('keeps the full resolution image and links the text to it', () => {
    expect(keepOriginal('img-1', 'hello')).toEqual({
      image: { ref: 'img-1', fullResolution: true },
      text: { body: 'hello', linkedTo: 'img-1' },
    })
  })

  it('marks a correction as human and keeps the machine version', () => {
    expect(correctedText('helo', 'hello')).toEqual({
      text: 'hello',
      humanCorrected: true,
      machineKept: 'helo',
    })
  })

  it('reads in column order when confident and line order with a warning otherwise', () => {
    const blocks = [block('b', 2), block('a', 1)]
    const ordered = readingOrder(blocks, true)
    expect(ordered.blocks.map((b) => b.id)).toEqual(['a', 'b'])
    expect(ordered.order).toBe('column')
    const lines = readingOrder(blocks, false)
    expect(lines.order).toBe('line')
    expect(lines.warning).toBe('capture.ocr.lineOrder')
  })

  it('summarises confidence per block, never per word', () => {
    const summary = confidenceSummary([block('a', 1, 0.8), block('b', 1, 1)])
    expect(summary.perBlock).toHaveLength(2)
    expect(summary.average).toBe(0.9)
    expect(summary.perWordPercentage).toBe(false)
  })

  it('keeps the image on failure and offers a retry in another language', () => {
    expect(failedScan('img-1', 'ar')).toMatchObject({
      keepsImage: true,
      retryWithLanguage: true,
      language: 'ar',
    })
  })
})

describe('ocr fixtures', () => {
  it('computes a character error rate', () => {
    expect(editDistance('abc', 'abc')).toBe(0)
    expect(editDistance('abc', 'abd')).toBe(1)
    expect(characterErrorRate('abcd', 'abce')).toBe(0.25)
    expect(characterErrorRate('', '')).toBe(0)
  })

  it('passes a printed scan only when it is exact', () => {
    expect(compareFixture('printed', 'hello', 'hello').pass).toBe(true)
    expect(compareFixture('printed', 'hello', 'hellp').pass).toBe(false)
    expect(compareFixture('printed', 'hello', 'hellp').firstError).toMatchObject({ index: 4 })
  })

  it('gates a photo at the stated rate and reports handwriting without gating it', () => {
    const photo = compareFixture('photo', 'a'.repeat(100), 'a'.repeat(98) + 'bb')
    expect(photo.cer).toBeCloseTo(0.02, 5)
    expect(photo.pass).toBe(true)
    expect(compareFixture('photo', 'a'.repeat(100), 'a'.repeat(90) + 'b'.repeat(10)).pass).toBe(
      false,
    )
    expect(gated('handwriting')).toBe(false)
    expect(compareFixture('handwriting', 'abc', 'xyz')).toMatchObject({ pass: true, gated: false })
    expect(OCR_PHOTO_CER_LIMIT).toBe(0.05)
  })

  it('versions a fixture set so a change is a diff', () => {
    const one = fixtureSetVersion([{ name: 'b', expected: 'x' }])
    const two = fixtureSetVersion([{ name: 'b', expected: 'y' }])
    expect(one.version).not.toBe(two.version)
    expect(one.names).toEqual(['b'])
  })
})

describe('handwriting', () => {
  it('keeps the image below the threshold and suggests the text collapsed', () => {
    const below = handwritingDecision(
      { cer: HANDWRITING_CER_THRESHOLD, text: 't', imageRef: 'i' },
      true,
    )
    expect(below.keepsImage).toBe(false)
    expect(below.panel).toBe('collapsed')
    const above = handwritingDecision({ cer: 0.9, text: 't', imageRef: 'i' }, true)
    expect(above.keepsImage).toBe(true)
    expect(above.suggestsText).toBe(true)
  })

  it('offers nothing when the path is off', () => {
    expect(handwritingDecision({ cer: 0.1, text: 't', imageRef: 'i' }, false)).toEqual({
      keepsImage: true,
      suggestsText: false,
      panel: 'none',
      promote: false,
      text: null,
    })
    expect(handwritingOff('off')).toBe(true)
    expect(handwritingOff('suggest')).toBe(false)
  })

  it('indexes only a promoted text', () => {
    const promoted = promoteHandwriting('hello', { x: 0, y: 0, width: 10, height: 10 })
    expect(promoted.humanApproved).toBe(true)
    expect(promoted.indexed).toBe(true)
    expect(suggestionIndexed(false)).toBe(false)
  })
})

describe('camera and multi page scan', () => {
  it('states where the photo goes in the permission prompt', () => {
    expect(permissionPrompt(false)).toEqual({
      template: 'capture.camera.permissionLocal',
      uploads: false,
    })
    expect(permissionPrompt(true).uploads).toBe(true)
  })

  it('keeps the file import path when permission is denied', () => {
    expect(permissionDenied()).toEqual({ settingsLink: true, importFromFile: true, blocked: false })
  })

  it('suggests an adjustable crop from the edges', () => {
    const crop = framingGuide({ x: 1, y: 2, width: 3, height: 4 })
    expect(crop.adjustable).toBe(true)
    expect(crop.suggested).toBe(true)
    expect(framingGuide(null).suggested).toBe(false)
  })

  it('keeps page order and reorders on request', () => {
    const pages = [page('a'), page('b'), page('c')]
    expect(reorderPages(pages, 0, 2).map((p) => p.id)).toEqual(['b', 'c', 'a'])
    expect(reorderPages(pages, 5, 0).map((p) => p.id)).toEqual(['a', 'b', 'c'])
  })

  it('asks for a retake with the reason', () => {
    expect(retakeHint(page('a', CAMERA_DARK_THRESHOLD, 0))).toEqual({
      retake: true,
      reason: 'dark',
    })
    expect(retakeHint(page('a', 0, CAMERA_BLUR_THRESHOLD))).toEqual({
      retake: true,
      reason: 'blurred',
    })
    expect(retakeHint(page('a')).retake).toBe(false)
  })

  it('keeps the pages when the app backgrounds', () => {
    const pages = [page('a'), page('b')]
    expect(onBackground(pages)).toEqual({ closesCamera: true, pages, lost: 0 })
  })
})

describe('scan to card', () => {
  const text =
    'The mitochondrion is defined as the organelle that produces most of the cell energy. ' +
    'A second sentence that is long enough to be a candidate for a card here. ' +
    'A third sentence that is also long enough to pass the length filter in the extractor.'

  it('takes its candidates from the shared extractor, capped at ten', () => {
    const candidates = scanCandidates(text, 'page-1')
    expect(candidates.length).toBeGreaterThan(0)
    expect(candidates.length).toBeLessThanOrEqual(SCAN_CANDIDATES_MAX)
    expect(candidates[0].pageId).toBe('page-1')
  })

  it('keeps the image region on an accepted candidate', () => {
    const candidate = { id: 'c1', sentence: 'a sentence', pageId: 'page-1' }
    const accepted = acceptCandidate(candidate, { x: 0, y: 0, width: 5, height: 5 })
    expect(accepted.source).toBe('scan')
    expect(accepted.pageId).toBe('page-1')
    expect(accepted.region.width).toBe(5)
  })

  it('keeps the whole sentence in a cloze', () => {
    const candidate = { id: 'c1', sentence: 'The cell energy comes from it.', pageId: 'p' }
    const cloze = clozeFromScan(candidate, 'cell energy')
    expect(cloze.front).toContain('[...]')
    expect(cloze.sentence).toBe(candidate.sentence)
    expect(cloze.back).toBe('cell energy')
  })

  it('rejects a candidate for this page only', () => {
    const candidates = [
      { id: 'c1', sentence: 'a', pageId: 'p1' },
      { id: 'c2', sentence: 'b', pageId: 'p1' },
    ]
    const result = rejectCandidate(candidates, 'c1')
    expect(result.remaining.map((c) => c.id)).toEqual(['c2'])
    expect(result.pageOnly).toBe(true)
  })
})

describe('voice note', () => {
  const note: VoiceNote = { id: 'v1', durationMs: 65_000, byteSize: 900_000, transcript: null }

  it('shows duration, a waveform and the playback range', () => {
    const facts = voiceNoteFacts(note)
    expect(facts.durationMs).toBe(65_000)
    expect(facts.waveform).toBe(true)
    expect(facts.rates).toBe(VOICE_PLAYBACK_RATES)
    expect(facts.rewindMs).toBe(VOICE_REWIND_MS)
  })

  it('marks a transcript as machine made only when it exists', () => {
    expect(noteTranscript(note)).toEqual({ transcript: null, machineMade: false })
    expect(noteTranscript({ ...note, transcript: 'hello' })).toEqual({
      transcript: 'hello',
      machineMade: true,
    })
  })

  it('moves like any item and stops at the cap keeping the audio', () => {
    expect(noteMoveTargets().targets).toEqual(['page', 'deck', 'trash'])
    expect(noteStopsAtCap(VOICE_NOTE_CAP_MS - 1).stop).toBe(false)
    expect(noteStopsAtCap(VOICE_NOTE_CAP_MS)).toEqual({
      stop: true,
      keepsAudio: true,
      capMs: VOICE_NOTE_CAP_MS,
    })
  })

  it('stores compressed and encrypted with the attachments', () => {
    expect(voiceStorage()).toEqual({ format: 'opus', encrypted: true, withAttachments: true })
  })
})

describe('transcription policy', () => {
  it('is off at a zero cap and never required elsewhere', () => {
    expect(capPolicy({ capMinutes: 0, usedMinutes: 0 })).toEqual({
      enabled: false,
      notice: false,
      stop: true,
      keepsAudio: true,
    })
    expect(providerRequired()).toBe(false)
  })

  it('notices at eighty percent and stops at a hundred, keeping the audio', () => {
    const notice = capPolicy({ capMinutes: 60, usedMinutes: 48 })
    expect(notice.notice).toBe(true)
    expect(notice.stop).toBe(false)
    const stop = capPolicy({ capMinutes: 60, usedMinutes: 60 })
    expect(stop.stop).toBe(true)
    expect(stop.keepsAudio).toBe(true)
  })

  it('raises the cap in thirty minute steps', () => {
    expect(raiseCap(0, 1)).toBe(TRANSCRIPTION_STEP_MINUTES)
    expect(raiseCap(30, 2)).toBe(90)
    expect(raiseCap(0, -1)).toBe(0)
  })

  it('marks the retention statement unverified and keeps transcripts when turned off', () => {
    expect(providerStatement('acme')).toMatchObject({
      provider: 'acme',
      verified: false,
      template: 'capture.transcription.retentionUnverified',
    })
    expect(transcriptsKeptOnOff()).toEqual({ deleted: 0, kept: true })
  })
})

describe('audio retention', () => {
  it('is off until a number of days is chosen', () => {
    expect(retentionDue(T0, null, T0 + 1000 * DAY)).toEqual({ due: false, days: null })
    expect(RETENTION_CHOICES).toEqual([30, 90, 365])
    expect(retentionDue(T0, 30, T0 + 30 * DAY).due).toBe(true)
    expect(retentionDue(T0, 30, T0 + 29 * DAY).due).toBe(false)
  })

  it('keeps the transcript when the audio goes', () => {
    expect(deleteAudio({ transcript: 'hello' })).toEqual({
      transcript: 'hello',
      transcriptOnly: true,
      audioDeleted: true,
    })
  })

  it('reports sizes and a monthly summary', () => {
    expect(
      audioUsage([
        { id: 'a', byteSize: 10 },
        { id: 'b', byteSize: 5 },
      ]).totalBytes,
    ).toBe(15)
    expect(monthlySummary([{ id: 'a', byteSize: 10 }])).toEqual({
      count: 1,
      bytes: 10,
      template: 'capture.audio.retentionSummary',
    })
  })

  it('counts trash audio until the trash is emptied', () => {
    expect(trashCountsTowardStorage(false)).toBe(true)
    expect(trashCountsTowardStorage(true)).toBe(false)
  })
})

describe('shared audio and the watch', () => {
  it('accepts the four formats and converts them', () => {
    expect(acceptSharedAudio('audio/mp4', 1000)).toEqual({
      accepted: true,
      convertsTo: 'opus',
      reason: null,
      limitBytes: AUDIO_SHARE_MAX_BYTES,
    })
    expect(AUDIO_SHARE_TYPES).toContain('audio/mpeg')
    expect(acceptSharedAudio('video/mp4', 1000).reason).toBe('unsupported-type')
    expect(acceptSharedAudio('audio/opus', AUDIO_SHARE_MAX_BYTES + 1).reason).toBe('too-large')
  })

  it('keeps the recording on the watch when the phone does not answer', () => {
    expect(watchPath(true, 1000)).toEqual({
      deliverNow: true,
      keepOnWatch: false,
      offerLater: false,
    })
    expect(watchPath(true, WATCH_WAIT_MS + 1)).toEqual({
      deliverNow: false,
      keepOnWatch: true,
      offerLater: true,
    })
    expect(watchPath(false, 0).keepOnWatch).toBe(true)
  })

  it('records the source app and reuses the transcription policy', () => {
    expect(audioSourceApp('Voice Memos')).toEqual({ sourceApp: 'Voice Memos', recorded: true })
    expect(audioSourceApp('  ')).toEqual({ sourceApp: null, recorded: false })
    expect(sharedAudioTranscription()).toEqual({ usesProviderPolicy: true, separateSetting: false })
  })
})
