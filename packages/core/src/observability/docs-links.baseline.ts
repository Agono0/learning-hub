/**
 * What the docs tree measures today, so the counts can only grow on purpose.
 *
 * The doc count and the link counts move with every lane that adds a document, so the ratchet does
 * not hold those; it holds the two numbers that mean something broke: a link that resolves nowhere
 * and an anchor that names a heading no longer there. Both are 0 at this commit, which is the point.
 */
export const DOCS_LINKS_BASELINE = {
  docs: 7486,
  relativeLinks: 181,
  anchorLinks: 79,
  brokenRelativeLinks: 0,
  unresolvedAnchors: 0,
} as const
