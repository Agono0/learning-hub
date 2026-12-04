/**
 * Display labels for contrasting-case ids and parameter keys. The data carries machine ids
 * ("dim-mass-vol-ratio", "mass_g"); a learner should read a name. The catalog (s4-studio-labels
 * lane) supplies it in English and Arabic; an id with no entry falls back to a readable form of
 * the id, never the raw id.
 */
type Translate = (key: string) => string

export function humanizeId(id: string): string {
  const words = id.replace(/^dim-/, '').replace(/[-_]+/g, ' ').trim()
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : id
}

function lookup(t: Translate, key: string, fallback: string): string {
  const out = t(key)
  return out && out !== key ? out : fallback
}

export function dimensionLabel(t: Translate, id: string, name?: string): string {
  return lookup(t, `s4.contrasting.dim.${id}`, name ?? humanizeId(id))
}

export function parameterLabel(t: Translate, key: string): string {
  return lookup(t, `s4.contrasting.param.${key}`, humanizeId(key))
}
