/** Resolve only own entries in a typed copy map, including for ids received over HTTP. */
export function tKnown<Id extends string, Key extends string>(
  t: (key: Key) => string,
  map: Readonly<Record<Id, Key>>,
  id: string,
  fallbackKey: Key,
): string {
  return t(Object.prototype.hasOwnProperty.call(map, id) ? map[id as Id] : fallbackKey)
}
