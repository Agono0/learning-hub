/**
 * The rule for a preset that ends in a write (RUN.md, "What a shot may claim").
 *
 * A screenshot taken after a click proves the page drew something. Whether a write HAPPENED is a
 * claim about the request, and the only thing every stub can back is the recorded request: its
 * method, its path and its body. "The page sent a POST to /api/x with this body" holds against any
 * fixture. "It saved" holds only against a fixture that keeps state, and most here do not.
 *
 * So a preset whose interaction presses a write control, or whose check() says something was
 * saved, applied, deleted, added or accepted, must declare the requests it asserts:
 *
 *   writes: [{ state: 'delete', method: 'POST', path: '/api/cards/bulk',
 *              where: (body) => body.mode === 'apply' && body.action?.action === 'delete' }]
 *
 * A write the preset means to be REFUSED says `expectStatus: 400`; it then passes only when the
 * request was sent and answered with exactly that status.
 *
 * shoot.mjs reads the fixture's recorded calls after the shot and fails the run when a declared
 * write was never sent, was refused (status 400 or above), or did not match `where`. A preset that
 * reads only the UI says `readOnly: true`, which states it makes no write claim and which `lint`
 * below checks against the same source scan.
 *
 * The recorded calls come from the first of these the page defines, so a fixture only has to expose
 * one: window.__harnessCalls(), __sweepServer.calls(), cardsHarness.calls(), lessonHarness.calls(),
 * authoringReportHarness.calls(), discussionHarness.calls(), boardsShell.calls().
 */

/** A control or a claim that means the preset is about a write. */
const WRITE_CONTROL =
  /(apply|save|delete|remove|add (a )?card|add task|send|submit|create|confirm|accept|suspend|reopen|complete)/i
const WRITE_CLAIM = /(saved|applied|deleted|removed|created|accepted|added|suspended|confirmed)/i

/** Where the page's recorded requests live, in the page. Runs in the browser. */
export function readRecordedCalls() {
  const w = window
  const readers = [
    w.__harnessCalls,
    w.__sweepServer && w.__sweepServer.calls,
    w.cardsHarness && w.cardsHarness.calls,
    w.lessonHarness && w.lessonHarness.calls,
    w.authoringReportHarness && w.authoringReportHarness.calls,
    w.discussionHarness && w.discussionHarness.calls,
    w.boardsShell && w.boardsShell.calls,
  ]
  const read = readers.find((r) => typeof r === 'function')
  return read ? JSON.parse(JSON.stringify(read())) : null
}

/** Presets that write but declare nothing. Empty means every preset states what it asserts. */
export function lintPreset(name, preset) {
  const source = [preset.interact, preset.afterShot].filter(Boolean).map(String).join('\n')
  const check = preset.check ? String(preset.check) : ''
  const presses = source
    .split('\n')
    .filter((line) => /\.click\(|getByRole\('button'/.test(line) && WRITE_CONTROL.test(line))
  const claims = check.split('\n').filter((line) => WRITE_CLAIM.test(line))
  const declared = Array.isArray(preset.writes) && preset.writes.length > 0
  const problems = []
  // Neither `writes` nor `readOnly: true` is an unknown, and an unknown is red: the preset has not said
  // whether it can write, so nothing it shoots may be read as a proof about a write either way.
  if (!declared && preset.readOnly !== true)
    problems.push(
      `${name}: declares neither \`writes\` nor \`readOnly: true\`. Declare the requests it asserts, or mark it readOnly once a run shows it sends no write.`,
    )
  if ((presses.length || claims.length) && !declared && preset.readOnly !== true)
    problems.push(
      `${name}: presses a write control (${presses.length}) or claims a write (${claims.length}) ` +
        'but declares no `writes`. Assert the recorded request, or set `readOnly: true` if it makes no write claim.',
    )
  if (declared && preset.readOnly === true)
    problems.push(`${name}: declares both \`writes\` and \`readOnly\``)
  // `readOnly: true` says the preset makes no write claim, so the same scan that demands `writes`
  // must refuse it when the source presses a write control or claims a write. Without this it is a
  // bypass: set it, and a preset that deletes things passes with nothing asserted.
  if (preset.readOnly === true && (presses.length || claims.length))
    problems.push(
      `${name}: is marked \`readOnly: true\` but presses a write control (${presses.length}) or claims a write (${claims.length}). ` +
        'Declare the `writes` it asserts instead.',
    )
  for (const w of preset.writes || []) {
    if (!w.method || !w.path) problems.push(`${name}: a \`writes\` entry needs a method and a path`)
  }
  return problems
}

/** Does a recorded call satisfy a declared write? */
function matches(w, c) {
  return c.method === w.method && c.path === w.path && (!w.where || w.where(c.body))
}

/**
 * What the recorded calls fail to back for the state being shot, three ways:
 *  - declared but never sent: no recorded call matches the declared write;
 *  - declared and sent, but refused: every matching call came back 400 or above, which is not a write
 *    that happened;
 *  - sent but undeclared: a non-GET call this state made that no declared write covers, so a write
 *    happened that the preset never said it asserts.
 * The undeclared check runs for any preset that declares `writes` or `readOnly: true`; a `readOnly`
 * preset that sends any non-GET request fails here too.
 */
export function unbackedWrites(preset, state, recordedCalls, wire = []) {
  const failures = []
  // The page's own recorder, plus any write the browser sent that the recorder did not list.
  const extra = wire.filter(
    (x) => !(recordedCalls || []).some((c) => c.method === x.method && c.path === x.path),
  )
  const calls =
    recordedCalls === null && extra.length === 0 ? null : [...(recordedCalls || []), ...extra]
  const declared = (preset.writes || []).filter((w) => !w.state || w.state === state)
  for (const w of declared) {
    if (calls === null) {
      failures.push(
        `write ${w.method} ${w.path}: the page records no requests (expose window.__harnessCalls), so this write cannot be asserted`,
      )
      continue
    }
    const sent = calls.filter((c) => matches(w, c))
    if (sent.length === 0)
      failures.push(
        `write ${w.method} ${w.path}: no matching request was sent (${calls.length} recorded)`,
      )
    else if (w.expectStatus !== undefined) {
      // A refusal the preset means to provoke: the request must have been sent AND answered with
      // exactly this status, so a refusal that never came (or came as another status) fails.
      if (!sent.some((c) => c.status === w.expectStatus))
        failures.push(
          `write ${w.method} ${w.path}: expected status ${w.expectStatus}, got ${sent.map((c) => c.status)}`,
        )
    } else if (!sent.some((c) => c.status === undefined || c.status < 400))
      failures.push(
        `write ${w.method} ${w.path}: every matching request was refused (${sent.map((c) => c.status)})`,
      )
  }
  // Every preset is checked, declared or not: one that declares nothing and still sends a write fails.
  if (calls !== null) {
    for (const c of calls) {
      if (c.method === 'GET') continue
      if (!declared.some((w) => matches(w, c)))
        failures.push(
          `write ${c.method} ${c.path} was sent (status ${c.status}) but no \`writes\` entry declares it for state "${state}"`,
        )
    }
  }
  return failures
}
