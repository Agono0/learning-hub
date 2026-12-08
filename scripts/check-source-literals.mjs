#!/usr/bin/env node
/**
 * Source-literal gate: a change that adds user-visible English to a component or a page fails here,
 * and the fix is to put the sentence in the catalog and render it through `t()`.
 *
 * Why this exists: nothing in this repository fails on English copy that was never a key.
 * `check-copy-literals` reads test files only, and `check-i18n-keys-used` can only speak about keys
 * that already exist, so a hardcoded sentence in a `.tsx` file is invisible to both. The worked
 * example is `apps/web/app/audio-commute/page.tsx`, which carried six such strings in a surface that
 * was otherwise keyed.
 *
 * The check is diff-scoped on purpose, and it carries no baseline. A whole-tree run reports the
 * existing backlog - a heuristic count of it is in the thousands - and a gate that is noise gets
 * muted within a day. So this reads only the lines a branch added or changed, in the source files it
 * touched. Nothing already in the tree is reported, and no baseline file is needed, which also means
 * no baseline can go stale.
 *
 * What it does carry is `scripts/source-literals-allow.json`: entries of `{file, text, reason}` that
 * let one line through, each with a written reason, printed on every run as `suppressed` so the
 * exception is visible rather than silent. Two rules keep it from becoming the baseline this gate
 * refuses to keep: an entry with no reason fails the run, and an entry that matches nothing fails it
 * too. It is keyed on the file and the literal text, not a line number, so a line that moves keeps
 * its entry and a line that changes its text loses it. The file is empty today: its four entries were
 * all code shapes that the construct scan now reads as code, and the mechanism stays for the case
 * that has no shape to key on.
 *
 * What it reads on a line:
 * - a JSX text node whose text sits between `>` and `<` on the same line;
 * - a line of bare JSX text, which is the multi-line shape: no `<`, `>`, `{`, `}`, `=` or `;` on it,
 *   and prose rather than code;
 * - the attribute literals `placeholder`, `aria-label`, `title`, `alt` and `label`, with a boundary
 *   so that `subtitle=` is not read as `title=`.
 *
 * What it will not catch, stated because the next person will assume otherwise:
 * - a sentence built by interpolation or assembled from fragments, because a `{` in the literal
 *   makes it a template rather than copy;
 * - copy passed as a prop or a config value from another module;
 * - a one-word label (`'Save'`), because a single token is indistinguishable from an enum value and
 *   firing on those is what gets a gate muted;
 * - a developer-facing string that happens to read like copy (a log line, a test id);
 * - a string thrown as a `TypeError`, `RangeError`, `ReferenceError`, `SyntaxError`, `URIError`,
 *   `EvalError` or `AggregateError`, which is what #5140's `throw new TypeError('pageScope needs the
 *   need: omitting it falls back to read access')` is: a contract violation for whoever calls the
 *   function, and it reaches a log or a stack trace rather than a screen. Two classes are outside
 *   this carve-out on purpose. Plain `Error` carries form-validation copy that renders in this tree
 *   (`new Error('Enter a whole number.')` in components/exam-prep/types.ts, shown through
 *   `prep.error.message` in ExamPrepStudio.tsx), and an app's own class is the HTTP body a client
 *   reads back (`apps/web/src/lib/api.ts` answers with `jsonError(err.status, err.message, ...)` and
 *   `apps/web/src/lib/l7-api.ts` reads `json.error`), so `new ApiError(403, 'A key cannot export or
 *   restore the database. Use a signed-in session.')` stays a finding, multi-line or not;
 * - class-name strings, which are excluded by shape: a run of lowercase hyphenated tokens with no
 *   capital letter and no sentence punctuation is a Tailwind class list, not a sentence. A token
 *   behind a variant prefix counts as one token, including the arbitrary variants the touch-target
 *   work needs (`[@media(pointer:coarse)]:min-h-11`), which is what this shape used to miss;
 * - a prose line inside a multi-line template literal, which reads as JSX text to this heuristic.
 *
 * Four shapes are read as constructs rather than as lines, because a line that is part of one is not a
 * literal however much it reads like prose:
 * - a member of a multi-line `import { ... }` list (`type ArenaChallenge,`),
 * - a property of a multi-line object literal (`count: d?.reviews ?? 0,`), which is a key and a
 *   value, not a sentence,
 * - a call expression (`void findPairRef.current(pair.from, pair.to)`, `mode.on('change', redraw),`),
 *   which is a callee and its arguments, and
 * - a bracketed list of bare identifiers (`[mode, arc]`), which is a dependency array.
 *
 * The last two are the shapes the allowlist used to carry, one entry at a time. A call whose argument
 * is a sentence (`setMessage('Your card is due')`) is still copy and still fails, and so is a bracket
 * that holds quoted copy (`['Save', 'Cancel']`).
 *
 * Four more shapes are read as code because a landing was lost to each of them:
 * - a comment, which is removed before any shape test runs (`codeLines`): a block comment's last line
 *   does not start with `*` once it is trimmed past the star, and an apostrophe in `the caller's` is
 *   an opening quote to a per-line regex in a `.ts` file;
 * - a call with optional chaining in the callee (`void navigator.clipboard?.writeText(lensPrompt)`),
 *   and a `void` statement over a bare callee (`void membersAttempt`);
 * - a type expression or an operator chain (`boolean | Promise<boolean>`, `: value || null,`), which
 *   no sentence can carry, and a ternary arm over a member access (`: base.pomodoro.focusMinutes`);
 * - a `>` that ends an arrow or a call is not a tag's `>`, which is what made
 *   `() => boolean | Promise<boolean>` read as the text ` boolean | Promise`.
 *
 * Two kinds of file are out of scope rather than reported: a surface's own string module
 * (`aliases-strings.ts`, `form-strings.ts`) and the lane catalogs, because English in one of those is
 * copy in the place copy belongs. Both are filename shapes, not lists of paths.
 *
 * The second one is decided by a scan, not by the shape of the line: `Tip: Click the cross icon` and
 * `count: 12` are the same shape, and only the second one is inside an object. So the file is walked
 * once with a brace stack that knows which `{` is an object literal and which is a block, and a
 * `key: value` line is a property only when it sits inside the object one. A line that is JSX text
 * between a tag and a tag is copy wherever it sits, colon or not.
 *
 * A file that ends inside an import list fails the gate. That is not a style rule: an import list
 * that never closed is a construct that never closed, and every line under it was read as a member
 * rather than as copy. The check exists because the version of this file that first shipped the
 * import construct left 475 of them open and nothing said so.
 *
 * A line that starts with a JavaScript statement keyword is not read as prose either: `return
 * formatAppSize(bytes)` is a statement, and no JSX text node begins with `return` or `const`.
 *
 * Two modes, and the second one is a fallback, not a feature:
 * - with git able to answer, only added or changed lines under the source roots are read, against
 *   `--base` (default `origin/main`, or `CI_BASE`). The working tree counts too: an edit that is
 *   not committed yet is part of the change someone is looking at, and a gate that reads only
 *   commits prints zero files on a tree that has one;
 * - when git cannot answer (no such ref, a shallow clone, a tree that is not a repository), the gate
 *   says so on stdout and reads every source file instead. That is what lets the gate be exercised
 *   against a scratch tree in its own test; in a checkout with history it never runs.
 *
 * What a file is read as depends on its extension, and the difference is not cosmetic:
 * - a `.tsx` file is read for JSX text, the copy attributes, and a line that is one quoted string,
 *   which are the shapes copy takes in a component;
 * - a `.ts` file is read for any quoted string that is copy by shape. A server handler has no JSX,
 *   so before this rule every sentence in one was invisible: `'Please try again later'` inside a
 *   `NextResponse.json` body is the commonest hardcoded string in this repository and it was never
 *   scanned. Test files and `.d.ts` are out of scope in both, and so is every other extension.
 *
 * The run prints the base it resolved and what it examined, split by extension, on every run and
 * not only on failure. `0 changed source file(s)` reads as coverage, and the one thing a reader
 * has to be able to tell from that line is whether the gate looked at nothing or found nothing.
 *
 * Usage:
 *   node scripts/check-source-literals.mjs [--base origin/main] [--quiet]
 *
 * Exit 1 when a changed source line adds a hardcoded string, and when a file named by the diff
 * cannot be read.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))

/** The tree the gate reads: the real one, or a scratch tree when the harness sets LH_GATE_ROOT. */
export const ROOT = process.env.LH_GATE_ROOT
  ? resolve(process.env.LH_GATE_ROOT)
  : resolve(HERE, '..')

const TEST_FILE = /\.test\.(?:ts|tsx|mjs|js)$/
const SOURCE_DIRS = ['apps/web/app', 'apps/web/src', 'packages', 'scripts']

/**
 * Generated trees this gate does not read. The surface subsets are one module per surface per lane,
 * written by `scripts/gen-surface-catalogs.mjs`, and their content is catalog values: English copy in
 * the place copy belongs. Reading them reports the catalog as hardcoded copy, which is the one thing
 * it is not. `knip.json` ignores the same path for the same reason.
 */
const GENERATED_DIRS = [
  'apps/web/src/ui/lane-catalogs/',
  // The catalog tree is English copy in the place copy belongs: every value in it is a sentence a
  // person reads on a screen. Reading it reports the catalog as its own defect, which is why the
  // subsets above are excluded for the same reason.
  'packages/core/src/i18n/catalogs/',
]

/**
 * A surface's own string module: `aliases-strings.ts`, `form-strings.ts`, `offline-banner-strings.ts`.
 * English in one of these is copy in the place copy belongs - the file exists so a surface's words
 * live together - so a finding here is the gate reading its own subject as its defect. It is a
 * filename shape rather than a list of five paths: a new surface's catalog is covered the day it
 * lands, and nothing else has to be remembered.
 */
const STRINGS_MODULE = /(?:^|\/)(?:[\w-]+-)?strings\.ts$/

/** The attributes whose literal is rendered to a reader. */
export const COPY_ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'label']

const ATTR_LITERAL = new RegExp(
  `(?<![-\\w])(?:${COPY_ATTRS.join('|')})\\s*=\\s*(["'])((?:\\\\.|(?!\\1)[^\\\\])*)\\1`,
  'g',
)

/** The text between `>` and `<` on one line, which is a JSX text node when it carries no braces. */
const TEXT_NODE = />([^<>{}]+)</g

/**
 * A quoted string on the line. This is the shape copy takes in a `.ts` file, where there is no JSX
 * for the two rules above to read: a handler's `'Please try again later'`, an error body, a label in
 * a config object. A backtick template is not read here, because a `{` in it makes it a template
 * with an interpolation, and `isHardcodedCopy` refuses those.
 */
const STRING_LITERAL = /(['"])((?:\\.|(?!\1)[^\\\n])*)\1/g

function unescape(text) {
  return text.replace(/\\(['"\\`])/g, '$1').replace(/\\n/g, '\n')
}

/**
 * Whether a string is copy a catalog could own.
 *
 * The exclusions are the whole point of this function; each one is a category that equals
 * user-visible text without being copy:
 * - fewer than two words, or no space at all: a status value, a test id, a single-word label;
 * - braces: a template with an interpolation in it, which this gate cannot judge;
 * - a URL, a path or an import specifier;
 * - a class list: every token lowercase, hyphenated or punctuated like a utility class, and no
 *   capital letter and no sentence punctuation anywhere, which is what separates `text-sm
 *   font-medium` from `Save your changes`. See `isClassList` for the token shape, and for why a
 *   list that sits on its own line as a quoted argument is read with its quotes off;
 * - a call or an expression that leaked through the text-node match (`t('x')`, `format(n)`).
 */
export function isHardcodedCopy(raw) {
  const text = raw.trim()
  if (text.length < 3 || text.length > 300) return false
  if (!/\s/.test(text)) return false
  if (/[{}]/.test(text)) return false
  if (/https?:\/\/|^\/|^\.\/|^@\//.test(text)) return false
  if (/^\$|^&/.test(text)) return false
  if (/\b(?:t|k|c)\(/.test(text)) return false
  const words = text.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []
  if (words.length < 2) return false
  if (!/[A-Z]/.test(text) && !/[.,!?;:]/.test(text)) return false
  if (isClassList(text)) return false
  return true
}

/**
 * The token shape of a Tailwind class list: an optional run of variant prefixes, then the utility.
 *
 * The variant prefix is the part this shape exists for. `sm:` and `dark:` are a word and a colon,
 * but `[@media(pointer:coarse)]:min-h-11` is a bracketed arbitrary variant, and `@media(...)` is a
 * whole at-rule: brackets, parentheses and an `@`, none of which a bare utility carries. A shape
 * that read only lowercase hyphenated runs therefore called the correct markup prose, and the
 * coarse-pointer floor - the class the touch-target work adds to every control - is exactly that
 * markup. So a variant is read as a variant, and the utility behind it as a utility.
 *
 * The utility is a base of lowercase, digit, hyphen, dot, slash, percent and underscore characters,
 * then any number of bracketed or parenthesised groups (`transition-[color,fill]`,
 * `bg-(--hub-panel)`). A token that is only a group is not a utility: a line of lowercase prose
 * with a parenthetical in it stays copy, which is the case that would otherwise become a hole.
 */
const CLASS_VARIANT = String.raw`(?:[a-z0-9-]+|\[[^\]\s]*\]|@[a-z0-9-]+(?:/[a-z0-9-]+)?(?:\([^()\s]*\))?)`
const CLASS_UTILITY = String.raw`[a-z0-9\-./%_]+(?:\[[^\]\s]*\]|\([^()\s]*\))*`
const CLASS_LIST = new RegExp(
  `^(?:${CLASS_VARIANT}:)*${CLASS_UTILITY}(?:\\s+(?:${CLASS_VARIANT}:)*${CLASS_UTILITY})+$`,
)

/** A string literal as it sits alone on a line: `'a b c',` is the list `a b c`. */
const QUOTED_ARGUMENT = /^(['"`])([\s\S]*)\1,?$/

/**
 * Whether a string is a class list rather than copy.
 *
 * A list also reaches this gate as a lone quoted argument on a line of its own -
 * `'flex items-center px-2.5',` inside a `cx(...)` call - so the quotes and the trailing comma are
 * taken off before the shape test. That is not a new exemption: a lowercase run with no sentence
 * punctuation is already read as a class list without quotes, and a sentence keeps the capital
 * letter or the full stop that still catches it with them.
 */
export function isClassList(text) {
  const quoted = QUOTED_ARGUMENT.exec(text)
  return CLASS_LIST.test(quoted ? quoted[2].trim() : text)
}

/** The words that start a JavaScript statement, which no JSX text node can start with. */
const STATEMENT_START =
  /^(?:return|const|let|var|if|for|while|await|throw|export|import|type|interface|function|switch|case|default|else|try|catch|finally|do|new|delete|yield|async|class|enum|declare|break|continue)\b/

/** The keyword a call statement may carry in front of its callee, none of which is prose. */
const CALL_PREFIX = /^(?:void|await|return|yield)\s+/

/** A callee: a name, or a chain of member and index accesses, with no space anywhere in it. */
const CALLEE = /^[A-Za-z_$][\w$]*(?:(?:\??\.[A-Za-z_$][\w$]*)|(?:\[[^\]\s]*\]))*$/

/** Every quoted string on a line, whichever quote opened it. */
const ANY_QUOTED = /'[^']*'|"[^"]*"|`[^`]*`/g

/** A bare name, or a member chain, which is what a dependency array holds. */
const IDENTIFIER = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/

/**
 * Whether a whole line is a call expression rather than a sentence.
 *
 * `void findPairRef.current(pair.from, pair.to)` and `mode.on('change', redraw),` both reached the
 * allowlist as prose: no capital letter to key on, a comma, and more than one word. A callee with no
 * space in front of its parenthesis cannot be prose - `Save your work (optional)` has three - and a
 * line that ends in `)` is a statement rather than a line of text.
 *
 * A call that is one arm of a ternary is the same shape with the operator in front of it:
 * `? diffHistory(pageId, workspaceId, selected)` is an expression, and the operator is dropped before
 * the callee is read, exactly as the quoted ternary arm below is read for its value alone.
 *
 * The one thing this does not exempt is a call that carries copy. `setMessage('Your card is due')`
 * is a sentence in an argument list, so a quoted argument that reads as copy keeps the line a
 * finding, which is the case this gate exists for.
 */
export function isCallExpression(text) {
  const line = text
    .trim()
    .replace(CALL_PREFIX, '')
    .replace(/^[?:]\s+/, '')
    .replace(/[,;]$/, '')
  if (!/\)$/.test(line)) return false
  const open = line.indexOf('(')
  if (open <= 0) return false
  if (!CALLEE.test(line.slice(0, open))) return false
  for (const match of line.matchAll(ANY_QUOTED)) {
    if (isHardcodedCopy(match[0].slice(1, -1))) return false
  }
  return true
}

/**
 * Whether a whole line is a bracketed list of bare identifiers rather than a sentence.
 *
 * `[mode, arc]` is a `useEffect` dependency array: two identifiers and a comma, which the word count
 * and the comma read as copy. A bracket holding a quoted string is not this shape - `['Save',
 * 'Cancel']` is copy in a list and stays a finding - and neither is prose in brackets, because
 * `[Save your work]` is not one identifier.
 */
export function isIdentifierList(text) {
  const line = text.trim().replace(/[,;]$/, '')
  if (!/^\[[\s\S]*\]$/.test(line)) return false
  const parts = line
    .slice(1, -1)
    .split(',')
    .map((part) => part.trim())
  if (parts.length < 2) return false
  return parts.every((part) => IDENTIFIER.test(part))
}

/**
 * Whether a whole line is a `void` statement over a callee with no arguments: `void membersAttempt`
 * is the bump-the-retry-counter idiom, and it carries no parenthesis for `isCallExpression` to see.
 * A `void` in front of anything else is not this shape, so `void sendTurn("give me a hint?")` keeps
 * its copy a finding.
 */
export function isVoidStatement(text) {
  const line = text.trim()
  if (!/^void\s+/.test(line)) return false
  return CALLEE.test(line.replace(/^void\s+/, '').replace(/[,;]$/, ''))
}

/**
 * Whether a whole line is a type expression or an operator chain rather than a sentence.
 *
 * `boolean | Promise<boolean>` is an annotation, `: e.target.value || null,` is a ternary arm and
 * `(draft.density as Density | undefined) ?? 'comfortable',` is an assertion. None of these can be
 * copy: no sentence carries `||`, `&&`, `??`, an arrow or a bare `|` between words, and `as` with a
 * capital after it is an assertion. `&` is deliberately not in the list - `Terms & Privacy` is copy.
 */
export function isTypeExpression(text) {
  if (/\|\||&&|\?\?|=>|\bas\s+[A-Z_$[]|(?:^|\s)\|(?:\s|$)/.test(text)) return true
  // A ternary arm over a member access is an expression too: `: base.pomodoro.focusMinutes`. An arm
  // that holds quoted copy (`? 'Could not copy the text.'`) is not this shape and stays a finding.
  return /^[?:]\s+[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+[,;]?$/.test(text.trim())
}

/** Whether a whole line is bare JSX text rather than code. */
export function isProseLine(line) {
  const text = line.trim()
  if (!text || text.length < 3) return false
  if (STATEMENT_START.test(text)) return false
  if (/[<>{};=]/.test(text)) return false
  if (/^\/\/|^\*|^\/\*|^\)|^\]|^\}|^,/.test(text)) return false
  // Code that carries no capital letter and a comma reads as prose to the word count. A call
  // expression and a bracketed list of identifiers are the two shapes that did; both are constructs
  // rather than lines, and both keep their copy a finding.
  if (isCallExpression(text) || isIdentifierList(text) || isVoidStatement(text)) return false
  // An optional-chained call, `onSelectBlock?.(pressed ? pressed.id : null)`, is a callee whose last
  // step is `?.` and then its arguments. The call shape above reads a callee ending in a name, so it
  // does not cover this one, and the line was reported as a sentence.
  if (/^[A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)*\??\.\s*\(/.test(text)) return false
  if (isTypeExpression(text)) return false
  // A bare ternary head, `weekly.isError ? (`: the dot makes two words and the `?` supplies the
  // punctuation, so the prose fallback reads a guard as a sentence. A line that ends by opening a
  // ternary branch is a construct, never copy (#6628).
  if (/\?\s*\($/.test(text)) return false
  return isHardcodedCopy(text)
}

/** A line inside a multi-line `import { ... }` list: a member name, never copy. */
export function opensImportBlock(line) {
  const text = line.trim()
  if (!/^import\b/.test(text)) return false
  return !/\bfrom\s+['"]/.test(text) && !/;\s*$/.test(text)
}

/** A line that can be a member of an import list: `name,`, `type Name,`, `x as y,`, `}`. */
const IMPORT_MEMBER = /^(?:\}|\*|(?:type\s+)?[A-Za-z_$][\w$]*(?:\s+as\s+[A-Za-z_$][\w$]*)?)\s*,?$/

/** The tail of an import list: `} from 'x'`. */
const IMPORT_TAIL = /\bfrom\s+['"]/

/**
 * Whether a line closes the import list it is in.
 *
 * Three ways, and the third is the one that matters: the list closes on its own specifier
 * (`} from 'x'`), on a `;`, and on any line that could not be a member of an import list. That last
 * one is the cap. Without it an import that never closes - a truncated file, a stray `{` in a
 * comment - would swallow every line after it and turn findings into silence, which is worse than
 * the false positives this change exists to remove.
 */
export function closesImportBlock(line) {
  const text = line.trim()
  if (IMPORT_TAIL.test(text) || /^['"]/.test(text) || /;\s*$/.test(text)) return true
  return !IMPORT_MEMBER.test(text)
}

/** A type expression: what may follow a member's `:` and nothing else. */
const TYPE_EXPR = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*(?:<[^<>]*>)?(?:\[\])?$/

/**
 * `padding?: number` is a member of an interface, not a sentence. The `?` is what marks it, and the
 * right-hand side is a type expression: no type has a space inside it, so a line whose right-hand
 * side is words (`note?: Click the cross icon`) is still read as prose.
 */
export function isTypeMember(line) {
  const text = line.trim()
  if (!text.includes('?')) return false
  const match = /^[A-Za-z_$][\w$]*\??\s*:\s*(.+?)[,;]?$/.exec(text)
  if (!match) return false
  return match[1].split(/\s*[|&]\s*/).every((part) => TYPE_EXPR.test(part.trim()))
}

/** The shape of a property line: `key: value`. Whether it *is* one depends on where it sits. */
export function isPropertyShape(line) {
  const text = line.trim()
  // A quoted key is a key: a feature-detection map writes its capability names that way
  // ('bidi-isolates': null, 'font-mark-positioning': measureMarkPositioning()), and the quote marks
  // are the only difference between that line and an unquoted property. The value still has to be
  // something other than whitespace, so a line that is only a quoted word stays a line.
  return (
    /^[A-Za-z_$][\w$]*\s*:\s*\S/.test(text) ||
    /^(['"]).+?\1\s*:\s*\S/.test(text) ||
    isTypeMember(line)
  )
}

/**
 * Which `{` this one is: an object literal, whose lines are properties, or a block, whose lines are
 * statements. The difference is the token in front of it, because nothing else tells them apart.
 *
 * `previous` is the last significant character of the file before this line, which is what a `{` at
 * the start of its own line is following: in `const rows = [\n  {`, that `{` opens an object.
 */
function openerKind(line, index, previous) {
  const before = line.slice(0, index).trimEnd()
  const prev = before === '' ? previous : before.slice(-1)
  if (prev === '') return 'block'
  if ('(,=:[?&|<{'.includes(prev)) return 'object'
  if (')>]};'.includes(prev)) return 'block'
  const word = /([A-Za-z_$][\w$]*)$/.exec(before)
  // `return {`, a destructuring pattern (`const {`), an assertion (`as {`) and `readonly {` all
  // open a value or a type literal rather than a block.
  if (
    word &&
    ['return', 'yield', 'default', 'const', 'let', 'var', 'as', 'satisfies', 'readonly'].includes(
      word[1],
    )
  ) {
    return 'object'
  }
  // A type literal: `export interface Props {` and `enum Mode {` hold members, not statements.
  if (/^\s*(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:interface|enum)\b/.test(line))
    return 'object'
  return 'block'
}

/**
 * Advances the brace stack over one line, skipping strings, template literals and comments so that a
 * `{` in copy or in a regular expression is not read as a construct.
 */
function scanLine(line, state, stack) {
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (state.blockComment) {
      if (ch === '*' && line[i + 1] === '/') {
        state.blockComment = false
        i += 1
      }
      continue
    }
    if (state.template) {
      if (ch === '\\') {
        i += 1
      } else if (ch === '`') {
        state.template = false
      } else if (ch === '$' && line[i + 1] === '{') {
        stack.push('template')
        state.template = false
        i += 1
      }
      continue
    }
    if (ch === '/' && line[i + 1] === '/') return
    if (ch === '/' && line[i + 1] === '*') {
      state.blockComment = true
      i += 1
      continue
    }
    if (ch === "'" || ch === '"') {
      for (i += 1; i < line.length; i += 1) {
        if (line[i] === '\\') i += 1
        else if (line[i] === ch) break
      }
      continue
    }
    if (ch === '`') {
      state.template = true
      continue
    }
    if (ch === '{') {
      stack.push(openerKind(line, i, state.previous))
      state.previous = ch
      continue
    }
    if (ch === '}') {
      if (stack[stack.length - 1] === 'template') {
        stack.pop()
        state.template = true
      } else {
        stack.pop()
      }
      state.previous = ch
      continue
    }
    if (ch === '(') {
      stack.push('params')
      state.previous = ch
      continue
    }
    if (ch === ')' && stack[stack.length - 1] === 'params') {
      stack.pop()
      state.previous = ch
      continue
    }
    if (ch === '[') {
      stack.push('array')
      state.previous = ch
      continue
    }
    if (ch === ']' && stack[stack.length - 1] === 'array') stack.pop()
    if (!/\s/.test(ch)) state.previous = ch
  }
}

/**
 * What each line of a file sits inside: an import list, or the innermost `{` / `[` it is under.
 *
 * `openImportAtEof` is the assertion the caller makes: a file that ends here left a construct open.
 */
export function constructMap(src) {
  const lines = src.split('\n')
  const kinds = []
  const inImport = []
  const stack = []
  const state = { blockComment: false, template: false, previous: '' }
  let importOpen = false
  for (const line of lines) {
    const text = line.trim()
    if (importOpen) {
      if (text === '') {
        // A blank line is neither a member nor a closer: a file that ends here ended inside the list.
        inImport.push(true)
      } else if (!closesImportBlock(line)) {
        inImport.push(true)
      } else if (
        IMPORT_MEMBER.test(text) ||
        IMPORT_TAIL.test(text) ||
        /^['"]/.test(text) ||
        /;\s*$/.test(text)
      ) {
        // The list's own tail, which belongs to the list.
        inImport.push(true)
        importOpen = false
      } else {
        // A line that cannot be a member ends the list, and it is read as a line like any other.
        inImport.push(false)
        importOpen = false
      }
    } else if (opensImportBlock(line)) {
      inImport.push(true)
      importOpen = true
    } else {
      inImport.push(false)
    }
    kinds.push(stack.length > 0 ? stack[stack.length - 1] : null)
    scanLine(line, state, stack)
  }
  return { kinds, inImport, openImportAtEof: importOpen, depthAtEof: stack.length }
}

/**
 * Every line of a file with its comments removed, one entry per line.
 *
 * A comment can never be copy, and a comment is where prose is most likely to sit: a block comment's
 * last line (` * and one habit cannot mint an award per invented date.`) does not start with `*` once
 * it is trimmed past the star, an apostrophe in `the caller's offset` reads as an opening quote in a
 * `.ts` file, and a header comment describing the route is a paragraph. Reading those as findings is
 * the gate failing on its own subject, so the comments come out before any shape test runs.
 *
 * Quotes and template literals are kept: a string's content is the thing this gate reads. A block
 * comment and a multi-line template both carry state across lines, which is why this is one pass over
 * the file and not a regex per line.
 */
export function codeLines(src) {
  const out = []
  let block = false
  let template = false
  for (const line of src.split('\n')) {
    let text = ''
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i]
      if (block) {
        if (ch === '*' && line[i + 1] === '/') {
          block = false
          i += 1
        }
        continue
      }
      if (template) {
        text += ch
        if (ch === '\\') {
          if (i + 1 < line.length) {
            text += line[i + 1]
            i += 1
          }
          continue
        }
        if (ch === '`') template = false
        continue
      }
      if (ch === '/' && line[i + 1] === '/') break
      if (ch === '/' && line[i + 1] === '*') {
        block = true
        i += 1
        continue
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        const quote = ch
        let closed = false
        text += ch
        for (i += 1; i < line.length; i += 1) {
          const c = line[i]
          text += c
          if (c === '\\') {
            if (i + 1 < line.length) {
              text += line[i + 1]
              i += 1
            }
            continue
          }
          if (c === quote) {
            closed = true
            break
          }
        }
        if (!closed && quote === '`') template = true
        continue
      }
      text += ch
    }
    out.push(text)
  }
  return out
}

/**
 * Whether a line is JSX text among JSX children, which is copy wherever it sits.
 *
 * A text child is marked by its neighbours: a tag or an expression container above (`>` or `}`),
 * and another child below. That child below can be a tag or an expression container, because
 * `Micro: the micro view` followed by `{value}` is the same text as one followed by `</span>`.
 * Reading only the tag shape is how a sentence that ended in an interpolated value went silent
 * while the same sentence before a closing tag was read.
 */
function isJsxTextLine(lines, index) {
  let above = index - 1
  while (above >= 0 && !lines[above].trim()) above -= 1
  let below = index + 1
  while (below < lines.length && !lines[below].trim()) below += 1
  if (above < 0 || below >= lines.length) return false
  return /[>}]\s*$/.test(lines[above].trim()) && /^[<{]/.test(lines[below].trim())
}

/** The hardcoded strings on one source line. */
/**
 * Where a line sits inside a `new …Error(` argument list, as `{ inside, openAt }`.
 *
 * `inside` is true when the line starts inside one (the message on its own line under
 * `throw new ApiError(`), and `openAt` is the index where one opens on this line, or -1. Strings are
 * blanked before the parens are counted so a `(` in a message does not move the depth.
 */
export function errorConstructionLines(lines) {
  const out = []
  let depth = 0
  // Only the language's own error classes. A message thrown as one of these is a programmer's
  // contract violation ("pageScope needs the need: omitting it falls back to read access"), and it
  // reaches a log or a stack trace. An app's own class is different: `new ApiError(403, 'A key
  // cannot export or restore the database. Use a signed-in session.')` is the HTTP body a client
  // reads back (apps/web/src/lib/api.ts returns jsonError(err.status, err.message, ...)), so its
  // message is copy and stays a finding.
  const OPEN =
    /\bnew\s+(?:Error|TypeError|RangeError|ReferenceError|SyntaxError|URIError|EvalError|AggregateError)\s*\(/g
  for (const line of lines) {
    const inside = depth > 0
    const bare = line
      .replace(/'(?:\\.|[^'\\])*'/g, "''")
      .replace(/"(?:\\.|[^"\\])*"/g, '""')
      .replace(/`(?:\\.|[^`\\])*`/g, '``')
    let openAt = -1
    for (let i = 0; i < bare.length; i += 1) {
      if (bare[i] === '(') {
        const head = bare.slice(0, i)
        if (
          /\bnew\s+(?:TypeError|RangeError|ReferenceError|SyntaxError|URIError|EvalError|AggregateError)\s*$/.test(
            head,
          )
        ) {
          if (depth === 0 && openAt === -1) openAt = i
          depth += 1
        } else if (depth > 0) depth += 1
      } else if (bare[i] === ')' && depth > 0) {
        depth -= 1
      }
    }
    out.push({ inside, openAt })
  }
  return out
}

export function literalsOnLine(line, options = {}) {
  const found = []
  // A string thrown as an Error is a developer message: it reaches a log or a stack trace, never a
  // person's screen, so keying it through t() would be wrong. A line that starts inside a
  // `new …Error(` list is skipped whole, and on a line where one opens, every literal after it.
  if (options.inError) return found
  const errorAt = options.errorAt ?? -1
  const pastError = (index) => errorAt >= 0 && index >= errorAt
  const code = options.code ?? line.replace(/\/\/.*$/, '')
  // A `.ts` file has no JSX, so the shapes below are not shapes it can have. Reading them there
  // turns every call with a dot in it (`requireKeyHolds(principal, 'content.read')`) into a sentence
  // and every quoted registration key into copy - 1131 findings that are not copy, measured. Only
  // the string rule runs for `.ts`.
  if (options.stringsOnly) {
    // A module specifier is not copy: `import x from 'y'` and `export { x } from 'y'` both name a
    // module. Everything else on an `export` line is ordinary code, `export const message = '...'`
    // included, and that is exactly the line this rule exists to read.
    if (!/^\s*import\b/.test(code) && !/\bfrom\s+['"]/.test(code)) {
      for (const match of code.matchAll(STRING_LITERAL)) {
        if (pastError(match.index)) continue
        if (code[match.index + match[0].length] === ':') continue
        const text = unescape(match[2])
        if (isHardcodedCopy(text) && !found.some((hit) => hit.text === text)) found.push({ text })
      }
    }
    return found
  }
  for (const match of code.matchAll(ATTR_LITERAL)) {
    if (pastError(match.index)) continue
    const text = unescape(match[2])
    if (isHardcodedCopy(text)) found.push({ text })
  }
  for (const match of code.matchAll(TEXT_NODE)) {
    if (pastError(match.index)) continue
    // The `>` that opens a text node ends a tag. It does not end an arrow (`=>`), a call (`fn()`),
    // a union or a ternary arm, and those are the shapes that made `() => boolean | Promise<boolean>`
    // read as the text ` boolean | Promise`. A tag's `>` follows a name, a quote, a brace, a slash
    // or another `>`, and nothing else.
    const before = match.index > 0 ? code[match.index - 1] : ''
    if (before && '=)|(,:.?'.includes(before)) continue
    // A comparison is not a tag at either end. `min >= b.startMin && min < b.endMin` is a `>` and a
    // `<` with code between them, and it was reported as the copy `= b.startMin && min`. A tag's `>`
    // is never followed by `=`, and a `<` that closes a text node opens a tag: it is followed by a
    // name, `/`, `>` or `!`, never by a space, a digit or another operator.
    if (code[match.index + 1] === '=') continue
    const closeAt = match.index + match[0].length - 1
    if (!/[/A-Za-z>!]/.test(code[closeAt + 1] ?? '')) continue
    const text = unescape(match[1]).replace(/\s+/g, ' ').trim()
    if (isHardcodedCopy(text)) found.push({ text })
  }
  if (found.length === 0 && !options.inConstruct && errorAt < 0) {
    // A ternary arm on a line of its own is code, not a text node. `? 'optimal_flow'` is an operator
    // and a value: read together, the operator's `?` supplied the sentence punctuation and the
    // snake_case value supplied the words, so a union-typed prop in review/page.tsx was reported as
    // the copy `? 'optimal_flow'`. Read apart, the operator is dropped and the value is judged by
    // isHardcodedCopy, which is the rule that was always meant to decide.
    const arm = line.trim().match(/^[?:]\s*(['"`])([\s\S]*)\1,?$/)
    if (arm) {
      const value = unescape(arm[2]).trim()
      if (isHardcodedCopy(value)) found.push({ text: value })
      return found
    }
    // A line that is one quoted string, with or without a trailing comma, is read as the string it
    // holds: `'grid w-full ...',` is a class list, and the quotes are what kept the class-shape rule
    // in isHardcodedCopy from seeing it.
    const bare = line
      .trim()
      .replace(/^(['"])(.*)\1,?$/, '$2')
      .trim()
    if (isProseLine(bare)) found.push({ text: bare })
  }
  return found
}

/**
 * Whether a path is a source file this gate reads: `.ts` or `.tsx`, not a test and not a `.d.ts`.
 *
 * `.ts` was outside this gate until it was measured: the strings that matter most are the ones a
 * server handler answers with, and a handler has no JSX, so the gate's three `.tsx` shapes could
 * never see them. `check:source-literals` reported `0 changed source file(s)` on a branch whose
 * only change was a handler, which reads as coverage and was the opposite of it.
 */
export function isSourcePath(path) {
  return excludedReason(path) === null
}

/**
 * Which of this gate's own rules leaves a path out, or null when the gate reads it.
 *
 * The empty-range line names the rule per file, so a run that compared nothing says why rather than
 * only that it did: the rules are the gate's, applied on purpose, and a diff where one rule took
 * every file is the shape a bad pattern has.
 */
export function excludedReason(path) {
  if (path.endsWith('.d.ts')) return 'a .d.ts'
  if (STRINGS_MODULE.test(path)) return 'a strings module'
  if (GENERATED_DIRS.some((dir) => path.startsWith(dir))) return 'a generated subset'
  if (!/\.(?:ts|tsx|mjs|cjs)$/.test(path)) return 'not a source extension'
  if (TEST_FILE.test(path)) return 'a test file'
  return null
}

/**
 * The lines this branch added, per changed source file:
 * `{ 'apps/web/src/components/X.tsx': Set([12, 13]) }`.
 *
 * Returns `null` when git cannot answer, which the caller treats as "read the whole tree" rather
 * than "nothing changed": a gate that reads a failed diff as an empty one is a report, not a gate.
 */
export function changedSourceLines(base, root = ROOT) {
  const out = new Map()
  const git = (args) => {
    try {
      return execFileSync('git', args, {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      })
    } catch {
      return null
    }
  }
  const committed = git([
    'diff',
    '--unified=0',
    '--diff-filter=AM',
    `${base}...HEAD`,
    '--',
    ...SOURCE_DIRS,
  ])
  if (committed === null) return null
  parseDiff(committed, out)
  // The working tree is part of the change, and leaving it out is how a gate reports `0 changed
  // source file(s)` on a tree that has an uncommitted edit in it. `git diff HEAD` carries staged
  // and unstaged together. Untracked files are still not read: they have no HEAD side to diff
  // against, and inventing line numbers for them would be worse than saying what this reads.
  const working = git(['diff', '--unified=0', '--diff-filter=AM', 'HEAD', '--', ...SOURCE_DIRS])
  if (working !== null) parseDiff(working, out)
  return out
}

/** Merge one `git diff --unified=0` into `out`, keeping only the files this gate reads. */
function parseDiff(diff, out) {
  let file = null
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ b/')) {
      const path = line.slice('+++ b/'.length).trim()
      file = isSourcePath(path) ? path : null
      if (file && !out.has(file)) out.set(file, new Set())
      continue
    }
    if (!file) continue
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line)
    if (!hunk) continue
    const start = Number(hunk[1])
    const count = hunk[2] === undefined ? 1 : Number(hunk[2])
    for (let i = 0; i < count; i += 1) out.get(file).add(start + i)
  }
}

/**
 * Every file the diff touches, in scope or not, or `null` when git cannot answer. This is what lets
 * a run say `0 changed source file(s)` without implying it looked at nothing: the number beside it
 * is how much of the diff was outside the gate's scope.
 */
export function changedFileCount(base, root = ROOT) {
  try {
    const committed = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    const working = execFileSync('git', ['diff', '--name-only', 'HEAD'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    const names = new Set(
      [...committed.split('\n'), ...working.split('\n')].map((line) => line.trim()).filter(Boolean),
    )
    return names.size
  } catch {
    return null
  }
}

/** Every source file under the source roots (`SOURCE_DIRS`), relative to the tree. */
export function sourceFiles(root = ROOT) {
  const out = []
  const walk = (dir) => {
    if (!existsSync(dir)) return
    for (const name of readdirSync(dir)) {
      if (name === 'node_modules' || name === '.next' || name === 'out') continue
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (isSourcePath(path.slice(root.length + 1))) out.push(path.slice(root.length + 1))
    }
  }
  for (const dir of SOURCE_DIRS) walk(join(root, dir))
  return out
}

/**
 * Whether the same text already sits in the file at `base`, whitespace-normalized.
 *
 * A formatting pass is not a change of copy. `TaskDetail.tsx` is not prettier-clean, so running
 * prettier over it rewraps one long `description:` line; the rewrap lands the pre-existing sentence
 * on a line of its own, which is the bare-JSX-text shape, and the gate read that as a new hardcoded
 * string. The sentence was on main before the branch existed, so the honest question is not "is this
 * line new" but "is this sentence new", and the base file answers it. Whitespace is collapsed on
 * both sides because the rewrap is exactly a change of whitespace.
 */
export function textAlreadyInBase(base, file, text, root = ROOT) {
  let before
  try {
    before = execFileSync('git', ['show', `${base}:${file}`], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 64 * 1024 * 1024,
    })
  } catch {
    return false
  }
  const norm = (value) => value.replace(/\s+/g, ' ').trim()
  const wanted = norm(text)
  return wanted.length > 0 && norm(before).includes(wanted)
}

/** Findings for one file: hardcoded strings on the given lines, or on every line when none given. */
export function findingsFor(file, src, lines) {
  // A `.ts` file is read for its quoted strings and nothing else; `.tsx` keeps the three shapes it
  // has always had. See literalsOnLine for why the two extensions are not read the same way.
  const stringsOnly = !file.endsWith('.tsx')
  const found = []
  const source = codeLines(src)
  const map = constructMap(src)
  const errorLines = errorConstructionLines(source)
  // A file whose braces do not balance is a file this scan lost track of, so its kinds are not
  // trusted: every property-shaped line is read as a line again. More findings is the safe
  // direction; a construct that was never really there would be silence.
  const trusted = map.depthAtEof === 0
  source.forEach((line, index) => {
    const lineNumber = index + 1
    const kind = map.kinds[index]
    const inConstruct =
      map.inImport[index] ||
      (trusted &&
        (kind === 'object' || kind === 'params') &&
        isPropertyShape(line) &&
        !isJsxTextLine(source, index))
    if (lines && !lines.has(lineNumber)) return
    const error = errorLines[index] ?? { inside: false, openAt: -1 }
    for (const hit of literalsOnLine(line, {
      inConstruct,
      stringsOnly,
      code: line,
      inError: error.inside,
      errorAt: error.openAt,
    })) {
      found.push({ file, line: lineNumber, text: hit.text })
    }
  })
  return found
}

/** Source-shaped files under a source root that `isSourcePath` filters out, or `null` when git
 * cannot answer.
 *
 * The gate's scope has two halves: which roots it walks, and which files inside them it reads. A
 * diff can touch the first and miss the second - a test, a generated subset, a `.d.ts`, a surface's
 * strings module - and then `0 files compared` is not a clean tree, it is a run that could not
 * check what the branch changed (#5853's COULD-NOT-RUN).
 */
/** The files a diff touched under the gate's roots that its own rules excluded, with the rule. */
export function filteredSourceFiles(base, root = ROOT) {
  try {
    const git = (args) => {
      try {
        return execFileSync('git', args, {
          cwd: root,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
        })
      } catch {
        return null
      }
    }
    // The working tree counts as part of the change, the same way `changedSourceLines` reads it: a
    // branch whose only in-scope-looking edit is uncommitted is still a branch that asked this gate
    // about a file it does not read.
    const names = [
      git(['diff', '--name-only', `${base}...HEAD`, '--', ...SOURCE_DIRS]),
      git(['diff', '--name-only', 'HEAD', '--', ...SOURCE_DIRS]),
    ]
    return names
      .filter((text) => text !== null)
      .flatMap((text) => text.split('\n'))
      .map((line) => line.trim())
      .filter((path) => /\.[cm]?[jt]sx?$/.test(path) && !isSourcePath(path))
      .map((path) => ({ path, rule: excludedReason(path) }))
  } catch {
    return null
  }
}

function main(argv) {
  const baseFlag = argv.indexOf('--base')
  const base = baseFlag === -1 ? process.env.CI_BASE || 'origin/main' : argv[baseFlag + 1]
  const quiet = argv.includes('--quiet')

  const all = argv.includes('--all')
  const changed = all ? null : changedSourceLines(base)
  const wholeTree = changed === null
  const files = wholeTree ? sourceFiles() : [...changed.keys()]
  const tsxCount = files.filter((file) => file.endsWith('.tsx')).length
  const tsCount = files.filter((file) => file.endsWith('.ts')).length
  const scriptCount = files.length - tsxCount - tsCount
  const diffFiles = wholeTree ? null : changedFileCount(base)

  // Printed on every run, and `--quiet` silences only the closing line: the base the gate resolved
  // and what it read is the answer to "did this check look at anything", and a reader should not
  // have to run it twice to find out.
  console.log(
    all
      ? 'source-literals: --all, so every source file is read (no diff scope)'
      : wholeTree
        ? 'source-literals: git did not answer, so every source file is read (no diff scope)'
        : `source-literals: ${files.length} changed source file(s) against ${base} (${tsxCount} .tsx, ${tsCount} .ts${scriptCount ? `, ${scriptCount} .mjs/.cjs` : ''})` +
          (diffFiles === null ? '' : `, out of ${diffFiles} changed file(s) in the diff`),
  )
  if (!wholeTree && files.length === 0 && diffFiles) {
    console.log(
      `source-literals: nothing in scope - the diff touches ${diffFiles} file(s) and none of them is a .ts or .tsx file under ${SOURCE_DIRS.join(' or ')}`,
    )
  }

  const unclosed = []
  const scanned = files.flatMap((file) => {
    const path = join(ROOT, file)
    if (!existsSync(path)) return [{ file, line: 0, text: '(named by the diff, but not readable)' }]
    const src = readFileSync(path, 'utf8')
    if (constructMap(src).openImportAtEof) unclosed.push(file)
    return findingsFor(file, src, wholeTree ? null : changed.get(file))
  })

  // A sentence the base version of the same file already carried is not this branch's copy: a
  // formatter moved it, and reporting it tells the author their formatting pass added English.
  const rewrapped = []
  const findings = wholeTree
    ? scanned
    : scanned.filter((finding) => {
        if (finding.line === 0) return true
        if (!textAlreadyInBase(base, finding.file, finding.text)) return true
        rewrapped.push(finding)
        return false
      })

  for (const finding of rewrapped) {
    console.log(
      `${finding.file}:${finding.line}: not new - "${finding.text}" is already in ${base}'s copy of this file, re-wrapped by this change`,
    )
  }
  for (const file of unclosed) {
    console.log(
      `${file}: ends inside an import list - the construct never closed, so every line after it was read as a member rather than as copy`,
    )
  }

  const allowPath = join(ROOT, 'scripts/source-literals-allow.json')
  const allow = existsSync(allowPath) ? JSON.parse(readFileSync(allowPath, 'utf8')) : []
  const allowProblems = []
  const used = new Set()
  const suppressed = []
  const real = []
  for (const finding of findings) {
    const entry = allow.find((e) => e && e.file === finding.file && e.text === finding.text)
    if (!entry) {
      real.push(finding)
      continue
    }
    if (typeof entry.reason !== 'string' || entry.reason.trim() === '') {
      allowProblems.push(
        `${entry.file}: the allowlist entry for "${entry.text}" carries no reason. A suppression without a reason is a baseline with extra steps.`,
      )
      real.push(finding)
      continue
    }
    used.add(entry)
    suppressed.push({ finding, reason: entry.reason.trim() })
  }
  const inScope = new Set(files)
  for (const entry of allow) {
    if (used.has(entry)) continue
    // Only a file this run actually read can make its entry stale. The gate is diff-scoped, so on
    // most runs the allowlisted file is not in the diff at all and its finding cannot be seen; that
    // is not the entry outliving its finding. A whole-tree run reads every file, and there an
    // unmatched entry is stale and fails.
    if (!inScope.has(entry.file)) continue
    allowProblems.push(
      `${entry.file}: the allowlist entry for "${entry.text}" matched nothing in this run, and the file was read. Remove it: an entry that outlives its finding is the baseline this gate refuses to keep.`,
    )
  }

  for (const { finding, reason } of suppressed) {
    console.log(`${finding.file}:${finding.line}: suppressed "${finding.text}" - ${reason}`)
  }
  for (const finding of real) {
    console.log(
      `${finding.file}:${finding.line}: hardcoded string "${finding.text}" - key it and render it through t()`,
    )
  }
  for (const problem of allowProblems) console.log(problem)

  if (real.length > 0) {
    console.log(
      `\nsource-literals: ${real.length} hardcoded string(s) added in the ${files.length} file(s) this run read. Put the sentence in the catalog and render it through t().`,
    )
    return 1
  }
  if (allowProblems.length > 0) {
    console.log(
      `\nsource-literals: ${allowProblems.length} problem(s) in scripts/source-literals-allow.json.`,
    )
    return 1
  }
  if (unclosed.length > 0) {
    console.log(`\nsource-literals: ${unclosed.length} file(s) end inside an import list.`)
    return 1
  }

  if (files.length === 0) {
    // Nothing was compared, and the exit depends on which kind of nothing it was. Three cases:
    //
    // 1. The range cannot be determined: no base, a broken caller, an unparseable diff. Exit 2. A
    //    gate that does not know what to compare must not answer.
    // 2. The range is real and empty because this gate's own rules excluded every file the diff
    //    touched. Exit 0, and the line names each file, the rule that took it and the count per
    //    rule: one rule taking a whole diff is the shape a bad pattern has. #5853 made this exit 2;
    //    that protection lives in the line now, which is where it belongs.
    // 3. A repo-wide scan that finds none of the thing that must always exist. That is not a diff
    //    at all, and an empty result there means the tool broke or a root moved, so it stays exit 2
    //    and the line names what it scanned. `check:asset-paths` and `check:key-route-ratchet` are
    //    this case, and reading them as case 2 is the mistake to avoid.
    const excluded = wholeTree ? [] : filteredSourceFiles(base)
    if (excluded && excluded.length > 0) {
      // The gate read the diff and applied its own rules to every file in it, and they all said no.
      // That is not "could not run": exit 2 is for a range that cannot be determined, and this one
      // was determined. What a broken pattern would look like is one rule taking a whole diff, so
      // the line names each rule and how many files it took, and says so when there is only one.
      const byRule = new Map()
      for (const { rule } of excluded) byRule.set(rule, (byRule.get(rule) ?? 0) + 1)
      const counts = [...byRule].map(([rule, n]) => `${n} ${rule}`).join(', ')
      console.log(
        `source-literals: 0 files compared against ${base}. The diff touched ${excluded.length} file(s) under ${SOURCE_DIRS.join(', ')} and this gate's own rules excluded every one: ${counts}.`,
      )
      for (const { path, rule } of excluded) console.log(`source-literals:   ${path} - ${rule}`)
      if (byRule.size === 1)
        console.log(
          `source-literals: one rule accounted for every exclusion in this diff (${counts}), which is the shape a bad pattern has; the files above are what it took.`,
        )
      console.log(
        'source-literals: this is not a verdict on the tree, and not a failure: run with --all to read every source file.',
      )
      return 0
    }
    // A diff that touched nothing under the gate's roots: a real range, empty, and the reason is
    // that there was nothing of this kind in it.
    const note = `source-literals: 0 files compared against ${base}, because the diff touched no file under ${SOURCE_DIRS.join(', ')}. That is not a verdict on the tree; run with --all to read every source file.`
    console.log(process.env.GITHUB_ACTIONS ? `::notice::${note}` : note)
    return 0
  }
  // The count is in the verdict line, not only in the header: a run that read nothing and a run
  // that read the tree both end in the same words otherwise, and that zero has been misread here
  // once already.
  if (!quiet) {
    console.log(
      `source-literals: no new hardcoded strings in the ${files.length} file(s) this run read`,
    )
  }
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  process.exit(main(process.argv.slice(2)))
}
