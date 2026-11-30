/**
 * The ordered migration registry. To change the schema of EXISTING databases:
 *
 * 1. Edit `schema.ts` (the source of truth — fresh databases get it directly).
 * 2. Add `NNN-short-name.ts` here exporting a {@link Migration} whose steps
 *    bring older databases up to that schema, using only the idempotent
 *    helpers (`addColumn`, `createIndex`, …).
 * 3. Append it to {@link MIGRATIONS} — never reorder, renumber or edit a
 *    migration that has shipped.
 *
 * See AGENTS.md → "Change the database".
 */
import { baseline } from './001-baseline'
import { curriculumV2 } from './002-curriculum-v2'
import { ftsSearch } from './003-fts-search'
import { fsrsAndUndo } from './004-fsrs-and-undo'
import { syncAndOnboarding } from './005-sync-and-onboarding'
import { sq3rReading } from './006-sq3r-reading'
import { maxFocus } from './007-max-focus'
import { reminders } from './008-reminders'
import { visualLearning } from './009-visual-learning'
import { social } from './010-social'
import { online } from './011-online'
import { audioVoice } from './012-audio-voice'
import { powerTools } from './013-power-tools'
import { knowledgeGraph } from './014-knowledge-graph'
import { guildsSeasons } from './015-guilds-seasons'
import { forestWorldEconomy } from './016-forest-world-economy'
import { companionDecor } from './017-companion-decor'
import { ftsOmni } from './018-fts-omni'
import { embeddingsOmni } from './019-embeddings-omni'
import { pushSubscriptions } from './020-push-subscriptions'
import { syncDevices } from './021-sync-devices'
import { goalIfThen } from './022-goal-if-then'
import { deckDelayedFeedback } from './023-deck-delayed-feedback'
import { ultimateCognitiveExpansion } from './024-ultimate-cognitive-expansion'
import { cognitiveUpsertKeys } from './025-cognitive-upsert-keys'
import { exposureEventsMigration } from './026-exposure-events'
import { hapticsSetting } from './027-haptics-setting'
import { notificationCenter } from './028-notification-center'
import { prototypeExemplarSessionsMigration } from './029-prototype-exemplar'
import { learnerProfileMigration } from './030-learner-profile'
import { spTasks } from './031-sp-tasks'
import { spViews } from './032-sp-views'
import { maxFocusSessions } from './033-max-focus-sessions'
import { spTaskColumns } from './034-sp-task-columns'
import { taskFts } from './035-task-fts'
import { arenaSessionModifier } from './036-arena-session-modifier'
import { arenaSessionDrillOf } from './037-arena-session-drill-of'
import { shareChannelInvitesMigration } from './038-share-channel-invites'
import { shareChannelSubscriptionInviteToken } from './039-share-channel-subscription-invite-token'
import { notesImportMigration } from './040-notes-import'
import { designsMigration } from './041-designs'
import { scenesMigration } from './045-scenes'
import { focusSessionsMigration } from './046-focus-sessions'
import { formsMigration } from './049-forms'
import { formsOwnerToolsMigration } from './050-forms-owner-tools'
import { formsUploadBlobsMigration } from './051-forms-upload-blobs'
import { sessionNotesMigration } from './052-session-notes'
import { sessionHistoryMigration } from './053-session-history'
import { habitPlansMigration } from './054-habit-plans'
import { databaseImportAuditMigration } from './055-database-import-audit'
import { blocksMigration } from './056-blocks'
import { captureTriageMigration } from './057-capture-triage'
import { habitSessionLinkMigration } from './058-habit-session-link'
import { databaseImportMappingsMigration } from './059-database-import-mappings'
import { pageHistoryMigration } from './060-page-history'
import { linkFragmentsMigration } from './061-link-fragments'
import { noteSystemMigration } from './062-note-system'
import { vaultFilesCanvasesMigration } from './063-vault-files-canvases'
import { reviewTargetMigration } from './076-review-target'
import { calmSkyMigration } from './077-calm-sky'
import { treeTintMigration } from './078-tree-tint'
import { courseDependenciesMigration } from './112-course-dependencies'
import { guildInvitesMigration } from './113-guild-invites'
import { studyBuddiesMigration } from './114-study-buddies'
import { guildMutesMigration } from './115-guild-mutes'
import { sharedDecksMigration } from './116-shared-decks'
import { tutorAvailabilityMigration } from './117-tutor-availability'
import { syncMergeReportsMigration } from './082-sync-merge-reports'
import { syncMergeConflictsMigration } from './083-sync-merge-conflicts'
import { deckOptionsMigration } from './094-deck-options'
import { spatialAttemptsMigration } from './130-spatial-attempts'
import { dualCodingSketchesMigration } from './131-dual-coding-sketches'
import { safeguardingMigration } from './142-safeguarding'
import { tutorSessionsMigration } from './143-tutor-sessions'
import { groupReportsMigration } from './144-group-reports'
import { tutorRequestsMigration } from './145-tutor-requests'
import { moderationLogMigration } from './146-moderation-log'
import { enforcementMigration } from './147-enforcement'
import { socialLimitsMigration } from './148-social-limits'
import { copyrightMigration } from './149-copyright'
import { communityItemsMigration } from './150-community-items'
import { communityCopiesMigration } from './151-community-copies'
import { communityReportsMigration } from './152-community-reports'
import { groupMessagesMigration } from './153-group-messages'
import { presenceRoomCodesMigration } from './154-presence-and-room-codes'
import { subjectReportsMigration } from './155-subject-reports'
import { guildLeavingMigration } from './156-guild-leaving'
import { courseEnrolmentMigration } from './157-course-enrolment'
import { courseAssignmentsMigration } from './166-course-assignments'
import { courseSubmissionsMigration } from './167-course-submissions'
import { courseLatePolicyAndVersionsMigration } from './168-course-late-policy-and-versions'
import { courseGradingMigration } from './169-course-grading'
import { courseMarkScalesMigration } from './170-course-mark-scales'
import { courseModerationMigration } from './171-course-moderation'
import { coursePassThresholdMigration } from './172-course-pass-threshold'
import { markCorrectionsMigration } from './173-mark-corrections'
import { courseGradebookMigration } from './174-course-gradebook'
import { assignmentExtensionsMigration } from './175-assignment-extensions'
import { accommodationReviewsMigration } from './176-accommodation-reviews'
import { courseLifecycleMigration } from './177-course-lifecycle'
import { trackCourseSkipsMigration } from './178-track-course-skips'
import { courseAccessNoticesMigration } from './179-course-access-notices'
import { templateBuilderMigration } from './136-template-builder'
import type { Migration } from './runner'
import { plansUsageMigration } from './042-plans-usage'
import { planLifecycleMigration } from './043-plan-lifecycle'
import { workspaceAdminMigration } from './048-workspace-admin'
import { pagesWorkspacesMigration } from './044-pages-workspaces'

import { databasesMigration } from './047-databases'
import { automationsMigration } from './100-automations'
import { webhooksMigration } from './101-webhooks'
import { apiKeysMigration } from './102-api-keys'
import { automationHealthMigration } from './103-automation-health'
import { automationDateFiresMigration } from './104-automation-date-fires'
import { streakPausesMigration } from './080-streak-pauses'
import { calendarFeedsMigration } from './081-calendar-feeds'
import { notificationSnoozesMigration } from './079-notification-snoozes'

export const MIGRATIONS: readonly Migration[] = [
  baseline,
  curriculumV2,
  ftsSearch,
  fsrsAndUndo,
  syncAndOnboarding,
  sq3rReading,
  maxFocus,
  reminders,
  visualLearning,
  social,
  online,
  audioVoice,
  powerTools,
  knowledgeGraph,
  guildsSeasons,
  forestWorldEconomy,
  companionDecor,
  ftsOmni,
  embeddingsOmni,
  pushSubscriptions,
  syncDevices,
  goalIfThen,
  deckDelayedFeedback,
  ultimateCognitiveExpansion,
  cognitiveUpsertKeys,
  exposureEventsMigration,
  hapticsSetting,
  notificationCenter,
  prototypeExemplarSessionsMigration,
  learnerProfileMigration,
  spTasks,
  spViews,
  maxFocusSessions,
  spTaskColumns,
  taskFts,
  arenaSessionModifier,
  arenaSessionDrillOf,
  shareChannelInvitesMigration,
  shareChannelSubscriptionInviteToken,
  notesImportMigration,
  designsMigration,
  plansUsageMigration,
  planLifecycleMigration,
  pagesWorkspacesMigration,
  scenesMigration,
  focusSessionsMigration,
  databasesMigration,
  workspaceAdminMigration,
  formsMigration,
  formsOwnerToolsMigration,
  formsUploadBlobsMigration,
  sessionNotesMigration,
  sessionHistoryMigration,
  habitPlansMigration,
  databaseImportAuditMigration,
  blocksMigration,
  captureTriageMigration,
  habitSessionLinkMigration,
  databaseImportMappingsMigration,
  pageHistoryMigration,
  linkFragmentsMigration,
  noteSystemMigration,
  vaultFilesCanvasesMigration,
  reviewTargetMigration,
  calmSkyMigration,
  treeTintMigration,
  notificationSnoozesMigration,
  streakPausesMigration,
  calendarFeedsMigration,
  syncMergeReportsMigration,
  syncMergeConflictsMigration,
  deckOptionsMigration,
  automationsMigration,
  webhooksMigration,
  apiKeysMigration,
  automationHealthMigration,
  automationDateFiresMigration,
  courseDependenciesMigration,
  guildInvitesMigration,
  studyBuddiesMigration,
  guildMutesMigration,
  sharedDecksMigration,
  tutorAvailabilityMigration,
  spatialAttemptsMigration,
  dualCodingSketchesMigration,
  templateBuilderMigration,
  safeguardingMigration,
  tutorSessionsMigration,
  groupReportsMigration,
  tutorRequestsMigration,
  moderationLogMigration,
  enforcementMigration,
  socialLimitsMigration,
  copyrightMigration,
  communityItemsMigration,
  communityCopiesMigration,
  communityReportsMigration,
  groupMessagesMigration,
  presenceRoomCodesMigration,
  subjectReportsMigration,
  guildLeavingMigration,
  courseEnrolmentMigration,
  courseAssignmentsMigration,
  courseSubmissionsMigration,
  courseLatePolicyAndVersionsMigration,
  courseGradingMigration,
  courseMarkScalesMigration,
  courseModerationMigration,
  coursePassThresholdMigration,
  markCorrectionsMigration,
  courseGradebookMigration,
  assignmentExtensionsMigration,
  accommodationReviewsMigration,
  courseLifecycleMigration,
  trackCourseSkipsMigration,
  courseAccessNoticesMigration,
]

export { createMigrationContext, runMigrations, assertMigrationOrder } from './runner'
export type { Migration, MigrationContext, MigrationReport } from './runner'
