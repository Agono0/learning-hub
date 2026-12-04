/** S4-S57 host for the second half of the *HUD.tsx files. ?hud=<name>&lang=en|ar. Each name mounts the Studio that owns the HUD (the HUD is its first block). */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { InformationGapStudio } from '@/components/InformationGapStudio'
import { InquiryStudio } from '@/components/InquiryStudio'
import { InterleavingStudio } from '@/components/InterleavingStudio'
import { KnowledgeSpaceStudio } from '@/components/KnowledgeSpaceStudio'
import { MetacognitionStudio } from '@/components/MetacognitionStudio'
import { ModelInquiryStudio } from '@/components/ModelInquiryStudio'
import { OntologicalShiftStudio } from '@/components/OntologicalShiftStudio'
import { PeerInstructionStudio } from '@/components/PeerInstructionStudio'
import { ProductiveFailureStudio } from '@/components/ProductiveFailureStudio'
import { ReciprocalTeachingStudio } from '@/components/ReciprocalTeachingStudio'
import { ReflectiveEquilibriumStudio } from '@/components/ReflectiveEquilibriumStudio'
import { SelfExplanationStudio } from '@/components/SelfExplanationStudio'
import { SelfRegulatedLearningStudio } from '@/components/SelfRegulatedLearningStudio'
import { SkillsStudio } from '@/components/SkillsStudio'
import { SleepConsolidationStudio } from '@/components/SleepConsolidationStudio'
import { SpatialCognitionStudio } from '@/components/SpatialCognitionStudio'
import { MemoryPalace3DStudio } from '@/components/MemoryPalace3DStudio'
import { SuccessiveRelearningStudio } from '@/components/SuccessiveRelearningStudio'
import { SystemDynamicsStudio } from '@/components/SystemDynamicsStudio'
import { DifficultyAuditStudio } from '@/components/DifficultyAuditStudio'
import { ThresholdStudio } from '@/components/ThresholdStudio'
import { SocraticDialecticStudio } from '@/components/SocraticDialecticStudio'
import { CANONICAL_SKILLS } from '@learning-hub/core/skills'
import { SkillsHUD } from '@/ui/SkillsHUD'
import { SpatialLocusHUD } from '@/ui/SpatialLocusHUD'
import { TechniqueAuditHUD } from '@/ui/TechniqueAuditHUD'
import { ThresholdLiminalHUD } from '@/ui/ThresholdLiminalHUD'
import { ToulminArgumentHUD } from '@/ui/ToulminArgumentHUD'

// Four panels are not the first block of any studio, so their studio shows a world or a form
// instead. These views mount the panel itself with a fixture so the Arabic render is visible.
const auditReport = {
  mix: {
    difficultyDividend: 62,
    totalMinutes: 180,
    highUtilityMinutes: 110,
    lowUtilityMinutes: 40,
    status: 'difficulty_healthy',
  },
  risk: { risk: 0.32, label: 'low' },
  spacing: { totalMinutes: 180, activeDayRatio: 0.64, verdict: 'well_spaced' },
  interleaving: { switchRate: 0.42, verdict: 'well_interleaved' },
  substitutions: [{ dividendDelta: 8 }],
  compositeIndex: 71,
  nextBestAction: 'Replace one rereading block with closed-book recall',
  dataSources: { measured: ['spacing'], selfReported: ['minutes'] },
} as never

const toulminGraph = {
  id: 'g1',
  topic: 'Photosynthesis as an emergent network property',
  primaryClaimId: 'n1',
  nodes: [
    {
      id: 'n1',
      type: 'claim',
      text: 'Chloroplasts convert light into chemical bonds.',
      confidence: 0.9,
      verified: true,
    },
    {
      id: 'n2',
      type: 'ground',
      text: 'Oxygen release tracks light intensity in the assay.',
      confidence: 0.8,
      verified: true,
    },
    {
      id: 'n3',
      type: 'warrant',
      text: 'Energy transfer requires an electron donor chain.',
      confidence: 0.7,
      verified: false,
    },
    {
      id: 'n4',
      type: 'rebuttal',
      text: 'Fails under anoxic conditions.',
      confidence: 0.5,
      verified: false,
    },
  ],
  edges: [
    { id: 'e1', source: 'n2', target: 'n1', relation: 'supports', strength: 0.9 },
    { id: 'e2', source: 'n3', target: 'n1', relation: 'warrants', strength: 0.7 },
    { id: 'e3', source: 'n4', target: 'n1', relation: 'rebuts', strength: 0.5 },
  ],
} as never

const q = new URLSearchParams(window.location.search)
const hud = q.get('hud') ?? 'infogap'
const lang = q.get('lang') === 'ar' ? 'ar' : 'en'
try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {}

const VIEWS: Record<string, () => React.ReactNode> = {
  infogap: () => <InformationGapStudio />,
  inquiry: () => <InquiryStudio />,
  interleaving: () => <InterleavingStudio />,
  knowledgespace: () => <KnowledgeSpaceStudio />,
  metacalibration: () => <MetacognitionStudio />,
  modelinquiry: () => <ModelInquiryStudio />,
  ontological: () => <OntologicalShiftStudio />,
  peerinstruction: () => <PeerInstructionStudio />,
  productivefailure: () => <ProductiveFailureStudio />,
  reciprocal: () => <ReciprocalTeachingStudio />,
  reflective: () => <ReflectiveEquilibriumStudio />,
  selfexplanation: () => <SelfExplanationStudio />,
  srl: () => <SelfRegulatedLearningStudio />,
  skills: () => <SkillsStudio />,
  sleep: () => <SleepConsolidationStudio />,
  spatialcognition: () => <SpatialCognitionStudio />,
  spatiallocus: () => <MemoryPalace3DStudio />,
  successive: () => <SuccessiveRelearningStudio />,
  systemdynamics: () => <SystemDynamicsStudio />,
  techniqueaudit: () => (
    <DifficultyAuditStudio {...({} as React.ComponentProps<typeof DifficultyAuditStudio>)} />
  ),
  threshold: () => <ThresholdStudio />,
  toulmin: () => <SocraticDialecticStudio />,
  'locus-hud': () => (
    <SpatialLocusHUD
      locus={
        {
          title: 'Mitochondrial ATP Synthesis',
          assetType: 'holographic_orb',
          contentPreview: '',
        } as never
      }
      distanceMeters={2.4}
      stereoPan={-0.4}
      cardContent={{ front: 'Where does the proton gradient form?', back: 'Inner membrane space' }}
      onRecordRecall={() => {}}
      onStartTour={() => {}}
      onClose={() => {}}
    />
  ),
  'skills-hud': () => <SkillsHUD skill={CANONICAL_SKILLS['grill-me']!} />,
  'audit-hud': () => <TechniqueAuditHUD report={auditReport} />,
  'threshold-hud': () => (
    <ThresholdLiminalHUD
      phase="LIMINAL_OSCILLATING"
      fluencyScore={64}
      mimicryRiskScore={22}
      oscillationStability={71}
      unlockedDownstreamCount={3}
    />
  ),
}

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

// The Arabic catalog is a chunk of its own in the app (LocaleBootstrap calls ensureCatalog), so a
// harness that only writes `language.locale` renders English words under an Arabic document.
async function main(): Promise<void> {
  if (lang === 'ar') {
    const i18n = await import('@learning-hub/core/i18n')
    await i18n.ensureCatalog('ar')
  }
  createRoot(document.getElementById('root') as HTMLElement).render(
    <main className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-(--hub-bg) dark:text-neutral-100">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 space-y-6">
        {(VIEWS[hud] ?? VIEWS.infogap)()}
      </div>
    </main>,
  )
}
void main()
