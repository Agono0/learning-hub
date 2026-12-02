/**
 * Liveness and readiness, with a version that follows the build (spec 22.25, REL-2607 to REL-2610).
 *
 * A liveness answer says the process is up and nothing else: it never touches storage, so it keeps
 * answering while the database is down (rule 5). A readiness answer names each dependency it checked
 * and is not ok unless every one of them is (REL-2609). The version comes from the build, not from a
 * literal in source, so a release reports the release it is (REL-2608 rules 1 and 2). No answer
 * carries a secret or an absolute path (REL-2608 rule 6), and a dev build says so rather than
 * pretending to be a release (rule 7).
 */

export type HealthKind = 'liveness' | 'readiness'

export interface BuildInfo {
  /** The package version the build was cut from, or 'dev' for a build that is not a release. */
  readonly version: string
  /** Short commit the build was cut from, when the build knows it. */
  readonly buildId?: string
  /** The release tag this build claims, when it claims one. */
  readonly releaseTag?: string
}

export interface LivenessBody {
  readonly ok: true
  readonly kind: 'liveness'
  readonly service: string
  readonly version: string
  readonly buildId?: string
}

export interface DependencyCheck {
  /** A stable name a reader recognises, such as `database` or `worker`. */
  readonly name: string
  readonly ok: boolean
  /** A reason that is safe to publish: no host, no path, no credential (rule 6). */
  readonly detail?: string
}

export interface ReadinessBody {
  readonly ok: boolean
  readonly kind: 'readiness'
  readonly service: string
  readonly version: string
  readonly buildId?: string
  readonly checks: readonly DependencyCheck[]
}

/** REL-2608 rules 1, 2 and 7: a literal version is a defect, and a build that is not a release says dev. */
export function buildInfo(input: {
  readonly version?: string
  readonly buildId?: string
  readonly releaseTag?: string
}): BuildInfo {
  const version = input.version?.trim()
  if (!version) return { version: 'dev', buildId: input.buildId, releaseTag: input.releaseTag }
  return { version, buildId: input.buildId, releaseTag: input.releaseTag }
}

/** REL-2608 rule 4: a build whose version and release tag disagree is a failed release, not a warning. */
export function releaseMatches(build: BuildInfo): boolean {
  if (!build.releaseTag) return true
  return build.releaseTag.replace(/^v/, '') === build.version
}

/** REL-2607 rule 5: liveness reads no data, so it is the same body whatever the database is doing. */
export function liveness(service: string, build: BuildInfo): LivenessBody {
  return { ok: true, kind: 'liveness', service, version: build.version, buildId: build.buildId }
}

/** REL-2609: readiness is ok only when every dependency it names is ok. */
export function readiness(
  service: string,
  build: BuildInfo,
  checks: readonly DependencyCheck[],
): ReadinessBody {
  return {
    ok: checks.every((check) => check.ok),
    kind: 'readiness',
    service,
    version: build.version,
    buildId: build.buildId,
    checks: checks.map((check) => ({ name: check.name, ok: check.ok, detail: check.detail })),
  }
}

/** REL-2608 rule 6: nothing in a health answer may be a secret or an absolute path. */
export const UNSAFE_HEALTH_DETAIL =
  /(?:^|[\s"'])(?:\/|[A-Za-z]:\\|https?:\/\/)|password|secret|token|api[_-]?key/i

export function unsafeHealthDetails(body: LivenessBody | ReadinessBody): readonly string[] {
  const details = 'checks' in body ? body.checks.map((check) => check.detail ?? '') : []
  return details.filter((detail) => detail.length > 0 && UNSAFE_HEALTH_DETAIL.test(detail))
}

/** The status a health route answers with, so a probe and a body cannot disagree. */
export function healthStatus(body: LivenessBody | ReadinessBody): 200 | 503 {
  return body.ok ? 200 : 503
}

/** REL-2607 rules 1 and 2: the two paths answer the same body, and both are the same document. */
export const LIVENESS_PATHS = ['/health', '/'] as const
