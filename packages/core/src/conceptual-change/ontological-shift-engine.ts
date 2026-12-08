/**
 * Learning HUB — Conceptual Change & Ontological Category Shift Engine
 *
 * Grounded in the foundational research of:
 * - Michelene T. H. Chi (1992, 2008, 2013):
 *   "Conceptual Change and Learning in Science" & "Two Kinds of Conceptual Change"
 *   Models robust science misconceptions not as factual gaps, but as ontological misattributions:
 *   assigning emergent processes (e.g. natural selection, diffusion, heat, electric current)
 *   to Direct-Process or Matter-Entity ontological branches rather than Emergent-System branches.
 * - Stella Vosniadou (1994, 2002):
 *   "Mental Models of the Earth: A study of conceptual change in childhood" & "Framework Theory"
 *   Explains the emergence of Synthetic Mental Models (flawed compromises) when naive presuppositions
 *   are forced to assimilate counter-intuitive scientific facts without ontological restructuring.
 * - Andrea diSessa (1988, 1993):
 *   "Toward an Epistemology of Physics" & "Knowledge in Pieces (KiP)"
 *   Phenomenological primitives (p-prims) like "Ohm's p-prim" (effort vs resistance), "dying away",
 *   and "closer means stronger" that learners intuitively activate to explain phenomena.
 * - George J. Posner, Kenneth A. Strike, Peter W. Hewson & William A. Gertzog (1982):
 *   "Accommodation of a Scientific Conception: Toward a Theory of Conceptual Change"
 *   The 4 prerequisite conditions for conceptual accommodation:
 *   1. Dissatisfaction with existing conception
 *   2. Intelligibility of new conception
 *   3. Plausibility of new conception
 *   4. Fruitfulness of new conception
 */

import { CANONICAL_ATTRIBUTE_CATALOG } from './content'

// TD-05: scenario corpora (canonical attribute catalog, p-prim catalog, calibrated
// misconception scenarios) are CONTENT, not logic — they live in ./content.ts so
// engine diffs stay about algorithms. Re-exported so every existing import path
// keeps working (the barrel does `export * from` this file).
export {
  CANONICAL_ATTRIBUTE_CATALOG,
  CANONICAL_PPRIM_CATALOG,
  CALIBRATED_MISCONCEPTION_SCENARIOS,
} from './content'

import type {
  OntologicalBranch,
  PhenomenologicalPrimitive,
  ProcessAttribute,
  ProcessAttributeCategory,
} from './ontological-shift-engine.schema'
export type {
  AttributeContrastPair,
  ConceptualMisconceptionScenario,
  MentalModelStage,
  OntologicalBranch,
  OntologicalDiagnosisResult,
  PhenomenologicalPrimitive,
  PosnerConditions,
  ProcessAttribute,
  ProcessAttributeCategory,
} from './ontological-shift-engine.schema'

// -----------------------------------------------------------------------------
// Schemas & Types
// -----------------------------------------------------------------------------

export interface FSRSConceptualShiftCard {
  id: string
  scenarioDomain: string
  attributeDimension: ProcessAttributeCategory
  prompt: string
  naiveTrap: string
  answer: string
  ontologicalShiftRule: string
  posnerMechanism: string
}

// -----------------------------------------------------------------------------
// Attribute Catalog & Definitions
// -----------------------------------------------------------------------------

export interface AttributeEntry {
  attribute: ProcessAttribute
  category: ProcessAttributeCategory
  branch: OntologicalBranch
  label: string
  definition: string
  cognitiveIndicator: string
}

// Catalog moved verbatim to ./content.ts (TD-05 — content, not logic); re-exported
// at the top of this file so import paths are unchanged.

// -----------------------------------------------------------------------------
// Phenomenological Primitives Catalog (diSessa 1993)
// -----------------------------------------------------------------------------

export interface PPrimEntry {
  id: PhenomenologicalPrimitive
  name: string
  heuristicRule: string
  naiveApplication: string
  scientificRecontextualization: string
}

// Catalog moved verbatim to ./content.ts (TD-05 — content, not logic); re-exported
// at the top of this file so import paths are unchanged.

// -----------------------------------------------------------------------------
// Calibrated Misconception Scenarios
// -----------------------------------------------------------------------------

// Scenario corpus moved verbatim to ./content.ts (TD-05 — content, not logic);
// re-exported at the top of this file so import paths are unchanged.

// -----------------------------------------------------------------------------
// Computational Diagnostic & Accommodation Functions
// -----------------------------------------------------------------------------

/**
 * Calculates the Ontological Discrepancy Gap between a learner's attributed process
 * attributes and the scientific target attributes.
 *
 * Gap = (Number of Direct Attributes Chosen) / (Total Attributes Evaluated)
 */
export function calculateConceptualChangeReadiness(params: {
  posnerIndex: number
  discrepancyGap: number
  syntheticRisk: number
}): number {
  const { posnerIndex, discrepancyGap, syntheticRisk } = params

  const readiness = 0.5 * posnerIndex + 0.3 * (1.0 - discrepancyGap) + 0.2 * (1.0 - syntheticRisk)

  return Number(Math.max(0, Math.min(1, readiness)).toFixed(3))
}

export type OntologicalMaturityTier =
  | 'naive_direct_realist' // Entrenched in matter/direct process with high p-prim reliance
  | 'synthetic_hybridizer' // Vosniadou compromise: applying emergent jargon to direct agents
  | 'transitional_accommodator' // High dissatisfaction, developing emergent schemas
  | 'emergent_ontologist' // Fully restructured ontological schema with zero teleological bias

export function evaluateOntologicalMaturityTier(readiness: number): OntologicalMaturityTier {
  if (readiness >= 0.8) return 'emergent_ontologist'
  if (readiness >= 0.6) return 'transitional_accommodator'
  if (readiness >= 0.4) return 'synthetic_hybridizer'
  return 'naive_direct_realist'
}

// -----------------------------------------------------------------------------
// FSRS-6 Conceptual Shift Flashcard Generator
// -----------------------------------------------------------------------------

/**
 * Generates spaced repetition flashcards specifically engineered to contrast
 * Direct Process misconceptions with Emergent Process realities (Chi 2013).
 */
