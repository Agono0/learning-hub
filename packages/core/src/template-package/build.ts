/**
 * Release package (VTB-400), unsigned part: a manifest and the document file named by its SHA-256.
 * The builder is deterministic, so the same document gives the same hash and a republish with no
 * change is detected. Signing with the channel key is a later step and is not done here.
 */
import { sha256Hex } from '../crypto-sync'
import { TEMPLATE_LIMITS, parseTemplateDocument, type TemplateDocument } from '../template-doc'
import { canonical } from './diff'
import { computeNeeds, type ReleaseNeeds } from './needs'
import { formatVersion, parseVersion } from './version'

export const MAX_PACKAGE_BYTES = 10 * 1024 * 1024

export interface PackageFile {
  role: 'document'
  hash: string
  size: number
}

export interface ReleaseManifest {
  templateId: string
  releaseId: string
  version: string
  schema: number
  minAppVersion?: string
  files: PackageFile[]
  languages: string[]
  publishedAt: number
  /** Computed from the document at build time (VTB-420), so it cannot undercount. */
  needs: ReleaseNeeds
  /** When the creator confirmed rights and no personal data (VTB-430 rule 5). */
  rightsConfirmedAt?: number
}

export interface ReleasePackage {
  manifest: ReleaseManifest
  /** File text by hash. */
  files: Record<string, string>
}

export type BuildResult =
  | { ok: true; pkg: ReleasePackage }
  | { ok: false; code: 'bad-version' | 'too-large' | 'limit'; message: string }

export function documentHash(doc: TemplateDocument): string {
  return sha256Hex(canonical(doc))
}

export function buildRelease(
  doc: TemplateDocument,
  version: string,
  publishedAt: number,
  options: { rightsConfirmedAt?: number } = {},
): BuildResult {
  const v = parseVersion(version)
  if (!v) return { ok: false, code: 'bad-version', message: 'version must look like 1.2.3' }
  const text = canonical(doc)
  const size = new TextEncoder().encode(text).length
  if (size > MAX_PACKAGE_BYTES)
    return { ok: false, code: 'too-large', message: `maxPackageBytes: ${size} bytes` }
  if (Object.keys(doc.nodes).length > TEMPLATE_LIMITS.maxNodesPerDocument)
    return { ok: false, code: 'limit', message: 'maxNodesPerDocument' }
  const hash = sha256Hex(text)
  const languages = [...new Set([doc.meta.language, ...doc.meta.languages])].sort()
  const canonicalVersion = formatVersion(v)
  return {
    ok: true,
    pkg: {
      manifest: {
        templateId: doc.templateId,
        releaseId: `${doc.templateId}@${canonicalVersion}`,
        version: canonicalVersion,
        schema: doc.schema,
        ...(doc.meta.minAppVersion ? { minAppVersion: doc.meta.minAppVersion } : {}),
        files: [{ role: 'document', hash, size }],
        languages,
        publishedAt,
        needs: computeNeeds(doc).needs,
        ...(options.rightsConfirmedAt !== undefined
          ? { rightsConfirmedAt: options.rightsConfirmedAt }
          : {}),
      },
      files: { [hash]: text },
    },
  }
}

export type VerifyResult =
  { ok: true; doc: TemplateDocument } | { ok: false; failed: string; message: string }

/** Check every manifest file against its hash and size, then parse the document. Names the failed check. */
export function verifyRelease(pkg: ReleasePackage): VerifyResult {
  const doc = pkg.manifest.files.find((f) => f.role === 'document')
  if (!doc) return { ok: false, failed: 'manifest', message: 'manifest lists no document' }
  for (const f of pkg.manifest.files) {
    const text = pkg.files[f.hash]
    if (text === undefined)
      return { ok: false, failed: f.hash, message: `file ${f.hash} is missing` }
    if (sha256Hex(text) !== f.hash)
      return { ok: false, failed: f.hash, message: `hash of file ${f.hash} does not match` }
    if (new TextEncoder().encode(text).length !== f.size)
      return { ok: false, failed: f.hash, message: `size of file ${f.hash} does not match` }
  }
  const parsed = parseTemplateDocument(pkg.files[doc.hash])
  if (!parsed.ok) return { ok: false, failed: doc.hash, message: 'document does not validate' }
  if (parsed.doc.templateId !== pkg.manifest.templateId)
    return { ok: false, failed: 'manifest', message: 'templateId does not match the document' }
  return { ok: true, doc: parsed.doc }
}
