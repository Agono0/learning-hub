#!/usr/bin/env node
/**
 * Asset-path gate: a root-absolute path literal in the web app's own source has to name a file that
 * exists under `apps/web/public`.
 *
 * Why this exists. `/icons/icon-192.png` survived at three call sites while ten others used
 * `/icon-192.png`, and nothing failed: the wrong three were string literals in `.ts` files, so the
 * bundler never resolved them, `tsc` had nothing to check, and the only place the path is read is a
 * notification icon at run time, where a 404 is a silent blank square. Nothing in this repository
 * compares a URL a file writes down against the tree that serves it. This does.
 *
 * What it reads. Every string literal in a `.ts`/`.tsx` file under the source roots below, kept when
 * the literal is root-absolute (one leading `/`, not `//`), carries no whitespace, and ends in an
 * extension from {@link ASSET_EXTENSIONS}. A query or fragment is stripped before the file is
 * looked up, so `/icon.svg?v=2` is judged on `/icon.svg`. Comments are not read, and a template
 * literal holding `${...}` is skipped, because its value is not known until run time.
 *
 * What it will not catch, stated because the next person will assume otherwise:
 * - a path assembled at run time - concatenation, interpolation, `join(...)`, a constant imported
 *   from another module, a value passed as a prop, or a row read out of JSON. This gate reads
 *   literals, and a literal is the only shape it can resolve without running the app;
 * - an extension outside the list. Media, fonts and images are here because those are the files a
 *   URL points at; `.json`, `.html` and `.pdf` are left out on purpose, because the commonest
 *   literal of those shapes in this tree is a suggested filename in a form (`placeholder=
 *   "/learning-hub-sync.json"`), not a URL, and a gate that fires on that gets muted;
 * - a path with no extension, which is a route (`/capture/share`) and not a file under `public/`;
 * - a relative path (`./icon.svg`) or a bare module specifier, which the bundler does resolve;
 * - test files, which name paths on purpose to exercise a fallback (`/missing-icon.png` is a
 *   fixture, not a defect);
 * - what the app actually serves. A file that exists in `public/` and is shadowed by a route passes
 *   here, and a URL that a route serves rather than `public/` has no file to resolve against. That
 *   second case is what `scripts/asset-paths-allow.json` is for: an entry names the literal and
 *   says which route answers it. The allowlist follows the rule the source-literal gate keeps - a
 *   reason is required, an entry that matches nothing fails the run, and every suppressed literal
 *   is printed - so it stays a list of exceptions and cannot become a baseline.
 *
 * The file list comes from `git ls-files --cached --others --exclude-standard`, so a file that is
 * written but not yet committed is read too. When git cannot answer (a scratch tree, a tarball) the
 * gate walks the directory instead and says so on stdout.
 *
 * Exit 0 when every literal resolves. Exit 1 on a finding or an allowlist problem. Exit 2 when it
 * could not run at all - no source root, or no `apps/web/public` - because a gate that reads
 * nothing is not a pass.
 *
 * Run: node scripts/check-asset-paths.mjs
 * Cases: node --test scripts/check-asset-paths.test.mjs
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Where a literal may appear: the app's own source, and the route tree that declares its icons. */
export const SOURCE_ROOTS = ['apps/web/src', 'apps/web/app']

/** The folder a URL is resolved against. */
export const PUBLIC_ROOT = 'apps/web/public'

/** Exceptions, each with the route that answers the URL instead of `public/`. */
export const ALLOWLIST = 'scripts/asset-paths-allow.json'

/**
 * The extensions a URL in this app points at. `.json`, `.html` and `.pdf` are out: see the note on
 * suggested filenames in the header.
 */
export const ASSET_EXTENSIONS = new Set([
  'avif',
  'gif',
  'ico',
  'jpeg',
  'jpg',
  'mp3',
  'm4a',
  'ogg',
  'opus',
  'otf',
  'png',
  'svg',
  'ttf',
  'wav',
  'webm',
  'webp',
  'woff',
  'woff2',
])

const HERE = dirname(fileURLToPath(import.meta.url))

/** The tree the gate reads: this checkout, or a scratch tree when the harness sets LH_GATE_ROOT. */
export const ROOT = process.env.LH_GATE_ROOT
  ? resolve(process.env.LH_GATE_ROOT)
  : resolve(HERE, '..')

/**
 * Every string literal in a file, with the line it starts on. Comments are skipped; a template
 * literal that interpolates is reported as `dynamic` and never resolved, because its text is a
 * prefix rather than a path.
 */
export function literals(text) {
  const found = []
  let index = 0
  let line = 1
  while (index < text.length) {
    const char = text[index]
    if (char === '\n') {
      line += 1
      index += 1
      continue
    }
    if (char === '/' && text[index + 1] === '/') {
      while (index < text.length && text[index] !== '\n') index += 1
      continue
    }
    if (char === '/' && text[index + 1] === '*') {
      index += 2
      while (index < text.length && !(text[index] === '*' && text[index + 1] === '/')) {
        if (text[index] === '\n') line += 1
        index += 1
      }
      index += 2
      continue
    }
    if (char !== "'" && char !== '"' && char !== '`') {
      index += 1
      continue
    }
    const quote = char
    const startLine = line
    let value = ''
    let dynamic = false
    index += 1
    while (index < text.length && text[index] !== quote) {
      const next = text[index]
      if (next === '\\') {
        value += text[index + 1] ?? ''
        index += 2
        continue
      }
      if (next === '\n') {
        // A single- or double-quoted string ends at a newline; an unterminated one is a syntax
        // error the parser reports, not something to read as a path.
        if (quote === '`') {
          line += 1
          value += next
          index += 1
          continue
        }
        break
      }
      if (quote === '`' && next === '$' && text[index + 1] === '{') dynamic = true
      value += next
      index += 1
    }
    index += 1
    found.push({ value, line: startLine, dynamic })
  }
  return found
}

/** Whether a literal is a root-absolute URL that names a file this gate can look up. */
export function isAssetLiteral(value) {
  if (!value.startsWith('/') || value.startsWith('//')) return false
  if (/\s/.test(value)) return false
  const path = value.split('?')[0].split('#')[0]
  const match = /\.([A-Za-z0-9]+)$/.exec(path)
  return match !== null && ASSET_EXTENSIONS.has(match[1].toLowerCase())
}

/** The path part of a literal, without its query or fragment. */
export function pathOf(value) {
  return value.split('?')[0].split('#')[0]
}

/** Whether the file a literal names exists under the public folder. */
export function resolves(literal, root = ROOT) {
  const target = join(root, PUBLIC_ROOT, pathOf(literal))
  return existsSync(target) && statSync(target).isFile()
}

function isSourceFile(path) {
  if (!/\.tsx?$/.test(path)) return false
  if (/\.d\.ts$/.test(path)) return false
  if (/\.test\.tsx?$/.test(path)) return false
  return true
}

/** The source files to read: git's own list when it can answer, a directory walk when it cannot. */
export function sourceFiles(root = ROOT) {
  let listed = null
  try {
    const out = execFileSync(
      'git',
      ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...SOURCE_ROOTS],
      {
        cwd: root,
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    )
    listed = out.split('\0').filter((path) => path.length > 0)
  } catch {
    listed = null
  }
  if (listed === null) {
    console.log('asset-paths: git could not list the tree, so the source roots were walked instead')
    listed = []
    const walk = (directory) => {
      for (const entry of readdirSync(join(root, directory), { withFileTypes: true })) {
        const path = `${directory}/${entry.name}`
        if (entry.isDirectory()) walk(path)
        else listed.push(path)
      }
    }
    for (const sourceRoot of SOURCE_ROOTS) {
      if (existsSync(join(root, sourceRoot))) walk(sourceRoot)
    }
  }
  return listed.filter(isSourceFile).sort()
}

/** Findings for one file's text. Pure, so the cases can plant a literal without a tree. */
export function findingsIn(path, text) {
  const findings = []
  for (const literal of literals(text)) {
    if (literal.dynamic || !isAssetLiteral(literal.value)) continue
    if (resolves(literal.value)) continue
    findings.push({ file: path, line: literal.line, literal: literal.value })
  }
  return findings
}

/** The allowlist entries, and what is wrong with the list itself. */
export function readAllowlist(root = ROOT) {
  const path = join(root, ALLOWLIST)
  if (!existsSync(path)) return { entries: [], problems: [] }
  let parsed
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    return { entries: [], problems: [`${ALLOWLIST}: not JSON (${error.message})`] }
  }
  const entries = Array.isArray(parsed) ? parsed : parsed?.entries
  if (!Array.isArray(entries)) {
    return {
      entries: [],
      problems: [`${ALLOWLIST}: expected an object with an "entries" array of {literal, reason}`],
    }
  }
  const problems = []
  for (const entry of entries) {
    if (!entry || typeof entry.literal !== 'string' || entry.literal.length === 0) {
      problems.push(`${ALLOWLIST}: an entry has no literal`)
      continue
    }
    if (typeof entry.reason !== 'string' || entry.reason.trim().length < 20) {
      problems.push(
        `${ALLOWLIST}: the entry for "${entry.literal}" carries no reason. A suppression without a reason is a baseline with extra steps.`,
      )
    }
  }
  return { entries, problems }
}

export function main() {
  if (!existsSync(join(ROOT, PUBLIC_ROOT))) {
    console.log(
      `asset-paths: could not run - ${PUBLIC_ROOT} is not in this tree, so there is nothing to resolve against.`,
    )
    return 2
  }
  const files = sourceFiles(ROOT)
  if (files.length === 0) {
    console.log(
      `asset-paths: could not run - no .ts/.tsx file under ${SOURCE_ROOTS.join(', ')}, so nothing was compared.`,
    )
    return 2
  }

  const findings = []
  let examined = 0
  for (const file of files) {
    const text = readFileSync(join(ROOT, file), 'utf8')
    for (const literal of literals(text)) {
      if (!literal.dynamic && isAssetLiteral(literal.value)) examined += 1
    }
    findings.push(...findingsIn(file, text))
  }

  const { entries, problems } = readAllowlist(ROOT)
  const byLiteral = new Map(entries.map((entry) => [entry.literal, entry]))
  const kept = []
  const suppressed = []
  for (const finding of findings) {
    const entry = byLiteral.get(finding.literal)
    if (entry) suppressed.push({ ...finding, reason: entry.reason })
    else kept.push(finding)
  }
  const used = new Set(suppressed.map((finding) => finding.literal))
  for (const entry of entries) {
    if (used.has(entry.literal)) continue
    problems.push(
      `${ALLOWLIST}: the entry for "${entry.literal}" matched nothing in this run. Remove it: an entry that outlives its URL is a baseline this gate refuses to keep.`,
    )
  }

  for (const finding of kept) {
    console.log(
      `${finding.file}:${finding.line}: ${finding.literal} - nothing at ${PUBLIC_ROOT}${pathOf(
        finding.literal,
      )}. Point the literal at the file that is there, or allow it in ${ALLOWLIST} with the route that serves it.`,
    )
  }
  for (const finding of suppressed) {
    console.log(
      `suppressed ${finding.file}:${finding.line}: ${finding.literal} - ${finding.reason}`,
    )
  }
  for (const problem of problems) console.log(problem)

  if (kept.length > 0) {
    console.log(
      `\nasset-paths: ${kept.length} root-absolute asset literal(s) name no file under ${PUBLIC_ROOT}, out of ${examined} read in ${files.length} file(s).`,
    )
    return 1
  }
  if (problems.length > 0) {
    console.log(`\nasset-paths: ${problems.length} problem(s) in ${ALLOWLIST}.`)
    return 1
  }
  console.log(
    `asset-paths: ${examined} root-absolute asset literal(s) in ${files.length} file(s), every one resolves under ${PUBLIC_ROOT}` +
      (suppressed.length > 0 ? ` (${suppressed.length} allowlisted)` : ''),
  )
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  process.exit(main())
}
