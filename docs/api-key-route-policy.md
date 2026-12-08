# What bounds an API key on a route

A key is admitted by `requirePrincipal` on identity alone. The call resolves who is asking - in-process
mark, session cookie, `Authorization: Bearer` - and then, unless the call names a `capability`, asks
nothing about the key's scopes. A key's actor is its owner, so from that point every question the
route asks about the caller's seat answers for the owner, and the scopes the key was minted with
bound nothing.

The class, in one sentence: **a key is bounded by the operation, and a route that asks only for a
seat answers a key on identity alone.**

Three commits have narrowed it:

- `#3371` (`b49bef4b`, 2026-12-05 23:05) bounds the page routes by the operation rather than by the
  page's declared need: `pageScope` derives `read`/`write` from the method and a mutating request
  needs a key that may write, whatever the page asked for.
- `#4006` (`fa48da6ff`, 2026-12-06 02:39) binds the two routes that decide by a member seat -
  `access/links` and `admin/audit/retention` - to the key's own scopes, and makes a link name an
  existing page (`404` otherwise).
- the databases change (2026-12-07) gives `databaseScope` the treatment `pageScope` got in `#3371`:
  the capability comes from the method, so a read needs `row.read` and anything else needs
  `row.write`. It guards 41 method handlers, and until this it asked for a seat and never for a
  capability. No scope grants `row.read` or `row.write` yet, so a key is refused these routes until
  one does.

Both are proven by `apps/web/tests/key-scopes-bound-seat-routes.test.ts` and
`apps/web/tests/page-scope-key-operation.test.ts`. Neither changes what a bare `requirePrincipal`
call does, and that is the remaining half.

## The measurement

`scripts/gen-key-route-policy.mjs` reads every app route under `apps/web/app`, resolves the handler it
re-exports, and classifies each method by what that handler's own body does - including one level of
local helper, because `requireLearner` and `requireSessionOnly` are where two routes really do their
bounding. The generated result is `apps/web/src/lib/key-route-policy.json`, and
`apps/web/tests/key-route-policy.test.ts` regenerates it and compares, so the table cannot drift from
the code.

A helper is classified by the check inside it, not by its name. `requireKeyHolds(principal, capability)`
returns for a session and calls `hasCapability` for a key, so a route that gates through it is a
`capability:<name>` line naming the argument its call site passes, and a wrapper that reaches one a
level down is a capability line for the same reason. A helper that bounds a key without naming a
single capability stays `scopes`: `pageScope` asks for the page need plus a `content.edit` floor that
the method decides (the pair is in `bounds`, below), and `requireSessionPrincipal` refuses every key
rather than asking one for a capability it could hold. A capability handed in as a constant is
followed to its name when one import, one `const NAME = ...` and one `OBJ.prop` reach it -
`COURSE_STAFF_CAPABILITY` reads `capability:courses.staff` - and reads `capability` with no name
when they do not.

A method can require more than one capability, and its row names every one it requires, in the order
the handler asks them. The classroom reads open with `courseActor(req, 'content.read')` and then hold
the caller to `courses.staff` through `classroomStaff`, whose own body asks `requireKeyHolds` for it,
so their row is `["capability:content.read", "capability:courses.staff"]` and not the first of the
two. A method that requires one bound keeps the plain string it always had, which is every other row
in the table; `rowBounds` in the generator is how a reader takes either shape without branching.

Read from the regenerated table at the commit that carries this paragraph:

| policy              | method handlers | what it means                                                           |
| ------------------- | --------------: | ----------------------------------------------------------------------- |
| `capability:<name>` |            1258 | the call names the capability, so the key's scopes are read             |
| `scopes:<helper>`   |             305 | a helper reads the key's scopes, or refuses a key outright              |
| `seat:<helper>`     |              71 | a helper checks a seat or the key's workspace pin, and never its scopes |
| `refuse`            |              92 | a bare `requirePrincipal`: the key is admitted on identity alone        |
| `refuse:key-refused`|              11 | counted in `refuse`: the method throws for every key, which is a bound  |
| `public`            |               2 | the credential is in the request, so no identity is needed              |
| `unrecognised`      |              50 | no identity call was found: a statement about the generator, not a verdict that the route is open |
| **total**           |        **1749** | across 1097 app routes                                                  |

The counts name bounds, not handlers: 29 method handlers require two capabilities, so the rows above
add up to 29 more than the total.

**163 of 1749 method handlers answer a key on identity alone** (`refuse` plus `seat`), and a further
50 read `unrecognised`. The `seat` class is the one to keep distinct: `requireWorkspaceMember` checks
that the key is pinned to the workspace the request names, which reads the key's _pin_ and not its
_scopes_, so a pin check is not a scope bound. `databaseScope` no longer belongs to that class: it
names a capability now.

These numbers are not comparable with the reading taken at `a576c0cbf`. The generator recognises more
helpers now - this change adds several identity doors of its own - and routes were bound in between,
so the same table measured then and now is a different measurement as well as a different tree.

### `unrecognised` is not `public`

The bucket this table used to call `none` is `unrecognised`: no identity call was found in the
method. That is a statement about the generator. A handler that authenticates through a door the
generator's list does not name lands there, and so does a route that genuinely resolves nobody
because its credential is in the address - the two look the same from the body, so the table refuses
to guess between them. A row reading `unrecognised` has not been shown to be open, and it has not been
shown to be closed either. Adding a door moves every row behind it into `refuse` at once, which is
what this change does for the social, exam and curriculum families.

### `public`, added after the table above

`public` is the sixth answer: the method resolves an identity it does not need, because the
credential is in the request itself. `GET /api/share/plan/view` is the one method it covers, and it
reads `refuse` in the table above; the token in the address is that route's whole credential, and a
signed-out reader and a key read the same payload (#3478).

The seed is not a second list of public routes. Each seeded pair must also appear in `PUBLIC_ROUTES`
(`packages/core/src/permissions/guard.ts`), and the build fails when a seed names a route core does
not call public, or when the code starts bounding a seeded method - so a `public` that outlived its
reason cannot sit here saying a route refuses nobody. Any route core calls public that still reads
`refuse` is printed on every generator run rather than folded into this change, because those are
usually mutating methods and moving one moves the ratchet's set. At the sha this was read, that list
was empty.

## The page bound, as a pair

A `scopes:pageScope` line says a key's capabilities are read, and stops there. The bound it stands
for is two capabilities, not one: the page need the call site names, judged as `content.read` when it
is one of `LEGACY_KEY_NEED_FLOOR`'s sharing needs, plus `KEY_WRITE_CAPABILITY` whenever the method
writes. `requireKeyCapability` (`apps/web/src/server/handlers/pages/route.ts:234`) asks for both and
refuses the key if either is missing, so naming only the need would understate every write route.

The table carries the pair in `bounds`, keyed `METHOD /path`:

```json
"POST /api/pages/[id]/permissions": {
  "need": "sharing.invite",
  "write": true,
  "keyNeeds": ["content.read", "content.edit"]
}
```

`need` is the page's requirement as the call site writes it, `write` says whether the operation floor
applies, and `keyNeeds` is what a key is actually judged on, in the order the code asks. A call site
whose need is a variable or a ternary records `need: null` and no `keyNeeds` rather than a name the
generator cannot read; one method is in that state today, `DELETE /api/vault/runs/[id]`, whose need
is `force ? 'settings.workspace' : 'content.delete'`.

## Why the fail-closed default is not in this change

A default in `requirePrincipal` that refuses a key when the call names no capability is the right
fix, and it closes all 1067 sites at once. It cannot ship before two things exist, and neither is a
guess that can be made at 3am:

1. **A capability cannot separate two keys.** `SCOPE_CAPABILITIES` maps every read scope -
   `page:read`, `row:read`, `deck:read`, `event:read`, `form:read` - to the same `content.read`, and
   every write scope to `content.create`/`content.edit`. The principal carries capabilities, not
   scopes. So a route that names `content.read` admits a `page:read` key, a `row:read` key and a
   `deck:read` key alike: naming a capability bounds the _class_ of operation and not the resource.
   A real per-route bound needs the key's scopes on the principal (or a capability per resource)
   before a route can name what it actually needs.
2. **The helpers that serve a whole file must take the capability from the method.** Two shapes
   are in the tree and they fail differently. `resolveBillingWorkspace` (12 method handlers) does
   gate: it calls `requireKeyHolds` with a capability, but the argument defaults to `billing.view`,
   so a write that leaves it out is authorised by the capability that authorises reading the bill -
   the failure is the default, not the absence of a check. The databases helper (33) had the other
   shape: it resolved a workspace from the caller's seat and named no capability at all, and this
   branch gives it the treatment `pageScope` got in `#3371` - the capability from the method, not
   from the caller's seat. Turning the default on before the remaining helpers have it would refuse
   the routes that legitimately take a key, and those routes are two of the resources keys exist
   for.

The order that follows from that: carry the scopes on the principal, give the seat-only helpers an
operation, then turn on the default with every route that legitimately takes a key enumerated and
given an explicit capability - not 849 hand-edited files, and not the required-argument type change,
which the compiler cannot see through aliased or indirect calls.

## What this change is

- `scripts/gen-key-route-policy.mjs` - the generator, with the policy vocabulary in its header.
- `apps/web/src/lib/key-route-policy.json` - the generated table, one entry per route and method.
- `apps/web/tests/key-route-policy.test.ts` - the gate: regenerate, compare, and anchor the four
  classifications that carry the finding (`capability`, `scopes`, `seat`, `refuse`).

It changes no behaviour. It exists so that the next change - the default - is reviewed against a
measured table instead of a count in a message, and so that a route added tomorrow is classified the
moment it exists rather than when someone remembers to look.
