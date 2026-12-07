/**
 * The inline interface copy this app carries inside component code: the class no gate counts
 * (#5669).
 *
 * `check-copy-literals` says in its own header that inline component copy is invisible to it, and
 * the catalog checks only see what is in a catalog. So a screen that prints an English sentence
 * between two JSX tags, or in a `title` / `placeholder` / `aria-label`, is English-only and nothing
 * reports it. The audit that filed this counted about 990 matches in about 190 files by regex and
 * said plainly that it was a heuristic, not a verified list of user-visible copy.
 *
 * This module is the same measurement, made repeatable: one scanner, one committed inventory, and a
 * test that fails when the tree and the inventory disagree in either direction - the shape
 * `unchecked-copy.ts` uses for the `{ en, ar }` maps.
 *
 * What it is not: a verdict. A match is a string that reads like copy; whether a person sees it, and
 * whether it should be a catalog key, is a reading of the file. The inventory exists so that reading
 * starts from a number instead of an estimate.
 */

/** One source file and how many copy-looking strings the scanner finds in it. */
export interface InlineCopySource {
  /** Relative to `apps/web`. */
  path: string
  count: number
}

/**
 * Text between two tags that starts like a sentence: a capital letter, at least two words, no
 * braces (an interpolation is not copy this scan can judge) and no markup.
 */
const TEXT_BETWEEN_TAGS = />\s*([A-Z][^<>{}\n]{3,120}?)\s*</g

/** The attributes whose value a person reads on screen or through a screen reader. */
const COPY_ATTRIBUTES =
  /\b(?:title|description|placeholder|aria-label|label|confirmLabel|cancelLabel|alt)\s*=\s*(?:"([^"{}]{4,120})"|'([^'{}]{4,120})'|`([^`{}]{4,120})`)/g

/**
 * Whether a matched string reads like copy rather than a class list, a key, a path or a fragment of
 * code. Deliberately conservative: a false negative is a file that stays uncounted, which is where
 * the tree already was, while a false positive puts code in a list of sentences.
 */
export function looksLikeCopy(text: string): boolean {
  const trimmed = text.trim()
  if (trimmed.length < 4) return false
  if (/[<>{}]/.test(trimmed)) return false
  if (/^[a-z0-9_.:/#-]+$/.test(trimmed)) return false
  const words = trimmed.split(/\s+/).filter((word) => /[A-Za-z]/.test(word))
  if (words.length < 2) return false
  if (!/^[A-Z]/.test(words[0] ?? '')) return false
  // A class list or a long identifier chain is not a sentence.
  if (/\b(?:px-|py-|mt-|flex|grid|text-|bg-|rounded|border-)/.test(trimmed)) return false
  return true
}

/** Every copy-looking string in one file's source, in source order. */
export function inlineCopyInSource(source: string): string[] {
  const found: string[] = []
  for (const match of source.matchAll(TEXT_BETWEEN_TAGS)) {
    const text = match[1] ?? ''
    if (looksLikeCopy(text)) found.push(text.trim())
  }
  for (const match of source.matchAll(COPY_ATTRIBUTES)) {
    const text = match[1] ?? match[2] ?? match[3] ?? ''
    if (looksLikeCopy(text)) found.push(text.trim())
  }
  return found
}

/**
 * The measured inventory: every file under `apps/web/src` or `apps/web/app` with at least one
 * match, and the number of matches. Sorted by path. The audit that filed #5669 counted about 990
 * matches in about 190 files with a narrower regex (text between tags only, no attributes); this
 * scan counts attribute values too, so its total is larger. The difference is scope, not a claim
 * that the audit was wrong. `apps/web/tests/inline-copy-inventory.test.ts` recomputes it and fails
 * when this list and the tree disagree in either direction.
 */
export const INLINE_COPY_SOURCES: readonly InlineCopySource[] = [
  { path: 'app/apprenticeship/page.tsx', count: 1 },
  { path: 'app/arena-3d/page.tsx', count: 1 },
  { path: 'app/backup/page.tsx', count: 2 },
  { path: 'app/canvas/page.tsx', count: 10 },
  { path: 'app/causal/page.tsx', count: 7 },
  { path: 'app/consistency/page.tsx', count: 1 },
  { path: 'app/constellation/page.tsx', count: 16 },
  { path: 'app/courses/certificate/page.tsx', count: 6 },
  { path: 'app/curiosity/page.tsx', count: 3 },
  { path: 'app/decks/page.tsx', count: 9 },
  { path: 'app/elaborative-interrogation/page.tsx', count: 7 },
  { path: 'app/error.tsx', count: 3 },
  { path: 'app/feynman/page.tsx', count: 16 },
  { path: 'app/focus/page.tsx', count: 18 },
  { path: 'app/games/page.tsx', count: 35 },
  { path: 'app/global-error.tsx', count: 3 },
  { path: 'app/graph/page.tsx', count: 23 },
  { path: 'app/habits/page.tsx', count: 19 },
  { path: 'app/ideas/page.tsx', count: 4 },
  { path: 'app/journal/page.tsx', count: 15 },
  { path: 'app/leagues/page.tsx', count: 75 },
  { path: 'app/metacognition/page.tsx', count: 5 },
  { path: 'app/mindmap/page.tsx', count: 18 },
  { path: 'app/motivation/page.tsx', count: 23 },
  { path: 'app/not-found.tsx', count: 3 },
  { path: 'app/notes/page.tsx', count: 1 },
  { path: 'app/palace-3d/page.tsx', count: 22 },
  { path: 'app/palace/page.tsx', count: 11 },
  { path: 'app/reading/book/[id]/ReaderBookRoute.tsx', count: 1 },
  { path: 'app/scaffolding/page.tsx', count: 2 },
  { path: 'app/schedule/page.tsx', count: 5 },
  { path: 'app/search/page.tsx', count: 1 },
  { path: 'app/settings/sections/CachedReadsSection.tsx', count: 1 },
  { path: 'app/settings/sections/PerformanceSection.tsx', count: 1 },
  { path: 'app/sleep-tmr/page.tsx', count: 14 },
  { path: 'app/tasks/finish-day/page.tsx', count: 7 },
  { path: 'app/tasks/page.tsx', count: 12 },
  { path: 'app/tasks/projects/page.tsx', count: 3 },
  { path: 'app/tasks/tags/page.tsx', count: 9 },
  { path: 'app/voice-tutor/page.tsx', count: 9 },
  { path: 'src/components/accessibility/ControlAccessibilityFixture.tsx', count: 17 },
  { path: 'src/components/accessibility/OverlayAccessibilityFixture.tsx', count: 26 },
  { path: 'src/components/AdaptiveExamStudio.tsx', count: 24 },
  { path: 'src/components/AnalogicalTransferStudio.tsx', count: 17 },
  { path: 'src/components/AppShell.tsx', count: 3 },
  { path: 'src/components/blueprints/BlueprintStudio.tsx', count: 22 },
  { path: 'src/components/CalendarSubscriptions.tsx', count: 7 },
  { path: 'src/components/CardMinerSheet.tsx', count: 5 },
  { path: 'src/components/CertificatePrintControls.tsx', count: 1 },
  { path: 'src/components/ChannelUpdatesBanner.tsx', count: 2 },
  { path: 'src/components/CircadianAlertnessStudio.tsx', count: 27 },
  { path: 'src/components/CognitiveApprenticeshipStudio.tsx', count: 21 },
  { path: 'src/components/CollaborativeScriptsStudio.tsx', count: 13 },
  { path: 'src/components/CommandPalette.tsx', count: 9 },
  { path: 'src/components/comments/OrphanReviewPanel.tsx', count: 7 },
  { path: 'src/components/comments/OrphanReviewSection.tsx', count: 1 },
  { path: 'src/components/ComplexProblemSolvingStudio.tsx', count: 6 },
  { path: 'src/components/ConstellationStudio.tsx', count: 6 },
  { path: 'src/components/CounterfactualStudio.tsx', count: 32 },
  { path: 'src/components/course-authoring/ActionPanels.tsx', count: 18 },
  { path: 'src/components/course-authoring/CourseAuthoringStudio.tsx', count: 25 },
  { path: 'src/components/course-authoring/DanglingFixes.tsx', count: 4 },
  { path: 'src/components/course-authoring/DuplicateDismissals.tsx', count: 2 },
  { path: 'src/components/course-authoring/helpers.tsx', count: 3 },
  { path: 'src/components/course-authoring/panels.tsx', count: 12 },
  { path: 'src/components/course-path/CoursePathStudio.tsx', count: 25 },
  { path: 'src/components/CoveragePaceCard.tsx', count: 1 },
  { path: 'src/components/DeckDoctorSheet.tsx', count: 8 },
  { path: 'src/components/diagnostics/TranslationLintReport.tsx', count: 1 },
  { path: 'src/components/DualCodingAnalyzer.tsx', count: 7 },
  { path: 'src/components/DualCodingStudio.tsx', count: 1 },
  { path: 'src/components/DualProcessStudio.tsx', count: 48 },
  { path: 'src/components/ElementInteractivityStudio.tsx', count: 39 },
  { path: 'src/components/EmbodiedLearningStudio.tsx', count: 26 },
  { path: 'src/components/EmergencyDialerTile.tsx', count: 2 },
  { path: 'src/components/exam-prep/ExamPrepPlanActions.tsx', count: 12 },
  { path: 'src/components/exam-prep/ExamPrepStudio.tsx', count: 22 },
  { path: 'src/components/exam-prep/ExamPrepWizard.tsx', count: 19 },
  { path: 'src/components/exam-prep/PrepDay.tsx', count: 1 },
  { path: 'src/components/FeynmanSocraticStudio.tsx', count: 17 },
  { path: 'src/components/FlowStatePanel.tsx', count: 7 },
  { path: 'src/components/forms/FormFieldsEditor.tsx', count: 1 },
  { path: 'src/components/forms/FormSettingsPanel.tsx', count: 2 },
  { path: 'src/components/games/MatchingBoard.tsx', count: 1 },
  { path: 'src/components/GenerationPracticeModal.tsx', count: 13 },
  { path: 'src/components/GlobalErrorBoundary.tsx', count: 4 },
  { path: 'src/components/history/CompareView.tsx', count: 3 },
  { path: 'src/components/history/PreviewBanner.tsx', count: 1 },
  { path: 'src/components/history/VersionList.tsx', count: 8 },
  { path: 'src/components/InformationGapStudio.tsx', count: 22 },
  { path: 'src/components/ink/InkRegions.tsx', count: 1 },
  { path: 'src/components/InquiryStudio.tsx', count: 1 },
  { path: 'src/components/InteractiveMindmapStudio.tsx', count: 7 },
  { path: 'src/components/InterleavingSchedulerModal.tsx', count: 12 },
  { path: 'src/components/InterleavingStudio.tsx', count: 23 },
  { path: 'src/components/journal/JournalHistoryEntry.tsx', count: 3 },
  { path: 'src/components/journal/JournalHistoryPanel.tsx', count: 13 },
  { path: 'src/components/journal/StudyLogPanel.tsx', count: 6 },
  { path: 'src/components/KnowledgeSpaceStudio.tsx', count: 27 },
  { path: 'src/components/MaxFocusAllowlistEditor.tsx', count: 14 },
  { path: 'src/components/MaxFocusDisclosures.tsx', count: 11 },
  { path: 'src/components/MaxFocusExitGate.tsx', count: 14 },
  { path: 'src/components/MaxFocusPrecheck.tsx', count: 6 },
  { path: 'src/components/MaxFocusReportCard.tsx', count: 2 },
  { path: 'src/components/MemoryPalace3DStudio.tsx', count: 14 },
  { path: 'src/components/MetacognitionStudio.tsx', count: 30 },
  { path: 'src/components/MetacognitiveJournalStudio.tsx', count: 23 },
  { path: 'src/components/metrics/FocusMetricsSection.tsx', count: 3 },
  { path: 'src/components/ModelInquiryStudio.tsx', count: 36 },
  { path: 'src/components/onboarding/SpFirstRunStep.tsx', count: 5 },
  { path: 'src/components/OnboardingWizard.tsx', count: 5 },
  { path: 'src/components/OnlineIdentityLabel.tsx', count: 1 },
  { path: 'src/components/OntologicalShiftStudio.tsx', count: 51 },
  { path: 'src/components/pages/DiscussionFooter.tsx', count: 1 },
  { path: 'src/components/pages/LinksPanel.tsx', count: 2 },
  { path: 'src/components/pages/MentionPicker.tsx', count: 1 },
  { path: 'src/components/pages/NoteGraphView.tsx', count: 1 },
  { path: 'src/components/pages/ShareDialog.tsx', count: 13 },
  { path: 'src/components/PeerInstructionStudio.tsx', count: 45 },
  { path: 'src/components/planner/DailyTargetCard.tsx', count: 1 },
  { path: 'src/components/planner/ExamPaceLines.tsx', count: 1 },
  { path: 'src/components/PlatformBrowserPanel.tsx', count: 5 },
  { path: 'src/components/PlatformCapabilitiesPanel.tsx', count: 20 },
  { path: 'src/components/PlatformDirectionPanel.tsx', count: 7 },
  { path: 'src/components/PlatformFailurePanel.tsx', count: 10 },
  { path: 'src/components/PlatformLinksPanel.tsx', count: 6 },
  { path: 'src/components/PlatformOutboxSection.tsx', count: 2 },
  { path: 'src/components/PlatformRefusalPanel.tsx', count: 11 },
  { path: 'src/components/PlatformRuntimePanel.tsx', count: 9 },
  { path: 'src/components/PlatformRuntimeSurfacePanel.tsx', count: 2 },
  { path: 'src/components/PlatformSurfacePanel.tsx', count: 7 },
  { path: 'src/components/PretestingLab.tsx', count: 15 },
  { path: 'src/components/ProductiveFailureStudio.tsx', count: 54 },
  { path: 'src/components/QuickHudModal.tsx', count: 6 },
  { path: 'src/components/quotes/GoalQuotePins.tsx', count: 3 },
  { path: 'src/components/readiness/AssumptionsBlock.tsx', count: 1 },
  { path: 'src/components/readiness/ReadinessStudio.tsx', count: 17 },
  { path: 'src/components/RemoteLeaguesPanel.tsx', count: 18 },
  { path: 'src/components/retention-planner/AssumptionsBlock.tsx', count: 3 },
  { path: 'src/components/retention-planner/RetentionCurve.tsx', count: 1 },
  { path: 'src/components/retention-planner/RetentionPlannerStudio.tsx', count: 13 },
  { path: 'src/components/schedule/NextSessionCard.tsx', count: 4 },
  { path: 'src/components/SchemaDistillationStudio.tsx', count: 23 },
  { path: 'src/components/SelfExplanationStudio.tsx', count: 22 },
  { path: 'src/components/SelfRegulatedLearningStudio.tsx', count: 26 },
  { path: 'src/components/share/AdvancedPanel.tsx', count: 12 },
  { path: 'src/components/share/CollectionsPanel.tsx', count: 6 },
  { path: 'src/components/share/DeckPicker.tsx', count: 5 },
  { path: 'src/components/share/InviteManager.tsx', count: 4 },
  { path: 'src/components/share/JoinFlow.tsx', count: 7 },
  { path: 'src/components/share/ShareLinkCard.tsx', count: 2 },
  { path: 'src/components/share/ShareWizard.tsx', count: 1 },
  { path: 'src/components/share/UpdatesPanel.tsx', count: 5 },
  { path: 'src/components/ShareChannelsPanel.tsx', count: 9 },
  { path: 'src/components/SkillsStudio.tsx', count: 13 },
  { path: 'src/components/SleepConsolidationStudio.tsx', count: 13 },
  { path: 'src/components/StatusLineView.tsx', count: 1 },
  { path: 'src/components/SuccessiveRelearningStudio.tsx', count: 19 },
  { path: 'src/components/SyncDiagnosticsPanel.tsx', count: 14 },
  { path: 'src/components/SystemDynamicsStudio.tsx', count: 41 },
  { path: 'src/components/tasks/EvaluationSheet.tsx', count: 3 },
  { path: 'src/components/tasks/FocusModePicker.tsx', count: 1 },
  { path: 'src/components/tasks/RepeatConfigDialog.tsx', count: 11 },
  { path: 'src/components/tasks/SimpleCounters.tsx', count: 4 },
  { path: 'src/components/tasks/TaskPlannerBoard.tsx', count: 3 },
  { path: 'src/components/tasks/TaskRemindersDialog.tsx', count: 12 },
  { path: 'src/components/tasks/TaskSummaryTable.tsx', count: 3 },
  { path: 'src/components/tasks/TrackingReminderDialog.tsx', count: 3 },
  { path: 'src/components/ThresholdStudio.tsx', count: 23 },
  { path: 'src/components/TonightConsolidationPanel.tsx', count: 12 },
  { path: 'src/components/ui/alert-dialog.tsx', count: 2 },
  { path: 'src/components/ui/dialog.tsx', count: 4 },
  { path: 'src/components/UniversalIngestStudio.tsx', count: 7 },
  { path: 'src/components/UpdateBanner.tsx', count: 2 },
  { path: 'src/components/VaultSearch.tsx', count: 4 },
  { path: 'src/components/WidgetSettingsPanel.tsx', count: 1 },
  { path: 'src/components/WorkedExampleStudio.tsx', count: 28 },
  { path: 'src/components/WorkloadBalancerModal.tsx', count: 6 },
  { path: 'src/components/workspace-admin/ActivityNote.tsx', count: 2 },
  { path: 'src/components/world/WorldExplorerPanel.tsx', count: 7 },
  { path: 'src/components/world/WorldLedgerExport.tsx', count: 2 },
  { path: 'src/ui/AccessibleFlashcard.tsx', count: 1 },
  { path: 'src/ui/AnalogicalTransferHUD.tsx', count: 1 },
  { path: 'src/ui/CognitiveLoadFlowHUD.tsx', count: 1 },
  { path: 'src/ui/CollaborativeScriptsHUD.tsx', count: 3 },
  { path: 'src/ui/ConceptSchemaHUD.tsx', count: 1 },
  { path: 'src/ui/CounterfactualHUD.tsx', count: 9 },
  { path: 'src/ui/DualProcessHUD.tsx', count: 11 },
  { path: 'src/ui/ElementInteractivityHUD.tsx', count: 7 },
  { path: 'src/ui/exercises/ExercisePractice.tsx', count: 1 },
  { path: 'src/ui/exercises/inputs.tsx', count: 8 },
  { path: 'src/ui/FadedScaffoldingHUD.tsx', count: 11 },
  { path: 'src/ui/FeedbackStudioHUD.tsx', count: 6 },
  { path: 'src/ui/FeynmanExplanationCard.tsx', count: 10 },
  { path: 'src/ui/InfoHint.tsx', count: 1 },
  { path: 'src/ui/InformationGapHUD.tsx', count: 1 },
  { path: 'src/ui/InkPad.tsx', count: 4 },
  { path: 'src/ui/InquiryHUD.tsx', count: 3 },
  { path: 'src/ui/ItemPreviewModal.tsx', count: 5 },
  { path: 'src/ui/KnowledgeSpaceHUD.tsx', count: 1 },
  { path: 'src/ui/LeitnerBox.tsx', count: 2 },
  { path: 'src/ui/MetacognitiveCalibrationLivePanel.tsx', count: 6 },
  { path: 'src/ui/OntologicalShiftHUD.tsx', count: 2 },
  { path: 'src/ui/PrototypeExemplarHud.tsx', count: 16 },
  { path: 'src/ui/SkipLink.tsx', count: 1 },
  { path: 'src/ui/SleepConsolidationHUD.tsx', count: 1 },
  { path: 'src/ui/SuccessiveRelearningHUD.tsx', count: 2 },
  { path: 'src/ui/SystemDynamicsHUD.tsx', count: 4 },
  { path: 'src/ui/TableBlock.tsx', count: 2 },
  { path: 'src/ui/Toast.tsx', count: 1 },
  { path: 'src/ui/VectorInkPad.tsx', count: 2 },
  { path: 'src/ui/WorldModal.tsx', count: 2 },
]
