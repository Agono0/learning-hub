declare function add(path: string, mod: Record<string, unknown>): void
const h = {}
add('a/wired', h)
add('c/[id]/items', h)
add('d/built', h)
add('e/orphan', h)
add('f/unused-caller', h)
add('g/hidden', h)
add('i/glued', h)
