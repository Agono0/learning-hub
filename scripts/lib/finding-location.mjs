/**
 * Whether a gate's output points at a finding in `file`.
 *
 * A finding names its file at the start of a line, or with a `:line` after it. A path that appears
 * only because a rule message names it is not a finding on that path: `check:arg-order` closes by
 * naming `scripts/arg-order-baseline.json` in its advice, and comparing that bare substring against
 * the landing's touched files blamed every landing that updated the baseline for a red it had
 * inherited. The baseline was frozen exactly when the gate told you to edit it. Keep this a location
 * comparison; simplifying it back to a substring brings that deadlock straight back.
 *
 * This makes a location the only shape that counts, so a gate that reports a finding on a file as
 * prose with no colon will be read as inherited. That is the contract every gate here has to keep:
 * print `path:line` or `path:`. A gate that breaks it is a gate bug with a named consequence, not a
 * silent escape for a landing.
 */
export function outputNamesFinding(output, file) {
  return output.split('\n').some((line) => {
    const text = line.trim()
    return text.startsWith(file) || text.includes(`${file}:`)
  })
}
