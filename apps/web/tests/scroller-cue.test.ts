import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * A horizontal scroller has to say it scrolls.
 *
 * `.scroll-x` and `overflow-x-auto` let a box scroll sideways and tell the reader nothing, so at 360
 * a column cut at the card edge reads as broken. `Scroller` (src/ui/Scroller.tsx) is the same box
 * with the fade cue on it, and it is what a new screen should use.
 *
 * This test holds the line in one direction: the set of files that still own a bare scroller may
 * shrink, never grow. A file that wants one adds itself to DECLARED on purpose, with its reason,
 * which is the "say so" part. Counts are not asserted, so migrating part of a file is progress.
 */
const ROOT = path.resolve(import.meta.dirname, '..')
const BARE = /overflow-x-(?:auto|scroll)|scroll-x/g

/** Files that still own a bare scroller as of 2026-12-05 (the 360 overflow sweep's inventory). */
const DECLARED = new Set<string>([
  'app/boards/page.tsx',
  'app/exam-sim/board/ExamBoardStudio.tsx',
  'app/focus/page.tsx',
  'app/games/page.tsx',
  'app/globals.css',
  'app/habits/page.tsx',
  'app/metrics/page.tsx',
  'app/motivation/page.tsx',
  'app/physiology/page.tsx',
  'app/settings/page.tsx',
  'app/settings/sections/MotionSection.tsx',
  'app/weekly/page.tsx',
  'src/components/AudioDigestCard.tsx',
  'src/components/BillingScreen.tsx',
  'src/components/CircadianAlertnessStudio.tsx',
  'src/components/CognitiveApprenticeshipStudio.tsx',
  'src/components/CognitiveFlexibilityStudio.tsx',
  'src/components/CollaborativeScriptsStudio.tsx',
  'src/components/ConstellationStudio.tsx',
  'src/components/ContrastingCasesStudio.tsx',
  'src/components/DeliberatePracticeStudio.tsx',
  'src/components/DifficultyAuditStudio.tsx',
  'src/components/DynamicAssessmentStudio.tsx',
  'src/components/ElementInteractivityStudio.tsx',
  'src/components/EpistemicNetworkStudio.tsx',
  'src/components/InformationGapStudio.tsx',
  'src/components/InterleavingStudio.tsx',
  'src/components/KnowledgeSpaceStudio.tsx',
  'src/components/ModelInquiryStudio.tsx',
  'src/components/OntologicalShiftStudio.tsx',
  'src/components/ProductiveFailureStudio.tsx',
  'src/components/PrototypeExemplarStudio.tsx',
  'src/components/ReflectiveEquilibriumStudio.tsx',
  'src/components/RepresentationalFluencyStudio.tsx',
  'src/components/SchemaDistillationStudio.tsx',
  'src/components/SelfExplanationStudio.tsx',
  'src/components/SelfRegulatedLearningStudio.tsx',
  'src/components/SkillsStudio.tsx',
  'src/components/SocraticDialecticStudio.tsx',
  'src/components/SpatialCognitionStudio.tsx',
  'src/components/SuccessiveRelearningStudio.tsx',
  'src/components/SystemDynamicsStudio.tsx',
  'src/components/TonightConsolidationPanel.tsx',
  'src/components/WorkedExampleStudio.tsx',
  'src/components/WorkloadBalancerModal.tsx',
  'src/components/WorkloadStudio.tsx',
  'src/components/arena/ArenaProgressPanel.tsx',
  'src/components/cards/CardBrowser.tsx',
  'src/components/course-authoring/ChangelogFeedbackStudio.tsx',
  'src/components/course-authoring/panels.tsx',
  'src/components/dashboard/AnalyticsGlimpseWidget.tsx',
  'src/components/databases/DatabaseBoard.tsx',
  'src/components/databases/DatabaseCalendar.tsx',
  'src/components/databases/DatabaseChart.tsx',
  'src/components/databases/DatabaseWorkspace.tsx',
  'src/components/exam-profiles/ExamAttemptInsights.tsx',
  'src/components/exam-profiles/ExamHistoryStudio.tsx',
  'src/components/exam-profiles/ExamStatisticsStudio.tsx',
  'src/components/forms/FormEmbedPanel.tsx',
  'src/components/journal/StudyLogPanel.tsx',
  'src/components/pages/PageTabs.tsx',
  'src/components/pages/PrintBlocks.tsx',
  'src/components/pages/blocks/BlockEditor.tsx',
  'src/components/pages/blocks/TableBlock.tsx',
  'src/components/pages/designer/CodeBlock.tsx',
  'src/components/pages/designer/LinkWords.tsx',
  'src/components/pages/editor/SegmentView.tsx',
  'src/components/pages/editor/renderers/MathBlock.tsx',
  'src/components/pages/editor/renderers/MermaidBlock.tsx',
  'src/components/plan-sharing/PlanImportPanel.tsx',
  'src/components/public/Reader.tsx',
  'src/components/retention-planner/RetentionCurve.tsx',
  'src/components/retention-planner/RetentionPlannerStudio.tsx',
  'src/components/tasks/AddTaskBar.tsx',
  'src/components/tasks/TaskPlannerBoard.tsx',
  'src/components/tasks/TaskSummaryTable.tsx',
  'src/components/template-runtime/TemplateRender.tsx',
  'src/components/template-studio/TemplateEditor.tsx',
  'src/components/workspace-admin/PlanLimitsPanel.tsx',
  'src/ui/Equation.tsx',
  'src/ui/FadedScaffoldingHUD.tsx',
  'src/ui/InterleavingHUD.tsx',
  'src/ui/PdfReader.tsx',
  'src/ui/ScrollFade.tsx',
  'src/ui/Tabs.tsx',
  'src/ui/exercises/inputs.tsx',
  'src/ui/scroll-edges.ts',
  // Added on 2026-12-05 with a reason each, which is what the check asks for: a file declares itself
  // on purpose rather than being swept into the list.
  // 53 week columns at ~12px cannot fit a phone: the heatmap grid scrolls and the page does not.
  'src/components/analytics/ReviewHeatmap.tsx',
  // The course-authoring tab strip scrolls sideways instead of wrapping, so it stays one row.
  'src/components/course-authoring/CourseAuthoringStudio.tsx',
  // A shared page's quoted source keeps its own line breaks; a long line scrolls inside the block.
  'src/components/pages/ShareReader.tsx',
  // The sub-processor table is wider than the settings column; the wrapper scrolls, the page does not.
  'app/settings/sub-processors/page.tsx',
])

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(path.join(ROOT, dir))) {
    const rel = path.join(dir, entry)
    const abs = path.join(ROOT, rel)
    if (statSync(abs).isDirectory()) {
      if (entry === 'node_modules' || entry === '.next' || entry === 'render-preview') continue
      walk(rel, out)
    } else if (/\.(tsx?|css)$/.test(entry)) {
      out.push(rel)
    }
  }
  return out
}

describe('horizontal scrollers carry the cue', () => {
  it('a new bare scroller is a declared choice, not an accident', () => {
    const offenders: string[] = []
    for (const rel of ['src', 'app'].flatMap((d) => walk(d))) {
      if (rel === 'src/ui/ScrollFade.tsx' || rel === 'src/ui/Scroller.tsx') continue
      if (DECLARED.has(rel)) continue
      const hits = (readFileSync(path.join(ROOT, rel), 'utf8').match(BARE) || []).length
      if (hits > 0) offenders.push(rel)
    }
    expect(offenders).toEqual([])
  })

  it('the migrated screens no longer carry a bare scroller', () => {
    for (const rel of [
      'src/components/PlatformProbePanel.tsx',
      'src/components/PlatformDeliveryPanel.tsx',
      'app/diagnostics/capacity/page.tsx',
    ]) {
      const text = readFileSync(path.join(ROOT, rel), 'utf8')
      expect(text).toContain('<Scroller')
      expect(text).not.toMatch(/overflow-x-(auto|scroll)/)
    }
  })
})
