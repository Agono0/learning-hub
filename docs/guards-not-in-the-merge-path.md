# Guards that are not in the merge path

Two things happened on the night of 1-2 December 2026 that belong in the record together, because read apart they look like one unlucky feature and one careless test file, and together they are one gap.

## #1384 shipped past every guard the repo has

#1384 merged with three separate requirements unmet:

- the new route was never declared in `apps/web/tests/fixtures/undeclared-routes.json`;
- its handler was never registered in `apps/web/src/hub/handlers-registry.ts`, so the route answered in the browser and 404'd in the native hub;
- a component it touched used `bg-red-100 dark:bg-red-900`, which the design law bans (`docs/ui-design-signature.md` section 3.2: danger is rose, through the `--danger-*` tokens).

Each one broke `main` later, one at a time, each surfacing only when a different test happened to run: the route-access test, then the hub registry test, then the design-law test. The third only appeared on a full unit run, and nothing in that window triggered one, so it sat on `main` through several merges.

A feature shipped past every guard the repo has. That does not mean the guards are weak. It means the guards are not in the merge path a lane actually walks. Whether the fix is the PR template, a checklist, or a check that runs in the merge gate is open; the observation is not.

## Three tests that encoded the defect they were meant to catch

The same night, three separate suites failed because the assertion was written against what the code did rather than against what it should do:

- lane 11's suites asserted a 200 from an anonymous request, which is the behaviour the access work existed to stop;
- a marketplace test expected a 400 where the handler correctly returns 403, because the handler refuses on identity before it validates the body;
- `apps/web/tests/history-compare-formatting.test.ts` asserted the exact string `<ins class="bg-green-100 no-underline dark:bg-green-900">red</ins>`, so the design-law defect was also written down as the expected value. Corrected 2026-12-03: the test now asserts the structure, `toContain('<ins')` and `toContain('>red</ins>')`, not the class list, so the defect can be fixed without the test failing in the fixer's face.

That is not three mistakes. It is one habit: writing the assertion from the current output instead of from the rule. A test written that way cannot catch the thing it was added to catch, and when the defect is fixed the test fails in the fixer's face, which teaches the next person to leave the defect alone.

The rule that follows: assert the property the code owes (a refusal, an error code, a structure, a token), not the literal it currently produces. If a test's subject is styling, the design-law test owns it; if its subject is structure, it should not name a colour.
