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
import { registerMigrations } from '../client'
import { pendingForeignKeysOff, runMigrations } from './runner'
import { examAttemptDiacriticsPolicyMigration } from './528-exam-attempt-diacritics-policy'
import { planShareSnapshotMigration } from './730-plan-share-snapshot'
import { learnerStudyStateMigration } from './607-learner-study-state'
import { featureFlagsMigration } from './535-feature-flags'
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
import { automationMessagesMigration } from './105-automation-messages'
import { exportBundlesMigration } from './106-export-bundles'
import { exportSchedulesMigration } from './107-export-schedules'
import { exportScheduleRunsMigration } from './108-export-schedule-runs'
import { pageWidthMigration } from './109-page-width'
import { pageFooterHeaderDateMigration } from './534-page-footer-header-date'
import { certificateLearnerKeyMigration } from './542-certificate-learner-key'
import { onlineThemesMigration } from './610-online-themes'
import { collabOpsActorMigration } from './613-collab-ops-actor'
import { captureInputsAndMergeLogMigration } from './614-capture-inputs-and-merge-log'
import { sessionAwaySecondsMigration } from './617-session-away-seconds'
import { taxExemptionClaimsMigration } from './618-tax-exemption-claims'
import { captureMailMigration } from './619-capture-mail'
import { captureConversionMigration } from './620-capture-conversion'
import { automationRunDropsMigration } from './621-automation-run-drops'
import { vaultContentEpochMigration } from './622-vault-content-epoch'
import { examTemplateWorkspaceMigration } from './623-exam-template-workspace'
import { examDateRemindersMigration } from './624-exam-date-reminders'
import { examIntegrityEventsMigration } from './625-exam-integrity-events'
import { examDisputesMigration } from './626-exam-disputes'
import { examCertificatesMigration } from './627-exam-certificates'
import { focusBlockLinkMigration } from './628-focus-block-link'
import { captureQueueMigration } from './629-capture-queue'
import { captureMailNotifiedMigration } from './631-capture-mail-notified'
import { captureAttachmentsMigration } from './632-capture-attachments'
import { capturePrivateContextMigration } from './640-capture-private-context'
import { captureProvenanceMigration } from './641-capture-provenance'
import { captureOwnerAndTitleMigration } from './779-capture-owner-and-title'
import { dropApiTokensMigration } from './642-drop-api-tokens'
import { importBatchesMigration } from './705-import-batches'
import { pageAliasesMigration } from './711-page-aliases'
import { linkCardTargetsMigration } from './712-link-card-targets'
import { skillSubjectGraphMigration } from './713-skill-subject-graph'
import { teachingSystemsMigration } from './715-teaching-systems'
import { planImportSourceUidMigration } from './724-plan-import-source-uid'
import { sourcesWorkspaceMigration } from './716-sources-workspace'
import { accountDeletionMigration } from './723-account-deletion'
import { courseOwnerMigration } from './726-course-owner'
import { vaultItemVersionsMigration } from './732-vault-item-versions'
import { examAttemptLearnerMigration } from './741-exam-attempt-learner'
import { examAttemptPassedNullableMigration } from './742-exam-attempt-passed-nullable'
import { examAttemptDeletedAtMigration } from './743-exam-attempt-deleted-at'
import { examAttemptAnswersMigration } from './744-exam-attempt-answers'
import { xpDedupeMigration } from './727-xp-dedupe'
import { queueIndexesMigration } from './737-queue-indexes'
import { partyRaidsWorkspaceMigration } from './718-party-raids-workspace'
import { templateUpdatesMigration } from './722-template-updates-change-log-and-merge'
import { inviteAcceptedIdentityMigration } from './725-invite-accepted-identity'
import { sourceTrashWorkspaceMigration } from './728-source-trash-workspace'
import { databaseTemplatesMigration } from './745-database-templates'
import { guildMembersUniqueAliasMigration } from './747-guild-members-unique-alias'
import { courseDiscussionMigration } from './710-course-discussion'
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
import { studySessionBreakMinutesMigration } from './746-study-session-break-minutes'
import { focusSessionProtocolMigration } from './748-focus-session-protocol'
import { actorPreferencesMigration } from './749-actor-preferences'
import { intakeOwnerMigration } from './750-intake-owner'
import { commuteRequestIdMigration } from './764-commute-request-id'
import { captureAutoTagPatternsMigration } from './327-capture-auto-tag-patterns'
import { quickCapturesAutoTagsMigration } from './328-quick-captures-auto-tags'
import { oneTimeSecretsMigration } from './329-one-time-secrets'
import { sceneSlotBoundariesMigration } from './330-scene-slot-boundaries'
import { journalPrivacyMigration } from './332-journal-privacy'
import { practiceStudioSessionsMigration } from './337-practice-studio-sessions'
import { practiceStudioAttemptsMigration } from './338-practice-studio-attempts'
import { inkPagesMigration } from './385-ink-pages'
import { inkPresetsMigration } from './386-ink-presets'
import { readerHighlightsMigration } from './387-reader-highlights'
import { readingPositionsMigration } from './388-reading-positions'
import { readingDocPositionsMigration } from './530-reading-doc-positions'
import { deckSettingsUndosMigration } from './531-deck-settings-undos'
import { readingBookmarksMigration } from './389-reading-bookmarks'
import { pdfPagesMigration } from './390-pdf-pages'
import { sitesMigration } from './397-sites'
import { siteDatabasesMigration } from './398-site-databases'
import { siteAssetsMigration } from './399-site-assets'
import { mentionIgnoresMigration } from './289-mention-ignores'
import { linkStatsCacheMigration } from './290-link-stats-cache'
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
import { collabSeedsMigration } from './393-collab-seeds'
import { collabFlagsMigration } from './394-collab-flags'
import { searchIndexMigration } from './506-search-index'
import { partyRaidsMigration } from './561-party-raids'
import { eventResultsMigration } from './562-event-results'
import { groupLinkPreviewsMigration } from './563-group-link-previews'
import { courseShareLinksMigration } from './564-course-share-links'
import { themeCollectionsMigration } from './565-theme-collections'
import { reminderCatchupAcksMigration } from './566-reminder-catchup'
import { marketplaceMajorVersionMigration } from './612-marketplace-major-version'
import { communityItemTitleVersionMigration } from './611-community-item-title-version'
import { pageWorkspaceGuestSessionsMigration } from './606-page-workspace-guest-sessions'
import { termsMigration } from './554-terms'
import { invoicesMigration } from './555-invoices'
import { vaultShredLogVaultMigration } from './509-vault-shred-log-vault'
import { plannedBlockZoneMigration } from './516-planned-block-zone'
import { searchIndexScopeMigration } from './510-search-index-scope'
import { trustedPeersMigration } from './219-trusted-peers'
import { tutorAttendanceMigration } from './343-tutor-attendance'
import { tutorRequestCountersMigration } from './344-tutor-request-counters'
import { tutorWeeklyCapsMigration } from './345-tutor-weekly-caps'
import { inboundEndpointsMigration } from './400-inbound-endpoints'
import { tutorLifecycleMigration } from './346-tutor-lifecycle'
import { tutorBlocksMigration } from './347-tutor-blocks'
import { platformIntakeLogMigration } from './409-platform-intake-log'
import { importManifestsMigration } from './410-import-manifests'
import { ideaLinkIntegrityMigration } from './361-idea-link-integrity'
import { ideasProjectIndexMigration } from './362-ideas-project-index'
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
import { examGradingLifecycleMigration } from './271-exam-grading-lifecycle'
import { srlSessionsMigration } from './272-srl-sessions'
import { databaseAutoNumberMigration } from './277-database-auto-number'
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
import { pdfReadingOrderMigration } from './412-pdf-reading-order'
import { examPassagesMigration } from './369-exam-passages'
import { examProfileVersionPassagesMigration } from './370-exam-profile-version-passages'
import { publishToWebMigration } from './427-publish-to-web'
import { calendarFeedTokensMigration } from './428-calendar-feed-tokens'
import { examBlueprintsMigration } from './371-exam-blueprints'
import { examAttributionMigration } from './372-exam-attribution'
import { discoveredPeersMigration } from './421-discovered-peers'
import { peerIdentityMigration } from './422-peer-identity'
import { syncSessionsMigration } from './423-sync-sessions'
import { syncEventsMigration } from './424-sync-events'
import { syncListenerCursorsMigration } from './425-sync-listener-cursors'
import { syncConflictsMigration } from './426-sync-conflicts'
import { deckPauseMigration } from './429-deck-pause'
import { vacationMigration } from './430-vacation-mode'
import { siteLanguagesMigration } from './467-site-languages'
import { formEmbedsMigration } from './468-form-embeds'
import { embedSingleQuestionMigration } from './469-embed-single-question'
import { reviewApprovalsMigration } from './527-review-approvals'
import { digestRunsMigration } from './526-digest-runs'
import { digestDeliveriesMigration } from './529-digest-deliveries'
import { readingBookPagesMigration } from './532-reading-book-pages'
import { oneResponsePerMigration } from './493-one-response-per'
import { formKeyUniqueMigration } from './717-form-key-unique'
import { sitePageLanguagesMigration } from './466-site-page-languages'
import { formAttemptsMigration } from './494-form-attempts'
import { workspaceMemberActorMigration } from './431-workspace-member-actor'
import { coursePassMarksMigration } from './441-course-pass-marks'
import { courseTeachersMigration } from './442-course-teachers'
import { questionBankVersionsMigration } from './443-question-bank-versions'
import { authoringLogMigration } from './444-authoring-log'
import { cardNoteMigration } from './449-card-note'
import { cardReplaceUndoMigration } from './450-card-replace-undo'
import { deckDailyGoalMigration } from './451-deck-daily-goal'
import { cardContentVersionsMigration } from './452-card-content-versions'
import { siteNavRedirectsMigration } from './519-site-nav-redirects'
import { siteSearchNotFoundMigration } from './520-site-search-not-found'
import { savedSelectionsMigration } from './453-saved-selections'
import { inviteStatesAndCountersMigration } from './433-invite-states-and-counters'
import { principalStatesAndLimitsMigration } from './434-principal-states-and-limits'
import { deckColorMigration } from './454-deck-color'
import { peerReviewsMigration } from './480-peer-reviews'
import { pageTurnInsMigration } from './481-page-turn-ins'
import { workspacePresenceMigration } from './482-workspace-presence'
import { tutorStopNoticesMigration } from './455-tutor-stop-notices'
import { sessionNotesFollowupsMigration } from './543-session-notes-followups'
import { tutorSessionRatingsMigration } from './457-tutor-session-ratings'
import { deckPresetsMigration } from './456-deck-presets'
import { deckPresetIdentityMigration } from './533-deck-preset-identity'
import { annotationLogMigration } from './511-annotation-log'
import { highlightTrashMigration } from './512-highlight-trash'
import { sourceTrashMigration } from './683-source-trash'
import { pageTextLayersMigration } from './701-page-text-layers'
import { readingChapterSectionsMigration } from './702-reading-chapter-sections'
import { readingChapterDepthMigration } from './703-reading-chapter-depth'
import { highlightShownSnoozeMigration } from './513-highlight-shown-snooze'
import { sourcePositionWordMigration } from './514-source-position-word'
import { blockDirectionMigration } from './483-block-direction'
import { revlogZoneMigration } from './486-revlog-zone'
import { manifestUpdateNotesMigration } from './488-manifest-update-notes'
import { peerSyncModeMigration } from './490-peer-sync-mode'
import { auditChainMigration } from './491-audit-chain'
import { accessGrantsMigration } from './492-access-grants'
import { accessRevisionMigration } from './495-access-revision'
import { cardReportsMigration } from './501-card-reports'
import { lessonProgressLearnerMigration } from './503-lesson-progress-learner'
import { marketplaceModeratorsMigration } from './504-marketplace-moderators'
// Renumbered 504 -> 505 -> 515: main took 504, 505 is chain B's reservation, 511-514 are #1072's.
import { pageGrantsAndMembersMigration } from './515-page-grants-and-members'
import { collabSessionsAndRoutingMigration } from './523-collab-sessions-and-routing'
import { captureOrganizeMigration } from './524-capture-organize'
import { plannerDayStoreMigration } from './525-planner-day-store'
import { savedSearchScopeMigration } from './507-saved-search-scope'
import { pagesNoCopyMigration } from './508-pages-no-copy'
import { shareLinksMigration } from './517-share-links'
import { deckExportableMigration } from './518-deck-exportable'
import { digestSettingsMigration } from './477-digest-settings'
import { grantExpiryMigration } from './478-grant-expiry'
import { pageUnreadMigration } from './479-page-unread'
import { pageOwnershipMigration } from './435-page-ownership'
import { reviewRequestsMigration } from './473-review-requests'
import { formPrefillMigration } from './544-form-prefill'
import { memberEndDateMigration } from './545-member-end-date'
import { deckWeeklyPatternMigration } from './547-deck-weekly-pattern'
import { channelCloseMigration } from './548-channel-close'
import { channelSourceDeckMigration } from './549-channel-source-deck'
import { channelAudienceMigration } from './550-channel-audience'
import { deckChangeLogMigration } from './551-deck-change-log'
import { subscriptionEndMigration } from './552-subscription-end'
import { planHistoryMigration } from './553-plan-history'
import { examWorkspaceScopeMigration } from './608-exam-workspace-scope'
import { invoiceSettlementsMigration } from './609-invoice-settlements'
import { vaultShredProofChainMigration } from './615-vault-shred-proof-chain'
import { workspaceVaultEpochMigration } from './616-workspace-vault-epoch'
import { pageShellDigestMigration } from './661-s6d-page-shell'
import { workspaceRulesMigration } from './662-workspace-rules'
import { limitWarningLedgerMigration } from './663-limit-warning-ledger'
import { inviteMailEventsMigration } from './664-invite-mail-events'
import { inkSearchMigration } from './665-ink-search'
import { databaseStructureLockMigration } from './666-database-structure-lock'
import { courseAuthoringMigration } from './667-course-authoring'
import { itemReportsMigration } from './668-item-reports'
import { planSharesMigration } from './669-plan-shares'
import { onboardingStateMigration } from './670-onboarding-state'
import { workspaceSubscriptionsMigration } from './672-workspace-subscriptions'
import { inkRegionsMigration } from './673-ink-regions'
import { operatorActionsMigration } from './674-operator-actions'
import { captureSnapshotMigration } from './676-capture-snapshot'
import { placementResultsMigration } from './687-placement-results'
import { audioPackMarketplaceMigration } from './684-audio-pack-marketplace'
import { vaultAtRestLogMigration } from './685-vault-at-rest-log'
import { planCopiesMigration } from './686-plan-copies'
import { historyCapMigration } from './689-history-cap'
import { relationEdgesMigration } from './690-relation-edges'
import { externalLinkChecksMigration } from './691-external-link-checks'
import { homePrefsMigration } from './692-home-prefs'
import { workspaceHomeNotesMigration } from './693-workspace-home-notes'
import { workspaceHumanIdsMigration } from './694-workspace-human-ids'
import { settingsSyncWritesMigration } from './696-settings-sync-writes'
import { databasePropertyConversionsMigration } from './671-database-property-conversions'
import { announcementDeliveryMigration } from './735-announcement-delivery'
import { readingInboxMigration } from './720-reading-inbox'
import { readingQueueWorkspaceUrlKeyMigration } from './751-reading-queue-workspace-url-key'
import { marketplaceListingOwnerMigration } from './752-marketplace-listing-owner'
import { pageAssignmentsMigration } from './753-page-assignments'
import { contentTenancyExpandMigration } from './754-content-tenancy-expand'
import { actorContentExpandMigration } from './766-actor-content-expand'
import { primingSessionsMigration } from './755-priming-sessions'
import { captureAddressFormatMigration } from './756-capture-address-format'
import { deckNamePerWorkspaceMigration } from './757-deck-name-per-workspace'
import { mergeReportErrorCodeMigration } from './758-merge-report-error-code'
import { scenesWorkspaceDimensionMigration } from './760-scenes-workspace-dimension'
import { featureFlagsWorkspaceMigration } from './761-feature-flags-workspace'
import { sceneBuiltinsPerWorkspaceMigration } from './771-scene-builtins-per-workspace'
import { pagePurgeLedgerMigration } from './772-page-purge-ledger'
import { sourcesWordCountMigration } from './762-sources-word-count'
import { plannedBlockMovedMarkerMigration } from './763-planned-block-moved-marker'
import { savedSearchRunsMigration } from './765-saved-search-runs'
import { focusSessionWorkspaceScopeMigration } from './768-focus-session-workspace-scope'
import { focusSessionNoteWorkspaceScopeMigration } from './773-focus-session-note-workspace-scope'
import { masteryKeyWorkspaceMigration } from './774-mastery-key-workspace'
import { masteryLearnerExpandMigration } from './780-mastery-learner-expand'
import { promotedProjectWorkspaceBackfillMigration } from './775-promoted-project-workspace-backfill'
import { billingQuotesMigration } from './776-billing-quotes'
import { revlogActorAttributionMigration } from './778-revlog-actor-attribution'
import { skillsCatalogKeysMigration } from './782-skills-catalog-keys'

import { courseStaffGrantsMigration } from './777-course-staff-grants'
import { readingPrefsPerWorkspaceMigration } from './785-reading-prefs-per-workspace'
import { commitmentsOwnerMigration } from './793-commitments-owner'
import { taskItemsWontDoColumnMigration } from './794-task-items-wont-do-column'
import { cardLearnerStateMigration } from './795-card-learner-state'
import { cardAttemptImageActorMigration } from './796-card-attempt-image-actor'
import { invoiceCreditAppliedMigration } from './797-invoice-credit-applied'
import { promoCodesMigration } from './798-promo-codes'
import { spendingCapMigration } from './799-spending-cap'
import { refundRequestsMigration } from './800-refund-requests'
import { chargeDisputesMigration } from './801-charge-disputes'
import { priceChangeAnnouncementsMigration } from './802-price-changes'
import { standingDiscountsMigration } from './803-standing-discounts'
import { plannerDayStoreLearnerMigration } from './804-planner-day-store-learner'
import { savedExamPlanLearnerMigration } from './805-saved-exam-plan-learner'
import { examPlanAcceptLearnerMigration } from './806-exam-plan-accept-learner'
import { plannedBlockLearnerMigration } from './807-planned-block-learner'
import { personalActivityOwnerMigration } from './808-personal-activity-owner'
import { focusPairingsMigration } from './809-focus-pairings'
import { localWorkspaceBackfillMigration } from './810-local-workspace-backfill'
import { workspaceNullableRebuildMigration } from './816-workspace-nullable-rebuild'
import { examWorkspaceNullableRebuildMigration } from './817-exam-workspace-nullable-rebuild'
import { authPasswordMigration } from './818-auth-password'
import { legalHoldInstallRowMigration } from './820-legal-hold-install-row'
import { focusSessionMovesMigration } from './812-focus-session-moves'
import { xpEventsOwnerMigration } from './813-xp-events-owner'
import { streaksLearnerMigration } from './814-streaks-learner'
import { focusSessionMovesPlannedMinutesMigration } from './815-focus-session-moves-planned-minutes'
import { courseProjectStageProgressMigration } from './811-course-project-stage-progress'
import { taskTimeLogsWorkspaceMigration } from './784-task-time-logs-workspace'
import { prototypeSessionActorMigration } from './781-prototype-session-actor'
import { captureMailAddressOwnerMigration } from './789-capture-mail-address-owner'
import { revlogWorkspaceBackfillMigration } from './786-revlog-workspace-backfill'
import { studyDayOwnerMigration } from './787-study-day-owner'
import { journalTombstoneOwnerKeyMigration } from './790-journal-tombstone-owner-key'
import { taskItemsWorkspaceMigration } from './788-task-items-workspace'
import { journalEntryOwnerMigration } from './783-journal-entry-owner'
import { auditChainScopeMigration } from './767-audit-chain-scope'
import { offlineExamPacksWorkspaceMigration } from './769-offline-exam-packs-workspace'
import { curriculumTenancyExpandMigration } from './770-curriculum-tenancy-expand'
import { taskTemplatesMigration } from './736-task-templates'

export const MIGRATIONS: readonly Migration[] = [
  // stood for every learner on the course. Reserved number 503 (docs/migrations/reserved.md).
  // COL-122 search index. Renumbered 484 -> 506 at merge (docs/migrations/reserved.md).
  // Which vault an erase destroyed. Reserved number 509 (docs/migrations/reserved.md).
  // Lane L6 (spec 18.51, 18.75). Renumbered 460-463 -> 511-514 at merge (docs/migrations/reserved.md).
  // A planned block's own timezone (spec 19). Number 516, allocated in writing.
  // Share links (spec 11 PRM-100), number 517 allocated in writing.
  // Deck export permission (spec 10.104 PRK-002), number 518 allocated in writing.
  // Capture organize (spec 17.26 and 17.29): folders, merge record, source library.
  // AMB-501/504/506 planner day store, claimed as 525 in #1456.
  // Collaboration digest runs (spec 09 COL-039), number 526.
  // Review rules and version-bound approvals (spec 09 COL-038), number 527.
  // Exam sitting diacritics policy (spec 24 ARE-041), renumbered 526 -> 528 at merge: 526 is digest runs.
  // Digest deliveries (spec 09 COL-039 rule 5), number 529.
  // Document positions (main), number 530.
  // The way back from a deck settings reset (spec 10.101 RSD-001.7), number 531.
  // A fixed-layout book's pages (18/25 EPB-004), number 532 (renumbered from 531 on merge: main took 531).
  // Deck presets get an identity a sync recognises, number 533.
  // A page's own footer line and header date (spec 06 DSG-14600, DSG-14201), number 534 (renumbered from 533 on merge: main took 533).
  // A certificate names its learner (22.9 REL-1003), number 536: 535 is the feature flags migration.
  // Form prefill marks (spec 14.15 FPF-002 rule 3), number 544 (renumbered from 530 on merge: 530 is document positions).
  // A member's access that lapses on a stated date (MXP-001, spec 15.107), number 545 (renumbered from 536 on merge: 536 is certificate-learner-key).
  // Deck weekly pattern of normal, lighter and rest days (spec 10.84 LWD-001), number 547.
  // A closed share channel takes no further versions (spec 11). Number 548, renumbered from the branch's old number into this lane's block.
  // A channel remembers the deck it was published from (spec 11). Number 549, renumbered from the branch's old number into this lane's block.
  // A channel's audience counts (spec 11). Number 550, renumbered from the branch's old number into this lane's block.
  // A deck's change log in plain words (spec 10.52 CHS-001). Number 551, renumbered from the branch's old number into this lane's block.
  // A subscription's end date (spec 11). Number 552, renumbered from the branch's old number into this lane's block.
  // PLN-186 plan history. Renumbered 527 -> 553 at merge: main's 527 is review approvals.
  // Batch community-catalogue (spec 21 SOC-1404, SOC-1406, SOC-1707, LMS-147, MKT-1400).
  // Renumbered 518-522 -> 561-565 at merge: 518 is deck export, 519 and 520 are the site nav and
  // search-not-found pair, and the ceiling on main is 547. Numbers from the 561-575 block.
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
  examGradingLifecycleMigration,
  srlSessionsMigration,
  databaseAutoNumberMigration,
  pageTemplateVersionsMigration,
  navPinsMigration,
  pageTemplateApplicationsMigration,
  mentionIgnoresMigration,
  linkStatsCacheMigration,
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
  captureAutoTagPatternsMigration,
  quickCapturesAutoTagsMigration,
  oneTimeSecretsMigration,
  sceneSlotBoundariesMigration,
  journalPrivacyMigration,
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
  studyCapacityMigration,
  prepPlanVersionsMigration,
  scenePrefsMigration,
  ideaLinkIntegrityMigration,
  ideasProjectIndexMigration,
  quoteOfDayMigration,
  examCorpusMigration,
  examProfileVersionCorpusMigration,
  examPassagesMigration,
  examProfileVersionPassagesMigration,
  examBlueprintsMigration,
  examAttributionMigration,
  captureClientIdMigration,
  inkPagesMigration,
  inkPresetsMigration,
  readerHighlightsMigration,
  readingPositionsMigration,
  readingBookmarksMigration,
  pdfPagesMigration,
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
  discoveredPeersMigration,
  peerIdentityMigration,
  syncSessionsMigration,
  syncEventsMigration,
  syncListenerCursorsMigration,
  syncConflictsMigration,
  publishToWebMigration,
  calendarFeedTokensMigration,
  deckPauseMigration,
  vacationMigration,
  workspaceMemberActorMigration,
  inviteStatesAndCountersMigration,
  principalStatesAndLimitsMigration,
  pageOwnershipMigration,
  coursePassMarksMigration,
  courseTeachersMigration,
  questionBankVersionsMigration,
  authoringLogMigration,
  cardNoteMigration,
  cardReplaceUndoMigration,
  deckDailyGoalMigration,
  cardContentVersionsMigration,
  savedSelectionsMigration,
  deckColorMigration,
  tutorStopNoticesMigration,
  deckPresetsMigration,
  tutorSessionRatingsMigration,
  formOpeningScheduleMigration,
  sitePageLanguagesMigration,
  siteLanguagesMigration,
  formEmbedsMigration,
  embedSingleQuestionMigration,
  reviewRequestsMigration,
  digestSettingsMigration,
  grantExpiryMigration,
  pageUnreadMigration,
  peerReviewsMigration,
  pageTurnInsMigration,
  workspacePresenceMigration,
  blockDirectionMigration,
  revlogZoneMigration,
  manifestUpdateNotesMigration,
  peerSyncModeMigration,
  auditChainMigration,
  accessGrantsMigration,
  oneResponsePerMigration,
  formAttemptsMigration,
  accessRevisionMigration,
  // Grading lifecycle (ARE-040..054), number 271.
  // Deactivating a member (spec 15.55), number 320.
  // Lane A6 (spec 08 ambient focus, spec 37 site blocking). Numeric
  // order; the block is 301-306 and nothing registers above 372.
  // Reading order per page (spec 18/07 RAX-003), number 412.
  // Lane L12 (spec 20 courses, LMS-205). Reserved block 441-448; 441 is the pass mark and
  // 442 the teaching roster.
  // Lane 12 (spec 20.21, LMS-210): question banks, their versions, and the version a course pins.
  // Digest settings (spec 09 COL-039), number 477.
  // A text direction per block (spec 09 COL-1210), number 483, free on main. The column is
  // nullable, so an upgraded database reads every existing block as auto.
  // UPN-001 publisher update note (spec 10.112), number 488, free on main.
  // Lane 11b (spec 10.108, RCE-001/RCE-002): reports a subscriber files against a shared card.
  // Reserved number 501 (docs/migrations/reserved.md).
  cardReportsMigration, // Fix: a completion belongs to a learner. lesson_progress was unique on lesson_id alone, so one row
  lessonProgressLearnerMigration,
  marketplaceModeratorsMigration,
  searchIndexMigration,
  savedSearchScopeMigration,
  pagesNoCopyMigration,
  vaultShredLogVaultMigration,
  searchIndexScopeMigration,
  annotationLogMigration,
  highlightTrashMigration,
  highlightShownSnoozeMigration,
  sourcePositionWordMigration,
  pageGrantsAndMembersMigration,
  plannedBlockZoneMigration,
  shareLinksMigration,
  deckExportableMigration,
  siteNavRedirectsMigration,
  siteSearchNotFoundMigration,
  // Collaboration sessions and notification routing (spec 09). Number 523.
  collabSessionsAndRoutingMigration,
  captureOrganizeMigration,
  plannerDayStoreMigration,
  digestRunsMigration,
  reviewApprovalsMigration,
  examAttemptDiacriticsPolicyMigration,
  digestDeliveriesMigration,
  readingDocPositionsMigration,
  deckSettingsUndosMigration,
  readingBookPagesMigration,
  deckPresetIdentityMigration,
  pageFooterHeaderDateMigration,
  featureFlagsMigration,
  certificateLearnerKeyMigration,
  sessionNotesFollowupsMigration,
  formPrefillMigration,
  memberEndDateMigration,
  deckWeeklyPatternMigration,
  channelCloseMigration,
  channelSourceDeckMigration,
  channelAudienceMigration,
  deckChangeLogMigration,
  subscriptionEndMigration,
  planHistoryMigration,
  termsMigration,
  invoicesMigration,
  partyRaidsMigration,
  eventResultsMigration,
  groupLinkPreviewsMigration,
  courseShareLinksMigration,
  themeCollectionsMigration,
  // RMD-005 reminder catch-up dismissals. Renumbered 528 -> 566 at merge: 528 is main's exam
  // attempt diacritics policy.
  reminderCatchupAcksMigration,
  pageWorkspaceGuestSessionsMigration,
  learnerStudyStateMigration,
  // The workspace an exam profile, its sittings and its packs belong to. Renumbered 543 -> 608 at
  // merge: 543 is main's session-notes-followups and 607 is main's learner-study-state.
  examWorkspaceScopeMigration,
  invoiceSettlementsMigration,
  // Installed community themes (spec 07.03 MKT-701), number 610 (renumbered from 537 at merge; 609 was main's highest).
  onlineThemesMigration,
  // A community item's title and version (SOC-701), number 611: the marketplace governance screen needs
  // both to show a listing. Additive and nullable; the read side states a fallback for older rows.
  communityItemTitleVersionMigration,
  // A listing's own major version (07/MKT-903 rule 3): a major update never applies on its own. Without
  // this entry an existing database never gets marketplace_listings.major or marketplace_installs.major,
  // while a fresh one gets both from schema.ts and looks fine.
  marketplaceMajorVersionMigration,
  // Who wrote a collaboration op (spec 09 COL-010 rule 5): the activity entry needs a person and the
  // replica id is a browser. Nullable, so old rows read as unknown rather than guessed. Number 613
  // (written as 540 on the co-editing branch; 611 and 612 went to #1945 while this was in review).
  collabOpsActorMigration,
  // Capture idempotency records and the automatic merge log (spec 17.8 CRL-001, CRL-003, CRL-004).
  captureInputsAndMergeLogMigration,
  // An erase record that can be checked (spec 27 ENC-1210): the plan that ran, its digest, and the
  // link to the row before. Number 615, the next free number above main's 614.
  vaultShredProofChainMigration,
  // The workspace vault epoch and the key wraps a member removal retires (spec 27 ENC-294).
  // Number 616, the next free number above 615.
  workspaceVaultEpochMigration,
  // Break time past the 40 percent cap on a focus session record (spec 08 AMB-2504 rule 4).
  sessionAwaySecondsMigration,
  // Tax exemption claims, filed pending and verified or rejected once (spec 15.45 TXE-001).
  // Number 618, the next free number above 617.
  taxExemptionClaimsMigration,
  // The capture mail receiver's five tables (spec 17.04 EML-001..004, 17.12 WFD-007, WFD-008).
  // Number 619, the next free number above 618.
  captureMailMigration,
  // The conversion a capture keeps: per-kind losses, the state and the two character counts
  // (spec 17.09 CNV-001, CNV-007). Number 620, renumbered off 619 at merge: lane 19's capture mail
  // tables took 619 first (035ed139).
  captureConversionMigration,
  // One row per automation run the plan's monthly quota refused (AUE-009 rules 5 to 7, spec 14.5).
  // Number 621, the next free number above 620.
  automationRunDropsMigration,
  // The vault epoch: every sealed content row says which epoch sealed it, so a device the owner
  // removes stops being able to open what it sealed (D1, D2). Number 622, reserved for S6.
  vaultContentEpochMigration,
  // The workspace an exam template belongs to (B4). Number 623, reserved for S8: one text column,
  // defaulted to the install's own workspace so rows written before it keep the scope they have.
  examTemplateWorkspaceMigration,
  // Pending reminders for an exam date (C3). Number 624, reserved for S9: one table of what will
  // fire and when, rewritten when the date moves.
  examDateRemindersMigration,
  // Integrity events and consent for a sitting (C7). Number 625, reserved for S10; one migration
  // covers both of its tables and is idempotent.
  examIntegrityEventsMigration,
  // Disputes, their decisions and the flags behind them (C4). Number 626, reserved for S11.
  examDisputesMigration,
  // Certificates issued for a result (C10). Number 627, reserved for S11.
  examCertificatesMigration,
  // A session names the plan block it ran on, and a block remembers how it went (F13). Number 628,
  // reserved for S1: four additive columns, no foreign key, because a block row is replaced by day key.
  focusBlockLinkMigration,
  // The server-side capture queue (CRL-007). Number 629, section 3 slice S2: a row per queued
  // capture so two browsers draining at once are ordered against each other and a parked item is
  // visible from any device.
  captureQueueMigration,
  // When a held-mail notice was last due for an address (EML-004 rule 4, CAP-21). Number 631,
  // section 3 slice S18: the receiver records the moment so the client shows one notice a day.
  captureMailNotifiedMigration,
  // The image a capture keeps (OCR-001 rule 2). Number 632, section 3 slice S11: base64 text for the
  // reason form_upload_blobs is, keyed by the outbox client id so a retried upload returns its row.
  captureAttachmentsMigration,
  // A capture made in a private window says so (CAP-27). Number 640, section 4 slice S11: the column
  // the inbox badge reads and the sync export skips.
  capturePrivateContextMigration,
  // Where a capture came from: the surface it was made on, the share app and the mail sender
  // (CAP-35). Number 641, section 4 slice S24.
  captureProvenanceMigration,
  // The fake credential system is gone: personal API tokens authenticated nothing (api_keys is the
  // real one). Number 642, section 4 slice S56: drops the api_tokens table 097 created.
  dropApiTokensMigration,
  // Page shell change digest and dismissals (PAGE-2). Number 661, section 6 slice S6-D.
  pageShellDigestMigration,
  // Workspace suspension, legal hold, terms and acceptances (WS-1). Number 662, section 6 slice S6-E.
  workspaceRulesMigration,
  // Limit warning ledger and invitation mail events (WS-2). Numbers 663 and 664, section 6 slice S6-E.
  limitWarningLedgerMigration,
  inviteMailEventsMigration,
  // Handwriting in search: the notebooks the reader opted in and their recognized text (SRCH-1). Number 665.
  inkSearchMigration,
  // Structure lock on a database (LEARN-1). Number 666, section 6 slice S6-I.
  databaseStructureLockMigration,
  // Course authoring: changelog, release note, feedback inbox (LEARN-2). Number 667.
  courseAuthoringMigration,
  // Item reports: a wrong answer reported from the exam surface (LEARN-2). Number 668.
  itemReportsMigration,
  // Plan shares and invites (PLN-230 to PLN-237). Number 669, section 6 slice S6-J (LIB-1).
  planSharesMigration,
  // Onboarding state (COL-151 rule 9). Number 670, section 6 slice S6-J (LIB-2, ONB-1).
  onboardingStateMigration,
  // A database property type change with a plan and an undo (LEARN-1). Number 671.
  databasePropertyConversionsMigration,
  // The workspace subscription row the billing modules read (SUB-1). Number 672, section 6 slice S6-L.
  workspaceSubscriptionsMigration,
  // The operator console's action record (OPS-1). Number 674, section 6 slice S6-F.
  // Ink regions: labelled rectangles on an ink page (ZNE-001..008). Number 673, section 6 slice S6-Q.
  inkRegionsMigration,
  operatorActionsMigration,
  // Cleaned source kept for thirty days, its setting and purge audit (SNAP-1). Number 676, slice S6-L.
  captureSnapshotMigration,
  // Reading source trash. Number 683, section 5 slice S5-RV5j: one snapshot row per deleted source.
  sourceTrashMigration,
  // Sound pack marketplace: listings and versions (AUDIO-1). Number 684, slice S6-AC.
  audioPackMarketplaceMigration,
  vaultAtRestLogMigration,
  // A shared plan copied into the viewer's account (LIB-1). Number 686, slice S6-AD.
  planCopiesMigration,
  // Learner placement results (ONB-1, LMS-081). Number 687, slice S6-AN.
  placementResultsMigration,
  // A stored size cap on one page's history (VRS-007). Number 689, slice S6-X.
  historyCapMigration,
  // Stored relation edges for pins, backfilled from page_relations (KNW-531). Number 690, slice S6-X.
  relationEdgesMigration,
  // External link check results (PAGE-2). Number 691, section 6 slice S6-AJ.
  externalLinkChecksMigration,
  // Per-person home layout, landing and note dismissals (PAGE-2). Number 692, slice S6-AJ.
  homePrefsMigration,
  // The admin-written workspace home note (PAGE-2). Number 693, slice S6-AJ.
  workspaceHomeNotesMigration,
  // Human readable page id format and counter (PAGE-2). Number 694, slice S6-AJ.
  workspaceHumanIdsMigration,
  settingsSyncWritesMigration,
  // The text layer of a page, native or recognized (TLR-003). Number 701, section 5 slice S5-RV5w:
  // one row per revision, with the word boxes in page space and TLR-008's stale mark.
  pageTextLayersMigration,
  // The section tree inside a stored chapter (section 5 slice S5-RV5x). Number 702: one nullable JSON column, so an
  // imported book's contents list shows its own headings instead of one row per spine file.
  readingChapterSectionsMigration,
  // The depth a chapter's book navigation nests it at (section 5 slice S5-RV5B). Number 703: one nullable integer,
  // so a reopened book keeps the nesting the nav document declared, which the stored Markdown cannot reproduce.
  readingChapterDepthMigration,
  // One row per task import (spec 19.08). Number 705.
  importBatchesMigration,
  // Course discussion: questions, answers, removals, appeals, reports and the search index
  // (spec 20.9, LMS-100 to LMS-103). Number 710, the number the link lane released.
  courseDiscussionMigration,
  // Page aliases a person writes (KNW-282, spec 05.15). Number 711: the normalized form of every
  // alias, so a clash is decided on the rule the link resolver matches on. Additive, backfilled.
  pageAliasesMigration,
  // Card references in the link index (KNW-320, spec 05.13). Number 712: the read by (kind, id) that
  // a card's own surface uses to say which pages reference it. Additive, no row rewritten.
  linkCardTargetsMigration,
  // The subject skill graph the editor draws (spec 05.26 KNW-351). Number 713: three new tables, nothing existing changes.
  skillSubjectGraphMigration,
  // Teaching systems per course (spec 20, LMS). Number 715, not 714: the coherence-priming lane
  // registered 714 first, and the ids must stay strictly increasing for assertMigrationOrder.
  teachingSystemsMigration,
  // The workspace a reading source belongs to. Number 716: one defaulted column on `sources`.
  sourcesWorkspaceMigration,
  // The versions a private vault item keeps (spec 27.39 ENC-380). Number 732: one new table, two
  // The two form indexes become unique (FRS-004 rule 2, ORP-001). Number 717: de-duplicates
  // first, oldest row per key survives, then recreates both indexes as unique.
  formKeyUniqueMigration,
  // The workspace a party raid belongs to. Number 718 (provisional): one defaulted column on `party_raids`.
  partyRaidsWorkspaceMigration,
  // The reading inbox (spec 18/06 RWF-009). Number 720: one new table, `reading_queue`, and its two indexes.
  readingInboxMigration,
  // Template updates, the change log and the merge (spec 49.05). Number 722, from the ledger.
  templateUpdatesMigration,
  // Account deletion: requests, runs, pauses and the audit row (spec 22.17). Number 723,
  // provisional: the lanes in flight took 717 to 722.
  accountDeletionMigration,
  // The UID an imported plan block came from, allocated to #3742. Number 724, from the ledger.
  planImportSourceUidMigration,
  // Who accepted a workspace invite, from what the server knew (issue #3934). Number 730, provisional:
  // three nullable columns and a backfill that marks what it cannot resolve instead of guessing.
  inviteAcceptedIdentityMigration,
  // Course owner for the deletion pause. Number 726, provisional, after 723.
  courseOwnerMigration,
  // The key that makes an XP award land once (a lesson completion a client can clear and set
  // again). Number 727: 717 went to the form keys above and every number from 719 to 726 is
  // claimed by another branch, so this takes the next free one. One nullable column and one
  // partial unique index on `xp_events`.
  xpDedupeMigration,
  // The workspace a trashed source belonged to. Number 728: one defaulted, indexed column on
  // `source_trash`, backfilled from the snapshot where the snapshot carries the value. It exists so
  // a trash listing filters on a column instead of reading `snapshot.source.workspace_id`.
  sourceTrashWorkspaceMigration,
  // The plan snapshot a share was published with. Number 730: one nullable column on `plan_shares`,
  // settled from 725 after main registered `invite-accepted-identity` on 725.
  planShareSnapshotMigration,
  // indexes, nothing existing touched.
  vaultItemVersionsMigration,
  // (spec 20.19, LMS-194, LMS-196, LMS-198, LMS-199). Number 735, provisional.
  announcementDeliveryMigration,
  // Task templates (spec 19.6, PLN-151). Number 736: one new table and its last-used index.
  taskTemplatesMigration,
  // The two indexes the hot reads were missing (#3159 rows 11 and 12). Number 737: renumbered
  // off 717, which main holds for `form-key-unique`.
  queueIndexesMigration,
  // Who sat an exam attempt. Number 741: one nullable column on `course_exam_attempts`, so a second
  // learner on the same database stops inheriting the first one's score, count and retake limit.
  examAttemptLearnerMigration,
  // An attempt that is a score only. Number 742: `course_exam_attempts.passed` becomes nullable, so a
  // course that states no pass mark stores "no result" instead of a fail against a default of 0.8.
  examAttemptPassedNullableMigration,
  // A learner can delete an attempt. Number 743: one nullable `deleted_at` on `course_exam_attempts`,
  // so a delete is a mark the learner can take back for ten seconds instead of a row that is gone.
  examAttemptDeletedAtMigration,
  // The learner's own answers per attempt. Number 744: one nullable JSON column on
  // `course_exam_attempts`, null on every earlier row, so a review can show what was written.
  examAttemptAnswersMigration,
  // Database and row templates (spec 03.19, DBS-075..084). Number 745: two new tables. 721 was
  // reserved for this lane, but 720 and 722 landed on main while it was open, so the ledger's next
  // free number above main's 744 is what it takes.
  databaseTemplatesMigration,
  // The break length a study session was run at. Number 746, from the ledger: 727 collided with
  // main's xp-dedupe, so this head renumbered and the ledger row is the claim.
  studySessionBreakMinutesMigration,
  // One guild per person, kept by the database (issue #3954). Number 747: 729 collided with
  // main while this was open, so it renumbers to main's next free number. It refuses to run
  // while two rows share an alias, names them, and leaves the choice of survivor to a human;
  // then it makes the alias unique. Exact alias, matching every repo's comparison.
  guildMembersUniqueAliasMigration,
  // The pre-session phone protocol a focus session began with (#2311). Number 748: one nullable
  // JSON column on `focus_sessions`, so the five toggles on /focus record instead of storing
  // nothing. Nothing gates on it and no earlier row is backfilled.
  focusSessionProtocolMigration,
  // Per-actor preferences: theme, haptics and the collapsed sidebar groups in their own table, so a
  // member session can carry them without touching the install-wide `user_settings` row that holds
  // the owner's AI key. Number 749, the ledger's next free number. The backfill copies the owner's
  // three values in and is idempotent (`ON CONFLICT DO NOTHING`).
  actorPreferencesMigration,
  // Intake ownership: one owner column on the intake log and on the import manifests, backfilled
  // from `owner_identity`, so a batch id or a clear can no longer reach another principal's rows.
  // Number 750, the ledger's next free number above 749.
  intakeOwnerMigration,
  // Make duplicate URL keys unique within, not across, workspace inboxes.
  readingQueueWorkspaceUrlKeyMigration,
  // The workspace that published a marketplace listing, so only it can unpublish (#5751). Number
  // 752, the ledger's next free number. Nullable with no backfill: no earlier row knows its
  // publisher, and the install owner keeps the rows that say nothing.
  marketplaceListingOwnerMigration,
  // The assignment a page is turned in to, so the teachers and the deadline are the assignment's and
  // not the request's (#5695). Number 753, allocated in docs/migrations/reserved.md.
  pageAssignmentsMigration,
  // One nullable `workspace_id` on the thirteen content tables of `schema/01-content.ts`, backfilled
  // only where a single workspace makes the answer knowable (#2421, MIG-002 expand step). Number 754,
  // the ledger's next free number above 753.
  contentTenancyExpandMigration,
  // Finished paced-breathing sessions (the Coherence Priming write path). Number 755, the ledger's
  // next free number. One table plus one index, additive and idempotent; no backfill, because the
  // studio stored nothing before it and there is no session to invent.
  primingSessionsMigration,
  // A check and not a change: every stored capture address has the format the app issues. Number
  // 756: 727 collided with main's xp-dedupe and 755 with its priming-sessions while this was open, so
  // it takes the ledger's next free number. Writes nothing; a failure names the rows to revoke and re-issue.
  captureAddressFormatMigration,
  // A deck name is unique inside a workspace, not across the install, so two workspaces can each
  // hold "Biology" (#2421). Number 757: 755 and 756 were taken above this branch. No data fix - the
  // old index was stricter than the new one.
  deckNamePerWorkspaceMigration,
  // A merge report keeps a code beside the message the caught error carried, so the sync card can
  // say it in the person's language and keep the message as a technical detail (#6445 class 2).
  mergeReportErrorCodeMigration,
  // One nullable `workspace_id` on the three ambient-scene tables, backfilled only where a single
  // workspace makes the answer knowable (#6955). Number 760: 758 and 759 went to the drafts that
  // already held them, so this takes the number the integration lead allocated. Step 1 of two; NOT
  // NULL needs every function in `repos/scenes.ts` to take a required scope first.
  scenesWorkspaceDimensionMigration,
  // A feature flag belongs to a workspace, and its key is `(workspace_id, name)` (#6956). Number
  // 761: the number the 760 entry already reserved for this table, so it is taken here rather than
  // skipped again.
  featureFlagsWorkspaceMigration,
  // The length of a reading source in words, stored on the row so the shelf can show a size
  // without reading every document body (#5806). Number 762: 761 is skipped because 760's own
  // comment refers to `feature_flags` taking it and another lane was about to take it for the
  // `planned_blocks` marker; a contested number is worse than a skipped one.
  sourcesWordCountMigration,
  // A moved block says which day and slot the template put it on, so the weekly rebuild keeps it
  // where the person moved it instead of deleting it and placing the block back (#5598). Number 763:
  // 761 is skipped and 762 landed on main while this branch was open.
  plannedBlockMovedMarkerMigration,
  // The id a commute POST carries so a resend of a round that already landed grades nothing
  // (#2953). One nullable column and a unique index. Number 764: main holds 750 for
  // `intake-owner`, so this takes the next free number above main's 762 and the row is in
  // docs/migrations/reserved.md.
  commuteRequestIdMigration,
  // The table that counts saved-search runs, so a saved search cannot be replayed without end
  // (#6819, COL-435, USE-001). Number 765: the draft carried 758, which main uses for
  // `merge-report-error-code`; 763 and 764 were free and this took the number the batch plan
  // recorded, so no head can be holding it in a conversation.
  savedSearchRunsMigration,
  // One nullable `workspace_id` on the seven tables that hold a person's own rows (goals, habits,
  // quotes, ideas, palaces, focus_allowlists, focus_blocklist), and a nullable `actor_id` on the two
  // focus tables, which follow focus_sessions (#2421, MIG-002 expand step). Number 766, the ledger's
  // next free number above 765.
  actorContentExpandMigration,
  auditChainScopeMigration,
  // The focus-session record's workspace dimension, so the session routes can say whose record they
  // read or delete (#5493). One nullable column and one index, no backfill: an old record belongs to
  // the install and stays readable exactly as it was. Number 768: 766 is the content expand
  // (#7337) and 767 the audit chain's, both ahead of this one. Recorded in docs/migrations/reserved.md.
  focusSessionWorkspaceScopeMigration,

  // Offline exam packs family: a nullable workspace_id on the forty-one tables that hold a
  // person's own rows (#2421, MIG-002 expand step). Number 769: 766 is the content expand,
  // 767 the audit chain's and 768 the focus-session record's.
  offlineExamPacksWorkspaceMigration,
  // A curriculum row says which workspace owns it, so a read of the tree can name one (#7074).
  curriculumTenancyExpandMigration,
  // A built-in scene is one row per workspace, so the key is `(workspace_id, id)` and the same for
  // the slot and hidden tables (#7052). Number 771: 770 is the curriculum expand on its own branch.
  sceneBuiltinsPerWorkspaceMigration,
  // The purge ledger outlives the page it names, so a restore can honour a purge (#6092). Number
  // 772: 771 is the scene built-ins on its own branch.
  pagePurgeLedgerMigration,
  // The session note's workspace dimension, so the note routes can say whose note they read, edit or
  // delete (#5493). One nullable column, one index, and a backfill that copies only what the row
  // already knows: a note with a session takes that session's workspace, and an unattached note
  // stays the install's. Number 773: this first went up as 769, which landed on main as the offline
  // exam packs' (#2421) while this pull request was open; 770 is the curriculum expand's on its own
  // branch and 771 and 772 are the scene built-ins' and the purge ledger's. Recorded in
  // docs/migrations/reserved.md.
  focusSessionNoteWorkspaceScopeMigration,
  // The mastery row's key moves off the skill alone and onto the skill inside a workspace (#7072):
  // `mastery_skill_idx` said one row per skill for the whole install, so the second workspace's
  // first write hit the other workspace's row and was dropped by `onConflictDoNothing`. Two partial
  // indexes instead of one composite key, because SQLite treats every NULL as distinct and the
  // install-scope row still needs to be one per skill. No backfill: a NULL workspace row stays the
  // install's own. Number 774: 773 is the session note's, landed. Recorded in
  // docs/migrations/reserved.md.
  masteryKeyWorkspaceMigration,
  // A project promoted from an idea takes the workspace of that idea (#7636). Until the fix in the
  // same change, the promotion wrote its `projects` row with no workspace at all, so a project grown
  // from a workspace's idea was attributed to the install and vanished from that workspace's list.
  // The row carries `idea_id`, and the idea carries its workspace, so the attribution is recovered
  // rather than guessed; a project with no idea, or an idea with none, is left as it is. Number 775:
  // 774 is the mastery key's, landed. Recorded in docs/migrations/reserved.md.
  promotedProjectWorkspaceBackfillMigration,
  // 776: written quotes, on its own table and its own number, taken because 775 is the promotion
  // backfill above (#7636, landed first). Additive and idempotent.
  billingQuotesMigration,

  // 777: a staff seat that names the courses it covers (#7580). One table, no backfill.
  courseStaffGrantsMigration,
  // Who graded a card, so a member seat's review is its own (#6794). One nullable `actor_id` on
  // `revlog` and on `revlog_undos`, never backfilled: a row written before the column is not
  // attributable and stays NULL. Number 778: this first went up as 774, then 776, and each was
  // taken by another lane while the pull request was open - 774 by the mastery key (#7072) and 776
  // by the written quotes (#7626); 775 is the promoted-project backfill and 780 is the
  // mastery-learner expand that consumes this column, which moved off 777 when the course staff
  // grants took that number. Recorded in docs/migrations/reserved.md.
  revlogActorAttributionMigration,
  // Whose capture it is, and what it should be called. Reserved number 779 (docs/migrations/reserved.md).
  captureOwnerAndTitleMigration,

  // The mastery row gains a learner, and its keys grow to name one (#7072). Expand only: the column
  // is nullable, the rows that exist keep a NULL learner and keep exactly the meaning they have
  // today, and the contract step follows the data owner's decision about the blended rows. Number
  // 780: 774 is the mastery key's, 775 the promoted-project backfill's (#7636), 776 the billing
  // quotes table's (#7626), 777 the course staff grants table's (#7580), 778 the revlog actor
  // attribution's (#6794) and 779 the capture owner columns' (#2827), all landed or reserved.
  // Recorded in docs/migrations/reserved.md.
  masteryLearnerExpandMigration,

  // 781: whose prototype session it is (#7089). One nullable `actor_id` on the session ledger and
  // one index, no SQL backfill because the install owner's handle is not a row in the database.
  // Recorded in docs/migrations/reserved.md.
  prototypeSessionActorMigration,

  // The skills catalog's keys name a workspace (#7707). Until this, `skills_name_idx` was unique on the
  // name alone and `skill_edges_pair_idx` on the pair alone, so two workspaces could not both hold a
  // skill called "Fractions" - a write that refuses on a row the writer cannot see. No data and no
  // backfill: the narrowed keys constrain a subset of the rows the old ones did. Number 782.
  skillsCatalogKeysMigration,

  // 783: whose journal entry it is (#7736). One nullable `user_id` and the day key split into a
  // partial index per shape, no backfill because a pre-existing entry carries nothing that says who
  // wrote it and is shown to nobody rather than attributed by guess. Recorded in
  // docs/migrations/reserved.md.
  journalEntryOwnerMigration,

  // 784: tracked time says whose it is (#2421). One nullable `workspace_id` and one index on
  // `task_time_logs`; the backfill copies the task's workspace when `task_items` has that column,
  // which today it does not. Recorded in docs/migrations/reserved.md.
  taskTimeLogsWorkspaceMigration,

  // 785: the reader's settings belong to a workspace (#7771). `reading_prefs` was keyed on the literal
  // `'default'`, one row for the install, so one seat's font changed the other seat's screen. The key
  // becomes the workspace id, `'local'` for an install with no workspace row, and the existing row
  // moves to the install's one workspace where there is exactly one. Table rebuild: SQLite cannot
  // alter a primary key. Recorded in docs/migrations/reserved.md.
  readingPrefsPerWorkspaceMigration,

  // 786: the revlog workspace backfill (#7771). Data only, no DDL: a review row written before
  // `revlog.workspace_id` existed takes the workspace of the card it graded (the card's own, else the
  // card's deck's - the same COALESCE the review service resolves when it inserts), and stays NULL
  // when neither names one. Recorded in docs/migrations/reserved.md.
  revlogWorkspaceBackfillMigration,

  // 787: whose study day it is (#7803). One nullable `user_id` and the day key split into a partial
  // index per shape, no backfill because a pre-existing day carries nothing that says who wrote it
  // and is shown to nobody rather than attributed by guess. Recorded in docs/migrations/reserved.md.
  studyDayOwnerMigration,

  // 788: which workspace a task belongs to (#7840). One nullable `workspace_id`, backfilled from the
  // task's project where the project names one, and left NULL otherwise - the install's own rows,
  // which no member's read matches. Recorded in docs/migrations/reserved.md.
  taskItemsWorkspaceMigration,

  // 789: whose mail an inbound address files for (#7725). One nullable `owner_id`, no backfill, and the
  // release path reads it rather than the releasing principal. Recorded in docs/migrations/reserved.md.
  captureMailAddressOwnerMigration,

  // 790: a journal tombstone remembers whose day it was (#7775). The once-per-day XP award was keyed
  // on the date alone, so two people on one day shared one award and one person's delete suppressed
  // the other's. The key names the owner, and this rewrites the tombstones already written onto it so
  // the days that were paid stay paid. Data only, no DDL. Recorded in docs/migrations/reserved.md.
  journalTombstoneOwnerKeyMigration,

  // 793: a commitment says whose it is (#7839). `commitments` carried nothing that names a person, so
  // PATCH and DELETE by id could not be scoped even in principle. One nullable `owner_id` and one
  // index, backfilled from `owner_identity.actor_id` only where that table holds exactly one row; a
  // NULL owner is the install's own and only a caller with no workspace seat edits it.
  // Recorded in docs/migrations/reserved.md.
  commitmentsOwnerMigration,

  // 794: the "won't do" column says the word it means (#3204). 031 shipped it as `wonthado` and
  // #7439 fixed the model without the column, so this renames the stored column to `wont_do`. Bytes
  // are kept, no row is copied, and the legacy JSON read in `taskItemSchema` stays for trash
  // snapshots written under the old spelling. Recorded in docs/migrations/reserved.md.
  taskItemsWontDoColumnMigration,

  // 795: one schedule per seat (#6794). `cards` holds the ten FSRS columns for the whole install,
  // so two seats in a workspace share one memory schedule; 778 made a review row say who graded,
  // and this is the row that makes the queue per seat. Additive, no backfill: the card's columns
  // stay the install's own schedule, and the writer seeds a single-seat install's first row from
  // the card while a multi-seat install's starts new. Recorded in docs/migrations/reserved.md.
  cardLearnerStateMigration,
  cardAttemptImageActorMigration,

  // 797: an invoice says how much credit was applied to it (#8083). `decideIssue` computed the
  // credit and the net due after it, the issue response returned both, and `recordInvoice` stored
  // neither - so a covered invoice read unpaid at its gross total, took a hand mark for money
  // nobody owed, and would have carried a payment link for the full gross. One column holding the
  // fact; net due stays arithmetic at read time so the two cannot disagree. No backfill: a row
  // issued by a tree that dropped the figure cannot say what it was. Recorded in
  // docs/migrations/reserved.md.
  invoiceCreditAppliedMigration,

  // 798: promo codes and their redemptions (spec 15.67). Both tables in one migration because a code
  // and its redemptions are one schema change - split, a code can exist and not be redeemable. The
  // columns are the terms `missingIssueTerms` names, redemptions are rows because `canEditCode`
  // decides what a user may do from them, and a redemption stores the day a free run ends rather
  // than a duration that drifts. Recorded in docs/migrations/reserved.md.
  promoCodesMigration,

  // 799: a spending cap per workspace with its per-period alert state (spec 15.51). The cap is its
  // own row because it covers variable charges and never the plan's renewal; the alert state carries
  // its period so it invalidates itself without a write on the read path; nothing stores "paused",
  // because `pausedByCap` derives it and a stored flag would need a second write to undo. Recorded in
  // docs/migrations/reserved.md.
  spendingCapMigration,

  // 800: refund requests and their decisions (spec 15.66). One table: the reasons live on the rows
  // (so "a new reason after a refusal" is read from every reason the invoice carried, not from a
  // copied array), the idempotency key is unique (so a provider retry cannot refund twice), and
  // nothing writes `invoices.status` - the refunded state is arithmetic, and that column feeds
  // `recordPayState`, so a new word there would change two other surfaces. Recorded in
  // docs/migrations/reserved.md.
  refundRequestsMigration,

  // 801: disputed charges and how they ended (spec 15.97). One table keyed on the provider's event id,
  // unique, because only that event opens a dispute and a re-delivered webhook must not open a second
  // one. The evidence deadline is stored because missing it loses by default; the outcome and the
  // money stay null while open, since a verdict before the bank's is the clawback the rules refuse.
  // Nothing writes `invoices.dispute_open`: the disputed mark is read from these rows, because that
  // column was read by two surfaces and written by nothing. Recorded in docs/migrations/reserved.md.
  chargeDisputesMigration,

  // 802: price change announcements (spec 15.99). One table holding only what a change states - the two
  // amounts, the notice days, the cancel URL - and deliberately no current price, no unique key per plan
  // and no `current` flag, so it cannot become the price book PLN-005 refuses by accretion. The
  // effective instant and the first affected renewal are computed, not stored. Recorded in
  // docs/migrations/reserved.md.
  priceChangeAnnouncementsMigration,

  // 803: standing discounts (spec 15.69). One table holding the terms of a team grant and never the
  // resulting price - a discount plus a list price is a price, and PLN-005 keeps prices out. No active
  // flag (active is `ended_at IS NULL` and not past `ends_at`, read when it matters), and
  // one-at-a-time is the transaction that ends the previous row and inserts the next. Recorded in
  // docs/migrations/reserved.md.
  standingDiscountsMigration,
  plannerDayStoreLearnerMigration,
  savedExamPlanLearnerMigration,
  examPlanAcceptLearnerMigration,
  plannedBlockLearnerMigration,
  personalActivityOwnerMigration,

  // 809: the pairing between two people (spec 08 file 36, F20). One table holding who invited whom,
  // who has confirmed, whether it is running and the planned end - and no fourth fact, no stored
  // expiry and no history, because the frame is fixed at three fields, the window stays one constant
  // and an end leaves nothing behind. Recorded in docs/migrations/reserved.md.
  focusPairingsMigration,

  // 810: the install's own rows stop being spelled 'local' (#8304). One spelling, `null`, so a
  // filter no longer has to know two and a miss stops being invisible. Only the 126 nullable
  // `workspace_id` columns are rewritten here; the 112 NOT NULL ones need a table rebuild and are
  // the contract step's work (816). Recorded in docs/migrations/reserved.md.
  localWorkspaceBackfillMigration,

  // 811: a project stage's tick state belongs to one learner (#7072). One table keyed on the stage
  // and the learner, because the stage row is course content rewritten from the course file on every
  // import, and a learner column there would have the reconcile Map keep one learner's row and the
  // delete-by-id take the others. Recorded in docs/migrations/reserved.md.
  courseProjectStageProgressMigration,

  // 812: the session a person moves to their other device (spec 08 file 29, F22). One table holding
  // the four facts MovedSession carries - elapsed, subject, break rhythm - and no scene, sound or
  // note, which stay on the device that made them. Keyed on the actor, since both devices in a move
  // are one person's; the claim instant is what stops a second device taking the same move, and
  // there is no expiry because the offer stays good. Recorded in docs/migrations/reserved.md.
  focusSessionMovesMigration,

  // 813: XP belongs to the learner who earned it (#8276). One nullable `owner_id` and the one
  // install-wide dedupe key split into two, because the old index made a second learner's lesson
  // completion a silent no-op while the route still answered with the points. No backfill: a row
  // written before the column is the install's own, and guessing from `meta` would put one person's
  // points on another's profile. Recorded in docs/migrations/reserved.md.
  xpEventsOwnerMigration,

  // 814: a streak belongs to a person (#8276's sibling). One nullable `learner_id` on the single-row
  // `streaks` table and a unique index over the seats, so one member's review day stops advancing
  // another member's current count and spending their freezes. No backfill: the one existing row is a
  // blend and nothing on it says whose day advanced it. Recorded in docs/migrations/reserved.md.
  streaksLearnerMigration,

  // 815: the session's own length travels with a move (F22). One nullable `planned_minutes`, because
  // the receiving device's draft length made a 25-minute block come back as a 50-minute one. Null only
  // on a row published before the column; nothing writes null. Recorded in docs/migrations/reserved.md.
  focusSessionMovesPlannedMinutesMigration,

  // 816: the seven reading and exam tables accept NULL for the install's own rows (#8304). SQLite
  // has no DROP NOT NULL, so each is rebuilt from its own CREATE TABLE with the constraint and the
  // default gone, its rows copied with 'local' rewritten to NULL in the same statement, and its
  // indexes, triggers and views recreated verbatim. Guarded on `workspace_id` still being NOT NULL,
  // so it is a no-op on a database already through it. Recorded in docs/migrations/reserved.md.
  workspaceNullableRebuildMigration,

  // 817: the five exam tables the exam writers still write accept NULL too (#8304) - certificates,
  // disputes, integrity events, oral answers and question flags. Same rebuild as 816 through
  // `rebuild-nullable.ts`, because 816's inline copy stays untouched: a shipped migration must mean
  // the same thing on every machine that has run it. Recorded in docs/migrations/reserved.md.
  examWorkspaceNullableRebuildMigration,

  // 818: a password on the account, so a step-up proof can be verified (#8506, #3127). One row per
  // actor, per-row salt, scrypt cost recorded beside the hash. Recorded in docs/migrations/reserved.md.
  authPasswordMigration,

  // 820: a legal hold that can name the install (#6371). The row takes a surrogate `id` and a
  // nullable `workspace_id`, NULL meaning the install, with one hold per workspace and at most one
  // install row as constraints. Recorded in docs/migrations/reserved.md.
  legalHoldInstallRowMigration,
]

export { createMigrationContext, runMigrations, assertMigrationOrder } from './runner'
export type { Migration, MigrationContext, MigrationReport } from './runner'

/**
 * Highest migration id in the list; a backup manifest records it so a restore can refuse a newer one.
 *
 * Declared here rather than in the package index so a consumer that needs this one number can import
 * it without the barrel. `apps/web/src/server/backup-shared.ts` needs the version and nothing else
 * the index exports, and the barrel is what kept that file's typecheck from completing on a small
 * box.
 */
export const LATEST_MIGRATION_ID: number = Math.max(...MIGRATIONS.map((m) => m.id))

/**
 * Register the list with the client, which no longer imports it.
 *
 * This module is the only place the 462 migrations are named, so it is the only module that can hand
 * them to the client - and it does it at import time, which means the package entry point
 * (`export { LATEST_MIGRATION_ID } from './migrations'` in `src/index.ts`) registers them exactly
 * when a consumer imports the package the way it always has. A consumer that imports
 * `@learning-hub/db/client` alone and opens a database that needs migrating gets the client's
 * specific error naming this module, not a schema-less database.
 */
registerMigrations({
  apply: (sqlite) => runMigrations(sqlite, MIGRATIONS),
  pendingForeignKeysOff: (sqlite) => pendingForeignKeysOff(sqlite, MIGRATIONS),
})
