/**
 * The path the diagnostics deep view imports, forwarded to the one engine.
 *
 * This module used to hold a second implementation of the device report. That implementation is
 * gone — two engines computing the same platform verdicts would drift, and nobody would know which
 * one was right — and what is left is the path itself, forwarding to `./platform-report`, which
 * `/settings/device` also renders.
 *
 * It stays rather than being deleted because a hole in the tree is worse than a forwarding line:
 * anything that names this path keeps working, and a reader who follows an old reference lands on
 * the surviving engine instead of a missing file. The logic is not duplicated here, and it must not
 * come back.
 */
export * from './platform-report'
