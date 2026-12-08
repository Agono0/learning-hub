/**
 * Deny by default (PRM-080). A principal with no grant gets nothing, an unknown capability is
 * denied for every role, and a body workspace id never widens what the principal can reach.
 *
 * The route inventory below is the declaration half: a route that is not listed and not
 * declared public fails the route-access test, so an undeclared route is caught before it
 * ships rather than served to whoever asks.
 */
export type GuardRole = 'owner' | 'admin' | 'editor' | 'commenter' | 'viewer' | 'none'

export type GuardDecision = 'allow' | 'deny_403' | 'deny_404'

export interface GuardInput {
  role: GuardRole
  /** The capability the route declares, or null when it declares none. */
  capability: string | null
  /** Capabilities the role holds. */
  granted: readonly string[]
  /** Whether the target the request names exists at all. */
  knownTarget: boolean
}

/**
 * The one decision. A missing capability, an unknown capability and a role of `none` all deny:
 * a known target answers 403, an unknown one answers 404 so the refusal cannot confirm existence.
 */
export function decideAccess(input: GuardInput): GuardDecision {
  const { role, capability, granted, knownTarget } = input
  const denial: GuardDecision = knownTarget ? 'deny_403' : 'deny_404'
  if (role === 'none') return denial
  if (!capability) return denial
  if (!granted.includes(capability)) return denial
  return 'allow'
}

/**
 * The workspace a request may touch: the one it names only when the principal belongs to it.
 * A body workspace id outside the memberships is ignored, never trusted (rule 4).
 */
export function resolveWorkspace(
  memberships: readonly string[],
  bodyWorkspaceId: string | null | undefined,
  fallback: string | null,
): string | null {
  if (bodyWorkspaceId && memberships.includes(bodyWorkspaceId)) return bodyWorkspaceId
  return fallback
}

/** Routes that answer without a principal, each with the reason it is public. */
export const PUBLIC_ROUTES: Readonly<Record<string, string>> = {
  'api/v1/telemetry/crash':
    'PUBLIC_BY_DESIGN: a crash report is sent by the app that just crashed, before or without any session - the page may never have had one, and the report is the only thing that outlives it. The route reads no session, answers 204 to every request, forwards nothing but the payload the client already redacted, and is rate-limited per address. It answers no workspace or learner data.',
  'api/platform/manifest':
    'PUBLIC_BY_DESIGN: the web app manifest is fetched by the browser and by an install prompt before any session exists, and it answers the same document to everyone - the app name, icons, start URL, scope and the two launcher shortcuts, never workspace or learner data',
  'api/calendar.ics/[token]':
    'a calendar app subscribes by address; it cannot send a session cookie, so the address is the credential',
  'api/f/[publicId]': 'a published form, opened by whoever holds the link',
  'api/courses/shared/[token]':
    'PUBLIC_BY_DESIGN: a shared course link is readable by whoever holds the token, before they have an account; the token is the only credential, and a withdrawn and an unknown link answer the same 404',
  'api/hooks/[pathToken]': 'an inbound webhook call, verified by its path token or signature',
  'api/capture/mail/inbound':
    'PUBLIC_BY_DESIGN: the mail provider delivers to a capture address before any session exists and cannot hold a cookie; the call is authenticated by the provider shared secret, compared in constant time (the per-address header only repeats the local part of the recipient and adds no credential), and a refusal is a code with no content',
  'capture/share-target':
    'PUBLIC_BY_DESIGN: the installed app shares into this route from the operating system, which posts multipart and cannot attach an Authorization header, and the app may be signed out at the moment of the share. It reads no session and answers no workspace or learner data: it writes only into a bounded temp handoff store and returns a redirect. The handoff id it mints is bound to a random owner cookie the response sets, and GET and DELETE refuse an id presented without it, so an id alone is not a capability',
  'api/f/[publicId]/submit':
    "PUBLIC_BY_DESIGN: a submission to a published form, sent by whoever holds the form link; the form's own schema decides what it accepts",
  'api/f/[publicId]/start':
    'PUBLIC_BY_DESIGN: a respondent begins a timed attempt on a published form, sent by whoever holds the form link and before they have any session; the publicId is the only credential. The handler reads nothing but that form, records one attempt row (only the hash of the attempt token is stored) and returns the token, deadline and time disclosure, never form content or other respondents data. It answers the same 404 for a draft or unknown form, 400 for an untimed form and 409 for a closed one.',
  'api/f/[publicId]/upload':
    'PUBLIC_BY_DESIGN: an upload attached to a published form submission, by whoever holds the form link',
  'api/f/[publicId]/draft':
    "PUBLIC_BY_DESIGN: a respondent saves their answers on a published form, sent by whoever holds the form link and before any session exists; the publicId is the only credential. The handler reads nothing but that form, refuses a timed form (a draft that outlives its clock is a way around the clock) and a form that is not accepting responses, stores one draft row bound to that form with only the sha256 hash of the token, and answers the token once. The answers are never readable from the publicId, and a token that belongs to another form is refused rather than rewritten.",
  'api/forms/draft':
    'PUBLIC_BY_DESIGN: a respondent resumes the draft they saved on a published form; the token is the credential - random, stored only as a sha256 hash, bound to the form it saved for, and expired by the retention the write applies. It travels in the body, never in the path, so it reaches no access log or referrer header, and the answer is that form id, those answers and the expiry, never another form and never anything about the workspace.',
  'api/forms/submission/[token]':
    'PUBLIC_BY_DESIGN: the confirmation token is the credential - issued once, stored hashed, and it is the only thing a submitter holds',
  'api/forms/submission/[token]/deletion-request':
    'PUBLIC_BY_DESIGN: the same confirmation token; a submitter asks the owner to delete their submission without an account',
  'api/forms/uploads/[hash]':
    'PUBLIC_BY_DESIGN: content-addressed by the sha256 of the bytes, served as an attachment with nosniff and the stored signed mime - knowing the hash means having the bytes',
  'api/f/[publicId]/plain':
    'PUBLIC_BY_DESIGN: a published form opened as plain HTML when JavaScript is off, read by whoever holds the form link',
  'api/f/[publicId]/submit-plain':
    "PUBLIC_BY_DESIGN: a plain-HTML submission to a published form, sent by whoever holds the form link; the form's own schema decides what it accepts",
  'api/f/[publicId]/embed':
    'PUBLIC_BY_DESIGN: a published form inside a frame the owner allowed, read by whoever holds the form link',
  'api/f/[publicId]/q/[fieldId]':
    'PUBLIC_BY_DESIGN: one question of a published form, embedded alone on a site the owner allowed',
  'api/embed/client.js':
    'PUBLIC_BY_DESIGN: the static script an embed loads from this origin; it carries no data',
  'api/auth/pair': 'redeems a one-time pairing secret; there is no session yet',
  'api/one-time/[id]/open':
    'a one time secret, opened by whoever holds the link and never linked to an account',
  'api/s/[publicId]': 'a published site page, opened by whoever holds the site link',
  'api/s/[publicId]/assets/[path]':
    'the address is the capability, a revocable random publicId, same as api/s/[publicId]',
  'api/s/[publicId]/databases/[databaseId]':
    'the address is the capability, a revocable random publicId, same as api/s/[publicId]',
  'api/share/[token]':
    'a share link is its own credential; an anonymous visitor has no session to present',
  'api/share/plan/view':
    'PUBLIC_BY_DESIGN: a plan share link is its own credential, the same rule as api/share/[token]; the token is random, stored only as a sha256 hash, a withdrawn and an unknown link answer the same 404, and the answer is the named payload buildSharedPayload produced (never a plan row, never a viewer count, which the schema has no column for). It reads a session when one is sent, for one question only - does this account hold an accepted invite on an invite-only share - and only to answer a read. It writes nothing.',
  'api/admin/invite-mail/events':
    'PUBLIC_BY_DESIGN: the mail system posts delivery events with no session; the route checks the x-learning-hub-mail-token header against LEARNING_HUB_MAIL_WEBHOOK_TOKEN and answers 503 while that variable is unset, so it never acts on an unproven caller',
  'api/s/[publicId]/plain':
    'PUBLIC_BY_DESIGN: a published site page, read as plain HTML when JavaScript is off',
  'api/s/[publicId]/plain/search':
    'PUBLIC_BY_DESIGN: a published site search, answered as a plain page',
  'api/s/[publicId]/sitemap.xml': 'a published site sitemap, served only when indexing is on',
  'api/s/[publicId]/robots.txt': 'the crawling rule for a published site, read by any crawler',
  'api/s/[publicId]/search':
    'a published site search, typed by whoever holds the site link; the answer holds published pages only',
  'api/verify/certificate':
    'a certificate check by code, opened without an account; it returns only the title, state, dates and an opted-in name, and is rate limited',
  'api/verify/exam-certificate':
    'PUBLIC_BY_DESIGN: an exam certificate check by code, opened without an account (spec 24.63 ARE-487, ARE-489); it answers valid, not_valid or revoked and nothing else, no learner name, workspace or attempt, and is rate limited per address',
  'api/auth/setup':
    'native first-run set-up; the handler itself refuses anything but an in-process call',
  'api/public/pages/[token]':
    'PUBLIC_BY_DESIGN: a published page read by whoever holds its address; the address is the whole credential (random, validated, expires and can be taken down), the response is only what buildPublicView produced with no comments, history or backlinks, a wrong, expired or taken-down address answers the same neutral 404, and reads are rate limited per client. It never requires a principal. It does read a session when one is sent, for one question only - does this reader hold a seat in the publishing workspace - and only to answer a read: a member is served the page, a reader with no seat is served only when the workspace allows guest sessions and otherwise gets that same neutral 404. It is not read-only: each read sweeps expired publications and rewrites the published-pages level meter for the workspaces they belonged to, and a read of one page past its date rewrites that meter too. Nothing else on this route writes.',
  'api/public/pages/[token]/report':
    'PUBLIC_BY_DESIGN: a visitor reports a published page without an account; the body is capped at 4 KB before it is read, three per-address and per-page rate caps apply, the reporter is stored only as a non-reversible key, and an unknown, expired or revoked address answers the same 404 as the reader',
  'api/invites/[token]':
    'PUBLIC_BY_DESIGN: an invitee opens the invite link before they have an account or a session; the token is the credential (random, stored only as a sha256 hash), and the answer is the link state, workspace name, role, inviter name, the invited email and the expiry, never page content; accepting the invite is a separate route that does require a principal',
}

/**
 * The second half of the inventory this file has always claimed to hold. The header above says
 * "the route inventory below is the declaration half", and until this table existed the only
 * inventory below it was the public list: a non-public route could be declared only by being made
 * public or by growing a baseline that says it can only shrink. This is where a guarded route
 * states its rule instead. `isDeclaredRoute` is the predicate for that three-state question;
 * `isPublicRoute` stays exactly as it was, because public is still its own question.
 *
 * Routes that are not public, each with the rule its handler already enforces before it answers
 * (PRM-080). `PUBLIC_ROUTES` says what may answer without a principal, and this says what a
 * guarded route refuses. An entry is a claim about the handler, so it is only written when the
 * handler's own code makes the refusal, not from a comment, and not for a route whose guard is
 * still to be built.
 */
export const GUARDED_ROUTES: Readonly<Record<string, string>> = {
  'api/preferences':
    "own data: theme, haptics and the collapsed sidebar groups of the caller, named by the verified actor rather than by the request, so a member session is admitted (allowMember) and no capability is asked for. An API key is refused (403 session_required) rather than admitted on identity alone: with no capability named, nothing else would bound it, and a key minted for a page scope must not write a person's preferences",
  'api/access/review':
    'admin-only: the handler calls requirePrincipal with members.read and then requireWorkspaceMember for the workspaceId in the query, which refuses a caller with no principal (401), a principal that does not hold members.read (403 capability_missing), and a caller with no seat in that workspace or a key pinned to another one (403 wrong_workspace). The snapshot is read for the workspace that check passed and every line is filtered by mayReadReviewLine, so the audiences - the list that says which items are wider than expected - are returned only to a caller who can manage members',
  'api/auth/seat':
    'per-learner, one bit: the handler calls requirePrincipal with allowMember, which refuses a caller with no principal (401) and admits any signed-in learner, owner or member. The answer is the seat alone - no actor id, no workspace, no capability list - so a member session can ask which panels to mount without being handed anything it could not already read, and nothing is written',
  'api/billing/quotes':
    'owner-only: GET calls requirePrincipal with billing.view and POST with billing.manage, neither with a member arm, and both resolve the workspace through resolveBillingWorkspace, which answers 403 wrong_workspace for a named workspaceId that is not one of the caller\'s own seats and 403 capability_missing for a principal that does not hold the capability. A role other than owner is refused 403 billing.quotes.owner_only before a quote is issued or accepted, so a commitment is recorded only for the workspace the caller holds the owner seat in',
  'api/elaborative-interrogation/cards':
    "per-learner: the handler calls requirePrincipal with content.edit, which refuses a caller with no principal (401) and a principal that does not hold content.edit (403 capability_missing). Every read and write is narrowed by inCallerWorkspace(cards.workspaceId, principal.workspaceId) and the deck is found or created under sameDeckWorkspace(principal.workspaceId), so a card is filed into the caller's own workspace and the card ids the update branch reaches come only from that filtered read",
  'api/admin/health':
    'admin-only: the workspace health summary reads meters, retention, webhook deliveries and the last backup across the workspace, so it requires a session and the members.read capability for that workspace',
  'api/admin/agreements':
    'admin-only: reading the accepted agreement version names who accepted it, so the read requires members.read; accepting one writes the workspace setting, so it requires settings.workspace for that workspace',
  'api/admin/limit-warnings':
    "admin-only: GET reads each metered plan limit with its numbers and POST records the owner's dismissal, so both require members.read for the workspace and a seat in it",
  'api/admin/invite-mail':
    "admin-only: GET reads each open invitation's mail delivery state and POST resends one, so GET requires members.read and POST requires members.invite for the workspace",
  'api/admin/workspace-rules':
    "admin-only: GET reads the suspension, deletion and terms state and the coarse member activity marker, so it requires members.read for the workspace and a seat in it; POST sets terms, pauses or lifts the owner's own pause, so it requires settings.workspace for that workspace",
  'api/scenes':
    'per-capability: the handler calls requirePrincipal with content.read for a read and content.edit for a write before it touches a scene, which refuses a caller with no principal (401), any principal that is not the owner (403 actor_not_owner), and a key whose scopes do not translate to the capability (403 capability_missing)',
  'api/scenes/[id]':
    'per-capability: the handler calls requirePrincipal with content.read for a read and content.edit for a write before it touches a scene, which refuses a caller with no principal (401), any principal that is not the owner (403 actor_not_owner), and a key whose scopes do not translate to the capability (403 capability_missing)',
  'api/scenes/order':
    'per-capability: the handler calls requirePrincipal with content.read for a read and content.edit for a write before it touches a scene, which refuses a caller with no principal (401), any principal that is not the owner (403 actor_not_owner), and a key whose scopes do not translate to the capability (403 capability_missing)',
  'api/scenes/slots':
    'per-capability: the handler calls requirePrincipal with content.read for a read and content.edit for a write before it touches a scene, which refuses a caller with no principal (401), any principal that is not the owner (403 actor_not_owner), and a key whose scopes do not translate to the capability (403 capability_missing)',
  'api/admin/members/import':
    'admin-only: the dry run classifies every address in a CSV against this workspace and creates nothing, but the classification names existing members and pending invites, so it requires the members.read capability for that workspace',
  'api/admin/members/import/commit':
    'admin-only: the commit sends invitations with roles, so it requires the members.read capability for that workspace and refuses rows the dry run classified as refusals',
  'api/platform/runtime':
    'owner-only: the report states what this device will do from the readings the browser sends and the queue it holds, and the outbox answers echo the writes back, so it requires a signed-in owner session (401 without a credential, 403 for any other principal) and writes nothing',
  'api/platform/capabilities':
    "owner-only: the report reads this device's platform facts, the due-card count and the settings the browser reports, and every preview echoes text the person typed, so it requires a signed-in owner session (401 without a credential, 403 for any other principal) and writes nothing",
  'api/marketplace/moderators':
    'owner-only (workspace rule 11): the handler refuses any principal that is not the install owner with a 403 owner_required, because this route grants and revokes the moderator allowlist and the allowlist cannot bootstrap itself',
  'api/nearby/conflicts':
    "owner-only: the handler calls requirePrincipal before it reads a body, which refuses a caller with no principal (401) and any principal that is not the owner (403 actor_not_owner); a sync conflict names this device's own prose disagreements with the peers it paired, and settling one chooses which side of this device's data won",
  'api/nearby/history':
    "owner-only: the handler calls requirePrincipal before it answers, which refuses a caller with no principal (401) and any principal that is not the owner (403 actor_not_owner); the sync history is this device's own record of what it sent and received, and POST prunes or clears it",
  'api/nearby/history/search':
    'owner-only: the handler calls requirePrincipal before it answers, which refuses a caller with no principal (401) and any principal that is not the owner (403 actor_not_owner); searching the sync history reads the same this-device record the list route reads',
  'api/chunks':
    'per-learner: the handler calls requirePrincipal with allowMember before it reads a body or touches the database, which refuses a caller with no principal (401); any signed-in learner, owner or member, reaches only the record keyed by their own principal.actorId and never by anything in the request, a key must hold study.state, and a write from a stale revision is refused with 409',
  'api/resurface':
    'per-learner: the handler calls requirePrincipal with allowMember before it reads a body or touches the database, which refuses a caller with no principal (401); any signed-in learner, owner or member, reaches only the record keyed by their own principal.actorId and never by anything in the request, a key must hold study.state, and a write from a stale revision is refused with 409',
  'api/nearby/preview':
    "owner-only: the handler calls requirePrincipal before it answers, which refuses a caller with no principal (401) and any principal that is not the owner (403 actor_not_owner); the preview reports what this device would send and predicts a merge against a change set, so it reads this device's own sync state",
  'api/review/practice':
    'per-capability: the handler calls requirePrincipal with content.read before it reads the card, which refuses a caller with no principal (401) and a principal that does not hold content.read (403 capability_missing); the answer is one card, read-only, and a key reaches it only through a page, row, deck, form or event scope',
  'api/vault/history':
    "per-capability: the handler calls requirePrincipal with vault.read before it reads a row, which refuses a caller with no principal (401) and a principal that does not hold vault.read (403 capability_missing); the answer is one item's version metadata and never a body, and the caller must hold a seat in the workspace the rows are keyed by",
  'api/vault/history/body':
    'per-capability: the handler calls requirePrincipal with vault.read before it reads the sealed body, which refuses a caller with no principal (401) and a principal that does not hold vault.read (403 capability_missing); the body is ciphertext the server cannot open, and the caller must hold a seat in the workspace the row is keyed by',
  'api/vault/history/sync':
    'per-capability: the handler calls requirePrincipal with vault.write before it writes a version, which refuses a caller with no principal (401) and a principal that does not hold vault.write (403 capability_missing); the count and the pin limit are applied by the store rather than taken from the request, and the caller must hold a seat in the workspace the rows are keyed by',
  'api/vault/history/pin':
    'per-capability: the handler calls requirePrincipal with vault.write before it pins, which refuses a caller with no principal (401) and a principal that does not hold vault.write (403 capability_missing); the pin limit is decided over the rows that exist, and the caller must hold a seat in the workspace they are keyed by',
  'api/vault/history/limit':
    "per-capability: the handler calls requirePrincipal with vault.write before it stores a count, which refuses a caller with no principal (401) and a principal that does not hold vault.write (403 capability_missing); the count is clamped to the range the vault rules allow and stored for the caller's own actor id, never for one named in the request",
  'api/vault/history/delete':
    'per-capability: the handler calls requirePrincipal with vault.write before it deletes, which refuses a caller with no principal (401) and a principal that does not hold vault.write (403 capability_missing); it deletes the versions of one item in the workspace the caller holds a seat in and touches nothing else',
}

/** True when a route path is declared, either public or guarded with a named rule. */
export function isDeclaredRoute(path: string): boolean {
  return (
    Object.prototype.hasOwnProperty.call(PUBLIC_ROUTES, path) ||
    Object.prototype.hasOwnProperty.call(GUARDED_ROUTES, path)
  )
}

/** True when a route path is declared public. */
export function isPublicRoute(path: string): boolean {
  return Object.prototype.hasOwnProperty.call(PUBLIC_ROUTES, path)
}
