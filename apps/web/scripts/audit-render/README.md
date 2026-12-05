# Audit render: transport stub

`shim-transport.ts` answers `@/lib/transport` reads from fixtures so a page renders in its
**loaded** state instead of its error state. Without it, any page that fetches through `apiGet`
photographs a failure Callout, which is how a page with a broken layout can pass an audit.

## Resolve rule

In the render harness's esbuild config, before the generic `@/` rule:

```js
b.onResolve({ filter: /^@\/lib\/transport$/ }, () => ({
  path: path.join(web, 'scripts/audit-render/shim-transport.ts'),
}))
```

`web` is `apps/web`. The rule must come before the catch-all `^@\/` resolve, or the real module
wins and the render fails.

## Fixture shape

`FIXTURES` is keyed by request path with the query stripped (`url.split('?')[0]`), and the value is
exactly what the route returns. An unknown path resolves to `{}`, which is what a page expects from
an endpoint it only reads a field or two from. `apiSend` returns `{ ok: true }`.

Add a fixture for the page you are rendering; keep it minimal but realistic (arrays with two or
three rows, real-looking ids), because empty arrays photograph the empty state and you will not see
the layout you meant to check.

## Caveats

- Translation keys in a fixture render untranslated. That is the stub, not the page.
- A fixture that does not match the route's response shape renders a plausible-looking but wrong
  page. Check the handler's return type before writing the fixture.
- Theme: pass the theme through the page URL the harness builds; light mode is the unstyled default,
  so a render that paints its own background on a `div` will look dark and hide light-mode defects.
