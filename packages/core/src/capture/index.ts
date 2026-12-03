export * from './retry'
export * from './import-limits'
export * from './saved-search'
export * from './filter-syntax'
export * from './addresses'
export * from './email-rules'
export * from './access'
export * from './a11y'
export * from './settings-home'
export * from './destination-settings'
export * from './tag-settings'
export * from './surface-defaults'
export * from './address-settings'
export * from './scan-defaults'
export * from './queue-console'
export * from './capture-notifications'
export * from './extension-settings'
export * from './settings-transfer'
export * from './url-normalize'
export * from './code-safety'
export * from './share-intake'
export * from './capture-outbox'
export * from './destinations'
export * from './modes'
export * from './database-target'
export * from './properties'
export * from './preview'
export * from './sanitize'
export * from './anchor'
export * from './page-policy'
export * from './queue'
export * from './permissions'
export * from './card-draft'
export * from './quick'
export * from './detect'
export * from './triage'
export * from './draft'
export * from './voice'
export * from './bidi'
export * from './lock-capture'
export * from './selection-capture'
export * from './enrich'
export * from './limits'
export * from './digest'
export * from './inbox-undo'
export * from './share-payload'
export * from './share-sheet'
export * from './share-handoff'
export * from './share-refusal'
export * from './drop-target'
export * from './share-text'
export * from './share-destination'
export * from './share-performance'
export * from './share-privacy'
export * from './share-retry'
export * from './template-apply'
export * from './template-vars'
export * from './template-defaults'
export * from './template-blocks'
export * from './template-gallery'
export * from './template-preview'
export * from './template-schema'
export * from './template-file'
export * from './mail-address'
export * from './mail-mapping'
export * from './mail-forward'
export * from './mail-limits'
export * from './mail-policy'
export * from './auto-tags'
export * from './quotas'
export * from './weekly-review'
export * from './folder-import'
export * from './ocr-scan'
export * from './ocr-fixtures'
export * from './ocr-handwriting'
export * from './camera-scan'
export * from './scan-to-card'
export * from './voice-note'
export * from './transcription-policy'
export * from './audio-retention'
export * from './audio-share'
export * from './dictation'

export * from './pipeline'
export * from './normalize-input'
export * from './dedupe'
export * from './queue-durability'
export * from './provenance'
export * from './privacy-at-rest'
export * from './shared-device'
export * from './capture-consent'
export * from './abuse'
export * from './diagnostics'
export * from './qr'
export * from './policy'

// Two modules in this family export the same name, so the barrel names the one that had it first and
// leaves the other reachable through its own module path. `AuditRow` is the contrast audit row
// (spec 17.10) rather than the capability audit row (spec 17.11); `refusalMessage` is the draft
// refusal (spec 17.01-17.04) rather than the site-access verdict message (spec 17.11).
// The routing, queue and privacy modules added with the capture routing spec export names that the
// detection and queue modules already had; those keep the name and stay the ones the barrel exposes.
export { type CaptureKind } from './detect'
export { type QueueState, QUEUE_MAX_BYTES, QUEUE_MAX_ITEMS } from './queue'
export { type AuditRow } from './a11y/contrast-audit'
export { refusalMessage } from './card-draft'

/**
 * The ways something gets into capture, as one list (spec 17.01 to 17.05).
 *
 * `/ingest` renders this list as its sources, so the screen and the rules cannot disagree about
 * which intakes exist. `rules` names the module family that answers for each one, which is what a
 * reader follows when a source behaves oddly; `worksOffline` says whether the intake produces a
 * capture with no server round trip at all.
 */
export interface CaptureIntakeSource {
  id: 'clip' | 'camera' | 'files' | 'mail' | 'audio' | 'drop'
  labelKey: string
  rules: string
  worksOffline: boolean
}
export const CAPTURE_INTAKE_SOURCES: readonly CaptureIntakeSource[] = [
  {
    id: 'clip',
    labelKey: 'capture.intake.source.clip',
    rules: 'capture/modes, destinations, database-target',
    worksOffline: false,
  },
  {
    id: 'camera',
    labelKey: 'capture.intake.source.camera',
    rules: 'capture/camera-scan, ocr-scan',
    worksOffline: true,
  },
  {
    id: 'files',
    labelKey: 'capture.intake.source.files',
    rules: 'capture/folder-import',
    worksOffline: true,
  },
  {
    id: 'mail',
    labelKey: 'capture.intake.source.mail',
    rules: 'capture/mail-address, mail-mapping, mail-limits',
    worksOffline: false,
  },
  {
    id: 'audio',
    labelKey: 'capture.intake.source.audio',
    rules: 'capture/audio-share, audio-retention',
    worksOffline: true,
  },
  {
    id: 'drop',
    labelKey: 'capture.intake.source.drop',
    rules: 'capture/drop-target',
    worksOffline: true,
  },
]
export * from './idempotency'
export * from './transaction'
export * from './version'
export * from './merge'
export * from './storage-guard'
export * from './failure-taxonomy'
export * from './queue-order'
export * from './reconcile'

// MERGE_UNDO_MS is declared by more than one module; the barrel names the module that had it first.
export { MERGE_UNDO_MS } from './inbox-undo'

// recordFailure is declared by more than one module; the barrel names the module that had it first.
export { recordFailure } from './queue-durability'
