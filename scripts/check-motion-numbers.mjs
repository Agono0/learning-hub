/**
 * Motion-numbers gate (MO-3) - run via `npm run check:motion-numbers`.
 *
 * Motion timing comes from the tokens in apps/web/app/globals.css (`--duration-press|fast|base|
 * slow|story`), never from a number typed at the call site. Two rules:
 *
 *   1. `duration-<digits>` and `duration-[<n>ms|s]` utilities fail. Use `duration-(--duration-base)`.
 *   2. An `infinite` animation fails unless it is one of the named loops in ALLOWED_LOOPS: breathe,
 *      glow-pulse, shimmer, and the three glass-field drift loops the ambient layer runs.
 *
 * Vendored library files (`apps/web/src/components/reactbits/**`) are not scanned: they are byte
 * identical to upstream and are never edited, so a source rule on them can only be satisfied by
 * breaking them. Their motion conformance is the app's gate at mount, not this scan.
 *
 * Existing offenders live in EXEMPTIONS below, one row per file and rule with the exact count. The
 * rows are a ratchet, not a licence: a file with MORE hits than its row fails (new debt), and a row
 * whose file has FEWER hits, or none, fails as stale. Fix the file, then delete or lower its row.
 * Do not add a row to get a green run.
 *
 * Only files git carries are read (`./lib/source-files.mjs`): the stylesheets the render harness
 * compiles are git-ignored build output whose numbers come from the sources this scan already
 * reads, and they exist only where someone ran the build.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sourceFileFilter } from './lib/source-files.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const EXTS = /\.(tsx|ts|css)$/
const SKIP = new Set(['node_modules', '.next', 'out', 'tests', 'dist'])
const ALLOWED_LOOPS = new Set([
  'breathe',
  'glow-pulse',
  'shimmer',
  // The ambient glass field (apps/web/app/globals.css, `.glass-field__wash--1..3`): three
  // deliberately slow drifts (46s, 61s, 74s) on one layer mounted behind all content. They are the
  // living background the design asks for by name, they carry no text, and `GlassField` gates them
  // on `useStillness()` so they never run under reduced motion, e-ink or the in-app switch. This is
  // a named allowance with a reason, not a stray loop.
  'glass-field-drift-1',
  'glass-field-drift-2',
  'glass-field-drift-3',
])

/**
 * Files that are never scanned: vendored library source, copied byte for byte. A style rule cannot
 * be applied to them without editing them, and editing them is what the vendoring rule forbids.
 */
const VENDORED = [/^apps\/web\/src\/components\/reactbits\//]

export const RULES = {
  'duration-number': (text) =>
    text.match(/(?<![\w-])duration-(?:\d+|\[[^\]\s]*\d(?:ms|s)\])(?![\w-])/g) ?? [],
  infinite: (text) => {
    const hits = []
    // Shorthand `<name> <duration> ... infinite` in CSS, a template literal or a string.
    const re = /([a-z][\w-]*)\s+(?:\$\{[^}]*\}|[\d.]+)m?s(?:\s+[\w.(),-]+)*?\s+infinite\b/g
    for (const m of text.matchAll(re)) {
      if (!ALLOWED_LOOPS.has(m[1])) hits.push(m[0])
    }
    // Tailwind arbitrary `animate-[name_2s_infinite]` and `[animation:...infinite]`.
    for (const m of text.matchAll(/animate-\[([^\]]*infinite[^\]]*)\]/g)) {
      if (!ALLOWED_LOOPS.has(m[1].split('_')[0])) hits.push(m[0])
    }
    return hits
  },
}

/** Existing offenders: [repo-relative file, rule, exact count]. Lower or delete as files are fixed. */
export const EXEMPTIONS = [
  ['apps/web/app/motivation/page.tsx', 'duration-number', 1],
  ['apps/web/app/review/page.tsx', 'duration-number', 1],
  ['apps/web/app/voice-tutor/page.tsx', 'duration-number', 1],
  ['apps/web/src/components/BreathingCoherenceStudio.tsx', 'duration-number', 4],
  ['apps/web/src/components/CommunityItemsPanel.tsx', 'duration-number', 3],
  ['apps/web/src/components/CopyrightPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/DeckOptionsSheet.tsx', 'duration-number', 1],
  ['apps/web/src/components/DesirableDifficultyStudio.tsx', 'duration-number', 1],
  ['apps/web/src/components/DualCodingStudio.tsx', 'duration-number', 1],
  ['apps/web/src/components/ElementInteractivityStudio.tsx', 'duration-number', 1],
  ['apps/web/src/components/EnforcementPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/GroupMessagesPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/GuildInvitesPanel.tsx', 'duration-number', 2],
  ['apps/web/src/components/GuildJoinRequestsPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/GuildReportsPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/GuildRolesPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/GuildWaitlistPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/InteractiveMindmapStudio.tsx', 'duration-number', 2],
  ['apps/web/src/components/MemoryPalace3DStudio.tsx', 'duration-number', 1],
  ['apps/web/src/components/ModerationLogPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/SafeguardingPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/SavedSearchesPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/SharedDecksPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/SleepConsolidationStudio.tsx', 'duration-number', 1],
  ['apps/web/src/components/SocialLimitsPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/StudyBuddiesPanel.tsx', 'duration-number', 3],
  ['apps/web/src/components/SubjectReportPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/TutorRequestsPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/TutorSessionsPanel.tsx', 'duration-number', 1],
  ['apps/web/src/components/TutorsPanel.tsx', 'duration-number', 2],
  ['apps/web/src/components/ambient/SceneScreen.tsx', 'duration-number', 2],
  ['apps/web/src/components/designer/SettingsForm.tsx', 'duration-number', 2],
  ['apps/web/src/components/focus/BreathingBreak.tsx', 'duration-number', 1],
  ['apps/web/src/components/online/ConnectionChip.tsx', 'duration-number', 1],
  ['apps/web/src/components/pages/designer/ChecklistBlock.tsx', 'duration-number', 3],
  ['apps/web/src/components/pages/designer/DeletePageUndo.tsx', 'duration-number', 2],
  ['apps/web/src/components/pages/designer/LinkWords.tsx', 'duration-number', 2],
  ['apps/web/src/components/template-runtime/TemplateRender.tsx', 'duration-number', 1],
  ['apps/web/src/components/template-studio/TemplateEditor.tsx', 'duration-number', 2],
  ['apps/web/src/components/template-studio/TemplateStudio.tsx', 'duration-number', 1],
  ['apps/web/src/ui/AdaptiveExamHUD.tsx', 'duration-number', 1],
  ['apps/web/src/ui/CardiacCoherenceHUD.tsx', 'duration-number', 1],
  ['apps/web/src/ui/CognitiveLoadMeter.tsx', 'duration-number', 3],
  ['apps/web/src/ui/ConceptInspectorHUD.tsx', 'duration-number', 2],
  ['apps/web/src/ui/ConceptSchemaHUD.tsx', 'duration-number', 1],
  ['apps/web/src/ui/CounterfactualHUD.tsx', 'duration-number', 2],
  ['apps/web/src/ui/DeliberatePracticeHUD.tsx', 'duration-number', 5],
  ['apps/web/src/ui/DesirableDifficultyHUD.tsx', 'duration-number', 1],
  ['apps/web/src/ui/ElementInteractivityHUD.tsx', 'duration-number', 4],
  ['apps/web/src/ui/EpistemicNetworkHUD.tsx', 'duration-number', 2],
  ['apps/web/src/ui/FadedScaffoldingHUD.tsx', 'duration-number', 3],
  ['apps/web/src/ui/LeitnerBox.tsx', 'duration-number', 1],
  ['apps/web/src/ui/Progress.tsx', 'duration-number', 2],
  ['apps/web/src/ui/ThresholdLiminalHUD.tsx', 'duration-number', 3],
  ['apps/web/src/ui/VectorInkPad.tsx', 'duration-number', 5],
]

export function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1')
}

/** Count rule hits in one text. */
export function countText(text) {
  const clean = stripComments(text)
  const out = {}
  for (const [rule, fn] of Object.entries(RULES)) {
    const n = fn(clean).length
    if (n > 0) out[rule] = n
  }
  return out
}

/** Hits per `file|rule` under the given directories. */
export function scan(dirs = [join(root, 'apps', 'web'), join(root, 'packages')]) {
  const out = {}
  const include = sourceFileFilter(root)
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue
      const p = join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (EXTS.test(e.name) && include(p)) {
        const rel = relative(root, p).split('\\').join('/')
        if (VENDORED.some((re) => re.test(rel))) continue
        const counts = countText(readFileSync(p, 'utf8'))
        for (const [rule, n] of Object.entries(counts)) out[`${rel}|${rule}`] = n
      }
    }
  }
  for (const d of dirs) walk(d)
  return out
}

/** Problems: new hits above an exemption (or none), and stale rows. */
export function problems(found, exemptions = EXEMPTIONS) {
  const allowed = {}
  for (const [file, rule, count] of exemptions) allowed[`${file}|${rule}`] = count
  const bad = []
  for (const [key, n] of Object.entries(found)) {
    const a = allowed[key] ?? 0
    if (n > a) bad.push({ key, kind: 'over', found: n, allowed: a })
  }
  for (const [key, a] of Object.entries(allowed)) {
    const n = found[key] ?? 0
    if (n < a) bad.push({ key, kind: 'stale', found: n, allowed: a })
  }
  return bad
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const found = scan()
  if (process.argv.includes('--print-rows')) {
    for (const [k, n] of Object.entries(found).sort()) {
      const [f, r] = k.split('|')
      console.log(`  ['${f}', '${r}', ${n}],`)
    }
    process.exit(0)
  }
  const bad = problems(found)
  if (bad.length === 0) {
    console.log(
      `motion-numbers: ok: ${Object.keys(found).length} exempted file rules, no new hard-coded motion numbers`,
    )
  } else {
    for (const b of bad) {
      const [file, rule] = b.key.split('|')
      console.error(
        b.kind === 'over'
          ? `motion-numbers: ${file}: ${b.found} ${rule} hit(s), ${b.allowed} allowed. Use a --duration-* token (or breathe/glow-pulse/shimmer for loops).`
          : `motion-numbers: stale exemption ${file} (${rule}): row allows ${b.allowed}, file has ${b.found}. Lower or delete the row.`,
      )
    }
    console.error(`motion-numbers: FAIL (${bad.length})`)
    process.exit(1)
  }
}
