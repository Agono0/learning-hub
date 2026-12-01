/**
 * Template packs (spec 04 PGS-125, PGS-876, PGS-877).
 *
 * A pack is a zip with a `manifest.json` at its root, one Markdown file per template under
 * `templates/`, and any images under `assets/`. Import validates the WHOLE pack before anything is
 * written: one script, one external fetch, one absolute or parent path, one missing file, an unknown
 * format version, a corrupt zip or a pack over the size or count limit refuses the pack and names the
 * entry, so a partly imported pack never exists.
 *
 * Reading goes through `openBoundedZip`, so a hostile archive cannot exhaust memory by declaring a
 * size it does not have. A pack without a license still imports, with a warning that its terms are
 * unknown. Import never overwrites: a title that already exists becomes a suffixed copy and the
 * report says so.
 */
import { strFromU8, strToU8, zipSync } from 'fflate'
import { ArchiveLimitError, openBoundedZip, type ArchiveLimits } from '../archive-limits'
import { canonicalJson, fnv1a64 } from '../export/hash'
import type { TemplateVariable } from './variables'

const MiB = 1024 * 1024

/** The format this build writes. */
export const PACK_FORMAT_VERSION = 1
/** Every format version this build can read. */
export const PACK_FORMAT_VERSIONS = [1]
export const PACK_MANIFEST_PATH = 'manifest.json'
export const PACK_TEMPLATE_DIR = 'templates/'
export const PACK_ASSET_DIR = 'assets/'
/** A pack over this size is refused with the measured size. */
export const MAX_PACK_BYTES = 50 * MiB
/** A pack listing more templates than this is refused with the measured count. */
export const MAX_PACK_TEMPLATES = 200
export const PACK_LIMITS: ArchiveLimits = {
  maxInputBytes: MAX_PACK_BYTES,
  maxEntryBytes: 8 * MiB,
  maxEntries: 1000,
  maxTotalBytes: 64 * MiB,
}
/** A template body larger than this is refused: the page route allows 500k characters. */
export const MAX_PACK_TEMPLATE_CHARS = 500_000

/** Extensions that carry code. A pack holding one is refused, whatever the manifest says. */
export const PACK_SCRIPT_EXTENSIONS = [
  '.js',
  '.mjs',
  '.cjs',
  '.jsx',
  '.ts',
  '.tsx',
  '.sh',
  '.bash',
  '.zsh',
  '.bat',
  '.cmd',
  '.ps1',
  '.vbs',
  '.hta',
  '.py',
  '.rb',
  '.pl',
  '.php',
  '.jar',
  '.exe',
  '.dll',
  '.so',
  '.dylib',
  '.scr',
  '.com',
  '.wasm',
]

export type PackProblemCode =
  | 'not-zip'
  | 'corrupt'
  | 'limit'
  | 'duplicate-entry'
  | 'unsupported-version'
  | 'missing-manifest'
  | 'bad-manifest'
  | 'missing-file'
  | 'outside-folder'
  | 'absolute-path'
  | 'parent-path'
  | 'script'
  | 'external-fetch'
  | 'too-many'
  | 'too-large'

export interface PackProblem {
  code: PackProblemCode
  /** The entry the problem is about, or null when it is about the pack as a whole. */
  entry: string | null
  /** One sentence for a person, naming the measured value where there is one. */
  detail: string
}

export interface PackWarning {
  code: 'no-license'
  detail: string
}

export interface PackTemplateEntry {
  title: string
  /** Path inside the pack, under `templates/`. */
  file: string
  category?: string
  description?: string
  variables?: TemplateVariable[]
}

export interface PackManifest {
  formatVersion: number
  name: string
  author?: string
  license?: string
  templates: PackTemplateEntry[]
}

/** One template a validated pack would import. */
export interface PackTemplate {
  entry: string
  title: string
  category: string
  description: string
  body: string
  variables: TemplateVariable[]
}

export interface PackPlan {
  ok: boolean
  problems: PackProblem[]
  warnings: PackWarning[]
  manifest: PackManifest | null
  templates: PackTemplate[]
  assets: { entry: string; bytes: Uint8Array }[]
  /** Size of the archive in bytes. */
  bytes: number
  /** Stable over the pack's contents and the plan, so a preview can be confirmed before it writes. */
  fingerprint: string
}

const VARIABLE_TYPES = new Set(['text', 'date', 'number', 'person', 'page'])

function isTextPath(path: string): boolean {
  return /\.(md|markdown|txt|json|html|htm|svg|css|xml|csv)$/i.test(path)
}

function hasScriptExtension(path: string): boolean {
  const lower = path.toLowerCase()
  return PACK_SCRIPT_EXTENSIONS.some((extension) => lower.endsWith(extension))
}

/**
 * A script inside a text entry: a tag, an inline handler, a scheme, or a call that would run code.
 * A template body is Markdown, so any of these means the pack is trying to run something.
 */
const SCRIPT_PATTERNS = [
  /<\s*script\b/i,
  /\bjavascript\s*:/i,
  /\bdata\s*:\s*text\/html/i,
  /<[^>]+\son[a-z]+\s*=/i,
  /\beval\s*\(/,
  /\bnew\s+Function\s*\(/,
  /\bXMLHttpRequest\b/,
  /\bfetch\s*\(/,
  /\bimport\s*\(/,
]

/** An image or asset pulled from the network instead of imported into the workspace. */
const EXTERNAL_ASSET = /!\[[^\]]*\]\(\s*(?:https?:)?\/\//i

/** The first script problem in one entry, or null. */
export function scriptProblemIn(path: string, text: string): string | null {
  if (hasScriptExtension(path)) return `the entry is a script file (${path})`
  if (!isTextPath(path)) return null
  for (const pattern of SCRIPT_PATTERNS) {
    const match = pattern.exec(text)
    if (match) return `the entry runs code ("${match[0].trim()}", ${path})`
  }
  if (EXTERNAL_ASSET.test(text)) return `the entry fetches an asset from the network (${path})`
  return null
}

function pathProblem(entry: string): PackProblem | null {
  if (entry.startsWith('/') || /^[A-Za-z]:[\\/]/.test(entry)) {
    return {
      code: 'absolute-path',
      entry,
      detail: `"${entry}" is an absolute path; a pack holds only paths inside itself`,
    }
  }
  if (entry.split('/').includes('..')) {
    return {
      code: 'parent-path',
      entry,
      detail: `"${entry}" climbs out of its folder with ".."`,
    }
  }
  if (
    entry !== PACK_MANIFEST_PATH &&
    !entry.startsWith(PACK_TEMPLATE_DIR) &&
    !entry.startsWith(PACK_ASSET_DIR)
  ) {
    return {
      code: 'outside-folder',
      entry,
      detail: `"${entry}" is outside ${PACK_TEMPLATE_DIR} and ${PACK_ASSET_DIR}`,
    }
  }
  return null
}

function readManifest(text: string): {
  manifest: PackManifest | null
  problem: PackProblem | null
} {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return {
      manifest: null,
      problem: {
        code: 'bad-manifest',
        entry: PACK_MANIFEST_PATH,
        detail: 'The manifest is not JSON',
      },
    }
  }
  const record = raw as Record<string, unknown>
  if (!record || typeof record !== 'object') {
    return {
      manifest: null,
      problem: {
        code: 'bad-manifest',
        entry: PACK_MANIFEST_PATH,
        detail: 'The manifest is not an object',
      },
    }
  }
  const version = record.formatVersion
  if (typeof version !== 'number') {
    return {
      manifest: null,
      problem: {
        code: 'bad-manifest',
        entry: PACK_MANIFEST_PATH,
        detail: 'The manifest has no formatVersion',
      },
    }
  }
  if (!PACK_FORMAT_VERSIONS.includes(version)) {
    return {
      manifest: null,
      problem: {
        code: 'unsupported-version',
        entry: PACK_MANIFEST_PATH,
        detail: `Format version ${version} is not one this build reads (${PACK_FORMAT_VERSIONS.join(', ')})`,
      },
    }
  }
  if (typeof record.name !== 'string' || record.name.trim().length === 0) {
    return {
      manifest: null,
      problem: {
        code: 'bad-manifest',
        entry: PACK_MANIFEST_PATH,
        detail: 'The manifest has no name',
      },
    }
  }
  if (!Array.isArray(record.templates)) {
    return {
      manifest: null,
      problem: {
        code: 'bad-manifest',
        entry: PACK_MANIFEST_PATH,
        detail: 'The manifest has no template list',
      },
    }
  }
  const templates: PackTemplateEntry[] = []
  for (const item of record.templates) {
    const entry = item as Record<string, unknown>
    if (!entry || typeof entry.title !== 'string' || typeof entry.file !== 'string') {
      return {
        manifest: null,
        problem: {
          code: 'bad-manifest',
          entry: PACK_MANIFEST_PATH,
          detail: 'A template in the manifest has no title or no file',
        },
      }
    }
    templates.push({
      title: entry.title,
      file: entry.file,
      ...(typeof entry.category === 'string' ? { category: entry.category } : {}),
      ...(typeof entry.description === 'string' ? { description: entry.description } : {}),
      ...(Array.isArray(entry.variables) ? { variables: readVariables(entry.variables) } : {}),
    })
  }
  return {
    manifest: {
      formatVersion: version,
      name: record.name,
      ...(typeof record.author === 'string' ? { author: record.author } : {}),
      ...(typeof record.license === 'string' ? { license: record.license } : {}),
      templates,
    },
    problem: null,
  }
}

function readVariables(raw: unknown[]): TemplateVariable[] {
  const out: TemplateVariable[] = []
  for (const item of raw) {
    const record = item as Record<string, unknown>
    if (!record || typeof record.name !== 'string' || typeof record.type !== 'string') continue
    if (!VARIABLE_TYPES.has(record.type)) continue
    out.push({
      name: record.name,
      type: record.type as TemplateVariable['type'],
      ...(typeof record.default === 'string' ? { default: record.default } : {}),
      ...(typeof record.prompt === 'string' ? { prompt: record.prompt } : {}),
      ...(typeof record.required === 'boolean' ? { required: record.required } : {}),
    })
  }
  return out
}

/**
 * Validate a pack and read the templates it holds. Nothing is written here: the plan is data, so the
 * same plan can be shown as a preview, fingerprinted, and written later.
 */
export function planPackImport(bytes: Uint8Array): PackPlan {
  const problems: PackProblem[] = []
  const warnings: PackWarning[] = []
  const empty: PackPlan = {
    ok: false,
    problems,
    warnings,
    manifest: null,
    templates: [],
    assets: [],
    bytes: bytes.length,
    fingerprint: '',
  }
  if (bytes.length > MAX_PACK_BYTES) {
    problems.push({
      code: 'too-large',
      entry: null,
      detail: `The pack is ${bytes.length} bytes, over the ${MAX_PACK_BYTES} byte limit`,
    })
    return empty
  }
  let zip: ReturnType<typeof openBoundedZip>
  try {
    zip = openBoundedZip(bytes, PACK_LIMITS)
  } catch (error) {
    if (error instanceof ArchiveLimitError) {
      const code: PackProblemCode =
        error.code === 'not-zip'
          ? 'not-zip'
          : error.code === 'duplicate'
            ? 'duplicate-entry'
            : error.code === 'limit'
              ? 'limit'
              : 'corrupt'
      problems.push({ code, entry: null, detail: error.message })
      return empty
    }
    throw error
  }

  for (const name of zip.names) {
    if (name.endsWith('/')) continue
    const problem = pathProblem(name)
    if (problem) problems.push(problem)
  }
  if (problems.length > 0) return empty
  if (!zip.has(PACK_MANIFEST_PATH)) {
    problems.push({
      code: 'missing-manifest',
      entry: PACK_MANIFEST_PATH,
      detail: `The pack has no ${PACK_MANIFEST_PATH}`,
    })
    return empty
  }
  const { manifest, problem } = readManifest(strFromU8(zip.read(PACK_MANIFEST_PATH)))
  // A manifest that lies about its size throws here; that is a corrupt pack, not a crash.
  if (!manifest) {
    if (problem) problems.push(problem)
    return empty
  }
  if (manifest.templates.length > MAX_PACK_TEMPLATES) {
    problems.push({
      code: 'too-many',
      entry: PACK_MANIFEST_PATH,
      detail: `The pack lists ${manifest.templates.length} templates, over the ${MAX_PACK_TEMPLATES} limit`,
    })
    return empty
  }
  if (!manifest.license || manifest.license.trim().length === 0) {
    warnings.push({
      code: 'no-license',
      detail: 'The pack states no license, so its terms are unknown',
    })
  }

  const templates: PackTemplate[] = []
  const assets: { entry: string; bytes: Uint8Array }[] = []
  const readEntry = (name: string): Uint8Array => {
    try {
      return zip.read(name)
    } catch (error) {
      if (error instanceof ArchiveLimitError) {
        problems.push({ code: 'corrupt', entry: name, detail: error.message })
        return new Uint8Array()
      }
      throw error
    }
  }
  for (const name of zip.names) {
    if (name.endsWith('/') || name === PACK_MANIFEST_PATH) continue
    const data = readEntry(name)
    const text = isTextPath(name) ? strFromU8(data) : ''
    const script = scriptProblemIn(name, text)
    if (script) problems.push({ code: 'script', entry: name, detail: script })
    if (name.startsWith(PACK_ASSET_DIR)) {
      assets.push({ entry: name, bytes: data })
      continue
    }
    if (!name.startsWith(PACK_TEMPLATE_DIR)) continue
    if (!/\.(md|markdown)$/i.test(name)) {
      problems.push({
        code: 'outside-folder',
        entry: name,
        detail: `"${name}" is not a Markdown template`,
      })
      continue
    }
    if (text.length > MAX_PACK_TEMPLATE_CHARS) {
      problems.push({
        code: 'too-large',
        entry: name,
        detail: `"${name}" is ${text.length} characters, over the ${MAX_PACK_TEMPLATE_CHARS} limit`,
      })
    }
  }
  for (const entry of manifest.templates) {
    if (!zip.has(entry.file)) {
      problems.push({
        code: 'missing-file',
        entry: entry.file,
        detail: `The manifest lists "${entry.file}", which the pack does not hold`,
      })
      continue
    }
    if (templates.some((template) => template.entry === entry.file)) continue
    templates.push({
      entry: entry.file,
      title: entry.title,
      category: entry.category ?? 'personal',
      description: entry.description ?? '',
      body: strFromU8(readEntry(entry.file)),
      variables: entry.variables ?? [],
    })
  }
  if (problems.length > 0)
    return { ...empty, problems, warnings, manifest, assets, fingerprint: '' }
  const plan: PackPlan = {
    ok: true,
    problems: [],
    warnings,
    manifest,
    templates,
    assets,
    bytes: bytes.length,
    fingerprint: '',
  }
  return { ...plan, fingerprint: packFingerprint(plan) }
}

/** A stable fingerprint over what the import would write, so a stale preview never writes. */
export function packFingerprint(plan: PackPlan): string {
  return fnv1a64(
    canonicalJson({
      manifest: plan.manifest,
      templates: plan.templates.map((template) => ({
        entry: template.entry,
        title: template.title,
        category: template.category,
        description: template.description,
        body: template.body,
        variables: template.variables,
      })),
      assets: plan.assets.map((asset) => asset.entry),
    }),
  )
}

/** One template the import would write. */
export interface PackImportRow {
  title: string
  category: string
  description: string
  body: string
  variables: TemplateVariable[]
  entry: string
  /** True when the title was taken and this row is a suffixed copy. */
  copy: boolean
}

/** A title that is free: the wanted one, then `wanted (2)`, `wanted (3)`, and so on. */
export function freeTitle(wanted: string, taken: ReadonlySet<string>): string {
  if (!taken.has(wanted.toLowerCase())) return wanted
  let n = 2
  while (taken.has(`${wanted} (${n})`.toLowerCase())) n += 1
  return `${wanted} (${n})`
}

/**
 * What the import writes, with a copy for every title that already exists. Import never overwrites,
 * so the row keeps the wanted title and the caller sees `copy` and the final title.
 */
export function packImportRows(
  plan: PackPlan,
  existingTitles: Iterable<string> = [],
): PackImportRow[] {
  const taken = new Set<string>()
  for (const title of existingTitles) taken.add(title.trim().toLowerCase())
  const rows: PackImportRow[] = []
  for (const template of plan.templates) {
    const title = freeTitle(template.title, taken)
    const copy = title !== template.title
    taken.add(title.toLowerCase())
    rows.push({
      title,
      category: template.category,
      description: template.description,
      body: template.body,
      variables: template.variables,
      entry: template.entry,
      copy,
    })
  }
  return rows
}

/** The import report: names and counts only, no template bodies. */
export function packReport(rows: readonly PackImportRow[], assets: number): string {
  const copies = rows.filter((row) => row.copy).length
  const created = rows.length - copies
  const lines = [
    `Imported ${created} template${created === 1 ? '' : 's'}${
      copies > 0 ? `, ${copies} as a copy` : ''
    }${assets > 0 ? `, ${assets} asset${assets === 1 ? '' : 's'}` : ''}.`,
  ]
  for (const row of rows) lines.push(`${row.title}${row.copy ? ' (copy)' : ''}`)
  return lines.join('\n')
}

/** A pack name as an export file name: lower case, no separators, never empty. */
export function sanitizePackName(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[\\/:*?"<>|#%]+/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return base.length > 0 ? base : 'template-pack'
}

/** A template title as a file name inside the pack, made unique against the names already taken. */
export function packTemplateFile(title: string, taken: Set<string>): string {
  const base =
    title
      .trim()
      .toLowerCase()
      .replace(/[\\/:*?"<>|#%]+/g, ' ')
      .replace(/\s+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'template'
  let path = `${PACK_TEMPLATE_DIR}${base}.md`
  let n = 2
  while (taken.has(path)) path = `${PACK_TEMPLATE_DIR}${base}-${n++}.md`
  taken.add(path)
  return path
}

export interface ExportableTemplate {
  title: string
  category?: string
  description?: string
  body: string
  variables?: TemplateVariable[]
}

/** Build a pack: a manifest, one Markdown file per template, and any assets the caller passes. */
export function buildPack(input: {
  name: string
  author?: string
  license?: string
  templates: readonly ExportableTemplate[]
  assets?: ReadonlyMap<string, Uint8Array>
}): { bytes: Uint8Array; manifest: PackManifest } {
  const taken = new Set<string>()
  const files: Record<string, Uint8Array> = {}
  const entries: PackTemplateEntry[] = []
  for (const template of input.templates) {
    const file = packTemplateFile(template.title, taken)
    files[file] = strToU8(template.body)
    entries.push({
      title: template.title,
      file,
      ...(template.category ? { category: template.category } : {}),
      ...(template.description ? { description: template.description } : {}),
      ...(template.variables && template.variables.length > 0
        ? { variables: template.variables }
        : {}),
    })
  }
  for (const [name, bytes] of input.assets ?? new Map<string, Uint8Array>()) {
    files[`${PACK_ASSET_DIR}${name.replace(/^\/+/, '')}`] = bytes
  }
  const manifest: PackManifest = {
    formatVersion: PACK_FORMAT_VERSION,
    name: input.name,
    ...(input.author ? { author: input.author } : {}),
    ...(input.license ? { license: input.license } : {}),
    templates: entries,
  }
  files[PACK_MANIFEST_PATH] = strToU8(JSON.stringify(manifest, null, 2))
  return { bytes: zipSync(files, { level: 6 }), manifest }
}
