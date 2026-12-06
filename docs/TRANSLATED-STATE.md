# When state may hold a translated string

**The rule.** State may hold a catalog key (with its params) or text that arrived from outside, but
never a string this render translated. Translate where the sentence is read, in render, so it follows
the language it is read in rather than the one it was produced in. An effect that must not re-run
when a catalog lands stores the key instead of naming the translator in its dependency list.

Two cases decide the shape, and both have been met in the tree.

**1. An effect that must not re-run when a catalog lands.** `apps/web/src/components/share/JoinFlow.tsx`
translated two failure keys inside the `load` callback and listed neither the translator nor `t.t`.
The obvious repair - name the translator in the dependency list - is wrong here: `t` is memoized on
the catalog version, so its identity changes whenever a catalog lands, `load` is what the mount effect
calls, and re-running it sets the stage back to `loading`. A reader who changed language while on a
joined page would lose "you are following this channel" and be offered Join again. The failure is
stored as `{ key }` and resolved at render, so one read serves every language.
`apps/web/src/components/OperatorConsole.tsx` is the same shape with a workspace list instead of a
manifest.

**2. A state that holds both catalog keys and server text.** The same component cannot store
`string`: some of what it shows is a key it owns, and some is a sentence the host or the transport
sent, already in whatever language the server chose. The state is a union - `{ key: string } |
{ text: string }` - and render resolves it. Text from outside stays text; it is not re-translated,
and it is not a key.

**What the rule does not cover.** Strings the server composes and sends already translated. Those are
text: the client cannot re-render them in another language, and pretending otherwise is how a screen
ends up with a key on it. Where the server must answer in the reader's language, the language has to
travel with the request.

**The other half: core does not return sentences.** The same rule applies one layer down, because core
is where the sentences come from: a function in `packages/core` returns a code or a value, and the
words live where the reader's language lives. The general form is the strongest argument for the whole
rule - a sentence returned from core is a decision deferred to whoever calls it next, and the deferral
is invisible. Two cases in one file show both ends of it. `guidanceText` is declared at
`packages/core/src/coherence/index.ts:289` and assigned four times, one per phase, at :309, :323, :338
and :350, each a full English sentence; nothing paints it - the studio renders guidance from the phase
through `s61.coherence.guidance.*` and discards the sentence on every render - so today it is harmless,
and the only reason it is harmless is that one component decided not to use it. The next caller
inherits an English sentence in an Arabic page without deciding anything. In the same file
`metrics.recommendation` is the case where the deferral already failed: five English sentences printed
straight into the HUD, in both the no-signal and the measured states (#4014).

The first work written against this rule is the review lane's HUD finding, filed separately; this
note does not restate it.
