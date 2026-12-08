import type { RouteAccess } from '../server/route-access'
import * as databaseTemplates from '../server/handlers/database-templates/route'
import * as printCapability from '../server/handlers/print/capability/route'
import * as databaseTemplateId from '../server/handlers/database-templates/[templateId]/route'
import * as rowTemplates from '../server/handlers/databases/[id]/row-templates/route'
import * as rowTemplateId from '../server/handlers/databases/[id]/row-templates/[templateId]/route'
import * as devicesPairing from '../server/handlers/devices/pairing/route'
import * as devicesPairingRelay from '../server/handlers/devices/pairing/relay/route'
import * as practiceStudioSessions from '../server/handlers/practice-studio/sessions/route'
import * as srlSessions from '../server/handlers/srl/sessions/route'
import * as databaseChartRoute from '../server/handlers/databases/[id]/chart/route'
import * as l5WorkspaceRegionRoute from '../server/handlers/workspace/region/route'
import * as l5VaultLogPolicyRoute from '../server/handlers/vault/log-policy/route'
import * as l5VaultMetadataPolicyRoute from '../server/handlers/vault/metadata-policy/route'
import * as l5TelemetryPolicyRoute from '../server/handlers/telemetry/policy/route'
import * as l5SessionRegionRoute from '../server/handlers/auth/session-region/route'
import * as l5SessionRegionConfirmRoute from '../server/handlers/auth/session-region/confirm/route'
import * as l5VaultHealthMarksRoute from '../server/handlers/vault/health/marks/route'
import * as l5VaultShredRoute from '../server/handlers/vault/shred/route'
import * as l5AdminAuditRoute from '../server/handlers/admin/audit/route'
import * as l5AdminAuditExportRoute from '../server/handlers/admin/audit/export/route'
import * as l5AdminWorkspacesRoute from '../server/handlers/admin/workspaces/route'
import * as l5AuthSessionsRoute from '../server/handlers/auth/sessions/route'
import * as l5AuthSessionsRevokeRoute from '../server/handlers/auth/sessions/revoke/route'
import * as l5AuthSessionsRevokeOthersRoute from '../server/handlers/auth/sessions/revoke-others/route'
import * as l5AuthSessionsTouchRoute from '../server/handlers/auth/sessions/touch/route'
import * as l5AuthSessionsPersistentRoute from '../server/handlers/auth/sessions/persistent/route'
import * as l5AuthPairRoute from '../server/handlers/auth/pair/route'
import * as l5AuthPairDeviceRoute from '../server/handlers/auth/pair-device/route'
import * as l5AuthSetupRoute from '../server/handlers/auth/setup/route'
import * as l5SecurityQuarantineRoute from '../server/handlers/security/quarantine/route'
import * as l5SecurityQuarantineQueueRoute from '../server/handlers/security/quarantine/queue/route'
import * as l5StepUpRoute from '../server/handlers/auth/step-up/route'
/**
 * Static handler registry for the hub worker — every runtime-neutral handler
 * under `src/server/handlers/**`, imported EAGERLY so the worker bundle is
 * self-contained (no filesystem route discovery, no Next.js runtime).
 *
 * The tree mirrors `app/api/**` one-to-one: each handler module there exports
 * `withRoute`-wrapped Request→Response functions. `[id]` directories become
 * single-segment parameters (at most 2 dynamic segments deep, e.g.
 * /api/cards/:id, /api/focus/:id); matching prefers literal segments over
 * dynamic ones, so /api/ai/feynman/grade never collides with a dynamic peer.
 *
 * The vitest suite walks the `app/api` route tree (every route.ts file) and
 * asserts every exported method exists here — a new API route added without
 * registry coverage fails tests, not production.
 */
import * as databaseTimelineRoute from '../server/handlers/databases/[id]/timeline/route'
import * as databaseCalendarRoute from '../server/handlers/databases/[id]/calendar/route'
import * as databaseDraftQuery from '../server/handlers/databases/[id]/query/route'
import * as databaseImportRoute from '../server/handlers/databases/[id]/import/route'
import * as databaseExportRoute from '../server/handlers/databases/[id]/export/route'
import * as databaseBulkRoute from '../server/handlers/databases/[id]/bulk/route'
import * as databaseCellsRoute from '../server/handlers/databases/[id]/cells/route'
import * as databaseTransferImportRoute from '../server/handlers/databases/import/route'
import * as databaseRollbackRoute from '../server/handlers/databases/[id]/import/rollback/route'
import * as databaseMappingsRoute from '../server/handlers/databases/[id]/import/mappings/route'
import * as databaseMarkdownImportRoute from '../server/handlers/databases/[id]/import/markdown/route'
import * as databaseExportAuditRoute from '../server/handlers/databases/[id]/export-audit/route'
import * as databaseRoute0 from '../server/handlers/databases/route'
import * as databaseRoute1 from '../server/handlers/databases/[id]/route'
import * as databaseRoute2 from '../server/handlers/databases/[id]/properties/route'
import * as databaseRoute3 from '../server/handlers/databases/[id]/rows/route'
import * as databaseRoute4 from '../server/handlers/databases/[id]/rows/[rowId]/route'
import * as databaseRoute5 from '../server/handlers/databases/[id]/views/route'
import * as forms from '../server/handlers/forms/route'
import * as formsId from '../server/handlers/forms/[id]/route'
import * as formsIdFields from '../server/handlers/forms/[id]/fields/route'
import * as formsIdFieldsOrder from '../server/handlers/forms/[id]/fields/order/route'
import * as formsIdFieldsField from '../server/handlers/forms/[id]/fields/[fieldId]/route'
import * as formsIdPublish from '../server/handlers/forms/[id]/publish/route'
import * as formsIdCopy from '../server/handlers/forms/[id]/copy/route'
import * as formsIdRotateLink from '../server/handlers/forms/[id]/rotate-link/route'
import * as formsIdExportCsv from '../server/handlers/forms/[id]/export.csv/route'
import * as publicStart from '../server/handlers/f/[publicId]/start/route'
import * as formsIdRestore from '../server/handlers/forms/[id]/versions/[versionId]/restore/route'
import * as formsIdPurgeBurst from '../server/handlers/forms/[id]/purge-burst/route'
import * as formsIdAbuse from '../server/handlers/forms/[id]/abuse/route'
import * as formsSubmissionDeletion from '../server/handlers/forms/submission/[token]/deletion-request/route'
import * as formsIdDeletionRequests from '../server/handlers/forms/[id]/deletion-requests/route'
import * as formsIdDeletionRequest from '../server/handlers/forms/[id]/deletion-requests/[requestId]/route'
import * as formsNotices from '../server/handlers/forms/notices/route'
import * as formsUploadsHash from '../server/handlers/forms/uploads/[hash]/route'
import * as fPublicUpload from '../server/handlers/f/[publicId]/upload/route'
import * as formsIdVersions from '../server/handlers/forms/[id]/versions/route'
import * as formsIdResponses from '../server/handlers/forms/[id]/responses/route'
import * as formsIdResponseRow from '../server/handlers/forms/[id]/responses/[rowId]/route'
import * as formsIdDraft from '../server/handlers/forms/[id]/draft/route'
import * as formsDraft from '../server/handlers/forms/draft/route'
import * as formsSubmissionToken from '../server/handlers/forms/submission/[token]/route'
import * as fPublic from '../server/handlers/f/[publicId]/route'
import * as fPublicSubmit from '../server/handlers/f/[publicId]/submit/route'
import * as fPublicPlain from '../server/handlers/f/[publicId]/plain/route'
import * as fPublicSubmitPlain from '../server/handlers/f/[publicId]/submit-plain/route'
import * as achievements from '../server/handlers/achievements/route'
import * as aiChat from '../server/handlers/ai/chat/route'
import * as aiChatSessions from '../server/handlers/ai/chat/sessions/route'
import * as aiChatSummary from '../server/handlers/ai/chat/summary/route'
import * as aiFeynmanGrade from '../server/handlers/ai/feynman/grade/route'
import * as aiGenerate from '../server/handlers/ai/generate/route'
import * as aiRubric from '../server/handlers/ai/rubric/route'
import * as aiTransport from '../server/handlers/ai/transport/route'
import * as analytics from '../server/handlers/analytics/route'
import * as analyticsConsistencyRoute from '../server/handlers/analytics/consistency/route'
import * as arenaHistoryId from '../server/handlers/arena/history/[id]/route'
import * as arenaHistory from '../server/handlers/arena/history/route'
import * as arenaCardId from '../server/handlers/arena/card/[id]/route'
import * as arenaExport from '../server/handlers/arena/export/route'
import * as arenaNemesis from '../server/handlers/arena/nemesis/route'
import * as arenaProgress from '../server/handlers/arena/progress/route'
import * as arena from '../server/handlers/arena/route'
import * as ankiConnect from '../server/handlers/anki/connect/route'
import * as audioDigest from '../server/handlers/audio/digest/route'
import * as audioGrade from '../server/handlers/audio/grade/route'
import * as backup from '../server/handlers/backup/route'
import * as canvasId from '../server/handlers/canvas/[id]/route'
import * as canvas from '../server/handlers/canvas/route'
import * as cardsBrowser from '../server/handlers/cards/browser/route'
import * as cardsBulk from '../server/handlers/cards/bulk/route'
import * as cardsBullet from '../server/handlers/cards/bullet/route'
import * as cardsFromText from '../server/handlers/cards/from-text/route'
import * as cardsId from '../server/handlers/cards/[id]/route'
import * as cardsIdExplanation from '../server/handlers/cards/[id]/explanation/route'
import * as cardsOcclusion from '../server/handlers/cards/occlusion/route'
import * as cards from '../server/handlers/cards/route'
import * as commitments from '../server/handlers/commitments/route'
import * as curriculumExam from '../server/handlers/curriculum/exam/route'
import * as curriculumGraphDependencies from '../server/handlers/curriculum/graph/dependencies/route'
import * as curriculumGraphRemedial from '../server/handlers/curriculum/graph/remedial/route'
import * as curriculumSkills from '../server/handlers/curriculum/skills/route'
import * as curriculumGlossary from '../server/handlers/curriculum/glossary/route'
import * as curriculum from '../server/handlers/curriculum/route'
import * as dashboard from '../server/handlers/dashboard/route'
import * as platformManifest from '../server/handlers/platform/manifest/route'
import * as dashboardAgendaSkip from '../server/handlers/dashboard/agenda-skip/route'
import * as decksId from '../server/handlers/decks/[id]/route'
import * as decksIdPause from '../server/handlers/decks/[id]/pause/route'
import * as decksIdReach from '../server/handlers/decks/[id]/reach/route'
import * as decksIdDailyGoal from '../server/handlers/decks/[id]/daily-goal/route'
import * as cardsIdVersions from '../server/handlers/cards/[id]/versions/route'
import * as selections from '../server/handlers/selections/route'
import * as selectionsId from '../server/handlers/selections/[id]/route'
import * as selectionsIdRun from '../server/handlers/selections/[id]/run/route'
import * as cardsIdRestoreVersion from '../server/handlers/cards/[id]/restore-version/route'
import * as decksDoctor from '../server/handlers/decks/doctor/route'
import * as deckPresets from '../server/handlers/deck-presets/route'
import * as decks from '../server/handlers/decks/route'
import * as distractions from '../server/handlers/distractions/route'
import * as embeddingsSearch from '../server/handlers/embeddings/search/route'
import * as embeddingsIndex from '../server/handlers/embeddings/index/route'
import * as exportRoute from '../server/handlers/export/route'
import * as focusAllowlistsId from '../server/handlers/focus/allowlists/[id]/route'
import * as focusAllowlists from '../server/handlers/focus/allowlists/route'
import * as focusBridge from '../server/handlers/focus/bridge/route'
import * as focusId from '../server/handlers/focus/[id]/route'
import * as focusMaxExtend from '../server/handlers/focus/max/extend/route'
import * as focusMaxExit from '../server/handlers/focus/max/exit/route'
import * as focusMaxHistory from '../server/handlers/focus/max/history/route'
import * as focusMax from '../server/handlers/focus/max/route'
import * as focus from '../server/handlers/focus/route'
import * as focusGoal from '../server/handlers/focus/goal/route'
import * as friction from '../server/handlers/friction/route'
import * as fsrsOptimize from '../server/handlers/fsrs/optimize/route'
import * as gamesBoss from '../server/handlers/games/boss/route'
import * as games from '../server/handlers/games/route'
import * as search from '../server/handlers/search/route'
import * as shareChannels from '../server/handlers/share-channels/route'
import * as searchNl from '../server/handlers/search/nl/route'
import * as searchIndex from '../server/handlers/search/index/route'
import * as insights from '../server/handlers/insights/route'
import * as insightsUntested from '../server/handlers/insights/untested/route'
import * as timeline from '../server/handlers/timeline/route'
import * as onlineRaids from '../server/handlers/online/raids/route'
import * as socialFriendsSync from '../server/handlers/social/leaderboard/sync/route'
import * as pluginContributions from '../server/handlers/plugins/contributions/route'
import * as calendar from '../server/handlers/calendar/route'
import * as vacationRoute from '../server/handlers/vacation/route'
import * as calendarFeedTokensRoute from '../server/handlers/calendar-feed-tokens/route'
import * as calendarFeedTokensIdRoute from '../server/handlers/calendar-feed-tokens/[id]/route'
import * as calendarFeedTokensRotateRoute from '../server/handlers/calendar-feed-tokens/[id]/rotate/route'
import * as calendarIcsTokenRoute from '../server/handlers/calendar.ics/[token]/route'
import * as push from '../server/handlers/push/route'
import * as goalsId from '../server/handlers/goals/[id]/route'
import * as goalsIdQuotes from '../server/handlers/goals/[id]/quotes/route'
import * as goals from '../server/handlers/goals/route'
import * as tasksId from '../server/handlers/tasks/[id]/route'
import * as tasksAttachmentsId from '../server/handlers/tasks-attachments/[id]/route'
import * as tasksArchive from '../server/handlers/tasks/[id]/archive/route'
import * as tasksComplete from '../server/handlers/tasks/[id]/complete/route'
import * as tasksDuplicate from '../server/handlers/tasks/[id]/duplicate/route'
import * as tasksSection from '../server/handlers/tasks/[id]/section/route'
import * as tasksReopen from '../server/handlers/tasks/[id]/reopen/route'
import * as tasksRestore from '../server/handlers/tasks/[id]/restore/route'
import * as tasksTags from '../server/handlers/tasks/[id]/tags/route'
import * as tasksBulk from '../server/handlers/tasks/bulk/route'
import * as tasksAttachments from '../server/handlers/tasks/[id]/attachments/route'
import * as tasksOrder from '../server/handlers/tasks/order/route'
import * as tasks from '../server/handlers/tasks/route'
import * as tasksProjectsId from '../server/handlers/tasks-projects/[id]/route'
import * as tasksProjectsArchive from '../server/handlers/tasks-projects/[id]/archive/route'
import * as tasksProjectsDuplicate from '../server/handlers/tasks-projects/[id]/duplicate/route'
import * as tasksProjectsRestore from '../server/handlers/tasks-projects/[id]/restore/route'
import * as tasksProjects from '../server/handlers/tasks-projects/route'
import * as tasksSectionsId from '../server/handlers/tasks-sections/[id]/route'
import * as tasksSections from '../server/handlers/tasks-sections/route'
import * as tasksSectionsAssignments from '../server/handlers/tasks-sections/assignments/route'
import * as tasksTagsId from '../server/handlers/tasks-tags/[id]/route'
import * as tasksTagsRoot from '../server/handlers/tasks-tags/route'
import * as tasksViewsId from '../server/handlers/tasks-views/[id]/route'
import * as tasksViews from '../server/handlers/tasks-views/route'
import * as tasksTimeId from '../server/handlers/tasks-time/[id]/route'
import * as tasksTimeStop from '../server/handlers/tasks-time/stop/route'
import * as tasksTimeTick from '../server/handlers/tasks-time/tick/route'
import * as tasksTime from '../server/handlers/tasks-time/route'
import * as tasksWorklogExport from '../server/handlers/tasks-worklog/export/route'
import * as tasksWorklog from '../server/handlers/tasks-worklog/route'
import * as tasksFinishDay from '../server/handlers/tasks-finish-day/route'
import * as tasksRepeatCfgsId from '../server/handlers/tasks-repeat-cfgs/[id]/route'
import * as tasksRepeatCfgs from '../server/handlers/tasks-repeat-cfgs/route'
import * as tasksRemindersId from '../server/handlers/tasks-reminders/[id]/route'
import * as tasksReminders from '../server/handlers/tasks-reminders/route'
import * as tasksPlanner from '../server/handlers/tasks-planner/route'
import * as tasksSchedule from '../server/handlers/tasks-schedule/route'
import * as tasksMetrics from '../server/handlers/tasks-metrics/route'
import * as tasksCountersIncrement from '../server/handlers/tasks-counters/[id]/increment/route'
import * as tasksCountersId from '../server/handlers/tasks-counters/[id]/route'
import * as tasksCounters from '../server/handlers/tasks-counters/route'
import * as graph from '../server/handlers/graph/route'
import * as habitsCheckin from '../server/handlers/habits/checkin/route'
import * as habitsIdEntries from '../server/handlers/habits/[id]/entries/route'
import * as habitsIdInsights from '../server/handlers/habits/[id]/insights/route'
import * as habitsIdPlan from '../server/handlers/habits/[id]/plan/route'
import * as habitsReminders from '../server/handlers/habits/reminders/route'
import * as habitsPracticeOff from '../server/handlers/habits/practice-off/route'
import * as habitsSessionTime from '../server/handlers/habits/session-time/route'
import * as habitsId from '../server/handlers/habits/[id]/route'
import * as habits from '../server/handlers/habits/route'
import * as hudCapture from '../server/handlers/hud/capture/route'
import * as captureItems from '../server/handlers/capture/items/route'
import * as captureItemAccept from '../server/handlers/capture/items/[id]/accept/route'
import * as captureItemDefer from '../server/handlers/capture/items/[id]/defer/route'
import * as captureItemDiscard from '../server/handlers/capture/items/[id]/discard/route'
import * as captureItemRestore from '../server/handlers/capture/items/[id]/restore/route'
import * as captureRulesRoute from '../server/handlers/capture/rules/route'
import * as captureRulesPreviewRoute from '../server/handlers/capture/rules/preview/route'
import * as captureRulesUndoRoute from '../server/handlers/capture/rules/undo/route'
import * as captureOrganizeItemsRoute from '../server/handlers/capture/organize/items/route'
import * as captureSettingsExportRoute from '../server/handlers/capture/settings/export/route'
import * as captureSettingsImportRoute from '../server/handlers/capture/settings/import/route'
import * as captureOrganizeMergeRoute from '../server/handlers/capture/organize/merge/route'
import * as captureOrganizeMergePreviewRoute from '../server/handlers/capture/organize/merge/preview/route'
import * as captureOrganizeMergesRoute from '../server/handlers/capture/organize/merges/route'
import * as captureMergeLogUndoRoute from '../server/handlers/capture/merge-log/undo/route'
import * as captureMailInboundRoute from '../server/handlers/capture/mail/inbound/route'
import * as captureMailSettingsRoute from '../server/handlers/capture/mail/settings/route'
import * as captureQueueRetryRoute from '../server/handlers/capture/queue/retry/route'
import * as captureQueueRoute from '../server/handlers/capture/queue/route'
import * as captureAttachmentsRoute from '../server/handlers/capture/attachments/route'
import * as captureOrganizeSplitRoute from '../server/handlers/capture/organize/split/route'
import * as captureOrganizeSplitPreviewRoute from '../server/handlers/capture/organize/split/preview/route'
import * as captureOrganizeTagsRoute from '../server/handlers/capture/organize/tags/route'
import * as captureOrganizeTagsUndoRoute from '../server/handlers/capture/organize/tags/undo/route'
import * as captureOrganizeFoldersRoute from '../server/handlers/capture/organize/folders/route'
import * as captureOrganizeBulkRoute from '../server/handlers/capture/organize/bulk/route'
import * as captureOrganizeBulkUndoRoute from '../server/handlers/capture/organize/bulk/undo/route'
import * as captureOrganizeLinksRoute from '../server/handlers/capture/organize/links/route'
import * as captureOrganizeStaleRoute from '../server/handlers/capture/organize/stale/route'
import * as captureOrganizeArchiveRoute from '../server/handlers/capture/organize/archive/route'
import * as captureOrganizeDigestRoute from '../server/handlers/capture/organize/digest/route'
import * as captureSourcesRoute from '../server/handlers/capture/sources/route'
import * as captureSourceIdRoute from '../server/handlers/capture/sources/[id]/route'
import * as captureSourceAttachRoute from '../server/handlers/capture/sources/[id]/attach/route'
import * as captureSourceRestoreRoute from '../server/handlers/capture/sources/[id]/restore/route'
import * as captureSourcesBibliographyRoute from '../server/handlers/capture/sources/bibliography/route'
import * as captureAutoTagsRoute from '../server/handlers/capture/auto-tags/route'
import * as captureRemoveTagRoute from '../server/handlers/capture/remove-tag/route'
import * as captureUsageRoute from '../server/handlers/capture/usage/route'
import * as captureReviewRoute from '../server/handlers/capture/review/route'
import * as navPinsRoute from '../server/handlers/nav/pins/route'
import * as applyTemplateRoute from '../server/handlers/pages/[id]/apply-template/route'
import * as savedSearchesRoute from '../server/handlers/saved-searches/route'
import * as widgetPresetsRoute from '../server/handlers/widget-presets/route'
import * as marketplaceReportsRoute from '../server/handlers/marketplace/reports/route'
import * as marketplaceModeratorsRoute from '../server/handlers/marketplace/moderators/route'
import * as marketplaceModerateRoute from '../server/handlers/marketplace/moderate/route'
import * as widgetPresetsArchiveRoute from '../server/handlers/widget-presets/archive/route'
import * as savedSearchesNameRoute from '../server/handlers/saved-searches/[name]/route'
import * as hudQuickReview from '../server/handlers/hud/quick-review/route'
import * as ideasBrainwrite from '../server/handlers/ideas/brainwrite/route'
import * as ideasCouncil from '../server/handlers/ideas/council/route'
import * as ideasEvolve from '../server/handlers/ideas/evolve/route'
import * as ideasId from '../server/handlers/ideas/[id]/route'
import * as ideasLinks from '../server/handlers/ideas/links/route'
import * as ideasProjects from '../server/handlers/ideas/projects/route'
import * as ideasResurface from '../server/handlers/ideas/resurface/route'
import * as chunksState from '../server/handlers/chunks/route'
import * as resurfaceState from '../server/handlers/resurface/route'
import * as resurfaceNotes from '../server/handlers/resurface/notes/route'
import * as ideas from '../server/handlers/ideas/route'
import * as imagesId from '../server/handlers/images/[id]/route'
import * as images from '../server/handlers/images/route'
import * as importRoute from '../server/handlers/import/route'
import * as importUndoRoute from '../server/handlers/import/undo/route'
import * as journalAi from '../server/handlers/journal/ai/route'
import * as journalWeekly from '../server/handlers/journal/weekly/route'
import * as journalReflections from '../server/handlers/journal/reflections/route'
import * as scenes from '../server/handlers/scenes/route'
import * as sessionNotesId from '../server/handlers/session-notes/[id]/route'
import * as sessionNotes from '../server/handlers/session-notes/route'
import * as sessionsId from '../server/handlers/sessions/[id]/route'
import * as sessions from '../server/handlers/sessions/route'
import * as metricsFocus from '../server/handlers/metrics/focus/route'
import * as metricsStreak from '../server/handlers/metrics/streak/route'
import * as journal from '../server/handlers/journal/route'
import * as leagues from '../server/handlers/leagues/route'
import * as leaguesRemote from '../server/handlers/leagues/remote/route'
import * as mindmapsIdCards from '../server/handlers/mindmaps/[id]/cards/route'
import * as mindmapsId from '../server/handlers/mindmaps/[id]/route'
import * as mindmaps from '../server/handlers/mindmaps/route'
import * as notesId from '../server/handlers/notes/[id]/route'
import * as notes from '../server/handlers/notes/route'
import * as pages from '../server/handlers/pages/route'
import * as pagesBulk from '../server/handlers/pages/bulk/route'
import * as vaultExport from '../server/handlers/vault/export/route'
import * as vaultImport from '../server/handlers/vault/import/route'
import * as vaultRuns from '../server/handlers/vault/runs/route'
import * as vaultRunsId from '../server/handlers/vault/runs/[id]/route'
import * as vaultFiles from '../server/handlers/vault/files/route'
import * as vaultFilesId from '../server/handlers/vault/files/[id]/route'
import * as vaultCanvases from '../server/handlers/vault/canvases/route'
import * as vaultCanvasesImport from '../server/handlers/vault/canvases/import/route'
import * as supportBundleRoute from '../server/handlers/support/bundle/route'
import * as supportCrashReportRoute from '../server/handlers/support/crash-report/route'
import * as supportLogExportRoute from '../server/handlers/support/log-export/route'
import * as telemetryCrashRoute from '../server/handlers/telemetry/crash/route'
import * as vaultCanvasesId from '../server/handlers/vault/canvases/[id]/route'
import * as vaultCanvasesIdExport from '../server/handlers/vault/canvases/[id]/export/route'
import * as pagesDaily from '../server/handlers/pages/daily/route'
import * as pagesDailyTemplate from '../server/handlers/pages/daily/template/route'
import * as noteSystemNoteTags from '../server/handlers/note-tags/route'
import * as noteSystemNoteSearch from '../server/handlers/note-search/route'
import * as searchShared from '../server/handlers/search/shared/route'
import * as searchLibrary from '../server/handlers/search/library/route'
import * as searchInk from '../server/handlers/search/ink/route'
import * as noteSystemNoteProperties from '../server/handlers/note-properties/route'
import * as noteSystemNotePropertiesId from '../server/handlers/note-properties/[id]/route'
import * as noteSystemNoteTemplates from '../server/handlers/note-templates/route'
import * as noteSystemNoteTemplatesId from '../server/handlers/note-templates/[id]/route'
import * as noteSystemPeriodicNotes from '../server/handlers/periodic-notes/route'
import * as noteSystemPeriodicNotesTemplate from '../server/handlers/periodic-notes/template/route'
import * as pagesId from '../server/handlers/pages/[id]/route'
import * as pagesGraph from '../server/handlers/pages/graph/route'
import * as pagesDeadEndsRoute from '../server/handlers/pages/dead-ends/route'
import * as pagesHumanIdRoute from '../server/handlers/pages/human-id/route'
import * as pagesIdExternalLinksRoute from '../server/handlers/pages/[id]/external-links/route'
import * as pagesIdHeadingAnchorsRoute from '../server/handlers/pages/[id]/heading-anchors/route'
import * as pagesIdGraph from '../server/handlers/pages/[id]/graph/route'
import * as pagesIdMentions from '../server/handlers/pages/[id]/mentions/route'
import * as pagesIdLinks from '../server/handlers/pages/[id]/links/route'
import * as pagesIdAnchors from '../server/handlers/pages/[id]/anchors/route'
import * as pagesIdComments from '../server/handlers/pages/[id]/comments/route'
import * as pagesIdThreads from '../server/handlers/pages/[id]/threads/route'
import * as threadsIdResolve from '../server/handlers/threads/[id]/resolve/route'
import * as threadsIdReopen from '../server/handlers/threads/[id]/reopen/route'
import * as pagesIdPermissions from '../server/handlers/pages/[id]/permissions/route'
import * as pagesIdGrants from '../server/handlers/pages/[id]/grants/route'
import * as assignmentsIdSubmissions from '../server/handlers/assignments/[id]/submissions/route'
import * as submissionsIdWithdraw from '../server/handlers/submissions/[id]/withdraw/route'
import * as workspacesIdMe from '../server/handlers/workspaces/[id]/me/route'
import * as pagesIdReviews from '../server/handlers/pages/[id]/peer-reviews/route'
import * as terms from '../server/handlers/terms/route'
import * as billingInvoices from '../server/handlers/billing/invoices/route'
import * as billingInvoicesIdDocument from '../server/handlers/billing/invoices/[id]/document/route'
import * as billingInvoicesArchive from '../server/handlers/billing/invoices/archive/route'
import * as billingSummary from '../server/handlers/billing/summary/route'
import * as billingSettings from '../server/handlers/billing/settings/route'
import * as billingSettlements from '../server/handlers/billing/settlements/route'
import * as billingRecords from '../server/handlers/billing/records/route'
import * as billingTaxExemption from '../server/handlers/billing/tax-exemption/route'
import * as billingQuotes from '../server/handlers/billing/quotes/route'
import * as vaultShred from '../server/handlers/vault/shred/route'
import * as vaultEpoch from '../server/handlers/vault/epoch/route'
import * as vaultHistory from '../server/handlers/vault/history/route'
import * as vaultHistoryBody from '../server/handlers/vault/history/body/route'
import * as vaultHistorySync from '../server/handlers/vault/history/sync/route'
import * as vaultHistoryPin from '../server/handlers/vault/history/pin/route'
import * as vaultHistoryLimit from '../server/handlers/vault/history/limit/route'
import * as vaultHistoryDelete from '../server/handlers/vault/history/delete/route'
import * as examAttemptIntegrity from '../server/handlers/exam-attempts/[id]/integrity/route'
import * as examAttemptOral from '../server/handlers/exam-attempts/[id]/oral/route'
import * as examAttemptDisputes from '../server/handlers/exam-attempts/disputes/route'
import * as examAttemptDisputesId from '../server/handlers/exam-attempts/disputes/[id]/route'
import * as examAttemptCertificates from '../server/handlers/exam-attempts/certificates/route'
import * as verifyExamCertificate from '../server/handlers/verify/exam-certificate/route'
import * as examAttemptStatistics from '../server/handlers/exam-attempts/statistics/route'
import * as blocksIdDirection from '../server/handlers/blocks/[id]/route'
import * as pagesIdUnread from '../server/handlers/pages/[id]/unread/route'
import * as pagesIdSeen from '../server/handlers/pages/[id]/seen/route'
import * as pagesIdChanges from '../server/handlers/pages/[id]/changes/route'
import * as pagesIdSurgery from '../server/handlers/pages/[id]/surgery/route'
import * as linkIndexDiagnostics from '../server/handlers/link-index/diagnostics/route'
// L8c: diagnostics screens read a written measurement (22.10, 22.22).
import * as diagnosticsSpecHonesty from '../server/handlers/diagnostics/spec-honesty/route'
import * as diagnosticsCapacity from '../server/handlers/diagnostics/capacity/route'
import * as diagnosticsVerify from '../server/handlers/diagnostics/verify/route'
import * as diagnosticsNoteCardLinks from '../server/handlers/diagnostics/note-card-links/route'
import * as diagnosticsDataIntegrity from '../server/handlers/diagnostics/data-integrity/route'
import * as diagnosticsDuplicates from '../server/handlers/diagnostics/duplicates/route'
// L2: saved page templates (spec 04 PGS-006, PGS-123).
import * as pagesNewSettings from '../server/handlers/pages/new-settings/route'
import * as pagesGraphPath from '../server/handlers/pages/graph/path/route'
import * as pagesGraphCommon from '../server/handlers/pages/graph/common/route'
import * as pagesGraphSyntheses from '../server/handlers/pages/graph/syntheses/route'
import * as templatesRoute from '../server/handlers/templates/route'
import * as templatesPackImport from '../server/handlers/templates/pack/import/route'
import * as templatesPackExport from '../server/handlers/templates/pack/export/route'
import * as backupRun from '../server/handlers/backup/run/route'
import * as backupWorkspace from '../server/handlers/backup/workspace/route'
import * as backupSchedule from '../server/handlers/backup/schedule/route'
import * as backupDue from '../server/handlers/backup/due/route'
import * as backupHealth from '../server/handlers/backup/health/route'
import * as backupRestorePlan from '../server/handlers/backup/restore-plan/route'
import * as pagesGraphInsights from '../server/handlers/pages/graph/insights/route'
import * as pagesGraphMetrics from '../server/handlers/pages/graph/metrics/route'
import * as pagesIdSlug from '../server/handlers/pages/[id]/slug/route'
import * as pagesIdAudit from '../server/handlers/pages/[id]/audit/route'
import * as auditRoute from '../server/handlers/audit/route'
import * as pagesIdLinkAnnotations from '../server/handlers/pages/[id]/link-annotations/route'
import * as pagesSlugs from '../server/handlers/pages/slugs/route'
import * as pagesTrash from '../server/handlers/pages/trash/route'
import * as homeRoute from '../server/handlers/home/route'
import * as homeLandingRoute from '../server/handlers/home/landing/route'
import * as homeLayoutRoute from '../server/handlers/home/layout/route'
import * as homeNoteRoute from '../server/handlers/home/note/route'
import * as pagesGraphBridges from '../server/handlers/pages/graph/bridges/route'
import * as pagesGraphOrphans from '../server/handlers/pages/graph/orphans/route'
import * as pagesGraphPairs from '../server/handlers/pages/graph/pairs/route'
import * as pagesGraphBrokenLinks from '../server/handlers/pages/graph/broken-links/route'
import * as pagesGraphExport from '../server/handlers/pages/graph/export/route'
import * as pagesLearningPath from '../server/handlers/pages/learning-path/route'
import * as pagesBottlenecks from '../server/handlers/pages/learning-path/bottlenecks/route'
import * as pagesIdLinkAccess from '../server/handlers/pages/[id]/link-access/route'
import * as pagesIdLinkAccessRevoke from '../server/handlers/pages/[id]/link-access/revoke/route'
import * as pagesIdAccessRequests from '../server/handlers/pages/[id]/access-requests/route'
import * as pagesIdAccessRequestDecide from '../server/handlers/pages/[id]/access-requests/[requestId]/decide/route'
import * as pagesIdGuests from '../server/handlers/pages/[id]/guests/route'
import * as pagesIdGuest from '../server/handlers/pages/[id]/guests/[guestId]/route'
import * as pagesIdGuestResend from '../server/handlers/pages/[id]/guests/[guestId]/resend/route'
import * as pagesIdSuggestions from '../server/handlers/pages/[id]/suggestions/route'
import * as pagesIdSuggestionAccept from '../server/handlers/pages/[id]/suggestions/[suggestionId]/accept/route'
import * as pagesIdSuggestionReject from '../server/handlers/pages/[id]/suggestions/[suggestionId]/reject/route'
import * as pagesIdBlocks from '../server/handlers/pages/[id]/blocks/route'
import * as pagesIdArchive from '../server/handlers/pages/[id]/archive/route'
import * as pagesMove from '../server/handlers/pages/[id]/move/route'
import * as pagesRestore from '../server/handlers/pages/[id]/restore/route'
import * as pagesHistory from '../server/handlers/pages/[id]/history/route'
import * as pagesHistoryDiff from '../server/handlers/pages/[id]/history/diff/route'
import * as pagesHistoryVersion from '../server/handlers/pages/[id]/history/[version]/route'
import * as pagesHistoryRestore from '../server/handlers/pages/[id]/history/[version]/restore/route'
import * as pagesHistoryPin from '../server/handlers/pages/[id]/history/[version]/pin/route'
import * as pagesHistoryExport from '../server/handlers/pages/[id]/history/[version]/export/route'
import * as pagesHistoryCompany from '../server/handlers/pages/[id]/history/company/route'
import * as pagesRelationsView from '../server/handlers/pages/[id]/relations-view/route'
import * as settingsHistory from '../server/handlers/settings/history/route'
import * as pagesHistoryRetention from '../server/handlers/pages/[id]/history/retention/route'
import * as pagesHistoryRepair from '../server/handlers/pages/[id]/history/repair/route'
import * as pageWorkspaces from '../server/handlers/workspaces/route'
import * as notesExport from '../server/handlers/notes/export/route'
import * as notesImport from '../server/handlers/notes/import/route'
import * as notesImportId from '../server/handlers/notes/import/[id]/route'
import * as notesImportIdConfirm from '../server/handlers/notes/import/[id]/confirm/route'
import * as notesImportIdRollback from '../server/handlers/notes/import/[id]/rollback/route'
import * as notesImportMappings from '../server/handlers/notes/import/mappings/route'
import * as onboardingDetox from '../server/handlers/onboarding/detox/route'
import * as onlineBuddies from '../server/handlers/online/buddies/route'
import * as onlineIdentity from '../server/handlers/online/identity/route'
import * as onlineLibrary from '../server/handlers/online/library/route'
import * as onlineInsights from '../server/handlers/online/insights/route'
import * as onlineLibraryBundle from '../server/handlers/online/library/bundle/route'
import * as onlineLibraryGovernance from '../server/handlers/online/library/governance/route'
import * as onlineLibraryManage from '../server/handlers/online/library/manage/route'
import * as onlineLibraryRatings from '../server/handlers/online/library/ratings/route'
import * as onlineStatus from '../server/handlers/online/status/route'
import * as onlineThemes from '../server/handlers/online/themes/route'
import * as onlineUsage from '../server/handlers/online/usage/route'
import * as onlineRooms from '../server/handlers/online/rooms/route'
import * as palaceId from '../server/handlers/palace/[id]/route'
import * as palace from '../server/handlers/palace/route'
import * as physio from '../server/handlers/physio/route'
import * as physioPriming from '../server/handlers/physio/priming/route'
import * as quests from '../server/handlers/quests/route'
import * as quotes from '../server/handlers/quotes/route'
import * as quotesId from '../server/handlers/quotes/[id]/route'
import * as quotesMilestone from '../server/handlers/quotes/milestone/route'
import * as highlightsList from '../server/handlers/highlights/route'
import * as highlightsBulk from '../server/handlers/highlights/bulk/route'
import * as highlightsCards from '../server/handlers/highlights/cards/route'
import * as highlightsExport from '../server/handlers/highlights/export/route'
import * as highlightsSearch from '../server/handlers/highlights/search/route'
import * as readingHighlights from '../server/handlers/reading/highlights/route'
import * as readingInbox from '../server/handlers/reading/inbox/route'
import * as readingInboxId from '../server/handlers/reading/inbox/[id]/route'
import * as readingImportBookmarks from '../server/handlers/reading/import-bookmarks/route'
import * as readingLiteratureNote from '../server/handlers/reading/[id]/literature-note/route'
import * as readingNoteQuotes from '../server/handlers/reading/notes/[noteId]/quotes/route'
import * as cardsFromNote from '../server/handlers/cards/from-note/route'
import * as readingIngest from '../server/handlers/reading/ingest/route'
// The reader's own routes: the book payload, the saved position and the reader settings. Registered here as well
// as under app/api because the native targets serve the same handlers through this table, and a route that only
// exists as a Next shim works on web and silently does not exist there.
import * as readingBook from '../server/handlers/reading/book/route'
import * as readingPosition from '../server/handlers/reading/position/route'
import * as readingSq3r from '../server/handlers/reading/sq3r/route'
import * as readingId from '../server/handlers/reading/[id]/route'
import * as reading from '../server/handlers/reading/route'
import * as remindersClick from '../server/handlers/reminders/click/route'
import * as remindersLog from '../server/handlers/reminders/log/route'
import * as notificationsPrefs from '../server/handlers/notifications/prefs/route'
import * as notificationsLog from '../server/handlers/notifications/log/route'
import * as remindersPlan from '../server/handlers/reminders/plan/route'
import * as remindersCatchup from '../server/handlers/reminders/catchup/route'
import * as reviewAttemptImage from '../server/handlers/review/attempt-image/route'
import * as reviewStats from '../server/handlers/review/stats/route'
// RH-001: the review heatmap's per-day series for one range (year / month / week).
import * as reviewHeatmap from '../server/handlers/review/heatmap/route'
import * as reviewUndo from '../server/handlers/review/undo/route'
import * as reviewPractice from '../server/handlers/review/practice/route'
import * as reviewSearchSession from '../server/handlers/review/search-session/route'
import * as review from '../server/handlers/review/route'
import * as settings from '../server/handlers/settings/route'
import * as shareExport from '../server/handlers/share/export/route'
import * as shareImport from '../server/handlers/share/import/route'
import * as socialDuels from '../server/handlers/social/duels/route'
import * as socialGuilds from '../server/handlers/social/guilds/route'
import * as socialSharedDecks from '../server/handlers/social/shared-decks/route'
import * as socialGuildRoles from '../server/handlers/social/guild-roles/route'
import * as socialBuddies from '../server/handlers/social/buddies/route'
import * as socialGuildInvites from '../server/handlers/social/guild-invites/route'
import * as socialTutors from '../server/handlers/social/tutors/route'
import * as socialGuildWaitlist from '../server/handlers/social/guild-waitlist/route'
import * as socialGuildRequests from '../server/handlers/social/guild-requests/route'
import * as socialSafeguarding from '../server/handlers/social/safeguarding/route'
import * as socialTutorSessions from '../server/handlers/social/tutor-sessions/route'
import * as socialGuildReports from '../server/handlers/social/guild-reports/route'
import * as socialTutorRequests from '../server/handlers/social/tutor-requests/route'
import * as socialTutorAttendance from '../server/handlers/social/tutor-attendance/route'
import * as socialTutorNegotiation from '../server/handlers/social/tutor-negotiation/route'
import * as socialModerationLog from '../server/handlers/social/moderation-log/route'
import * as socialEnforcement from '../server/handlers/social/enforcement/route'
import * as socialLimits from '../server/handlers/social/limits/route'
import * as socialCopyright from '../server/handlers/social/copyright/route'
import * as socialCommunityItems from '../server/handlers/social/community-items/route'
import * as socialGroupMessages from '../server/handlers/social/group-messages/route'
import * as socialPresence from '../server/handlers/social/presence/route'
import * as socialRoomCodes from '../server/handlers/social/room-codes/route'
import * as socialReports from '../server/handlers/social/reports/route'
import * as socialGuildLeaving from '../server/handlers/social/guild-leaving/route'
import * as socialLeaderboard from '../server/handlers/social/leaderboard/route'
import * as socialSeasons from '../server/handlers/social/seasons/route'
import * as starter from '../server/handlers/starter/route'
import * as streaks from '../server/handlers/streaks/route'
import * as studyPlan from '../server/handlers/study-plan/route'
import * as sync from '../server/handlers/sync/route'
import * as recoveryDeletions from '../server/handlers/recovery/deletions/route'
import * as weekly from '../server/handlers/weekly/route'
import * as worldState from '../server/handlers/world/state/route'
import * as worldMarket from '../server/handlers/world/market/route'
import * as worldAvatar from '../server/handlers/world/avatar/route'
import * as worldPlots from '../server/handlers/world/plots/route'
import * as worldVerifyReview from '../server/handlers/world/verify/review/route'
import * as worldVerifyFocus from '../server/handlers/world/verify/focus/route'
import * as focusBlocklist from '../server/handlers/focus/blocklist/route'
import * as focusBlocklistId from '../server/handlers/focus/blocklist/[id]/route'
import * as focusBlocklistCheck from '../server/handlers/focus/blocklist/check/route'
import * as focusPairings from '../server/handlers/focus/pairings/route'
import * as focusPairingsIdConfirm from '../server/handlers/focus/pairings/[id]/confirm/route'
import * as focusPairingsIdLength from '../server/handlers/focus/pairings/[id]/length/route'
import * as focusPairingsIdEnd from '../server/handlers/focus/pairings/[id]/end/route'
import * as focusPairingsMembers from '../server/handlers/focus/pairings/members/route'
import * as focusMoves from '../server/handlers/focus/moves/route'
import * as focusMovesClaim from '../server/handlers/focus/moves/[id]/claim/route'
import * as scenesOrder from '../server/handlers/scenes/order/route'
import * as scenesSlots from '../server/handlers/scenes/slots/route'
import * as ambientPresets from '../server/handlers/ambient/presets/route'
import * as ambientPresetsId from '../server/handlers/ambient/presets/[id]/route'
import * as worldSettings from '../server/handlers/world/settings/route'
import * as worldLedger from '../server/handlers/world/ledger/route'
import * as worldMarketRefund from '../server/handlers/world/market/refund/route'
import * as worldDailyGoal from '../server/handlers/world/daily-goal/route'
import * as commitmentsAdjudicate from '../server/handlers/commitments/adjudicate/route'
import * as curriculumImport from '../server/handlers/curriculum/import/route'
import * as curriculumPrompt from '../server/handlers/curriculum/prompt/route'
import * as curriculumAssignments from '../server/handlers/curriculum/assignments/route'
import * as curriculumSubmissions from '../server/handlers/curriculum/submissions/route'
import * as curriculumGrading from '../server/handlers/curriculum/grading/route'
import * as curriculumMarks from '../server/handlers/curriculum/marks/route'
import * as curriculumModeration from '../server/handlers/curriculum/moderation/route'
import * as curriculumResult from '../server/handlers/curriculum/result/route'
import * as curriculumGradebook from '../server/handlers/curriculum/gradebook/route'
import * as curriculumExtensions from '../server/handlers/curriculum/extensions/route'
import * as curriculumAnnouncements from '../server/handlers/curriculum/announcements/route'
import * as curriculumExamAttempts from '../server/handlers/curriculum/exam-attempts/route'
import * as curriculumCertificateCheck from '../server/handlers/curriculum/certificate-check/route'
import * as curriculumCertificateLifecycle from '../server/handlers/curriculum/certificate-lifecycle/route'
import * as curriculumCompletionAudits from '../server/handlers/curriculum/completion-audits/route'
import * as curriculumLearnerExport from '../server/handlers/curriculum/learner-export/route'
import * as curriculumMyCertificates from '../server/handlers/curriculum/my-certificates/route'
import * as curriculumPassMark from '../server/handlers/curriculum/pass-mark/route'
import * as curriculumRecertification from '../server/handlers/curriculum/recertification/route'
import * as verifyCertificate from '../server/handlers/verify/certificate/route'
import * as curriculumLearnerRecord from '../server/handlers/curriculum/learner-record/route'
import * as curriculumTeaching from '../server/handlers/curriculum/teaching/route'
import * as curriculumAccommodations from '../server/handlers/curriculum/accommodations/route'
import * as curriculumCourseLifecycle from '../server/handlers/curriculum/course-lifecycle/route'
import * as courseByIdRoute from '../server/handlers/courses/[id]/route'
import * as coursesTeachingRoute from '../server/handlers/courses/teaching/route'
import * as curriculumEnrolments from '../server/handlers/curriculum/enrolments/route'
import * as curriculumCourses from '../server/handlers/curriculum/courses/route'
import * as curriculumCourseIdOutline from '../server/handlers/curriculum/courses/[id]/outline/route'
import * as curriculumCourseIdOutlinePreview from '../server/handlers/curriculum/courses/[id]/outline/preview/route'
import * as curriculumCourseIdOutlinePlan from '../server/handlers/curriculum/courses/[id]/outline/plan/route'
import * as curriculumOutlinesHealth from '../server/handlers/curriculum/outlines/health/route'
import * as curriculumCourseIdLog from '../server/handlers/curriculum/courses/[id]/log/route'
import * as curriculumTracksIdOrder from '../server/handlers/curriculum/tracks/[id]/order/route'
import * as curriculumCourseId from '../server/handlers/curriculum/courses/[id]/route'
import * as curriculumCourseExport from '../server/handlers/curriculum/courses/[id]/export/route'
import * as curriculumCourseExam from '../server/handlers/curriculum/courses/[id]/exam/route'
import * as curriculumBanks from '../server/handlers/curriculum/banks/route'
import * as curriculumBankById from '../server/handlers/curriculum/banks/[id]/route'
import * as curriculumCourseBank from '../server/handlers/curriculum/courses/[id]/bank/route'
import * as curriculumCourseCertificate from '../server/handlers/curriculum/courses/[id]/certificate/route'
import * as curriculumCourseClaim from '../server/handlers/curriculum/courses/[id]/claim/route'
import * as curriculumLessonId from '../server/handlers/curriculum/lessons/[id]/route'
import * as curriculumPractice from '../server/handlers/curriculum/practice/route'
import * as curriculumStageId from '../server/handlers/curriculum/stages/[id]/route'
import * as audioCircadianCommute from '../server/handlers/audio/circadian/commute/route'
import * as audioTmrCues from '../server/handlers/audio/tmr/cues/route'
import * as cognitiveDualCoding from '../server/handlers/cognitive/dual-coding/route'
import * as cognitiveFlowState from '../server/handlers/cognitive/flow-state/route'
import * as cognitiveInterleaving from '../server/handlers/cognitive/interleaving/route'
import * as cognitiveStructuralInvariance from '../server/handlers/cognitive/structural-invariance/route'
import * as cognitiveMetacognition from '../server/handlers/cognitive/metacognition/route'
import * as cognitiveTmr from '../server/handlers/cognitive/tmr/route'
import * as cognitiveFeynmanEval from '../server/handlers/cognitive/feynman-eval/route'
import * as cognitiveGeneration from '../server/handlers/cognitive/generation/route'
import * as cognitiveGkt from '../server/handlers/cognitive/gkt/route'
import * as cognitiveLoad from '../server/handlers/cognitive/load/route'
import * as cognitiveLoadStudio from '../server/handlers/cognitive-load/route'
import * as cognitiveHypercorrection from '../server/handlers/cognitive/hypercorrection/route'
import * as cognitiveDifficultyAudit from '../server/handlers/cognitive/difficulty-audit/route'
import * as cognitivePretesting from '../server/handlers/cognitive/pretesting/route'
import * as spatialPalace3d from '../server/handlers/spatial/palace-3d/route'
import * as spatialAttempts from '../server/handlers/spatial/attempts/route'
import * as representationsTranslationDeck from '../server/handlers/representations/translation-deck/route'
import * as dualCodingSketches from '../server/handlers/dual-coding/sketches/route'
import * as templateDraftsRoute from '../server/handlers/templates/drafts/route'
import * as templateReleasesRoute from '../server/handlers/templates/releases/route'
import * as templateInstallsRoute from '../server/handlers/templates/installs/route'
import * as templateInstallApplyRoute from '../server/handlers/templates/installs/apply/route'
import * as templateInstallUpdatesRoute from '../server/handlers/templates/installs/updates/route'
import * as templateInstallRoute from '../server/handlers/templates/installs/[id]/route'
import * as templateInstallRollbackRoute from '../server/handlers/templates/installs/[id]/rollback/route'
import * as templateReleaseVersionRoute from '../server/handlers/templates/releases/[version]/route'
import * as deletionRequestsRoute from '../server/handlers/deletion-requests/route'
import * as deletionRequestsIdCancel from '../server/handlers/deletion-requests/[id]/cancel/route'
import * as deletionRequestsRecord from '../server/handlers/deletion-requests/record/route'
import * as deletionRequestsRun from '../server/handlers/deletion-requests/run/route'
import * as deletionRestoreRoute from '../server/handlers/deletion-restore/route'
import * as dualCodingCards from '../server/handlers/dual-coding/cards/route'
import * as selfExplanationCards from '../server/handlers/self-explanation/cards/route'
import * as dialecticArena from '../server/handlers/dialectic/arena/route'
import * as dialecticArenaExport from '../server/handlers/dialectic/arena/export/route'
import * as ingestMultimodal from '../server/handlers/ingest/multimodal/route'
import * as curriculumSkillsWeaknessV2 from '../server/handlers/curriculum/skills/weakness-v2/route'
import * as curriculumSkillsWeaknessHistory from '../server/handlers/curriculum/skills/weakness-history/route'
import * as tutorVoiceSession from '../server/handlers/tutor/voice-session/route'
import * as curriculumExamSimulator from '../server/handlers/curriculum/exam/simulator/route'
import * as workload from '../server/handlers/workload/route'
import * as retentionPlanner from '../server/handlers/retention-planner/route'
import * as readiness from '../server/handlers/readiness/route'
import * as examPrep from '../server/handlers/exam-prep/route'
import * as studySessionPreview from '../server/handlers/study-session/preview/route'
import * as studySessionsRoute from '../server/handlers/study-sessions/route'
import * as studySessionsId from '../server/handlers/study-sessions/[id]/route'
import * as studySessionsEnd from '../server/handlers/study-sessions/[id]/end/route'
import * as readingExposure from '../server/handlers/reading/exposure/route'
import * as skills from '../server/handlers/skills/route'
import * as practiceSuccessiveRelearning from '../server/handlers/practice/successive-relearning/route'
import * as epistemic from '../server/handlers/epistemic/route'
import * as causal from '../server/handlers/causal/route'
import * as zpd from '../server/handlers/zpd/route'
import * as productiveFailure from '../server/handlers/productive-failure/route'
import * as peerInstruction from '../server/handlers/peer-instruction/route'
import * as reciprocalTeaching from '../server/handlers/reciprocal-teaching/route'
import * as argumentation from '../server/handlers/argumentation/route'
import * as anchored from '../server/handlers/anchored/route'
import * as contrasting from '../server/handlers/contrasting/route'
import * as collaborative from '../server/handlers/collaborative/route'
import * as knowledgeSpace from '../server/handlers/knowledge-space/route'
import * as systemDynamics from '../server/handlers/system-dynamics/route'
import * as modelInquiry from '../server/handlers/model-inquiry/route'
import * as prototypeExemplar from '../server/handlers/prototype-exemplar/route'
import * as complexProblemSolving from '../server/handlers/complex-problem-solving/route'
import * as dualProcess from '../server/handlers/dual-process/route'
import * as curiosity from '../server/handlers/curiosity/route'
import * as apprenticeship from '../server/handlers/apprenticeship/route'
import * as conceptualChange from '../server/handlers/conceptual-change/route'
import * as deliberate from '../server/handlers/deliberate/route'
import * as scaffolding from '../server/handlers/scaffolding/route'
import * as updateNotes from '../server/handlers/update/notes/route'
import * as workspacesIdRoute from '../server/handlers/workspaces/[id]/route'
import * as workspacesSlugAvailableRoute from '../server/handlers/workspaces/slug-available/route'
import * as workspacesSlugRoute from '../server/handlers/workspaces/slug/route'
import * as workspacesDeleteEmptyRoute from '../server/handlers/workspaces/delete-empty/route'
import * as workspacesInvitesRoute from '../server/handlers/workspaces/invites/route'
import * as workspacesInvitesResendRoute from '../server/handlers/workspaces/invites/resend/route'
import * as workspacesInvitesRevokeRoute from '../server/handlers/workspaces/invites/revoke/route'
import * as workspacesDomainsRoute from '../server/handlers/workspaces/domains/route'
import * as workspacesDomainsVerifyRoute from '../server/handlers/workspaces/domains/verify/route'
import * as workspacesDomainsJoinSwitchRoute from '../server/handlers/workspaces/domains/join-switch/route'
import * as workspacesDomainsJoinRoute from '../server/handlers/workspaces/domains/join/route'
import * as invitesAcceptRoute from '../server/handlers/invites/accept/route'
import * as adminMembersRoute from '../server/handlers/admin/members/route'
import * as adminConsoleHealthRoute from '../server/handlers/admin/health/route'
import * as adminConsoleAgreementsRoute from '../server/handlers/admin/agreements/route'
import * as adminConsoleImportRoute from '../server/handlers/admin/members/import/route'
import * as adminConsoleImportCommitRoute from '../server/handlers/admin/members/import/commit/route'
import * as adminMembersRoleRoute from '../server/handlers/admin/members/role/route'
import * as adminMembersRemoveRoute from '../server/handlers/admin/members/remove/route'
import * as meAccessRoute from '../server/handlers/me/access/route'
import * as adminRolesRoute from '../server/handlers/admin/roles/route'
import * as adminOwnershipCoursesRoute from '../server/handlers/admin/ownership/courses/route'
import * as adminOwnershipTransferRoute from '../server/handlers/admin/ownership/transfer/route'
import * as adminSettingsRoute from '../server/handlers/admin/settings/route'
import * as adminWorkspaceDeleteRoute from '../server/handlers/admin/workspace/delete/route'
import * as adminWorkspaceDeleteCancelRoute from '../server/handlers/admin/workspace/delete/cancel/route'
import * as adminWorkspaceDeleteConfirmRoute from '../server/handlers/admin/workspace/delete/confirm/route'
import * as plansLimitsRoute from '../server/handlers/plans/limits/route'
import * as plansCurrentRoute from '../server/handlers/plans/current/route'
import * as plansTrialRoute from '../server/handlers/plans/trial/route'
import * as plansSeatsRoute from '../server/handlers/plans/seats/route'
import * as plansLimitsHistoryRoute from '../server/handlers/plans/limits/history/route'
import * as plansOverLimitRoute from '../server/handlers/plans/over-limit/route'
import * as plansDowngradePreviewRoute from '../server/handlers/plans/downgrade-preview/route'
import * as usageWarningsRoute from '../server/handlers/usage/warnings/route'
import * as usageWarningsDismissRoute from '../server/handlers/usage/warnings/dismiss/route'
import * as usageRoute from '../server/handlers/usage/route'
import * as calendarImport from '../server/handlers/calendar/import/route'
import * as embodiedLearningRoute from '../server/handlers/embodied-learning/route'
import * as designsRoute from '../server/handlers/designs/route'
import * as marketplaceRoute from '../server/handlers/marketplace/route'
import * as layoutsRoute from '../server/handlers/layouts/route'
import * as implementationIntentionsRoute from '../server/handlers/implementation-intentions/route'
import * as elaborativeInterrogationRoute from '../server/handlers/elaborative-interrogation/route'
import * as elaborativeInterrogationBankRoute from '../server/handlers/elaborative-interrogation/bank/route'
import * as freeRecallRoute from '../server/handlers/free-recall/route'
import * as retrievalForgettingRoute from '../server/handlers/retrieval-forgetting/route'
import * as interferenceRoute from '../server/handlers/interference/route'
import * as contextVariabilityRoute from '../server/handlers/context-variability/route'
import * as l7Automations from '../server/handlers/automations/route'
import * as l7AutomationsId from '../server/handlers/automations/[id]/route'
import * as l7AutomationsIdEnable from '../server/handlers/automations/[id]/enable/route'
import * as l7AutomationsIdRuns from '../server/handlers/automations/[id]/runs/route'
import * as l7AutomationsDateSources from '../server/handlers/automations/date-sources/route'
import * as l7AutomationsIdUpcoming from '../server/handlers/automations/[id]/upcoming/route'
import * as l7AutomationsDryRun from '../server/handlers/automations/dry-run/route'
import * as l7AutomationsTemplates from '../server/handlers/automations/templates/route'
import * as l7AutomationsFromTemplate from '../server/handlers/automations/from-template/route'
import * as l7AutomationsIdBackfill from '../server/handlers/automations/[id]/backfill/route'
import * as l7AutomationsUsage from '../server/handlers/automations/usage/route'
import * as l7Webhooks from '../server/handlers/webhooks/route'
import * as l7WebhooksId from '../server/handlers/webhooks/[id]/route'
import * as l7WebhooksIdRotate from '../server/handlers/webhooks/[id]/rotate/route'
import * as l7WebhooksIdDeliveries from '../server/handlers/webhooks/[id]/deliveries/route'
import * as l7WebhooksIdDeliveryReplay from '../server/handlers/webhooks/[id]/deliveries/[deliveryId]/replay/route'
import * as l7WebhooksIdDisable from '../server/handlers/webhooks/[id]/disable/route'
import * as l7WebhooksIdEnable from '../server/handlers/webhooks/[id]/enable/route'
import * as l7WebhooksCatalog from '../server/handlers/webhooks/catalog/route'
import * as l7WebhooksInbound from '../server/handlers/webhooks/inbound/route'
import * as l7WebhooksInboundId from '../server/handlers/webhooks/inbound/[id]/route'
import * as l7WebhooksInboundRotate from '../server/handlers/webhooks/inbound/[id]/rotate/route'
import * as l7WebhooksInboundTest from '../server/handlers/webhooks/inbound/[id]/test/route'
import * as l7HooksPublic from '../server/handlers/hooks/[pathToken]/route'
import * as l7WebhooksEvents from '../server/handlers/webhooks/events/route'
import * as l7ApiKeys from '../server/handlers/api-keys/route'
import * as l7ApiKeysId from '../server/handlers/api-keys/[id]/route'
import * as l7ApiKeysScopes from '../server/handlers/api-keys/scopes/route'
import * as l7ExportBundles from '../server/handlers/admin/export-bundles/route'
import * as l7ExportBundlesId from '../server/handlers/admin/export-bundles/[id]/route'
import * as l7ExportBundlesDl from '../server/handlers/admin/export-bundles/[id]/download/route'
import * as l7ExportSchedule from '../server/handlers/admin/export-schedule/route'
import * as l7AdminExportContext from '../server/handlers/admin/export-context/route'
import * as l7AdminMembersExport from '../server/handlers/admin/members-export/route'
import * as l7AdminAuditExport from '../server/handlers/admin/audit-export/route'
import * as l7AutomationIndex from '../server/handlers/automation-index/route'
import * as l7AutomationMessages from '../server/handlers/automation-messages/route'
import * as l7AutomationNotices from '../server/handlers/automation-notices/route'
import * as streakPausesRoute from '../server/handlers/streak-pauses/route'
import * as calendarFeedsRoute from '../server/handlers/calendar-feeds/route'
import * as notificationsSnoozeRoute from '../server/handlers/notifications/snooze/route'
import * as calendarFeedsRefreshRoute from '../server/handlers/calendar-feeds/refresh/route'

/** Request→Response function as produced by `withRoute` (context optional). */
export type HubHandler = (req: Request, context?: unknown) => Promise<Response>

/** HTTP methods the registry routes (HEAD is served by the GET handler). */
export const HUB_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
export type HubMethod = (typeof HUB_METHODS)[number]

/** One registered route: static segments + one dynamic segment per `[id]`. */
interface RouteEntry {
  method: HubMethod
  segments: string[]
  dynamic: boolean
  handler: HubHandler
  /**
   * The module's `access` declaration, carried with the route it describes: `matchRoute` and
   * `registeredRoutes` hand it to whoever asks, and the route-access test reads it from here rather
   * than parsing 1,094 files a second time. The gate itself is the gate call in the handler - this
   * carries what the module says about it (#2817, #6667).
   */
  access: RouteAccess | undefined
  /** The `/api/...` path this entry answers, for refusals and introspection. */
  path: string
}

/** All registered routes, literals before dynamic ones (match precedence). */
const ROUTES: RouteEntry[] = []

/** Register every exported method handler of a route module under one path. */
function add(path: string, mod: Record<string, unknown>): void {
  const segments = path.split('/').filter((s) => s.length > 0)
  const dynamic = segments.some((s) => s.startsWith('[') && s.endsWith(']'))
  const access = mod.access as RouteAccess | undefined
  for (const method of HUB_METHODS) {
    const handler = mod[method]
    if (typeof handler === 'function') {
      ROUTES.push({
        method,
        segments,
        dynamic,
        access,
        path: '/api/' + segments.join('/'),
        handler: handler as HubHandler,
      })
    }
  }
}

// ─── The route table (mirrors app/api/**) ───────────────────────────────────

add('forms', forms)
add('forms/notices', formsNotices)
add('forms/uploads/[hash]', formsUploadsHash)
add('forms/submission/[token]/deletion-request', formsSubmissionDeletion)
add('forms/[id]', formsId)
add('forms/[id]/fields', formsIdFields)
add('forms/[id]/fields/order', formsIdFieldsOrder)
add('forms/[id]/fields/[fieldId]', formsIdFieldsField)
add('forms/[id]/publish', formsIdPublish)
add('forms/[id]/copy', formsIdCopy)
add('forms/[id]/rotate-link', formsIdRotateLink)
add('forms/[id]/export.csv', formsIdExportCsv)
add('f/[publicId]/start', publicStart)
add('forms/[id]/versions', formsIdVersions)
add('forms/[id]/versions/[versionId]/restore', formsIdRestore)
add('forms/[id]/purge-burst', formsIdPurgeBurst)
add('forms/[id]/abuse', formsIdAbuse)
add('forms/[id]/deletion-requests', formsIdDeletionRequests)
add('forms/[id]/deletion-requests/[requestId]', formsIdDeletionRequest)
add('forms/[id]/responses', formsIdResponses)
add('forms/[id]/responses/[rowId]', formsIdResponseRow)
add('forms/[id]/draft', formsIdDraft)
add('forms/draft', formsDraft)
add('forms/submission/[token]', formsSubmissionToken)
add('f/[publicId]', fPublic)
add('f/[publicId]/submit', fPublicSubmit)
add('f/[publicId]/plain', fPublicPlain)
add('f/[publicId]/submit-plain', fPublicSubmitPlain)
import * as fPublicEmbed from '../server/handlers/f/[publicId]/embed/route'
add('f/[publicId]/embed', fPublicEmbed)
import * as fPublicQuestion from '../server/handlers/f/[publicId]/q/[fieldId]/route'
add('f/[publicId]/q/[fieldId]', fPublicQuestion)
import * as embedClientJsRoute from '../server/handlers/embed/client.js/route'
add('embed/client.js', embedClientJsRoute)
import * as formsIdEmbed from '../server/handlers/forms/[id]/embed/route'
add('forms/[id]/embed', formsIdEmbed)
add('f/[publicId]/upload', fPublicUpload)
import * as fPublicDraft from '../server/handlers/f/[publicId]/draft/route'
add('f/[publicId]/draft', fPublicDraft)
add('achievements', achievements)
add('ai/chat', aiChat)
add('ai/chat/sessions', aiChatSessions)
add('ai/chat/summary', aiChatSummary)
add('ai/feynman/grade', aiFeynmanGrade)
add('ai/generate', aiGenerate)
add('ai/rubric', aiRubric)
add('ai/transport', aiTransport)
add('analytics', analytics)
add('analytics/consistency', analyticsConsistencyRoute)
add('arena', arena)
add('arena/history', arenaHistory)
add('arena/history/[id]', arenaHistoryId)
add('arena/card/[id]', arenaCardId)
add('arena/export', arenaExport)
add('arena/nemesis', arenaNemesis)
add('arena/progress', arenaProgress)
add('anki/connect', ankiConnect)
add('audio/digest', audioDigest)
add('audio/grade', audioGrade)
add('backup', backup)
add('canvas', canvas)
add('canvas/[id]', canvasId)
add('cards', cards)
add('cards/[id]', cardsId)
add('cards/[id]/explanation', cardsIdExplanation)
add('cards/browser', cardsBrowser)
add('cards/bulk', cardsBulk)
add('cards/bullet', cardsBullet)
add('cards/from-text', cardsFromText)
add('cards/occlusion', cardsOcclusion)
add('commitments', commitments)
add('curriculum', curriculum)
add('curriculum/exam', curriculumExam)
add('curriculum/glossary', curriculumGlossary)
add('curriculum/graph/dependencies', curriculumGraphDependencies)
add('curriculum/graph/remedial', curriculumGraphRemedial)
add('curriculum/skills', curriculumSkills)
add('dashboard', dashboard)
add('platform/manifest', platformManifest)
add('dashboard/agenda-skip', dashboardAgendaSkip)
add('decks', decks)
add('decks/[id]', decksId)
add('decks/[id]/pause', decksIdPause)
add('decks/[id]/reach', decksIdReach)
add('decks/[id]/daily-goal', decksIdDailyGoal)
add('cards/[id]/versions', cardsIdVersions)
add('selections', selections)
add('selections/[id]', selectionsId)
add('selections/[id]/run', selectionsIdRun)
add('cards/[id]/restore-version', cardsIdRestoreVersion)
add('decks/doctor', decksDoctor)
add('deck-presets', deckPresets)
add('distractions', distractions)
add('embeddings/search', embeddingsSearch)
add('embeddings/index', embeddingsIndex)
add('export', exportRoute)
add('focus', focus)
add('focus/[id]', focusId)
add('focus/allowlists', focusAllowlists)
add('focus/allowlists/[id]', focusAllowlistsId)
add('focus/bridge', focusBridge)
add('focus/goal', focusGoal)
add('focus/max', focusMax)
add('focus/max/exit', focusMaxExit)
add('focus/max/extend', focusMaxExtend)
add('focus/max/history', focusMaxHistory)
add('friction', friction)
add('fsrs/optimize', fsrsOptimize)
add('games', games)
add('games/boss', gamesBoss)
add('goals', goals)
add('goals/[id]', goalsId)
add('goals/[id]/quotes', goalsIdQuotes)
add('tasks', tasks)
add('tasks/[id]', tasksId)
add('tasks/[id]/attachments', tasksAttachments)
add('tasks/[id]/archive', tasksArchive)
add('tasks/[id]/complete', tasksComplete)
add('tasks/[id]/duplicate', tasksDuplicate)
add('tasks/[id]/reopen', tasksReopen)
add('tasks/[id]/section', tasksSection)
add('tasks/[id]/restore', tasksRestore)
add('tasks/[id]/tags', tasksTags)
add('tasks/bulk', tasksBulk)
add('tasks-attachments/[id]', tasksAttachmentsId)
add('tasks/order', tasksOrder)
add('tasks-projects', tasksProjects)
add('tasks-projects/[id]', tasksProjectsId)
add('tasks-projects/[id]/archive', tasksProjectsArchive)
add('tasks-projects/[id]/duplicate', tasksProjectsDuplicate)
add('tasks-projects/[id]/restore', tasksProjectsRestore)
add('tasks-sections', tasksSections)
add('tasks-sections/[id]', tasksSectionsId)
add('tasks-sections/assignments', tasksSectionsAssignments)
add('tasks-tags', tasksTagsRoot)
add('tasks-tags/[id]', tasksTagsId)
add('tasks-views', tasksViews)
add('tasks-views/[id]', tasksViewsId)
add('tasks-time', tasksTime)
add('tasks-time/[id]', tasksTimeId)
add('tasks-time/stop', tasksTimeStop)
add('tasks-time/tick', tasksTimeTick)
add('tasks-worklog', tasksWorklog)
add('tasks-worklog/export', tasksWorklogExport)
add('tasks-finish-day', tasksFinishDay)
add('tasks-repeat-cfgs', tasksRepeatCfgs)
add('tasks-repeat-cfgs/[id]', tasksRepeatCfgsId)
add('tasks-reminders', tasksReminders)
add('tasks-reminders/[id]', tasksRemindersId)
add('tasks-planner', tasksPlanner)
add('tasks-schedule', tasksSchedule)
add('tasks-metrics', tasksMetrics)
add('tasks-counters', tasksCounters)
add('tasks-counters/[id]', tasksCountersId)
add('tasks-counters/[id]/increment', tasksCountersIncrement)
add('graph', graph)
add('habits', habits)
add('habits/checkin', habitsCheckin)
add('habits/reminders', habitsReminders)
add('habits/practice-off', habitsPracticeOff)
add('habits/session-time', habitsSessionTime)
add('habits/[id]', habitsId)
add('habits/[id]/entries', habitsIdEntries)
add('habits/[id]/insights', habitsIdInsights)
add('habits/[id]/plan', habitsIdPlan)
add('hud/capture', hudCapture)
add('capture/items', captureItems)
add('capture/items/[id]/accept', captureItemAccept)
add('capture/items/[id]/defer', captureItemDefer)
add('capture/items/[id]/discard', captureItemDiscard)
add('capture/items/[id]/restore', captureItemRestore)
// L6: inbox rules with preview and undo (spec 17.25, RLS-001/002; migration 230).
add('capture/rules', captureRulesRoute)
add('capture/rules/preview', captureRulesPreviewRoute)
add('capture/rules/undo', captureRulesUndoRoute)
// Capture organize: merge/split/folders/tags (17.26), bulk tools (17.57), stale and archive
// (17.53), digest (17.55); migration 523.
add('capture/organize/items', captureOrganizeItemsRoute)
add('capture/settings/export', captureSettingsExportRoute)
add('capture/settings/import', captureSettingsImportRoute)
add('capture/organize/merge', captureOrganizeMergeRoute)
add('capture/organize/merge/preview', captureOrganizeMergePreviewRoute)
add('capture/organize/merges', captureOrganizeMergesRoute)
add('capture/merge-log/undo', captureMergeLogUndoRoute)
// The mail provider's delivery to a capture address (17.04 EML-001, 17.12 WFD-007): public, so
// it authenticates with the address token and the provider secret, and off unless the flag is on.
add('capture/mail/inbound', captureMailInboundRoute)
add('capture/mail/settings', captureMailSettingsRoute)
// The server-held capture queue (CRL-007, board #2065 CAP-8, migration 629): GET lists the caller's
// own rows and counts, POST puts one capture on the line, and the same client id returns its row.
add('capture/queue', captureQueueRoute)
// A user's retry of a queued capture (CRL-007, migration 629): moves the item to the front of the
// server queue so the order holds across devices.
add('capture/queue/retry', captureQueueRetryRoute)
// The image a scanned page keeps (OCR-001 rule 2, migration 632): POST stores it against the
// capture, GET returns it, and the client id makes a retried upload the same row.
add('capture/attachments', captureAttachmentsRoute)
add('capture/organize/split', captureOrganizeSplitRoute)
add('capture/organize/split/preview', captureOrganizeSplitPreviewRoute)
add('capture/organize/tags', captureOrganizeTagsRoute)
add('capture/organize/tags/undo', captureOrganizeTagsUndoRoute)
add('capture/organize/folders', captureOrganizeFoldersRoute)
add('capture/organize/bulk', captureOrganizeBulkRoute)
add('capture/organize/bulk/undo', captureOrganizeBulkUndoRoute)
add('capture/organize/links', captureOrganizeLinksRoute)
add('capture/organize/stale', captureOrganizeStaleRoute)
add('capture/organize/archive', captureOrganizeArchiveRoute)
add('capture/organize/digest', captureOrganizeDigestRoute)
// Source library and bibliography (17.29, REF-001 and REF-003).
add('capture/sources', captureSourcesRoute)
add('capture/sources/[id]', captureSourceIdRoute)
add('capture/sources/[id]/attach', captureSourceAttachRoute)
add('capture/sources/[id]/restore', captureSourceRestoreRoute)
add('capture/sources/bibliography', captureSourcesBibliographyRoute)
add('capture/auto-tags', captureAutoTagsRoute)
add('capture/remove-tag', captureRemoveTagRoute)
add('capture/usage', captureUsageRoute)
add('capture/review', captureReviewRoute)
// L6: saved searches, sync-backed (spec 17.22, QRY-001; migration 229).
add('nav/pins', navPinsRoute)
add('pages/[id]/apply-template', applyTemplateRoute)
add('saved-searches', savedSearchesRoute)
add('widget-presets', widgetPresetsRoute)
add('marketplace/reports', marketplaceReportsRoute)
add('marketplace/moderators', marketplaceModeratorsRoute)
add('marketplace/moderate', marketplaceModerateRoute)
add('widget-presets/archive', widgetPresetsArchiveRoute)
add('saved-searches/[name]', savedSearchesNameRoute)
add('hud/quick-review', hudQuickReview)
add('ideas', ideas)
add('ideas/[id]', ideasId)
add('ideas/brainwrite', ideasBrainwrite)
add('ideas/council', ideasCouncil)
add('ideas/evolve', ideasEvolve)
add('ideas/links', ideasLinks)
add('ideas/projects', ideasProjects)
add('ideas/resurface', ideasResurface)
add('chunks', chunksState)
add('resurface', resurfaceState)
add('resurface/notes', resurfaceNotes)
add('images', images)
add('images/[id]', imagesId)
add('import', importRoute)
// L6: undo of a deck import (spec 17.70 IRS-002), preview and run.
add('import/undo', importUndoRoute)
add('scenes', scenes)
add('session-notes', sessionNotes)
add('session-notes/[id]', sessionNotesId)
add('sessions', sessions)
add('sessions/[id]', sessionsId)
add('metrics/focus', metricsFocus)
add('metrics/streak', metricsStreak)
add('journal', journal)
add('journal/ai', journalAi)
add('journal/weekly', journalWeekly)
add('journal/reflections', journalReflections)
add('mindmaps', mindmaps)
add('mindmaps/[id]', mindmapsId)
add('mindmaps/[id]/cards', mindmapsIdCards)
add('notes', notes)
add('databases/[id]/query', databaseDraftQuery)
add('databases/[id]/calendar', databaseCalendarRoute)
add('databases/[id]/timeline', databaseTimelineRoute)
add('databases', databaseRoute0)
add('databases/import', databaseTransferImportRoute)
add('databases/[id]', databaseRoute1)
add('databases/[id]/properties', databaseRoute2)
add('databases/[id]/rows', databaseRoute3)
add('databases/[id]/rows/[rowId]', databaseRoute4)
add('databases/[id]/views', databaseRoute5)
add('pages', pages)
add('pages/graph', pagesGraph)
add('pages/[id]', pagesId)
add('pages/[id]/graph', pagesIdGraph)
add('pages/[id]/mentions', pagesIdMentions)
add('pages/[id]/links', pagesIdLinks)
add('pages/[id]/anchors', pagesIdAnchors)
add('pages/[id]/blocks', pagesIdBlocks)
add('pages/[id]/archive', pagesIdArchive)
add('pages/[id]/move', pagesMove)
add('home/landing', homeLandingRoute)
add('home/layout', homeLayoutRoute)
add('home/note', homeNoteRoute)
add('pages/dead-ends', pagesDeadEndsRoute)
add('pages/human-id', pagesHumanIdRoute)
add('pages/[id]/external-links', pagesIdExternalLinksRoute)
add('pages/[id]/heading-anchors', pagesIdHeadingAnchorsRoute)
add('pages/[id]/restore', pagesRestore)
// The literal `diff` segment is registered before `[version]`: both are dynamic routes, so the
// first match wins and `history/diff` must not be read as a version number.
add('pages/[id]/history', pagesHistory)
add('pages/[id]/history/diff', pagesHistoryDiff)
add('pages/[id]/history/[version]', pagesHistoryVersion)
add('pages/[id]/history/[version]/restore', pagesHistoryRestore)
add('pages/[id]/history/[version]/pin', pagesHistoryPin)
add('pages/[id]/history/[version]/export', pagesHistoryExport)
add('pages/[id]/history/company', pagesHistoryCompany)
add('pages/[id]/relations-view', pagesRelationsView)
add('pages/[id]/history/retention', pagesHistoryRetention)
add('settings/history', settingsHistory)
add('pages/[id]/history/repair', pagesHistoryRepair)
add('vault/export', vaultExport)
add('vault/import', vaultImport)
add('vault/runs', vaultRuns)
add('vault/runs/[id]', vaultRunsId)
add('vault/files', vaultFiles)
add('vault/files/[id]', vaultFilesId)
add('vault/canvases', vaultCanvases)
add('vault/canvases/import', vaultCanvasesImport)
add('vault/canvases/[id]', vaultCanvasesId)
add('vault/canvases/[id]/export', vaultCanvasesIdExport)
add('vault/epoch', vaultEpoch)
add('vault/history', vaultHistory)
add('vault/history/body', vaultHistoryBody)
add('vault/history/sync', vaultHistorySync)
add('vault/history/pin', vaultHistoryPin)
add('vault/history/limit', vaultHistoryLimit)
add('vault/history/delete', vaultHistoryDelete)
add('exam-attempts/[id]/integrity', examAttemptIntegrity)
add('exam-attempts/[id]/oral', examAttemptOral)
add('exam-attempts/disputes', examAttemptDisputes)
add('exam-attempts/disputes/[id]', examAttemptDisputesId)
add('exam-attempts/certificates', examAttemptCertificates)
add('verify/exam-certificate', verifyExamCertificate)
add('exam-attempts/statistics', examAttemptStatistics)
add('automations', l7Automations)
add('automations/[id]', l7AutomationsId)
add('automations/[id]/enable', l7AutomationsIdEnable)
add('automations/[id]/runs', l7AutomationsIdRuns)
add('automations/dry-run', l7AutomationsDryRun)
add('automations/date-sources', l7AutomationsDateSources)
add('automations/[id]/upcoming', l7AutomationsIdUpcoming)
add('automations/templates', l7AutomationsTemplates)
add('automations/from-template', l7AutomationsFromTemplate)
add('automations/[id]/backfill', l7AutomationsIdBackfill)
add('automations/usage', l7AutomationsUsage)
add('webhooks', l7Webhooks)
add('webhooks/[id]', l7WebhooksId)
add('webhooks/[id]/rotate', l7WebhooksIdRotate)
add('webhooks/[id]/deliveries', l7WebhooksIdDeliveries)
add('webhooks/[id]/deliveries/[deliveryId]/replay', l7WebhooksIdDeliveryReplay)
add('webhooks/[id]/disable', l7WebhooksIdDisable)
add('webhooks/[id]/enable', l7WebhooksIdEnable)
add('webhooks/catalog', l7WebhooksCatalog)
add('webhooks/inbound', l7WebhooksInbound)
add('webhooks/inbound/[id]', l7WebhooksInboundId)
add('webhooks/inbound/[id]/rotate', l7WebhooksInboundRotate)
add('webhooks/inbound/[id]/test', l7WebhooksInboundTest)
add('hooks/[pathToken]', l7HooksPublic)
add('webhooks/events', l7WebhooksEvents)
add('api-keys', l7ApiKeys)
add('api-keys/[id]', l7ApiKeysId)
add('api-keys/scopes', l7ApiKeysScopes)
add('admin/export-bundles', l7ExportBundles)
add('admin/export-bundles/[id]', l7ExportBundlesId)
add('admin/export-bundles/[id]/download', l7ExportBundlesDl)
add('admin/export-schedule', l7ExportSchedule)
add('admin/export-context', l7AdminExportContext)
add('automation-index', l7AutomationIndex)
add('automation-notices', l7AutomationNotices)
add('automation-messages', l7AutomationMessages)
add('admin/members-export', l7AdminMembersExport)
add('admin/audit-export', l7AdminAuditExport)
add('pages/daily', pagesDaily)
add('pages/daily/template', pagesDailyTemplate)
add('note-tags', noteSystemNoteTags)
add('note-search', noteSystemNoteSearch)
add('search/shared', searchShared)
add('search/library', searchLibrary)
add('search/ink', searchInk)
add('note-properties', noteSystemNoteProperties)
add('note-properties/[id]', noteSystemNotePropertiesId)
add('note-templates', noteSystemNoteTemplates)
add('note-templates/[id]', noteSystemNoteTemplatesId)
add('periodic-notes', noteSystemPeriodicNotes)
add('periodic-notes/template', noteSystemPeriodicNotesTemplate)
add('workspaces', pageWorkspaces)
add('notes/[id]', notesId)
add('notes/export', notesExport)
add('notes/import', notesImport)
add('notes/import/mappings', notesImportMappings)
add('notes/import/[id]', notesImportId)
add('notes/import/[id]/confirm', notesImportIdConfirm)
add('notes/import/[id]/rollback', notesImportIdRollback)
add('onboarding/detox', onboardingDetox)
add('online/buddies', onlineBuddies)
add('online/identity', onlineIdentity)
add('online/library', onlineLibrary)
add('online/insights', onlineInsights)
add('online/library/bundle', onlineLibraryBundle)
add('online/library/governance', onlineLibraryGovernance)
add('online/library/manage', onlineLibraryManage)
add('online/library/ratings', onlineLibraryRatings)
add('online/status', onlineStatus)
add('online/themes', onlineThemes)
add('online/usage', onlineUsage)
add('online/rooms', onlineRooms)
add('palace', palace)
add('palace/[id]', palaceId)
add('physio', physio)
add('physio/priming', physioPriming)
add('print/capability', printCapability)
add('quests', quests)
add('quotes', quotes)
add('quotes/[id]', quotesId)
add('quotes/milestone', quotesMilestone)
add('reading', reading)
add('reading/[id]', readingId)
add('reading/highlights', readingHighlights)
add('reading/inbox', readingInbox)
add('reading/inbox/[id]', readingInboxId)
add('reading/import-bookmarks', readingImportBookmarks)
add('reading/[id]/literature-note', readingLiteratureNote)
add('reading/notes/[noteId]/quotes', readingNoteQuotes)
add('cards/from-note', cardsFromNote)
add('highlights', highlightsList)
add('highlights/bulk', highlightsBulk)
add('highlights/cards', highlightsCards)
add('highlights/export', highlightsExport)
add('highlights/search', highlightsSearch)
add('reading/ingest', readingIngest)
add('reading/[id]/book', readingBook)
add('reading/[id]/position', readingPosition)
add('reading/prefs', readingPrefs)
add('reading/sq3r', readingSq3r)
add('reminders/click', remindersClick)
add('reminders/log', remindersLog)
add('notifications/prefs', notificationsPrefs)
add('notifications/log', notificationsLog)
add('reminders/plan', remindersPlan)
// RMD-005: reminders that came due while the app was closed (one grouped item, dismiss acknowledges).
add('reminders/catchup', remindersCatchup)
add('review', review)
add('review/attempt-image', reviewAttemptImage)
add('review/stats', reviewStats)
add('review/heatmap', reviewHeatmap)
add('review/undo', reviewUndo)
// L6: practice a card with no trace (spec 10.56, PRC-001/002) and a session from a saved search
// (spec 10.57, RQS-001/002). Neither route writes on the practice side.
add('review/practice', reviewPractice)
add('review/search-session', reviewSearchSession)
add('search', search)
add('search/index', searchIndex)
add('search/nl', searchNl)
add('insights', insights)
add('insights/untested', insightsUntested)
add('timeline', timeline)
add('online/raids', onlineRaids)
add('social/leaderboard/sync', socialFriendsSync)
add('plugins/contributions', pluginContributions)
add('calendar.ics', calendar)
add('vacation', vacationRoute)
add('calendar.ics/[token]', calendarIcsTokenRoute)
add('calendar-feed-tokens', calendarFeedTokensRoute)
add('calendar-feed-tokens/[id]', calendarFeedTokensIdRoute)
add('calendar-feed-tokens/[id]/rotate', calendarFeedTokensRotateRoute)
add('push', push)
add('settings', settings)
add('share/export', shareExport)
add('share/import', shareImport)
add('social/duels', socialDuels)
add('social/guilds', socialGuilds)
add('social/guild-invites', socialGuildInvites)
add('social/buddies', socialBuddies)
add('social/guild-roles', socialGuildRoles)
add('social/shared-decks', socialSharedDecks)
add('social/tutors', socialTutors)
add('social/guild-waitlist', socialGuildWaitlist)
add('social/guild-requests', socialGuildRequests)
add('social/safeguarding', socialSafeguarding)
add('social/tutor-sessions', socialTutorSessions)
add('social/guild-reports', socialGuildReports)
add('social/tutor-requests', socialTutorRequests)
add('social/tutor-attendance', socialTutorAttendance)
add('social/tutor-negotiation', socialTutorNegotiation)
add('social/moderation-log', socialModerationLog)
add('social/enforcement', socialEnforcement)
add('social/limits', socialLimits)
add('social/copyright', socialCopyright)
add('social/community-items', socialCommunityItems)
add('social/group-messages', socialGroupMessages)
add('social/presence', socialPresence)
add('social/room-codes', socialRoomCodes)
add('social/reports', socialReports)
add('social/guild-leaving', socialGuildLeaving)
add('social/leaderboard', socialLeaderboard)
add('social/seasons', socialSeasons)
add('starter', starter)
add('streaks', streaks)
add('study-plan', studyPlan)
add('sync', sync)
add('recovery/deletions', recoveryDeletions)
add('weekly', weekly)
add('curriculum/import', curriculumImport)
add('curriculum/prompt', curriculumPrompt)
add('curriculum/assignments', curriculumAssignments)
add('curriculum/submissions', curriculumSubmissions)
add('curriculum/enrolments', curriculumEnrolments)
add('curriculum/grading', curriculumGrading)
add('curriculum/marks', curriculumMarks)
add('curriculum/moderation', curriculumModeration)
add('curriculum/result', curriculumResult)
add('curriculum/gradebook', curriculumGradebook)
add('curriculum/extensions', curriculumExtensions)
add('curriculum/announcements', curriculumAnnouncements)
add('curriculum/exam-attempts', curriculumExamAttempts)
add('curriculum/certificate-check', curriculumCertificateCheck)
add('curriculum/certificate-lifecycle', curriculumCertificateLifecycle)
add('curriculum/completion-audits', curriculumCompletionAudits)
add('curriculum/learner-export', curriculumLearnerExport)
add('curriculum/my-certificates', curriculumMyCertificates)
add('curriculum/pass-mark', curriculumPassMark)
add('curriculum/recertification', curriculumRecertification)
add('verify/certificate', verifyCertificate)
add('curriculum/learner-record', curriculumLearnerRecord)
add('curriculum/teaching', curriculumTeaching)
add('curriculum/accommodations', curriculumAccommodations)
add('curriculum/course-lifecycle', curriculumCourseLifecycle)
add('courses/[id]', courseByIdRoute)
add('courses/teaching', coursesTeachingRoute)
add('curriculum/courses', curriculumCourses)
add('curriculum/courses/[id]/outline', curriculumCourseIdOutline)
add('curriculum/courses/[id]/outline/preview', curriculumCourseIdOutlinePreview)
add('curriculum/courses/[id]/outline/plan', curriculumCourseIdOutlinePlan)
add('curriculum/outlines/health', curriculumOutlinesHealth)
add('curriculum/courses/[id]/log', curriculumCourseIdLog)
add('curriculum/tracks/[id]/order', curriculumTracksIdOrder)
add('curriculum/courses/[id]', curriculumCourseId)
add('curriculum/courses/[id]/export', curriculumCourseExport)
add('curriculum/courses/[id]/exam', curriculumCourseExam)
add('curriculum/banks', curriculumBanks)
add('curriculum/banks/[id]', curriculumBankById)
add('curriculum/courses/[id]/bank', curriculumCourseBank)
add('curriculum/courses/[id]/certificate', curriculumCourseCertificate)
add('curriculum/courses/[id]/claim', curriculumCourseClaim)
add('curriculum/lessons/[id]', curriculumLessonId)
add('curriculum/practice', curriculumPractice)
add('curriculum/stages/[id]', curriculumStageId)
add('world/state', worldState)
add('world/market', worldMarket)
add('world/avatar', worldAvatar)
add('world/plots', worldPlots)
add('world/verify/review', worldVerifyReview)
add('world/verify/focus', worldVerifyFocus)
add('world/settings', worldSettings)
add('world/ledger', worldLedger)
add('world/market/refund', worldMarketRefund)
add('world/daily-goal', worldDailyGoal)
add('commitments/adjudicate', commitmentsAdjudicate)
add('audio/circadian/commute', audioCircadianCommute)
add('audio/tmr/cues', audioTmrCues)
add('cognitive/dual-coding', cognitiveDualCoding)
add('cognitive/flow-state', cognitiveFlowState)
add('cognitive/interleaving', cognitiveInterleaving)
add('cognitive/structural-invariance', cognitiveStructuralInvariance)
add('cognitive/metacognition', cognitiveMetacognition)
add('cognitive/hypercorrection', cognitiveHypercorrection)
add('cognitive/tmr', cognitiveTmr)
add('cognitive/feynman-eval', cognitiveFeynmanEval)
add('cognitive/generation', cognitiveGeneration)
add('cognitive/gkt', cognitiveGkt)
add('cognitive/load', cognitiveLoad)
add('cognitive-load', cognitiveLoadStudio)
add('cognitive/difficulty-audit', cognitiveDifficultyAudit)
add('cognitive/pretesting', cognitivePretesting)
add('spatial/palace-3d', spatialPalace3d)
add('spatial/attempts', spatialAttempts)
add('representations/translation-deck', representationsTranslationDeck)
add('dual-coding/sketches', dualCodingSketches)
add('templates/drafts', templateDraftsRoute)
add('templates/releases', templateReleasesRoute)
add('templates/installs', templateInstallsRoute)
add('templates/installs/apply', templateInstallApplyRoute)
add('templates/installs/updates', templateInstallUpdatesRoute)
add('templates/installs/[id]', templateInstallRoute)
add('templates/installs/[id]/rollback', templateInstallRollbackRoute)
add('templates/releases/[version]', templateReleaseVersionRoute)
add('deletion-requests', deletionRequestsRoute)
add('deletion-requests/[id]/cancel', deletionRequestsIdCancel)
add('deletion-requests/record', deletionRequestsRecord)
add('deletion-requests/run', deletionRequestsRun)
add('deletion-restore', deletionRestoreRoute)
add('dual-coding/cards', dualCodingCards)
add('self-explanation/cards', selfExplanationCards)
add('dialectic/arena', dialecticArena)
add('dialectic/arena/export', dialecticArenaExport)
add('ingest/multimodal', ingestMultimodal)
add('curriculum/skills/weakness-v2', curriculumSkillsWeaknessV2)
add('curriculum/skills/weakness-history', curriculumSkillsWeaknessHistory)
add('tutor/voice-session', tutorVoiceSession)
add('curriculum/exam/simulator', curriculumExamSimulator)
add('workload', workload)
add('retention-planner', retentionPlanner)
add('readiness', readiness)
add('exam-prep', examPrep)
add('study-session/preview', studySessionPreview)
add('study-sessions', studySessionsRoute)
add('study-sessions/[id]', studySessionsId)
add('study-sessions/[id]/end', studySessionsEnd)
add('reading/exposure', readingExposure)
add('skills', skills)
add('practice/successive-relearning', practiceSuccessiveRelearning)
add('epistemic', epistemic)
add('causal', causal)
add('zpd', zpd)
add('productive-failure', productiveFailure)
add('peer-instruction', peerInstruction)
add('reciprocal-teaching', reciprocalTeaching)
add('argumentation', argumentation)
add('anchored', anchored)
add('contrasting', contrasting)
add('collaborative', collaborative)
add('knowledge-space', knowledgeSpace)
add('leagues', leagues)
add('leagues/remote', leaguesRemote)
add('system-dynamics', systemDynamics)
add('model-inquiry', modelInquiry)
add('prototype-exemplar', prototypeExemplar)
add('categorization', prototypeExemplar)
add('complex-problem-solving', complexProblemSolving)
add('dual-process', dualProcess)
add('curiosity', curiosity)
add('apprenticeship', apprenticeship)
add('conceptual-change', conceptualChange)
add('deliberate', deliberate)
add('scaffolding', scaffolding)
add('share-channels', shareChannels)
add('update/notes', updateNotes)
add('workspaces/[id]', workspacesIdRoute)
add('workspaces/slug-available', workspacesSlugAvailableRoute)
// A9: per-member usage view (spec 15.38).
import * as workspacesUsageMembersRoute from '../server/handlers/workspaces/usage-members/route'
add('workspaces/usage-members', workspacesUsageMembersRoute)
add('workspaces/slug', workspacesSlugRoute)
// A9: workspace display name and generated mark (spec 15.56).
import * as workspacesIdentityRoute from '../server/handlers/workspaces/identity/route'
add('workspaces/identity', workspacesIdentityRoute)
add('workspaces/delete-empty', workspacesDeleteEmptyRoute)
// A9: plan-change requests (spec 15.36).
import * as workspacesPlanRequestsRoute from '../server/handlers/workspaces/plan-requests/route'
import * as workspacesPlanRequestsApproveRoute from '../server/handlers/workspaces/plan-requests/approve/route'
import * as workspacesPlanRequestsDeclineRoute from '../server/handlers/workspaces/plan-requests/decline/route'
add('workspaces/plan-requests', workspacesPlanRequestsRoute)
add('workspaces/plan-requests/approve', workspacesPlanRequestsApproveRoute)
add('workspaces/plan-requests/decline', workspacesPlanRequestsDeclineRoute)
add('workspaces/invites', workspacesInvitesRoute)
add('workspaces/invites/resend', workspacesInvitesResendRoute)
add('workspaces/invites/revoke', workspacesInvitesRevokeRoute)
add('workspaces/domains', workspacesDomainsRoute)
add('workspaces/domains/verify', workspacesDomainsVerifyRoute)
add('workspaces/domains/join-switch', workspacesDomainsJoinSwitchRoute)
add('workspaces/domains/join', workspacesDomainsJoinRoute)
add('invites/accept', invitesAcceptRoute)
add('admin/members', adminMembersRoute)
add('admin/members/role', adminMembersRoleRoute)
add('admin/members/remove', adminMembersRemoveRoute)
add('admin/health', adminConsoleHealthRoute)
add('admin/agreements', adminConsoleAgreementsRoute)
add('admin/members/import', adminConsoleImportRoute)
add('admin/members/import/commit', adminConsoleImportCommitRoute)
add('me/access', meAccessRoute)
// A9: deactivating a member (spec 15.55).
import * as adminMembersDeactivateRoute from '../server/handlers/admin/members/deactivate/route'
import * as adminMembersReactivateRoute from '../server/handlers/admin/members/reactivate/route'
add('admin/members/deactivate', adminMembersDeactivateRoute)
add('admin/members/reactivate', adminMembersReactivateRoute)
add('admin/roles', adminRolesRoute)
add('admin/ownership/courses', adminOwnershipCoursesRoute)
add('admin/ownership/transfer', adminOwnershipTransferRoute)
add('admin/settings', adminSettingsRoute)
add('admin/workspace/delete', adminWorkspaceDeleteRoute)
add('admin/workspace/delete/cancel', adminWorkspaceDeleteCancelRoute)
add('admin/workspace/delete/confirm', adminWorkspaceDeleteConfirmRoute)
add('plans/limits', plansLimitsRoute)
add('plans/current', plansCurrentRoute)
add('plans/trial', plansTrialRoute)
add('plans/seats', plansSeatsRoute)
add('usage', usageRoute)
add('plans/limits/history', plansLimitsHistoryRoute)
add('plans/over-limit', plansOverLimitRoute)
add('plans/downgrade-preview', plansDowngradePreviewRoute)
add('usage/warnings', usageWarningsRoute)
add('usage/warnings/dismiss', usageWarningsDismissRoute)
add('calendar/import', calendarImport)
add('embodied-learning', embodiedLearningRoute)
add('designs', designsRoute)
add('marketplace', marketplaceRoute)
add('layouts', layoutsRoute)
add('implementation-intentions', implementationIntentionsRoute)
add('elaborative-interrogation', elaborativeInterrogationRoute)
add('elaborative-interrogation/bank', elaborativeInterrogationBankRoute)
add('free-recall', freeRecallRoute)
add('retrieval-forgetting', retrievalForgettingRoute)
add('interference', interferenceRoute)
add('context-variability', contextVariabilityRoute)

/** A registry match: the handler plus the resolved `[id]` params. */
export interface HubRouteMatch {
  handler: HubHandler
  params: Record<string, string>
  /** The route's `access` declaration, or undefined for a module that exports none. */
  access?: RouteAccess
  /** The `/api/...` path that matched. */
  path: string
}

/**
 * Match (method, pathname) against the table. `pathname` must start with
 * `/api`; literal segments win over dynamic ones and HEAD falls back to the
 * GET handler (same as Next.js). Returns null → the caller replies 404.
 */
export function matchRoute(method: string, pathname: string): HubRouteMatch | null {
  const normalized = method === 'HEAD' ? 'GET' : method.toUpperCase()
  const segments = pathname.split('/').filter((s) => s.length > 0)
  if (segments[0] !== 'api') return null
  const rest = segments.slice(1)

  for (const pass of [false, true]) {
    for (const route of ROUTES) {
      if (route.method !== normalized || route.dynamic !== pass) continue
      if (route.segments.length !== rest.length) continue
      const params: Record<string, string> = {}
      let matched = true
      for (let i = 0; i < route.segments.length; i++) {
        const pattern = route.segments[i]!
        const actual = rest[i]!
        if (pattern.startsWith('[') && pattern.endsWith(']')) {
          params[pattern.slice(1, -1)] = decodeURIComponent(actual)
        } else if (pattern !== actual) {
          matched = false
          break
        }
      }
      if (matched) return { handler: route.handler, params, access: route.access, path: route.path }
    }
  }
  return null
}

/**
 * All registered (method, /api/path) pairs, with the module's access declaration - introspection
 * and tests. A route that carries no declaration answers `access: undefined`, which is what the
 * route-access census fails on.
 */
export function registeredRoutes(): {
  method: HubMethod
  path: string
  access: RouteAccess | undefined
}[] {
  const seen: { method: HubMethod; path: string; access: RouteAccess | undefined }[] = []
  for (const route of ROUTES) {
    seen.push({ method: route.method, path: route.path, access: route.access })
  }
  return seen
}

add('databases/[id]/import', databaseImportRoute)
add('databases/[id]/import/rollback', databaseRollbackRoute)
add('databases/[id]/import/mappings', databaseMappingsRoute)
add('databases/[id]/import/markdown', databaseMarkdownImportRoute)
add('databases/[id]/export-audit', databaseExportAuditRoute)
add('databases/[id]/export', databaseExportRoute)
add('databases/[id]/bulk', databaseBulkRoute)
add('databases/[id]/cells', databaseCellsRoute)

add('databases/[id]/chart', databaseChartRoute)

add('pages/[id]/comments', pagesIdComments)
add('pages/[id]/threads', pagesIdThreads)
add('threads/[id]/resolve', threadsIdResolve)
add('threads/[id]/reopen', threadsIdReopen)
add('pages/[id]/permissions', pagesIdPermissions)
add('pages/[id]/link-access', pagesIdLinkAccess)
add('pages/[id]/link-access/revoke', pagesIdLinkAccessRevoke)
add('pages/[id]/access-requests', pagesIdAccessRequests)
add('pages/[id]/access-requests/[requestId]/decide', pagesIdAccessRequestDecide)
add('pages/[id]/guests', pagesIdGuests)
add('pages/[id]/guests/[guestId]', pagesIdGuest)
add('pages/[id]/guests/[guestId]/resend', pagesIdGuestResend)
add('pages/[id]/suggestions', pagesIdSuggestions)
add('pages/[id]/suggestions/[suggestionId]/accept', pagesIdSuggestionAccept)
add('pages/[id]/suggestions/[suggestionId]/reject', pagesIdSuggestionReject)
add('pages/[id]/grants', pagesIdGrants)
add('assignments/[id]/submissions', assignmentsIdSubmissions)
add('submissions/[id]/withdraw', submissionsIdWithdraw)
add('workspaces/[id]/me', workspacesIdMe)
add('pages/[id]/peer-reviews', pagesIdReviews)
add('terms', terms)
add('billing/invoices', billingInvoices)
add('billing/invoices/[id]/document', billingInvoicesIdDocument)
add('billing/invoices/archive', billingInvoicesArchive)
add('billing/summary', billingSummary)
add('billing/settings', billingSettings)
add('billing/settlements', billingSettlements)
add('billing/records', billingRecords)
add('billing/tax-exemption', billingTaxExemption)
add('billing/quotes', billingQuotes)
add('vault/shred', vaultShred)
add('blocks/[id]', blocksIdDirection)
add('pages/[id]/unread', pagesIdUnread)
add('pages/bulk', pagesBulk)
add('pages/[id]/seen', pagesIdSeen)
add('pages/[id]/changes', pagesIdChanges)
add('pages/[id]/surgery', pagesIdSurgery)
add('link-index/diagnostics', linkIndexDiagnostics)
add('diagnostics/spec-honesty', diagnosticsSpecHonesty)
add('diagnostics/capacity', diagnosticsCapacity)
add('diagnostics/verify', diagnosticsVerify)
add('diagnostics/note-card-links', diagnosticsNoteCardLinks)
add('diagnostics/data-integrity', diagnosticsDataIntegrity)
add('diagnostics/duplicates', diagnosticsDuplicates)
add('pages/new-settings', pagesNewSettings)
add('pages/graph/path', pagesGraphPath)
add('pages/graph/common', pagesGraphCommon)
add('pages/graph/syntheses', pagesGraphSyntheses)
add('templates', templatesRoute)
add('templates/pack/import', templatesPackImport)
add('templates/pack/export', templatesPackExport)

add('backup/run', backupRun)
add('backup/workspace', backupWorkspace)
add('backup/schedule', backupSchedule)
add('backup/due', backupDue)
add('backup/health', backupHealth)
add('backup/restore-plan', backupRestorePlan)

add('pages/graph/insights', pagesGraphInsights)
add('pages/graph/metrics', pagesGraphMetrics)
add('pages/[id]/slug', pagesIdSlug)
add('pages/[id]/audit', pagesIdAudit)
add('audit', auditRoute)
add('pages/[id]/link-annotations', pagesIdLinkAnnotations)
add('pages/slugs', pagesSlugs)
add('pages/trash', pagesTrash)
add('home', homeRoute)
add('pages/graph/bridges', pagesGraphBridges)
add('pages/graph/orphans', pagesGraphOrphans)
add('pages/graph/pairs', pagesGraphPairs)
add('pages/graph/broken-links', pagesGraphBrokenLinks)

add('pages/graph/export', pagesGraphExport)

add('pages/learning-path', pagesLearningPath)
add('pages/learning-path/bottlenecks', pagesBottlenecks)
// L6: pasted markdown list bulk create (spec 17.76).
import * as taskTemplates from '../server/handlers/task-templates/route'
import * as taskTemplatesId from '../server/handlers/task-templates/[id]/route'
import * as taskTemplatesUse from '../server/handlers/task-templates/[id]/use/route'
import * as taskTemplatesExport from '../server/handlers/task-templates/[id]/export/route'
import * as taskTemplatesImport from '../server/handlers/task-templates/import/route'
import * as tasksImport from '../server/handlers/tasks/import/route'
import * as tasksImportCommit from '../server/handlers/tasks/import/commit/route'
import * as tasksImportUndo from '../server/handlers/tasks/import/[batchId]/undo/route'
import * as tasksPaste from '../server/handlers/tasks/paste/route'
import * as tasksTrashRestore from '../server/handlers/tasks-trash/route'
import * as tasksArchiveBrowse from '../server/handlers/tasks-archive/route'
add('task-templates', taskTemplates)
add('task-templates/[id]', taskTemplatesId)
add('task-templates/[id]/use', taskTemplatesUse)
add('task-templates/[id]/export', taskTemplatesExport)
add('task-templates/import', taskTemplatesImport)
add('tasks/import', tasksImport)
add('tasks/import/commit', tasksImportCommit)
add('tasks/import/[batchId]/undo', tasksImportUndo)
add('tasks/paste', tasksPaste)
add('tasks/trash/restore', tasksTrashRestore)
add('tasks/archive', tasksArchiveBrowse)
add('streak-pauses', streakPausesRoute)
add('calendar-feeds', calendarFeedsRoute)
add('notifications/snooze', notificationsSnoozeRoute)
add('calendar-feeds/refresh', calendarFeedsRefreshRoute)

// L5 personal API tokens (spec 11.10)

// L5 workspace region (spec 11.18)
add('workspace/region', l5WorkspaceRegionRoute)

// L5 log policy (spec 27.101)
add('vault/log-policy', l5VaultLogPolicyRoute)

// L5 metadata policy (spec 27.17)
add('vault/metadata-policy', l5VaultMetadataPolicyRoute)

// L5 telemetry policy (spec 27.17, ENC-164)
add('telemetry/policy', l5TelemetryPolicyRoute)
// L5 region challenge and vault health (spec 11.31 and 27.129)
add('auth/session-region', l5SessionRegionRoute)
add('auth/session-region/confirm', l5SessionRegionConfirmRoute)
add('vault/health/marks', l5VaultHealthMarksRoute)
add('vault/shred', l5VaultShredRoute)
// L5 security and vault lane (spec 11 and 27)
add('admin/audit', l5AdminAuditRoute)
add('admin/audit/export', l5AdminAuditExportRoute)
add('admin/workspaces', l5AdminWorkspacesRoute)
add('auth/sessions', l5AuthSessionsRoute)
add('auth/sessions/revoke', l5AuthSessionsRevokeRoute)
add('auth/sessions/revoke-others', l5AuthSessionsRevokeOthersRoute)
add('auth/sessions/touch', l5AuthSessionsTouchRoute)
add('auth/sessions/persistent', l5AuthSessionsPersistentRoute)
add('auth/pair', l5AuthPairRoute)
add('auth/pair-device', l5AuthPairDeviceRoute)
add('auth/setup', l5AuthSetupRoute)
add('security/quarantine', l5SecurityQuarantineRoute)
add('security/quarantine/queue', l5SecurityQuarantineQueueRoute)
add('auth/step-up', l5StepUpRoute)
// L6: syllabus coverage pace (spec 19, PLN-120/121).
import * as curriculumPace from '../server/handlers/curriculum/pace/route'
add('curriculum/pace', curriculumPace)

// L6: per study day focus and review totals in the learner zone (spec 19.4).
import * as studyDays from '../server/handlers/study-days/route'
add('study-days', studyDays)

// L2: tags registry (spec 04.02 PGS-050).
import * as tagsRoute from '../server/handlers/tags/route'
import * as tagsIdRoute from '../server/handlers/tags/[id]/route'
add('tags', tagsRoute)
add('tags/[id]', tagsIdRoute)
// L2: graph history (spec 05).
import * as graphHistoryAt from '../server/handlers/graph/history/at/route'
import * as graphHistoryClusters from '../server/handlers/graph/history/clusters/route'
import * as graphHistoryStats from '../server/handlers/graph/history/stats/route'
add('graph/history/at', graphHistoryAt)
add('graph/history/clusters', graphHistoryClusters)
add('graph/history/stats', graphHistoryStats)
// L2: bookmarks and bookmark groups (spec 04.02 PGS-051).
import * as bookmarksRoute from '../server/handlers/bookmarks/route'
import * as bookmarksIdRoute from '../server/handlers/bookmarks/[id]/route'
import * as bookmarkGroupsRoute from '../server/handlers/bookmarks/groups/route'
import * as bookmarkGroupsIdRoute from '../server/handlers/bookmarks/groups/[id]/route'
add('bookmarks', bookmarksRoute)
add('bookmarks/[id]', bookmarksIdRoute)
add('bookmarks/groups', bookmarkGroupsRoute)
add('bookmarks/groups/[id]', bookmarkGroupsIdRoute)
// L2: canvas saved views (spec 05, migration 195).
import * as canvasViewsRoute from '../server/handlers/canvas/[id]/views/route'
import * as canvasViewsIdRoute from '../server/handlers/canvas/[id]/views/[viewId]/route'
add('canvas/[id]/views', canvasViewsRoute)
add('canvas/[id]/views/[viewId]', canvasViewsIdRoute)
// L2: local graph, saved filters and presets (spec 05.22 KNW-360, migration 193).
import * as graphFiltersRoute from '../server/handlers/graph/filters/route'
import * as graphFiltersIdRoute from '../server/handlers/graph/filters/[id]/route'
add('graph/filters', graphFiltersRoute)
add('graph/filters/[id]', graphFiltersIdRoute)
import * as graphLocalRoute from '../server/handlers/graph/local/route'
import * as graphPresetsRoute from '../server/handlers/graph/presets/route'
import * as graphPresetsIdRoute from '../server/handlers/graph/presets/[id]/route'
import * as graphPresetsIdCopyRoute from '../server/handlers/graph/presets/[id]/copy/route'
import * as graphPresetsIdDefaultRoute from '../server/handlers/graph/presets/[id]/default/route'
import * as graphPresetsIdScopeRoute from '../server/handlers/graph/presets/[id]/scope/route'
import * as graphQueryRoute from '../server/handlers/graph/query/route'
add('graph/local', graphLocalRoute)
add('graph/presets', graphPresetsRoute)
add('graph/presets/[id]', graphPresetsIdRoute)
add('graph/presets/[id]/copy', graphPresetsIdCopyRoute)
add('graph/presets/[id]/default', graphPresetsIdDefaultRoute)
add('graph/presets/[id]/scope', graphPresetsIdScopeRoute)
add('graph/query', graphQueryRoute)

// L8: exam system profiles and their sittings (spec 24/01, 24/03).
import * as examProfiles from '../server/handlers/exam-profiles/route'
import * as examProfile from '../server/handlers/exam-profiles/[id]/route'
import * as examProfileAttempts from '../server/handlers/exam-profiles/[id]/attempts/route'
import * as examProfileExport from '../server/handlers/exam-profiles/[id]/export/route'
import * as examProfileImport from '../server/handlers/exam-profiles/import/route'
import * as examProfileRestore from '../server/handlers/exam-profiles/[id]/restore/route'
import * as examProfileDelete from '../server/handlers/exam-profiles/[id]/delete/route'
import * as examProfileFromAttempt from '../server/handlers/exam-profiles/from-attempt/route'
import * as examProfileTemplates from '../server/handlers/exam-profiles/templates/route'
import * as examProfileTemplateStart from '../server/handlers/exam-profiles/templates/[id]/start/route'
import * as examAttempts from '../server/handlers/exam-attempts/route'
add('exam-profiles', examProfiles)
add('exam-profiles/[id]', examProfile)
add('exam-profiles/[id]/attempts', examProfileAttempts)
add('exam-profiles/[id]/export', examProfileExport)
add('exam-profiles/import', examProfileImport)
add('exam-profiles/[id]/restore', examProfileRestore)
add('exam-profiles/[id]/delete', examProfileDelete)
add('exam-profiles/from-attempt', examProfileFromAttempt)
add('exam-profiles/templates', examProfileTemplates)
add('exam-profiles/templates/[id]/start', examProfileTemplateStart)
add('exam-attempts', examAttempts)
import * as examDates from '../server/handlers/exam-dates/route'
import * as examDate from '../server/handlers/exam-dates/[id]/route'
import * as examDateReminders from '../server/handlers/exam-dates/[id]/reminders/route'
import * as examDateRemindersDispatch from '../server/handlers/exam-dates/reminders/dispatch/route'
import * as examsBoard from '../server/handlers/exams/board/route'
import * as academicCalendars from '../server/handlers/academic-calendars/route'
import * as academicCalendar from '../server/handlers/academic-calendars/[id]/route'
add('exam-dates', examDates)
add('exam-dates/[id]', examDate)
add('exam-dates/[id]/reminders', examDateReminders)
add('exam-dates/reminders/dispatch', examDateRemindersDispatch)
add('exams/board', examsBoard)
add('academic-calendars', academicCalendars)
add('academic-calendars/[id]', academicCalendar)
add('devices/pairing', devicesPairing)
add('devices/pairing/relay', devicesPairingRelay)
// L4: nearby pairing and trusted devices (spec 26-local-sync DISC-031..035, LSYN-002).
import * as nearbyPairingRoute from '../server/handlers/nearby/pairing/route'
import * as nearbyPeersRoute from '../server/handlers/nearby/peers/route'
import * as nearbyDiscoveryRoute from '../server/handlers/nearby/discovery/route'
import * as nearbySessionRoute from '../server/handlers/nearby/session/route'
add('nearby/pairing', nearbyPairingRoute)
add('nearby/peers', nearbyPeersRoute)
add('nearby/discovery', nearbyDiscoveryRoute)
// L5c: audit trail integrity, retention, saved filters, self views (spec 11 PRM-039, 043, 045, 046, 047).
import * as l5cAuditVerify from '../server/handlers/admin/audit/verify/route'
import * as l5cAuditRetention from '../server/handlers/admin/audit/retention/route'
import * as l5cAuditFilters from '../server/handlers/admin/audit/filters/route'
import * as l5cAuditSummary from '../server/handlers/admin/audit/summary/route'
import * as l5cMeAudit from '../server/handlers/me/audit/route'
import * as l5cMeReads from '../server/handlers/me/reads/route'
add('admin/audit/verify', l5cAuditVerify)
add('admin/audit/retention', l5cAuditRetention)
add('admin/audit/filters', l5cAuditFilters)
add('admin/audit/summary', l5cAuditSummary)
add('me/audit', l5cMeAudit)
add('me/reads', l5cMeReads)
// L5c: page grants and share links (spec 11 PRM-004 to PRM-011, PRM-107).
import * as l5cAccessLinks from '../server/handlers/access/links/route'
add('access/links', l5cAccessLinks)
add('nearby/session', nearbySessionRoute)

// A11: journal privacy, search off by default (spec 33.05 JRA-503).
import * as journalPrivacyRoute from '../server/handlers/journal/privacy/route'
add('journal/privacy', journalPrivacyRoute)

// Main: offline exam packs (spec 24/07 ARE-086..090).
import * as examPacks from '../server/handlers/exam-packs/route'
import * as examPack from '../server/handlers/exam-packs/[id]/route'
add('exam-packs', examPacks)
add('exam-packs/[id]', examPack)

// Lane B4: analogy and apprenticeship progress (spec 39 file 08, APT-801).
import * as analogyProgress from '../server/handlers/analogy-progress/route'
add('analogy-progress', analogyProgress)
add('practice-studio/sessions', practiceStudioSessions)
add('srl/sessions', srlSessions)

// A14: course bundle import, dated plan blocks, accepting an exam plan and the saved plan
// (spec 20.6 LMS-070, spec 19.2 PLN-110, spec 19.24 PLN-321/PLN-325).
import * as curriculumImportBundleRoute from '../server/handlers/curriculum/import/bundle/route'
import * as plannerBlocksRoute from '../server/handlers/planner/blocks/route'
import * as plannerBlocksIdRoute from '../server/handlers/planner/blocks/[id]/route'
import * as plannerRescheduleRoute from '../server/handlers/planner/reschedule/route'
import * as plannerWorkloadRoute from '../server/handlers/planner/workload/route'
import * as plannerDeadlinesRoute from '../server/handlers/planner/deadlines/route'
import * as plannerWeekSuggestionsRoute from '../server/handlers/planner/week-suggestions/route'
import * as plannerMonthRoute from '../server/handlers/planner/month/route'
import * as plannerRebalanceRoute from '../server/handlers/planner/rebalance/route'
import * as plannerHistoryRoute from '../server/handlers/planner/history/route'
import * as plannerDayStoreRoute from '../server/handlers/planner/day-store/route'
import * as examPrepAcceptRoute from '../server/handlers/exam-prep/accept/route'
import * as examPrepPlanRoute from '../server/handlers/exam-prep/plan/route'
add('curriculum/import/bundle', curriculumImportBundleRoute)
add('planner/blocks', plannerBlocksRoute)
add('planner/blocks/[id]', plannerBlocksIdRoute)
add('planner/reschedule', plannerRescheduleRoute)
add('planner/workload', plannerWorkloadRoute)
add('planner/deadlines', plannerDeadlinesRoute)
add('planner/week-suggestions', plannerWeekSuggestionsRoute)
add('planner/month', plannerMonthRoute)
add('planner/rebalance', plannerRebalanceRoute)
add('planner/history', plannerHistoryRoute)
add('planner/day-store', plannerDayStoreRoute)
import * as scheduleNextSessionRoute from '../server/handlers/schedule/next-session/route'
add('schedule/next-session', scheduleNextSessionRoute)
add('exam-prep/accept', examPrepAcceptRoute)
add('exam-prep/plan', examPrepPlanRoute)
import * as platformIntakeRoute from '../server/handlers/platform/intake/route'
// L8d: platform intake log and import manifests (spec 25 PLAT-538..553).
add('platform/intake', platformIntakeRoute)

import * as platformCapabilitiesRoute from '../server/handlers/platform/capabilities/route'
// T4: the platform capability report and the intake what-if previews (spec 25).
add('platform/capabilities', platformCapabilitiesRoute)
import * as platformRuntimeRoute from '../server/handlers/platform/runtime/route'
// T4: the runtime report and the outbox questions behind Settings > Platform runtime (spec 25).
add('platform/runtime', platformRuntimeRoute)
// L7c: public sites (spec 14.4 SIT-001 to SIT-008, migration 397).
import * as sitesRoute from '../server/handlers/sites/route'
import * as sitesIdRoute from '../server/handlers/sites/[id]/route'
import * as sitesIdPagesRoute from '../server/handlers/sites/[id]/pages/route'
import * as sitesIdPublishRoute from '../server/handlers/sites/[id]/publish/route'
import * as sitesIdUnpublishRoute from '../server/handlers/sites/[id]/unpublish/route'
import * as sitesIdRotateRoute from '../server/handlers/sites/[id]/rotate/route'
import * as sitesIdModeRoute from '../server/handlers/sites/[id]/mode/route'
import * as sitesPageVerifyRoute from '../server/handlers/sites/[id]/pages/[pageId]/verify/route'
import * as sitesIdNavRoute from '../server/handlers/sites/[id]/nav/route'
import * as sitesIdSearchRoute from '../server/handlers/sites/[id]/search/route'
import * as sitesIdRedirectsRoute from '../server/handlers/sites/[id]/redirects/route'
import * as sitesIdNotFoundRoute from '../server/handlers/sites/[id]/not-found/route'
import * as publicRobotsRoute from '../server/handlers/s/[publicId]/robots.txt/route'
import * as sitesIdLanguagesRoute from '../server/handlers/sites/[id]/languages/route'
import * as publicSiteRoute from '../server/handlers/s/[publicId]/route'
import * as publicSearchRoute from '../server/handlers/s/[publicId]/search/route'
add('sites', sitesRoute)
add('sites/[id]', sitesIdRoute)
add('sites/[id]/pages', sitesIdPagesRoute)
add('sites/[id]/nav', sitesIdNavRoute)
add('sites/[id]/search', sitesIdSearchRoute)
add('sites/[id]/redirects', sitesIdRedirectsRoute)
add('sites/[id]/not-found', sitesIdNotFoundRoute)
add('s/[publicId]/robots.txt', publicRobotsRoute)
add('s/[publicId]/search', publicSearchRoute)
add('sites/[id]/publish', sitesIdPublishRoute)
add('sites/[id]/unpublish', sitesIdUnpublishRoute)
add('sites/[id]/rotate', sitesIdRotateRoute)
add('sites/[id]/mode', sitesIdModeRoute)
add('sites/[id]/pages/[pageId]/verify', sitesPageVerifyRoute)
add('sites/[id]/languages', sitesIdLanguagesRoute)
add('s/[publicId]', publicSiteRoute)
import * as publicSitePlainRoute from '../server/handlers/s/[publicId]/plain/route'
add('s/[publicId]/plain', publicSitePlainRoute)
import * as publicSitePlainSearchRoute from '../server/handlers/s/[publicId]/plain/search/route'
add('s/[publicId]/plain/search', publicSitePlainSearchRoute)
import * as publicSiteSitemapRoute from '../server/handlers/s/[publicId]/sitemap.xml/route'
add('s/[publicId]/sitemap.xml', publicSiteSitemapRoute)
// A4: link analytics, graph queries and mention scan (spec 05 KNW-160, 161, 310, 311, 362).
import * as a4LinksStats from '../server/handlers/links/stats/route'
import * as a4LinksStatsVault from '../server/handlers/links/stats/vault/route'
import * as a4LinksBacklinks from '../server/handlers/links/backlinks/route'
import * as a4LinksHealth from '../server/handlers/links/health/route'
import * as a4LinksQuery from '../server/handlers/links/query/route'
import * as a4LinksCommon from '../server/handlers/links/common/route'
import * as a4PagesIdMentionsScan from '../server/handlers/pages/[id]/mentions/scan/route'
import * as a4MentionsIgnore from '../server/handlers/mentions/ignore/route'
import * as a4MentionsLinkAll from '../server/handlers/pages/[id]/mentions/link-all/route'
add('links/stats', a4LinksStats)
add('links/stats/vault', a4LinksStatsVault)
add('links/backlinks', a4LinksBacklinks)
add('links/health', a4LinksHealth)
add('links/query', a4LinksQuery)
add('links/common', a4LinksCommon)
add('pages/[id]/mentions/scan', a4PagesIdMentionsScan)
add('mentions/ignore', a4MentionsIgnore)

// L2: manual collections (spec 05.39 KNW-520..522).
import * as collectionsRoute from '../server/handlers/collections/route'
import * as collectionsIdRoute from '../server/handlers/collections/[id]/route'
import * as collectionsIdCleanupRoute from '../server/handlers/collections/[id]/cleanup/route'
import * as collectionsIdItemsRoute from '../server/handlers/collections/[id]/items/route'
import * as collectionsIdShareRoute from '../server/handlers/collections/[id]/share/route'
add('collections', collectionsRoute)
add('collections/[id]', collectionsIdRoute)
add('collections/[id]/cleanup', collectionsIdCleanupRoute)
add('collections/[id]/items', collectionsIdItemsRoute)
add('collections/[id]/share', collectionsIdShareRoute)

add('pages/[id]/mentions/link-all', a4MentionsLinkAll)
// L4c: page presence and live cursors (spec 09 COL-002, COL-003).
import * as collabPresenceRoute from '../server/handlers/collab/presence/route'
add('collab/presence', collabPresenceRoute)
import * as collabOpsRoute from '../server/handlers/collab/ops/route'
add('collab/ops', collabOpsRoute)
import * as notificationsRoutesRoute from '../server/handlers/notifications/routes/route'
add('notifications/routes', notificationsRoutesRoute)
// Lane A6 (spec 08 ambient focus, spec 37 site blocking): block list, scene
// order and slots, saved mixer presets.
add('focus/blocklist', focusBlocklist)
add('focus/pairings', focusPairings)
add('focus/pairings/[id]/confirm', focusPairingsIdConfirm)
add('focus/pairings/[id]/length', focusPairingsIdLength)
add('focus/pairings/[id]/end', focusPairingsIdEnd)
add('focus/pairings/members', focusPairingsMembers)
add('focus/moves', focusMoves)
add('focus/moves/[id]/claim', focusMovesClaim)
add('focus/blocklist/[id]', focusBlocklistId)
add('focus/blocklist/check', focusBlocklistCheck)
add('scenes/order', scenesOrder)
add('scenes/slots', scenesSlots)
add('ambient/presets', ambientPresets)
add('ambient/presets/[id]', ambientPresetsId)
// A4: ambiguous link list and pick (spec 05 KNW-247).
import * as a4LinksAmbiguous from '../server/handlers/links/ambiguous/route'
import * as a4LinksAmbiguousResolve from '../server/handlers/links/ambiguous/resolve/route'
import * as a4NotificationsDigest from '../server/handlers/notifications/digest/route'
import * as a4NotificationsDigestDue from '../server/handlers/notifications/digest/due/route'
import * as a4NotificationsDigestSettings from '../server/handlers/notifications/digest/settings/route'
add('links/ambiguous', a4LinksAmbiguous)
add('links/ambiguous/resolve', a4LinksAmbiguousResolve)
add('notifications/digest', a4NotificationsDigest)
add('notifications/digest/due', a4NotificationsDigestDue)
add('notifications/digest/settings', a4NotificationsDigestSettings)
import * as a4ReviewsRules from '../server/handlers/reviews/rules/route'
import * as a4ReviewsApprovals from '../server/handlers/reviews/approvals/route'
import * as reviewsRoute from '../server/handlers/reviews/route'
add('reviews', reviewsRoute)
import * as reviewsIdRoute from '../server/handlers/reviews/[id]/route'
add('reviews/[id]', reviewsIdRoute)
// Reading: the reading order a scanned or multi-column page is read in (spec 18/07 RAX-003).
import * as readerPageReadingOrder from '../server/handlers/reader/documents/[id]/pages/[page]/order/route'
add('reader/documents/[id]/pages/[page]/order', readerPageReadingOrder)
// Reading: a document exported as markdown with its annotations (spec 18/07 RAX-007).
import * as readerDocumentExport from '../server/handlers/reader/documents/[id]/export/route'
add('reader/documents/[id]/export', readerDocumentExport)
// A4: link counters (spec 05 KNW-700, KNW-701).
import * as a4LinksCounts from '../server/handlers/links/counts/route'
add('links/counts', a4LinksCounts)
// A4: link hover preview (spec 05 KNW-570).
import * as a4PagePreview from '../server/handlers/pages/[id]/preview/route'
add('pages/[id]/preview', a4PagePreview)

import * as sitesIdDatabasesRoute from '../server/handlers/sites/[id]/databases/[databaseId]/route'
import * as sitesIdAssetsRoute from '../server/handlers/sites/[id]/assets/route'
import * as sitesIdAssetRoute from '../server/handlers/sites/[id]/assets/[assetId]/route'
import * as publicSiteAssetRoute from '../server/handlers/s/[publicId]/assets/[path]/route'
import * as publicSiteDatabaseRoute from '../server/handlers/s/[publicId]/databases/[databaseId]/route'
add('sites/[id]/databases/[databaseId]', sitesIdDatabasesRoute)
add('sites/[id]/assets', sitesIdAssetsRoute)
add('sites/[id]/assets/[assetId]', sitesIdAssetRoute)
add('s/[publicId]/assets/[path]', publicSiteAssetRoute)
add('s/[publicId]/databases/[databaseId]', publicSiteDatabaseRoute)
add('reviews/rules', a4ReviewsRules)
add('reviews/approvals', a4ReviewsApprovals)
import * as collabSeedRoute from '../server/handlers/collab/seed/route'
add('collab/seed', collabSeedRoute)
import * as collabLiveRoute from '../server/handlers/collab/live/route'
add('collab/live', collabLiveRoute)
import * as commentsInboxRoute from '../server/handlers/comments/inbox/route'
add('comments/inbox', commentsInboxRoute)
import * as commentsInboxReadRoute from '../server/handlers/comments/inbox/read/route'
add('comments/inbox/read', commentsInboxReadRoute)
import * as commentsOrphansRoute from '../server/handlers/comments/orphans/route'
add('comments/orphans', commentsOrphansRoute)
import * as commentsOrphansCandidatesRoute from '../server/handlers/comments/orphans/candidates/route'
add('comments/orphans/candidates', commentsOrphansCandidatesRoute)

// L2: related pages panel and pinned relations (spec 04.36 PGS-470 to PGS-475).
import * as relatedRoute from '../server/handlers/pages/[id]/related/route'
import * as relatedHiddenRoute from '../server/handlers/pages/[id]/related/hidden/route'
import * as relationsRoute from '../server/handlers/pages/[id]/relations/route'
add('pages/[id]/related', relatedRoute)
add('pages/[id]/related/hidden', relatedHiddenRoute)
add('pages/[id]/relations', relationsRoute)
// L6d: vector ink pages, strokes and pen presets (spec 18/01 INK-001/002; migrations 385-386).
import * as inkStrokesRoute from '../server/handlers/ink/[ownerType]/[ownerId]/strokes/route'
import * as inkPresetsRoute from '../server/handlers/ink/presets/route'
add('ink/[ownerType]/[ownerId]/strokes', inkStrokesRoute)
add('ink/presets', inkPresetsRoute)
// L6d: anchored reader highlights for PDF pages and text blocks (spec 18/03 ANN-001/002; migration 387).
import * as readerHighlightsRoute from '../server/handlers/reader/highlights/route'
add('reader/highlights', readerHighlightsRoute)

// L6d: reading state and the page text layer for the reader (spec 18/02 PDF-001, PDF-002, PDF-004).
import * as readerPositionRoute from '../server/handlers/reader/documents/[id]/position/route'
import * as readerBookmarksRoute from '../server/handlers/reader/documents/[id]/bookmarks/route'
import * as readerPagesRoute from '../server/handlers/reader/documents/[id]/pages/route'
add('reader/documents/[id]/position', readerPositionRoute)
add('reader/documents/[id]/bookmarks', readerBookmarksRoute)
add('reader/documents/[id]/pages', readerPagesRoute)
// L6d: the file's own outline, copied in at ingest (spec 18/02 PDF-004; migration 411).
import * as readerOutlineRoute from '../server/handlers/reader/documents/[id]/outline/route'
add('reader/documents/[id]/outline', readerOutlineRoute)
// L5d: invite expiry extension and the public invite-link state view (spec 11 PRM-021, 024).
import * as l5dInvitesExtend from '../server/handlers/workspaces/invites/extend/route'
import * as l5dInviteLink from '../server/handlers/invites/[token]/route'
add('workspaces/invites/extend', l5dInvitesExtend)
add('invites/[token]', l5dInviteLink)
// Lane 11b: a personal note on a card (spec 10.47 PNT-001).
import * as l11bCardNote from '../server/handlers/cards/[id]/note/route'
add('cards/[id]/note', l11bCardNote)
import * as commentsIdRoute from '../server/handlers/comments/[id]/route'
add('comments/[id]', commentsIdRoute)
import * as commentsIdHideRoute from '../server/handlers/comments/[id]/hide/route'
add('comments/[id]/hide', commentsIdHideRoute)
import * as commentsIdReportRoute from '../server/handlers/comments/[id]/report/route'
add('comments/[id]/report', commentsIdReportRoute)
import * as commentsIdReactionsRoute from '../server/handlers/comments/[id]/reactions/route'
add('comments/[id]/reactions', commentsIdReactionsRoute)
import * as pagesIdThreadsThreadIdResolve from '../server/handlers/pages/[id]/threads/[threadId]/resolve/route'
add('pages/[id]/threads/[threadId]/resolve', pagesIdThreadsThreadIdResolve)
import * as pagesIdThreadsThreadIdReopen from '../server/handlers/pages/[id]/threads/[threadId]/reopen/route'
add('pages/[id]/threads/[threadId]/reopen', pagesIdThreadsThreadIdReopen)

// L2: page status, review requests, freshness and verification (spec 04.35 PGS-460 to PGS-465).
import * as wfWorkflowRoute from '../server/handlers/pages/[id]/workflow/route'
import * as wfStatusRoute from '../server/handlers/pages/[id]/status/route'
import * as wfReviewsRoute from '../server/handlers/pages/[id]/reviews/route'
import * as wfReviewIdRoute from '../server/handlers/pages/[id]/reviews/[reviewId]/route'
import * as wfRenewRoute from '../server/handlers/pages/[id]/renew/route'
import * as wfFreshnessRoute from '../server/handlers/pages/[id]/freshness/route'
import * as wfVerifyRoute from '../server/handlers/pages/[id]/verify/route'
import * as wfStatusesRoute from '../server/handlers/pages/statuses/route'
import * as wfMyReviewsRoute from '../server/handlers/pages/reviews/route'
import * as wfOutdatedRoute from '../server/handlers/pages/outdated/route'
add('pages/[id]/workflow', wfWorkflowRoute)
add('pages/[id]/status', wfStatusRoute)
add('pages/[id]/reviews', wfReviewsRoute)
add('pages/[id]/reviews/[reviewId]', wfReviewIdRoute)
add('pages/[id]/renew', wfRenewRoute)
add('pages/[id]/freshness', wfFreshnessRoute)
add('pages/[id]/verify', wfVerifyRoute)
add('pages/statuses', wfStatusesRoute)
add('pages/reviews', wfMyReviewsRoute)
add('pages/outdated', wfOutdatedRoute)

// L2: duplicate a page (spec 04.40 PGS-510, PGS-514).
import * as duplicateRoute from '../server/handlers/pages/[id]/duplicate/route'
add('pages/[id]/duplicate', duplicateRoute)
// Lane 11b: find and replace across cards (spec 10.99 FNR-001).
import * as l11bBulkReplace from '../server/handlers/cards/bulk-replace/route'
import * as l11bBulkReplaceUndo from '../server/handlers/cards/bulk-replace/undo/route'
add('cards/bulk-replace', l11bBulkReplace)
add('cards/bulk-replace/undo', l11bBulkReplaceUndo)
// Flashcards lane: forget a card and set a due date by hand (spec 10.68 FGT-001/003, 10.51 RSC-001).
import * as fcCardsIdForget from '../server/handlers/cards/[id]/forget/route'
import * as fcCardsIdSetDue from '../server/handlers/cards/[id]/set-due/route'
import * as fcCardsIdScheduleUndo from '../server/handlers/cards/[id]/schedule-undo/route'
add('cards/[id]/forget', fcCardsIdForget)
add('cards/[id]/set-due', fcCardsIdSetDue)
add('cards/[id]/schedule-undo', fcCardsIdScheduleUndo)

// Lane L5 access overview: a person's own "what can I reach" view (spec 11.103, PRM-1070..1079).
import * as l5AccessOverviewRoute from '../server/handlers/access/overview/route'
add('access/overview', l5AccessOverviewRoute)
// A14 follow-up: study capacity settings and the plan drift/regenerate routes
// (spec 19.03 PLN-125/PLN-126).
import * as settingsCapacityRoute from '../server/handlers/settings/capacity/route'
import * as examPrepPlanDriftRoute from '../server/handlers/exam-prep/plan/drift/route'
import * as examPrepPlanRegenerateRoute from '../server/handlers/exam-prep/plan/regenerate/route'
add('settings/capacity', settingsCapacityRoute)
add('exam-prep/plan/drift', examPrepPlanDriftRoute)
add('exam-prep/plan/regenerate', examPrepPlanRegenerateRoute)

// Lane L4c: shared search result links (spec 09 COL-125).
import * as l4cSearchResultLink from '../server/handlers/search/result-link/route'
add('search/result-link', l4cSearchResultLink)
// Lane L4c: saved shared searches (spec 09 COL-125).
import * as l4cSearchSaved from '../server/handlers/search/saved/route'
add('search/saved', l4cSearchSaved)
// Lane L4c: running one saved search, counted against the workspace's monthly cap (COL-435).
import * as l4cSearchSavedRun from '../server/handlers/search/saved/run/route'
add('search/saved/run', l4cSearchSavedRun)
import * as l4cSearchExport from '../server/handlers/search/export/route'
add('search/export', l4cSearchExport)
import * as l4cPageCopy from '../server/handlers/pages/[id]/copy/route'
add('pages/[id]/copy', l4cPageCopy)
import * as l4cAiAsk from '../server/handlers/ai/ask/route'
add('ai/ask', l4cAiAsk)
// Lane L4: reviewing ahead of schedule (spec 10.61 SAH-001).
import * as l4ReviewAhead from '../server/handlers/review/ahead/route'
add('review/ahead', l4ReviewAhead)
import * as shareTokenRoute from '../server/handlers/share/[token]/route'
add('share/[token]', shareTokenRoute)

// First-run lane: the welcome list's five counts (no spec entry id; see the PR body).
import * as firstRunRoute from '../server/handlers/first-run/route'
import * as captureItemsExportReg from '../server/handlers/capture/items/export/route'
import * as captureItemsBulkReg from '../server/handlers/capture/items/bulk/route'
import * as cardsIdHistoryReg from '../server/handlers/cards/[id]/history/route'
import * as channelsIdReportsReg from '../server/handlers/channels/[id]/reports/route'
import * as databasesIdMergeReg from '../server/handlers/databases/[id]/merge/route'
import * as databasesIdRelationsReg from '../server/handlers/databases/[id]/relations/route'
import * as decksIdResetSettingsReg from '../server/handlers/decks/[id]/reset-settings/route'
import * as decksIdResetSettingsUndoReg from '../server/handlers/decks/[id]/reset-settings/undo/route'
import * as meReg from '../server/handlers/me/route'
import * as meHandleAvailableReg from '../server/handlers/me/handle-available/route'
import * as meWorkspacesReg from '../server/handlers/me/workspaces/route'
import * as nearbyConflictsReg from '../server/handlers/nearby/conflicts/route'
import * as nearbyEventsReg from '../server/handlers/nearby/events/route'
import * as nearbyHistoryReg from '../server/handlers/nearby/history/route'
import * as nearbyHistorySearchReg from '../server/handlers/nearby/history/search/route'
import * as nearbyPreviewReg from '../server/handlers/nearby/preview/route'
import * as oneTimeReg from '../server/handlers/one-time/route'
import * as oneTimeIdReg from '../server/handlers/one-time/[id]/route'
import * as oneTimeIdOpenReg from '../server/handlers/one-time/[id]/open/route'
import * as pagesIdPublishReg from '../server/handlers/pages/[id]/publish/route'
import * as plannerBusyReg from '../server/handlers/planner/busy/route'
import * as publicPagesTokenReg from '../server/handlers/public/pages/[token]/route'
import * as publicPagesTokenReportReg from '../server/handlers/public/pages/[token]/report/route'
import * as readingPrefs from '../server/handlers/reading/prefs/route'
import * as reportsIdDismissReg from '../server/handlers/reports/[id]/dismiss/route'
import * as scenesIdReg from '../server/handlers/scenes/[id]/route'
import * as sessionsCustomReg from '../server/handlers/sessions/custom/route'
import * as workspacePrincipalsReg from '../server/handlers/workspace/principals/route'
import * as workspacePrincipalsMergeReg from '../server/handlers/workspace/principals/merge/route'
import * as workspacePrincipalsRestoreReg from '../server/handlers/workspace/principals/restore/route'
import * as workspacePrincipalsSuspendReg from '../server/handlers/workspace/principals/suspend/route'
import * as readingIdPageOrdinalRoute from '../server/handlers/reading/page/route'
import * as readingIdSearchRoute from '../server/handlers/reading/search/route'
add('first-run', firstRunRoute)

// T4: handlers whose app/api route already exists but which were never registered here, so the
// hub worker answered 404 for a route Next served. Generated from the handler-registration table
// (39 rows); the nine rows with no route today are not registry work and are listed in PR #1786.
add('capture/items/bulk', captureItemsBulkReg)
add('capture/items/export', captureItemsExportReg)
add('cards/[id]/history', cardsIdHistoryReg)
add('channels/[id]/reports', channelsIdReportsReg)
add('databases/[id]/merge', databasesIdMergeReg)
add('databases/[id]/relations', databasesIdRelationsReg)
add('decks/[id]/reset-settings', decksIdResetSettingsReg)
add('decks/[id]/reset-settings/undo', decksIdResetSettingsUndoReg)
add('me', meReg)
add('me/handle-available', meHandleAvailableReg)
add('me/workspaces', meWorkspacesReg)
add('nearby/conflicts', nearbyConflictsReg)
add('nearby/events', nearbyEventsReg)
add('nearby/history', nearbyHistoryReg)
add('nearby/history/search', nearbyHistorySearchReg)
add('nearby/preview', nearbyPreviewReg)
add('one-time', oneTimeReg)
add('one-time/[id]', oneTimeIdReg)
add('one-time/[id]/open', oneTimeIdOpenReg)
add('pages/[id]/publish', pagesIdPublishReg)
add('planner/busy', plannerBusyReg)
add('public/pages/[token]', publicPagesTokenReg)
add('public/pages/[token]/report', publicPagesTokenReportReg)
add('reports/[id]/dismiss', reportsIdDismissReg)
add('scenes/[id]', scenesIdReg)
add('sessions/custom', sessionsCustomReg)
add('workspace/principals', workspacePrincipalsReg)
add('workspace/principals/merge', workspacePrincipalsMergeReg)
add('workspace/principals/restore', workspacePrincipalsRestoreReg)
add('workspace/principals/suspend', workspacePrincipalsSuspendReg)
add('reading/[id]/page/[ordinal]', readingIdPageOrdinalRoute)
add('reading/[id]/search', readingIdSearchRoute)
// Unit C6: the platform server's rules, applied to this machine (spec PLAT-1770..PLAT-1779).
import * as diagnosticsPlatformServerRoute from '../server/handlers/diagnostics/platform-server/route'
add('diagnostics/platform-server', diagnosticsPlatformServerRoute)

// Unit C6 lane A: the digest run, its delivery ledger, and the server summary (spec PLAT-1772..1774).
import * as platformDigestRoute from '../server/handlers/platform/digest/route'
add('platform/digest', platformDigestRoute)
import * as platformDeliveriesRoute from '../server/handlers/platform/deliveries/route'
add('platform/deliveries', platformDeliveriesRoute)
import * as platformServerSurfaceRoute from '../server/handlers/platform/server-surface/route'
add('platform/server-surface', platformServerSurfaceRoute)

// ─── Routes whose handler and Next.js shim existed, but whose registry line
// was missing ──────────────────────────────────────────────────────────────
// Each of these already had a module under `src/server/handlers/**` and a
// re-exporting shim under `app/api/**`, so the web target served them while the
// hub-worker target answered 404 for the same path. They were found by
// `apps/web/tests/route-safety.test.ts`, which reported the UI calls to them as
// "do not match any registered API route" - the calls were right and the table
// was short. Registering them is the fix; the calls were not touched.
import * as decksIdHistoryReg from '../server/handlers/decks/[id]/history/route'
add('decks/[id]/history', decksIdHistoryReg)

// ─── The rest of the handler tree, registered at the path its Next.js shim
// actually serves ───────────────────────────────────────────────────────────
// Unit-t6's data/ops/diagnostics handlers and the session-summary pair: each had a route shim and no
// registry entry, so the native webview worker never saw them (check:route-wiring, notRegistered).
import * as adminFlagsRoute from '../server/handlers/admin/flags/route'
import * as adminRuntimeRoute from '../server/handlers/admin/runtime/route'
import * as diagnosticsOutboundRoute from '../server/handlers/diagnostics/outbound/route'
import * as diagnosticsPlatformEdgesRoute from '../server/handlers/diagnostics/platform-edges/route'
import * as legalSubProcessorsRoute from '../server/handlers/legal/sub-processors/route'
import * as workspacesSessionSummaryRoute from '../server/handlers/workspaces/session-summary/route'
import * as workspacesSessionSummaryEndRoute from '../server/handlers/workspaces/session-summary/end/route'
add('admin/flags', adminFlagsRoute)
add('admin/runtime', adminRuntimeRoute)
add('diagnostics/outbound', diagnosticsOutboundRoute)
add('diagnostics/platform-edges', diagnosticsPlatformEdgesRoute)
add('legal/sub-processors', legalSubProcessorsRoute)
add('workspaces/session-summary', workspacesSessionSummaryRoute)
add('workspaces/session-summary/end', workspacesSessionSummaryEndRoute)
import * as captureLinkRoute from '../server/handlers/capture/link/route'
add('capture/link', captureLinkRoute)
// The admin/backup/deck handlers below had a route shim and no registry entry, so the native
// webview worker never saw them (check:route-wiring, notRegistered on main at 72f85b89d).
import * as adminComplianceRoute from '../server/handlers/admin/compliance/route'
import * as adminRestorePointsRoute from '../server/handlers/admin/restore-points/route'
import * as adminStorageRoute from '../server/handlers/admin/storage/route'
import * as adminWorkspaceIdentityRoute from '../server/handlers/admin/workspace/identity/route'
import * as backupLegacyScanRoute from '../server/handlers/backup/legacy-scan/route'
import * as backupSafetyRoute from '../server/handlers/backup/safety/route'
import * as decksWeeklyPatternRoute from '../server/handlers/decks/[id]/weekly-pattern/route'
import * as decksWeeklyPatternPreviewRoute from '../server/handlers/decks/[id]/weekly-pattern/preview/route'
add('admin/compliance', adminComplianceRoute)
add('admin/restore-points', adminRestorePointsRoute)
add('admin/storage', adminStorageRoute)
add('admin/workspace/identity', adminWorkspaceIdentityRoute)
add('backup/legacy-scan', backupLegacyScanRoute)
add('backup/safety', backupSafetyRoute)
add('decks/[id]/weekly-pattern', decksWeeklyPatternRoute)
add('decks/[id]/weekly-pattern/preview', decksWeeklyPatternPreviewRoute)
// The theme handlers had a route shim and no registry entry (check:route-wiring, notRegistered after
// #1438 landed), so the native webview worker never saw the collections list/create or the harness run.
import * as themesCollectionsRoute from '../server/handlers/themes/collections/route'
import * as themesCollectionsInstallRoute from '../server/handlers/themes/collections/[id]/install/route'
import * as themesHarnessRunRoute from '../server/handlers/themes/harness/run/route'
add('themes/collections', themesCollectionsRoute)
add('themes/collections/[id]/install', themesCollectionsInstallRoute)
add('themes/harness/run', themesHarnessRunRoute)
// #1438's handler modules had a route shim and no registry entry (check:route-wiring,
// notRegistered after the merge), so the native webview worker never saw the raids, the shared
// course links, the catalogue, the course preview or the exam drill.
import * as coursesSlugPreviewRoute from '../server/handlers/courses/[id]/preview/route'
import * as coursesSharedTokenEnrolRoute from '../server/handlers/courses/shared/[token]/enrol/route'
import * as coursesSharedTokenRoute from '../server/handlers/courses/shared/[token]/route'
import * as coursesSharedTokenWithdrawRoute from '../server/handlers/courses/shared/[token]/withdraw/route'
import * as curriculumCoursesIdSlugRoute from '../server/handlers/curriculum/courses/[id]/slug/route'
import * as curriculumCoursesCatalogueRoute from '../server/handlers/curriculum/courses/catalogue/route'
import * as examAttemptsDrillRoute from '../server/handlers/exam-attempts/drill/route'
import * as raidsIdEndRoute from '../server/handlers/raids/[id]/end/route'
import * as raidsIdJoinRoute from '../server/handlers/raids/[id]/join/route'
import * as raidsIdLeaveRoute from '../server/handlers/raids/[id]/leave/route'
import * as raidsIdResultRoute from '../server/handlers/raids/[id]/result/route'
import * as raidsIdRoute from '../server/handlers/raids/[id]/route'
import * as raidsRoute from '../server/handlers/raids/route'
add('courses/[id]/preview', coursesSlugPreviewRoute)
add('courses/shared/[token]/enrol', coursesSharedTokenEnrolRoute)
add('courses/shared/[token]', coursesSharedTokenRoute)
add('courses/shared/[token]/withdraw', coursesSharedTokenWithdrawRoute)
add('curriculum/courses/[id]/slug', curriculumCoursesIdSlugRoute)
add('curriculum/courses/catalogue', curriculumCoursesCatalogueRoute)
add('exam-attempts/drill', examAttemptsDrillRoute)
add('raids/[id]/end', raidsIdEndRoute)
add('raids/[id]/join', raidsIdJoinRoute)
add('raids/[id]/leave', raidsIdLeaveRoute)
add('raids/[id]/result', raidsIdResultRoute)
add('raids/[id]', raidsIdRoute)
add('raids', raidsRoute)
add('support/bundle', supportBundleRoute)
add('support/crash-report', supportCrashReportRoute)
add('support/log-export', supportLogExportRoute)
add('v1/telemetry/crash', telemetryCrashRoute)

// Section 6 (#2065 area 6): course authoring, database lock and property conversion, planner reminders.
import * as s6AdminWorkspaceRulesRoute from '../server/handlers/admin/workspace-rules/route'
import * as s6SharePlanRoute from '../server/handlers/share/plan/route'
import * as s6ShareBulkRoute from '../server/handlers/share/bulk/route'
import * as s6SharePlanWithdrawRoute from '../server/handlers/share/plan/withdraw/route'
import * as s6SharePlanInviteRoute from '../server/handlers/share/plan/invite/route'
import * as s6SharePlanInviteAcceptRoute from '../server/handlers/share/plan/invite/accept/route'
import * as s6SharePlanViewRoute from '../server/handlers/share/plan/view/route'
import * as s6SharePlanGroupRoute from '../server/handlers/share/plan/group/route'
import * as s6WorkspaceWelcomeRoute from '../server/handlers/workspace-welcome/route'
import * as s6OnboardingPlacementRoute from '../server/handlers/onboarding/placement/route'
import * as s6OnboardingPlacementResultRoute from '../server/handlers/onboarding/placement/result/route'
import * as s6OnboardingTipsRoute from '../server/handlers/onboarding/tips/route'
import * as s6AdminLimitWarningsRoute from '../server/handlers/admin/limit-warnings/route'
import * as s6AdminInviteMailRoute from '../server/handlers/admin/invite-mail/route'
import * as s6AdminInviteMailEventsRoute from '../server/handlers/admin/invite-mail/events/route'
import * as settingsAtRest from '../server/handlers/settings/at-rest/route'
import * as s6OperatorActionsRoute from '../server/handlers/operator/actions/route'
import * as s6OperatorAreasRoute from '../server/handlers/operator/areas/route'
import * as s6OperatorAuditRoute from '../server/handlers/operator/audit/route'
import * as s6OperatorGrantsRoute from '../server/handlers/operator/grants/route'
import * as s6OperatorGrantsReadsRoute from '../server/handlers/operator/grants/reads/route'
import * as s6BillingSubscriptionRoute from '../server/handlers/billing/subscription/route'
import * as s6SnapshotsRoute from '../server/handlers/snapshots/route'
import * as s6InkRegionsRoute from '../server/handlers/ink/[ownerType]/[ownerId]/regions/route'
import * as s6CourseAuthoringRoute from '../server/handlers/course-authoring/route'
import * as s6DatabaseLockRoute from '../server/handlers/databases/[id]/lock/route'
import * as s6DatabaseConvertRoute from '../server/handlers/databases/[id]/properties/convert/route'
import * as s6PlannerRemindersRoute from '../server/handlers/planner/reminders/route'
import * as plannerExportIcsRoute from '../server/handlers/planner/export.ics/route'
import * as plannerImportIcsRoute from '../server/handlers/planner/import.ics/route'
import * as soundPacksRoute from '../server/handlers/marketplace/sound-packs/route'
import * as soundPacksWithdrawRoute from '../server/handlers/marketplace/sound-packs/withdraw/route'
import * as soundPacksUpdatesRoute from '../server/handlers/marketplace/sound-packs/updates/route'
import * as s6amSettingsSync from '../server/handlers/settings/sync/route'
import * as preferencesRoute from '../server/handlers/preferences/route'
import * as s6SharePlanCopyRoute from '../server/handlers/share/plan/copy/route'
import * as s6AccessWorkspaceGrantsRoute from '../server/handlers/access/workspace-grants/route'
add('admin/workspace-rules', s6AdminWorkspaceRulesRoute)
add('share/plan', s6SharePlanRoute)
add('share/bulk', s6ShareBulkRoute)
add('share/plan/withdraw', s6SharePlanWithdrawRoute)
add('marketplace/sound-packs', soundPacksRoute)
add('marketplace/sound-packs/withdraw', soundPacksWithdrawRoute)
add('marketplace/sound-packs/updates', soundPacksUpdatesRoute)
add('settings/sync', s6amSettingsSync)
add('preferences', preferencesRoute)
add('share/plan/copy', s6SharePlanCopyRoute)
add('access/workspace-grants', s6AccessWorkspaceGrantsRoute)
add('share/plan/invite', s6SharePlanInviteRoute)
add('share/plan/invite/accept', s6SharePlanInviteAcceptRoute)
add('share/plan/view', s6SharePlanViewRoute)
add('share/plan/group', s6SharePlanGroupRoute)
add('workspace-welcome', s6WorkspaceWelcomeRoute)
add('onboarding/placement', s6OnboardingPlacementRoute)
add('onboarding/placement/result', s6OnboardingPlacementResultRoute)
add('onboarding/tips', s6OnboardingTipsRoute)
add('admin/limit-warnings', s6AdminLimitWarningsRoute)
add('admin/invite-mail', s6AdminInviteMailRoute)
add('admin/invite-mail/events', s6AdminInviteMailEventsRoute)
add('operator/actions', s6OperatorActionsRoute)
add('settings/at-rest', settingsAtRest)
add('operator/areas', s6OperatorAreasRoute)
add('operator/audit', s6OperatorAuditRoute)
add('operator/grants', s6OperatorGrantsRoute)
add('operator/grants/reads', s6OperatorGrantsReadsRoute)
add('billing/subscription', s6BillingSubscriptionRoute)
add('snapshots', s6SnapshotsRoute)
add('ink/[ownerType]/[ownerId]/regions', s6InkRegionsRoute)
add('course-authoring', s6CourseAuthoringRoute)
add('databases/[id]/lock', s6DatabaseLockRoute)
add('databases/[id]/properties/convert', s6DatabaseConvertRoute)
add('planner/reminders', s6PlannerRemindersRoute)
add('planner/export.ics', plannerExportIcsRoute)
add('planner/import.ics', plannerImportIcsRoute)
// S5-RV5A: search inside a document's stored text layers, and the write path for recognized text
// (spec 18/15 TLR-002 to TLR-004; migration 701).
import * as readerDocSearchRoute from '../server/handlers/reader/documents/[id]/search/route'
import * as readerDocTextLayersRoute from '../server/handlers/reader/documents/[id]/text-layers/route'
add('reader/documents/[id]/search', readerDocSearchRoute)
add('reader/documents/[id]/text-layers', readerDocTextLayersRoute)
import * as settingsStorageSizeRoute from '../server/handlers/settings/storage-size/route'
add('settings/storage-size', settingsStorageSizeRoute)
import * as readingTrashRoute from '../server/handlers/reading/trash/route'
add('reading/trash', readingTrashRoute)

// L6: classroom staff routes, per-question exam analysis, home-screen widget snapshot.
import * as l6ClassroomOverviewRoute from '../server/handlers/curriculum/classroom/overview/route'
import * as l6ClassroomQueueRoute from '../server/handlers/curriculum/classroom/queue/route'
import * as l6ClassroomGradebookCsvRoute from '../server/handlers/curriculum/classroom/gradebook-csv/route'
import * as l6ClassroomLearnerRoute from '../server/handlers/curriculum/classroom/learner/route'
import * as l6ClassroomGuardianPreviewRoute from '../server/handlers/curriculum/classroom/guardian-preview/route'
import * as l6ExamQuestionAnalysisRoute from '../server/handlers/exam-attempts/question-analysis/route'
import * as l6WidgetsSnapshotRoute from '../server/handlers/widgets/snapshot/route'
add('curriculum/classroom/overview', l6ClassroomOverviewRoute)
add('curriculum/classroom/queue', l6ClassroomQueueRoute)
add('curriculum/classroom/gradebook-csv', l6ClassroomGradebookCsvRoute)
add('curriculum/classroom/learner', l6ClassroomLearnerRoute)
add('curriculum/classroom/guardian-preview', l6ClassroomGuardianPreviewRoute)
add('exam-attempts/question-analysis', l6ExamQuestionAnalysisRoute)
add('widgets/snapshot', l6WidgetsSnapshotRoute)

// KNW-282: a page's other names, edited from the page itself.
import * as pagesIdAliasesRoute from '../server/handlers/pages/[id]/aliases/route'
add('pages/[id]/aliases', pagesIdAliasesRoute)

// KNW-351: the subject skill graph the editor draws.
import * as skillGraphRoute from '../server/handlers/skill-graph/route'
add('skill-graph', skillGraphRoute)

// LMS-100 to LMS-103: lesson discussion, its moderator queue and its search.
import * as curriculumDiscussion from '../server/handlers/curriculum/discussion/route'
import * as curriculumDiscussionModerate from '../server/handlers/curriculum/discussion/moderate/route'
import * as curriculumDiscussionSearch from '../server/handlers/curriculum/discussion/search/route'
add('curriculum/discussion', curriculumDiscussion)
add('curriculum/discussion/moderate', curriculumDiscussionModerate)
add('curriculum/discussion/search', curriculumDiscussionSearch)

add('database-templates', databaseTemplates)
add('database-templates/[templateId]', databaseTemplateId)
add('databases/[id]/row-templates', rowTemplates)
add('databases/[id]/row-templates/[templateId]', rowTemplateId)
