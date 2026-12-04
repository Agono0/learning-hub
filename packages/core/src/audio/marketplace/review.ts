/**
 * The marketplace review for a sound or scene pack (spec 08 file 35, AMB-3300 to AMB-3306).
 *
 * One function runs every pack rule in the order the spec writes them and returns the refusals as
 * structure (a catalog key plus parameters), never as English sentences, so the screen renders them
 * in the reader's language. Every refusal that applies is returned, not only the first, because a
 * publisher who sees one at a time resubmits blind (AMB-3301 rule 7: a failing pack is refused with
 * the failing check named, never fixed silently).
 *
 * The review reads the manifest and the measurements the publisher's local harness took
 * (AMB-3305). It never receives audio bytes, so it re-checks every number it can derive from the
 * manifest (size, licences, hashes, file kinds) and takes the measured ones as declared.
 */
import { validatePackManifest, type PackManifest } from '../packs'
import { audioFailures, sizeRefusal, type AudioLayerCheck } from '../pack-rules/audio-rules'
import { missingFields, type PackDeclaration } from '../pack-rules/manifest-rules'
import { nameFailures } from '../pack-rules/naming-rules'
import { benefitClaim, listingClaimViolations, reviewOutcomeTemplate } from '../pack-rules/outcome'
import { containsCode, remoteReferences } from '../pack-rules/privacy-rules'
import { sceneFailures, type SceneCheck } from '../pack-rules/scene-rules'

export interface ReviewRefusal {
  /** Catalog key, `audioPacks.refuse.*`. */
  key: string
  params: Record<string, string | number>
}

export interface PackSubmission {
  manifest: unknown
  declaration: PackDeclaration
  /** Measurements from the publisher's local harness, one per layer of a sound pack. */
  layerChecks?: AudioLayerCheck[]
  /** Measurements for a scene pack. */
  sceneCheck?: SceneCheck
  /** Loudest peak of the pack in dB, used by the update rules. */
  peakDb: number
  /** Largest transient over the rest of the mix, in dB. */
  maxTransientDb: number
  /** Text shown in the listing, checked for claims the rules forbid. */
  listingText?: string
}

export interface ReviewResult {
  accepted: boolean
  refusals: ReviewRefusal[]
  /** Checks that passed, by name. Form checks only: there is no quality field (AMB-3306 rule 7). */
  passed: string[]
  manifest: PackManifest | null
}

const refuse = (key: string, params: Record<string, string | number> = {}): ReviewRefusal => ({
  key: `audioPacks.refuse.${key}`,
  params,
})

/** Runs every rule and returns all refusals in rule order. */
export function reviewSubmission(input: PackSubmission): ReviewResult {
  const refusals: ReviewRefusal[] = []
  const passed: string[] = []
  const check = (name: string, before: number) => {
    if (refusals.length === before) passed.push(name)
  }

  let at = refusals.length
  const parsed = validatePackManifest(input.manifest)
  if (!parsed.ok) {
    for (const message of parsed.errors) refusals.push(refuse('manifest', { detail: message }))
    return { accepted: false, refusals, passed, manifest: null }
  }
  const manifest = parsed.manifest
  check('manifest', at)

  at = refusals.length
  if (!manifest.author || manifest.author.trim() === '') refusals.push(refuse('author'))
  check('author', at)

  at = refusals.length
  const missing = missingFields(input.declaration)
  if (missing.length > 0) refusals.push(refuse('declaration', { fields: missing.join(', ') }))
  check('declaration', at)

  at = refusals.length
  const terms = nameFailures(manifest.name)
  if (terms.length > 0) refusals.push(refuse('nameTerms', { terms: terms.join(', ') }))
  check('name', at)

  at = refusals.length
  const sizeMb =
    Math.round((manifest.files.reduce((sum, f) => sum + f.bytes, 0) / 1048576) * 100) / 100
  if (sizeRefusal(sizeMb) !== null) refusals.push(refuse('size', { sizeMb, capMb: 8 }))
  check('size', at)

  at = refusals.length
  const paths = manifest.files.map((f) => f.path)
  const code = containsCode(paths)
  if (code.length > 0) refusals.push(refuse('code', { files: code.join(', ') }))
  const remote = remoteReferences([
    ...paths,
    ...(input.declaration.assets ?? []),
    ...(input.declaration.layers ?? []).map((l) => l.file),
  ])
  if (remote.length > 0) refusals.push(refuse('remote', { files: remote.join(', ') }))
  check('privacy', at)

  at = refusals.length
  const text = `${manifest.description ?? ''} ${input.listingText ?? ''}`
  const claims = listingClaimViolations(text)
  if (claims.length > 0) refusals.push(refuse('claims', { claims: claims.join(', ') }))
  if (benefitClaim(text)) refusals.push(refuse('benefit'))
  check('listing', at)

  at = refusals.length
  if (input.declaration.kind === 'sound') {
    const layers = input.layerChecks ?? []
    const declared = input.declaration.layers?.length ?? 0
    if (layers.length !== declared) {
      refusals.push(refuse('layerChecks', { declared, measured: layers.length }))
    }
    layers.forEach((layer, index) => {
      const failures = audioFailures(layer)
      if (failures.length > 0) {
        refusals.push(refuse('audio', { layer: index + 1, failures: failures.join(', ') }))
      }
    })
    check('audio', at)
  } else {
    if (!input.sceneCheck) refusals.push(refuse('sceneCheck'))
    else {
      const failures = sceneFailures(input.sceneCheck)
      if (failures.length > 0) refusals.push(refuse('scene', { failures: failures.join(', ') }))
    }
    check('scene', at)
  }

  return {
    accepted: refusals.length === 0,
    refusals,
    passed: reviewOutcomeTemplate(passed).passed,
    manifest,
  }
}
