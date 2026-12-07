# What bounds an API key on a route

Since `#5718` / `#6158` a key is admitted by `requirePrincipal` on identity, and then refused at the
**end** of the request unless something marked it (`withRoute`, `apps/web/src/lib/api.ts:419`,
`key_route_ungated`). So "what bounds a key on this route" is two questions, not one, and the
generated table answers them in two columns:

- **`session`** is what judges a signed-in caller: the capability the call names, the seat or
  workspace pin it checks, the page bound it applies.
- **`key`** is what an API key gets on the same method.

The old table answered both with one word, so every `seat` and every bare `requirePrincipal` read as
if a key reached the route under that bound. It does not. `refuse` in the key column means **no key
reaches this method**, which is the safe answer and not a finding.

## The measurement

`scripts/gen-key-route-policy.mjs` reads every app route under `apps/web/app`, resolves the handler
it re-exports, and classifies each method by what that handler's own body does, including one level
of local helper, because `requireLearner` and `requireSessionOnly` are where some routes really do
their bounding. The result is `apps/web/src/lib/key-route-policy.json`, and
`apps/web/tests/key-route-policy.test.ts` regenerates it and compares, so the table cannot drift from
the code.

The numbers below are the generator's own output, not a count taken by hand. Reproduce them with:

```
node scripts/gen-key-route-policy.mjs --check
```

at `d0279987`, where the tree holds 1096 app routes and 1748 method handlers, and 3 handlers the
generator cannot resolve (`/capture/share-target`, `/offline`, `/share/channels/[channelId]/manifest`).

| verdict             |      key |  session | what it means                                                           |
| ------------------- | -------: | -------: | ----------------------------------------------------------------------- |
| `capability:<name>` |     1206 |     1227 | the call names the capability, so the key's scopes are read             |
| `scopes:<helper>`   |      293 |      307 | a helper reads the key's scopes, or refuses a key outright              |
| `seat:<helper>`     |        0 |       81 | a helper checks a seat or the key's workspace pin, and never its scopes |
| `refuse`            |      118 |        0 | key: no key reaches this method. session: nothing is left in this class |
| `public`            |        0 |        2 | the credential is in the request; the route bounds no caller            |
| `none`              |      131 |      131 | no identity is resolved at all (public route, or its own credential)    |
| **total**           | **1748** | **1748** |                                                                         |

Of the `capability` lines, 65 in the key column and 23 in the session column carry no name: the
capability is the helper's own parameter, and the table cannot read it at the call site. That is a
different thing from `seat`, and it is not a hole.

`seat` in the key column is empty, and that is the point of the split. A key admitted with nothing
named at all would be that bucket; nothing is in it today. `scripts/check-key-seat-ratchet.mjs`
measures it and holds it at zero, so the first mutating route to land there is a finding rather than
a number someone has to accept.

## What the old single number was counting

The previous version of this page said **1067 of 1688 method handlers, 63%, answer a key on identity
alone** (`refuse` plus `seat`). That number was the session column. It counted routes judged by
identity or by a seat, and it read as if a key got in on that basis.

With the columns separated, the same tree says:

- **0** methods admit a key on identity alone.
- **118** methods refuse every key (`key: refuse`).
- **81** methods judge a session by a seat (`session: seat:<helper>`). Of those, 42 have a key that
  is bounded by a capability the table cannot name at the call site, and 39 refuse every key. None
  of the 42 is a key admitted on a seat alone:
  - 41 are the database routes, where `databaseScope` hands `row.read` / `row.write` to
    `requirePrincipal` (`apps/web/src/server/handlers/databases/route.ts:99`)
  - 1 is `GET /api/comments/orphans`, whose helper does the same through `workspaceScope`

The `seat` class is still worth keeping distinct in the session column: `requireWorkspaceMember`
checks that the key is pinned to the workspace the request names, which reads the key's _pin_ and not
its _scopes_, so a pin check is not a scope bound. `databaseScope` no longer belongs to that class
for a key: it names a capability now.

## `public`, and where it lives

`public` is the sixth answer: the method resolves an identity it does not need, because the
credential is in the request itself. Two methods carry it, both in the session column:

- `GET /api/share/plan/view`, where the token in the address is the route's whole credential and a
  signed-out reader and a key read the same payload (`#3478`)
- `POST /api/f/[publicId]/submit`, a submission to a published form sent by whoever holds the link;
  the route refuses an API key before it reads the body (`key_route_ungated`), so the publicId is the
  only credential

The second one shows why the two columns are needed: the seed answers for the session, and the key
column still reads `refuse`, which is the seed's own reason rather than a contradiction of it.

The seed is not a second list of public routes. Each seeded pair must also appear in `PUBLIC_ROUTES`
(`packages/core/src/permissions/guard.ts`), and the build fails when a seed names a route core does
not call public, or when the code starts bounding a seeded method, so a `public` that outlived its
reason cannot sit here saying a route refuses nobody. Any route core calls public that still reads
`refuse` in the session column is printed on every generator run rather than folded into the seed,
because those are usually mutating methods and moving one moves the ratchet's set. At the sha this
was read, that list was empty.

## The page bound, as a pair

A `scopes:pageScope` line says a key's capabilities are read, and stops there. The bound it stands
for is two capabilities, not one: the page need the call site names, judged as `content.read` when it
is one of `LEGACY_KEY_NEED_FLOOR`'s sharing needs, plus `KEY_WRITE_CAPABILITY` whenever the method
writes. `requireKeyCapability` (`apps/web/src/server/handlers/pages/route.ts:234`) asks for both and
refuses the key if either is missing, so naming only the need would understate every write route.

The table carries the pair in `bounds`, keyed `METHOD /path`, for 268 methods:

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

## The ratchet

`scripts/check-key-route-ratchet.mjs` measured the bucket `refuse`, described as "a key is admitted
on identity alone". That reading inverted when the table split: a key is admitted at identity and
refused at the end of the request, so counting refused mutating methods would have counted safety as
a violation, and raising the old baseline to fit would have been the moment it stopped being a
ratchet. It is retired with its baseline rather than re-baselined.

`scripts/check-key-seat-ratchet.mjs` measures the quantity the old one was reaching for: the
mutating methods (POST, PATCH, PUT, DELETE) whose **key** verdict is `seat`. Its baseline is
`scripts/key-seat-ratchet-baseline.json`, 0 pairs measured at `34ff74e7`, and it compares the set
rather than the number, so a swap cannot hide behind a fix. The file may only shrink.

## Why the fail-closed default is not in this change

The default, refusing a key when the call names no capability, is already what happens at the end of
the request. What is left is the other half: a route that legitimately takes a key has to name what
it needs, and two things stand in the way.

1. **A capability cannot separate two keys.** `SCOPE_CAPABILITIES` maps every read scope
   (`page:read`, `row:read`, `deck:read`, `event:read`, `form:read`) to the same `content.read`, and
   every write scope to `content.create` / `content.edit`. The principal carries capabilities, not
   scopes. So a route that names `content.read` admits a `page:read` key, a `row:read` key and a
   `deck:read` key alike: naming a capability bounds the _class_ of operation and not the resource.
   A real per-route bound needs the key's scopes on the principal, or a capability per resource,
   before a route can name what it actually needs.
2. **The helpers that serve a whole file must take the capability from the method.** Two shapes are
   in the tree and they fail differently. `resolveBillingWorkspace` does gate, calling
   `requireKeyHolds` with a capability, but the argument defaults to `billing.view`, so a write that
   leaves it out is authorised by the capability that authorises reading the bill; 17 methods name a
   billing capability today. The databases helper had the other shape, resolving a workspace from the
   caller's seat and naming nothing, and it now takes the capability from the method across 41
   handlers. Turning the default on before the remaining helpers have it would refuse the routes that
   legitimately take a key, and those routes are what keys exist for.

The order that follows from that: carry the scopes on the principal, give the seat-only helpers an
operation, then turn on the default with every route that legitimately takes a key enumerated and
given an explicit capability, not 118 hand-edited files, and not the required-argument type change,
which the compiler cannot see through aliased or indirect calls.

## What this change is

- `scripts/gen-key-route-policy.mjs` - the generator, with the policy vocabulary in its header, and
  `keyVerdictOfBody()` reading the mark a key is actually bound by.
- `apps/web/src/lib/key-route-policy.json` - the generated table, one entry per route and method,
  each `{ key, session }`.
- `apps/web/tests/key-route-policy.test.ts` - the gate: regenerate, compare, and anchor the
  classifications that carry the finding, in both columns.
- `scripts/check-key-seat-ratchet.mjs` - the ratchet that replaces the retired one.

It changes no behaviour. It exists so that the next change, the default, is reviewed against a
measured table instead of a count in a message, and so that a route added tomorrow is classified the
moment it exists rather than when someone remembers to look.
