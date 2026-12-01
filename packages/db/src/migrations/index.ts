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
import { commentsMigration } from './070-comments'
import { pageSuggestionsMigration } from './071-page-suggestions'
import { accessRequestsMigration } from './072-access-requests'
import { pageGuestsMigration } from './073-page-guests'
import { linkIndexMigration } from './074-link-index'
import { pagePermissionSettingsMigration } from './075-page-permission-settings'
import { syncMergeReportsMigration } from './082-sync-merge-reports'
import { syncMergeConflictsMigration } from './083-sync-merge-conflicts'
import { pageLearningPlansMigration } from './084-page-learning-plans'
import { pageLearningPlanItemsMigration } from './085-page-learning-plan-items'
import { pageSlugsMigration } from './086-page-slugs'
import { pageAuditLogMigration } from './087-page-audit-log'
import { pageLinkAnnotationsMigration } from './098-page-link-annotations'
import { backupSchedulesMigration } from './099-backup-schedules'
import { reviewTargetMigration } from './076-review-target'
import { calmSkyMigration } from './077-calm-sky'
import { treeTintMigration } from './078-tree-tint'
import { sessionRegionsMigration } from './092-session-regions'
import { vaultHealthMarksMigration } from './093-vault-health-marks'
import { courseDependenciesMigration } from './112-course-dependencies'
import { guildInvitesMigration } from './113-guild-invites'
import { studyBuddiesMigration } from './114-study-buddies'
import { guildMutesMigration } from './115-guild-mutes'
import { sharedDecksMigration } from './116-shared-decks'
import { tutorAvailabilityMigration } from './117-tutor-availability'
import { deckOptionsMigration } from './094-deck-options'
import { workspaceRegionMigration } from './095-workspace-region'
import { pageWorkspaceRegionMigration } from './096-page-workspace-region'
import { apiTokensMigration } from './097-api-tokens'
import { automationMessagesMigration } from './105-automation-messages'
import { exportBundlesMigration } from './106-export-bundles'
import { exportSchedulesMigration } from './107-export-schedules'
import { exportScheduleRunsMigration } from './108-export-schedule-runs'
import { pageWidthMigration } from './109-page-width'
import { quoteLanguageHiddenMigration } from './118-quote-language-hidden'
import { agendaSkipsMigration } from './119-agenda-skips'
import { focusPinAttemptsMigration } from './124-focus-pin-attempts'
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
import { indexResolutionMigration } from './158-index-resolution'
import { singleKeyShortcutsMigration } from './159-single-key-shortcuts'
import { pageTemplatesMigration } from './160-page-templates'
import { newPageSettingsMigration } from './161-new-page-settings'
import { synthesisDismissalsMigration } from './162-synthesis-dismissals'
import { indexVersionMigration } from './163-index-version'
import { indexQuarantineMigration } from './164-index-quarantine'
import { studyDaysMigration } from './186-study-days'
import { ownerAuthMigration } from './187-owner-auth'
import { graphPresetsMigration } from './193-graph-presets'
import { linkEventsMigration } from './194-link-events'
import { canvasViewsMigration } from './195-canvas-views'
import { tagsRegistryMigration } from './196-tags-registry'
import { bookmarksMigration } from './197-bookmarks'
import { collectionsMigration } from './198-collections'
import { examProfilesMigration } from './199-exam-profiles'
import { examDatesMigration } from './200-exam-dates'
import { academicCalendarsMigration } from './201-academic-calendars'
import { examPacksMigration } from './202-exam-packs'
import { pageRelationsMigration } from './203-page-relations'
import { pageWorkflowMigration } from './204-page-workflow'
import { designMarketplaceMigration } from './205-design-marketplace'
import { pageDesignerLayoutMigration } from './207-page-designer-layout'
import { courseAnnouncementsMigration } from './211-course-announcements'
import { completionAuditsMigration } from './212-completion-audits'
import { learnerRecordNoticesMigration } from './213-learner-record-notices'
import { courseExamSettingsMigration } from './214-course-exam-settings'
import { certificateLifecycleMigration } from './215-certificate-lifecycle'
import { recertificationRunsMigration } from './216-recertification-runs'
import { syncStatusMigration } from './217-sync-status'
import { deletionLogMigration } from './218-deletion-log'
import { automationRuleTemplateMigration } from './223-automation-rule-template'
import { automationRunKindMigration } from './224-automation-run-kind'
import { savedSearchesMigration } from './229-saved-searches'
import { captureRulesMigration } from './230-capture-rules'
import { pairedDevicesMigration } from './241-paired-devices'
import { auditChainMigration } from './454-audit-chain'
import { accessGrantsMigration } from './455-access-grants'
import { formOpeningScheduleMigration } from './465-form-opening-schedule'
import { pageTemplateVersionsMigration } from './283-page-template-versions'
import { navPinsMigration } from './284-nav-pins'
import { pageTemplateApplicationsMigration } from './285-page-template-applications'
import { historyRetentionMigration } from './307-history-retention'
import { vaultKeyRecordsMigration } from './313-vault-key-records'
import { vaultSecuritySettingsMigration } from './314-vault-security-settings'
import { vaultShredLogMigration } from './315-vault-shred-log'
import { planChangeRequestsMigration } from './319-plan-change-requests'
import { studySessionsMigration } from './325-study-sessions'
import { studySessionEditsMigration } from './326-study-session-edits'
import { sceneSlotBoundariesMigration } from './330-scene-slot-boundaries'
import { journalPrivacyMigration } from './332-journal-privacy'
import { captureAutoTagPatternsMigration } from './327-capture-auto-tags'
import { quickCapturesAutoTagsMigration } from './328-quick-captures-auto-tags'
import { practiceStudioSessionsMigration } from './337-practice-studio-sessions'
import { practiceStudioAttemptsMigration } from './338-practice-studio-attempts'
import { inkPagesMigration } from './385-ink-pages'
import { inkPresetsMigration } from './386-ink-presets'
import { readerHighlightsMigration } from './387-reader-highlights'
import { readingPositionsMigration } from './388-reading-positions'
import { readingBookmarksMigration } from './389-reading-bookmarks'
import { pdfPagesMigration } from './390-pdf-pages'
import { sitesMigration } from './397-sites'
import { mentionIgnoresMigration } from './289-mention-ignores'
import { linkStatsCacheMigration } from './290-link-stats-cache'
import { pageCollectionsMigration } from './291-page-collections'
import { noteResurfaceMigration } from './292-note-resurface'
import { presenceSessionsMigration } from './391-presence-sessions'
import { collabOpsMigration } from './392-collab-ops'
import { commentInboxMigration } from './395-comment-inbox'
import { commentModerationMigration } from './396-comment-moderation'
import { focusBlocklistMigration } from './301-focus-blocklist'
import { focusBlocklistHitsMigration } from './302-focus-blocklist-hits'
import { sceneOrderMigration } from './303-scene-order'
import { sceneSlotsMigration } from './304-scene-slots'
import { mixerPresetsMigration } from './305-mixer-presets'
import { focusNavigationDecisionsMigration } from './306-focus-navigation-decisions'
import { captureClientIdMigration } from './379-capture-client-id'
import { publishToWebMigration } from './427-publish-to-web'

import { collabSeedsMigration } from './393-collab-seeds'
import { collabFlagsMigration } from './394-collab-flags'
import { trustedPeersMigration } from './219-trusted-peers'
import { tutorAttendanceMigration } from './343-tutor-attendance'
import { tutorRequestCountersMigration } from './344-tutor-request-counters'
import { tutorWeeklyCapsMigration } from './345-tutor-weekly-caps'
import { tutorLifecycleMigration } from './346-tutor-lifecycle'
import { tutorBlocksMigration } from './347-tutor-blocks'
import { inboundEndpointsMigration } from './400-inbound-endpoints'
import { platformIntakeLogMigration } from './409-platform-intake-log'
import { importManifestsMigration } from './410-import-manifests'
import { ideaLinkIntegrityMigration } from './361-idea-link-integrity'
import { ideasProjectIndexMigration } from './362-ideas-project-index'
import { siteDatabasesMigration } from './398-site-databases'
import { siteAssetsMigration } from './399-site-assets'
import { pdfReadingOrderMigration } from './412-pdf-reading-order'
import type { Migration } from './runner'
import { plansUsageMigration } from './042-plans-usage'
import { planLifecycleMigration } from './043-plan-lifecycle'
import { workspaceAdminMigration } from './048-workspace-admin'
import { userSessionsMigration } from './088-user-sessions'
import { stepUpMigration } from './090-step-up'
import { sessionWorkspaceMigration } from './091-session-workspace'
import { fileScanStatesMigration } from './089-file-scan-states'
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
import { journalReflectionsMigration } from './259-journal-reflections'
import { journalAiConsentMigration } from './260-journal-ai-consent'
import { quoteSourceRotationMigration } from './261-quote-source-rotation'
import { analogyApprenticeshipProgressMigration } from './265-analogy-apprenticeship-progress'
import { databaseAutoNumberMigration } from './277-database-auto-number'
import { examGradingLifecycleMigration } from './271-exam-grading-lifecycle'
import { srlSessionsMigration } from './272-srl-sessions'
import { widgetPresetsMigration } from './295-widget-presets'
import { libraryReportsMigration } from './296-library-reports'
import { libraryActionsMigration } from './297-library-actions'
import { templatePacksMigration } from './298-template-packs'
import { memberDeactivationMigration } from './320-member-deactivation'
import { tutorPracticeSessionsMigration } from './333-tutor-practice-sessions'
import { weaknessSnapshotsMigration } from './334-weakness-snapshots'
import { quoteOfDayMigration } from './363-quote-of-day'

import { courseImportsMigration } from './349-course-imports'
import { plannedBlocksMigration } from './350-planned-blocks'
import { examPlanAcceptsMigration } from './351-exam-plan-accepts'
import { savedExamPlansMigration } from './352-saved-exam-plans'
import { studyCapacityMigration } from './353-study-capacity'
import { prepPlanVersionsMigration } from './354-prep-plan-versions'
import { scenePrefsMigration } from './355-scene-prefs'
import { examCorpusMigration } from './367-exam-corpus'
import { examProfileVersionCorpusMigration } from './368-exam-profile-version-corpus'
import { pdfOutlineMigration } from './411-pdf-outline'
import { discoveredPeersMigration } from './421-discovered-peers'
import { peerIdentityMigration } from './422-peer-identity'
import { examPassagesMigration } from './369-exam-passages'
import { examProfileVersionPassagesMigration } from './370-exam-profile-version-passages'
import { peerSyncModeMigration } from './423-peer-sync-mode'
import { deckPauseMigration } from './429-deck-pause'
import { vacationMigration } from './430-vacation-mode'
import { workspaceMemberActorMigration } from './431-workspace-member-actor'
import { calendarFeedTokensMigration } from './428-calendar-feed-tokens'
import { authoringLogMigration } from './444-authoring-log'
import { cardReplaceUndoMigration } from './450-card-replace-undo'
import { deckDailyGoalMigration } from './451-deck-daily-goal'
import { cardContentVersionsMigration } from './452-card-content-versions'
import { savedSelectionsMigration } from './453-saved-selections'
import { deckColorMigration } from './454-deck-color'
import { cardNoteMigration } from './449-card-note'
import { coursePassMarksMigration } from './441-course-pass-marks'
import { formAttemptsMigration } from './466-form-attempts'
import { reviewRequestsMigration } from './473-review-requests'
import { inviteStatesAndCountersMigration } from './433-invite-states-and-counters'
import { courseTeachersMigration } from './442-course-teachers'
import { reviewApprovalsMigration } from './474-review-approvals'
import { digestRunsMigration } from './475-digest-runs'
import { deckExportableMigration } from './455-deck-exportable'
import { reviewApprovalsMigration } from './474-review-approvals'
import { deckExportableMigration } from './455-deck-exportable'
import { digestDeliveriesMigration } from './476-digest-deliveries'
import { digestRunsMigration } from './475-digest-runs'
import { principalStatesAndLimitsMigration } from './434-principal-states-and-limits'
import { deckExportableMigration } from './455-deck-exportable'
import { deckPresetsMigration } from './456-deck-presets'
import { deckExportableMigration } from './455-deck-exportable'
import { deckPresetsMigration } from './456-deck-presets'
import { deckSettingsUndosMigration } from './485-deck-settings-undos'
import { deckExportableMigration } from './455-deck-exportable'
import { deckPresetsMigration } from './456-deck-presets'
import { deckSettingsUndosMigration } from './485-deck-settings-undos'
import { revlogZoneMigration } from './486-revlog-zone'
import { cardReportsMigration } from './487-card-reports'
import { manifestUpdateNotesMigration } from './488-manifest-update-notes'
import { digestSettingsMigration } from './477-digest-settings'
import { digestDeliveriesMigration } from './476-digest-deliveries'
import { digestRunsMigration } from './475-digest-runs'
import { oneResponsePerMigration } from './465-one-response-per'
import { sitePageLanguagesMigration } from './466-site-page-languages'
import { calendarFeedTokensMigration } from './428-calendar-feed-tokens'
import { discoveredPeersMigration } from './421-discovered-peers'
import { peerIdentityMigration } from './422-peer-identity'
import { peerSyncModeMigration } from './423-peer-sync-mode'
import { discoveredPeersMigration } from './421-discovered-peers'
import { peerIdentityMigration } from './422-peer-identity'
import { discoveredPeersMigration } from './421-discovered-peers'
import { peerIdentityMigration } from './422-peer-identity'
import { syncSessionsMigration } from './423-sync-sessions'
import { discoveredPeersMigration } from './421-discovered-peers'
import { peerIdentityMigration } from './422-peer-identity'
import { syncSessionsMigration } from './423-sync-sessions'
import { syncEventsMigration } from './424-sync-events'
import { syncListenerCursorsMigration } from './425-sync-listener-cursors'
import { deckPauseMigration } from './429-deck-pause'
import { vacationMigration } from './430-vacation-mode'
import { questionBankVersionsMigration } from './443-question-bank-versions'
import { sitePageLanguagesMigration } from './466-site-page-languages'
import { siteLanguagesMigration } from './467-site-languages'
import { grantExpiryMigration } from './478-grant-expiry'
import { pageUnreadMigration } from './479-page-unread'
import { pageOwnershipMigration } from './435-page-ownership'
import { sitePageLanguagesMigration } from './466-site-page-languages'
import { siteLanguagesMigration } from './467-site-languages'
import { formEmbedsMigration } from './468-form-embeds'
import { deckPresetsMigration } from './456-deck-presets'
import { sitePageLanguagesMigration } from './466-site-page-languages'
import { siteLanguagesMigration } from './467-site-languages'
import { formEmbedsMigration } from './468-form-embeds'
import { embedSingleQuestionMigration } from './469-embed-single-question'
import { deckPresetsMigration } from './456-deck-presets'
import { deckSettingsUndosMigration } from './485-deck-settings-undos'
import { revlogZoneMigration } from './486-revlog-zone'
import { cardReportsMigration } from './487-card-reports'
import { manifestUpdateNotesMigration } from './488-manifest-update-notes'
import { deckExportableMigration } from './455-deck-exportable'
import { peerReviewsMigration } from './480-peer-reviews'
import { pageTurnInsMigration } from './481-page-turn-ins'
import { workspacePresenceMigration } from './482-workspace-presence'
import { shareLinksMigration } from './489-share-links'
import { annotationLogMigration } from './460-annotation-log'
import { highlightTrashMigration } from './461-highlight-trash'
import { highlightShownSnoozeMigration } from './462-highlight-shown-snooze'
import { sourcePositionWordMigration } from './463-source-position-word'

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
  commentsMigration,
  pageSuggestionsMigration,
  accessRequestsMigration,
  pageGuestsMigration,
  linkIndexMigration,
  pagePermissionSettingsMigration,
  reviewTargetMigration,
  calmSkyMigration,
  treeTintMigration,
  notificationSnoozesMigration,
  streakPausesMigration,
  calendarFeedsMigration,
  syncMergeReportsMigration,
  syncMergeConflictsMigration,
  pageLearningPlansMigration,
  pageLearningPlanItemsMigration,
  pageSlugsMigration,
  pageAuditLogMigration,
  userSessionsMigration,
  fileScanStatesMigration,
  stepUpMigration,
  sessionWorkspaceMigration,
  sessionRegionsMigration,
  vaultHealthMarksMigration,
  deckOptionsMigration,
  workspaceRegionMigration,
  pageWorkspaceRegionMigration,
  apiTokensMigration,
  pageLinkAnnotationsMigration,
  backupSchedulesMigration,
  automationsMigration,
  webhooksMigration,
  apiKeysMigration,
  automationHealthMigration,
  automationDateFiresMigration,
  automationMessagesMigration,
  exportBundlesMigration,
  exportSchedulesMigration,
  exportScheduleRunsMigration,
  pageWidthMigration,
  courseDependenciesMigration,
  guildInvitesMigration,
  studyBuddiesMigration,
  guildMutesMigration,
  sharedDecksMigration,
  tutorAvailabilityMigration,
  quoteLanguageHiddenMigration,
  agendaSkipsMigration,
  focusPinAttemptsMigration,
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
  indexResolutionMigration,
  singleKeyShortcutsMigration,
  pageTemplatesMigration,
  newPageSettingsMigration,
  synthesisDismissalsMigration,
  indexVersionMigration,
  indexQuarantineMigration,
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
  studyDaysMigration,
  ownerAuthMigration,
  graphPresetsMigration,
  linkEventsMigration,
  canvasViewsMigration,
  tagsRegistryMigration,
  bookmarksMigration,
  collectionsMigration,
  examProfilesMigration,
  examDatesMigration,
  academicCalendarsMigration,
  examPacksMigration,
  pageRelationsMigration,
  pageWorkflowMigration,
  designMarketplaceMigration,
  pageDesignerLayoutMigration,
  courseAnnouncementsMigration,
  completionAuditsMigration,
  learnerRecordNoticesMigration,
  courseExamSettingsMigration,
  certificateLifecycleMigration,
  recertificationRunsMigration,
  syncStatusMigration,
  deletionLogMigration,
  trustedPeersMigration,
  automationRuleTemplateMigration,
  automationRunKindMigration,
  savedSearchesMigration,
  captureRulesMigration,
  pairedDevicesMigration,
  journalReflectionsMigration,
  journalAiConsentMigration,
  quoteSourceRotationMigration,
  analogyApprenticeshipProgressMigration,
  databaseAutoNumberMigration,
  examGradingLifecycleMigration,
  srlSessionsMigration,
  pageTemplateVersionsMigration,
  navPinsMigration,
  pageTemplateApplicationsMigration,
  mentionIgnoresMigration,
  linkStatsCacheMigration,
  pageCollectionsMigration,
  noteResurfaceMigration,
  widgetPresetsMigration,
  libraryReportsMigration,
  libraryActionsMigration,
  templatePacksMigration,
  focusBlocklistMigration,
  focusBlocklistHitsMigration,
  sceneOrderMigration,
  sceneSlotsMigration,
  mixerPresetsMigration,
  focusNavigationDecisionsMigration,
  historyRetentionMigration,
  vaultKeyRecordsMigration,
  vaultSecuritySettingsMigration,
  vaultShredLogMigration,
  planChangeRequestsMigration,
  memberDeactivationMigration,
  studySessionsMigration,
  studySessionEditsMigration,
  sceneSlotBoundariesMigration,
  journalPrivacyMigration,
  captureAutoTagPatternsMigration,
  quickCapturesAutoTagsMigration,
  tutorPracticeSessionsMigration,
  weaknessSnapshotsMigration,
  practiceStudioSessionsMigration,
  practiceStudioAttemptsMigration,
  tutorAttendanceMigration,
  tutorRequestCountersMigration,
  tutorWeeklyCapsMigration,
  tutorLifecycleMigration,
  tutorBlocksMigration,
  courseImportsMigration,
  plannedBlocksMigration,
  examPlanAcceptsMigration,
  savedExamPlansMigration,
  ideaLinkIntegrityMigration,
  ideasProjectIndexMigration,
  studyCapacityMigration,
  prepPlanVersionsMigration,
  scenePrefsMigration,
  // Lane A6 (spec 08 ambient focus, spec 37 site blocking). Numeric
  // order; the block is 301-306 and nothing registers above 372.
  quoteOfDayMigration,
  examCorpusMigration,
  examProfileVersionCorpusMigration,
  captureClientIdMigration,
  inkPagesMigration,
  inkPresetsMigration,
  readerHighlightsMigration,
  readingPositionsMigration,
  readingBookmarksMigration,
  pdfPagesMigration,
  examPassagesMigration,
  examProfileVersionPassagesMigration,
  presenceSessionsMigration,
  collabOpsMigration,
  collabSeedsMigration,
  collabFlagsMigration,
  commentInboxMigration,
  commentModerationMigration,
  sitesMigration,
  siteDatabasesMigration,
  siteAssetsMigration,
  inboundEndpointsMigration,
  platformIntakeLogMigration,
  importManifestsMigration,
  pdfOutlineMigration,
  pdfReadingOrderMigration,
  calendarFeedTokensMigration,
  publishToWebMigration,
  discoveredPeersMigration,
  peerIdentityMigration,
  peerSyncModeMigration,
  syncSessionsMigration,
  syncEventsMigration,
  syncListenerCursorsMigration,
  deckPauseMigration,
  vacationMigration,
  workspaceMemberActorMigration,
  authoringLogMigration,
  inviteStatesAndCountersMigration,
  cardReplaceUndoMigration,
  deckDailyGoalMigration,
  cardContentVersionsMigration,
  savedSelectionsMigration,
  deckColorMigration,
  auditChainMigration,
  accessGrantsMigration,
  cardNoteMigration,
  coursePassMarksMigration,
  formOpeningScheduleMigration,
  formAttemptsMigration,
  reviewRequestsMigration,
  // Lane L12 (spec 20 courses, LMS-205). Reserved block 441-448; 441 is the pass mark and
  // 442 the teaching roster.
  courseTeachersMigration,
  reviewApprovalsMigration,
  digestRunsMigration,
  deckExportableMigration,
  principalStatesAndLimitsMigration,
  deckPresetsMigration,
  deckSettingsUndosMigration,
  revlogZoneMigration,
  cardReportsMigration,
  manifestUpdateNotesMigration,
  digestDeliveriesMigration,
  digestSettingsMigration,
  oneResponsePerMigration,
  sitePageLanguagesMigration,
  // Lane 12 (spec 20.21, LMS-210): question banks, their versions, and the version a course pins.
  questionBankVersionsMigration,
  siteLanguagesMigration,
  grantExpiryMigration,
  pageUnreadMigration,
  pageOwnershipMigration,
  formEmbedsMigration,
  embedSingleQuestionMigration,
  peerReviewsMigration,
  pageTurnInsMigration,
  workspacePresenceMigration,
  shareLinksMigration,
  annotationLogMigration,
  highlightTrashMigration,
  highlightShownSnoozeMigration,
  sourcePositionWordMigration,
]

export { createMigrationContext, runMigrations, assertMigrationOrder } from './runner'
export type { Migration, MigrationContext, MigrationReport } from './runner'
