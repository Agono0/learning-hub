Stand-in render for the back/forward bar and the recent and pinned card (spec 16.29).
Bundles the two real components with esbuild, stubs next/link, next/navigation, `@/ui` and the
settings hook, and uses a small hand-written stylesheet instead of Tailwind. Run from this folder
with esbuild, react, react-dom, lucide-react and playwright-core on NODE_PATH:
`node build.mjs && node shot.mjs`. It fails non-zero on a console error, an element outside the
card, a button under 24px, a wrong back/forward state, or a pin/remove that does not change the list.
It does not prove the real Tailwind layout or the real app shell.
