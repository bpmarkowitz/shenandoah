import type { Feature, FeatureCollection, LineString, Position } from 'geojson'

// OSM returns the Shenandoah as many separate `way` features. To slice a
// section between two points (e.g. landings), we need one continuous
// LineString. This stitches the ways by matching shared endpoint nodes.
//
// Assumption: OSM ways that belong to the same river connect end-to-end at
// identical node coordinates, so exact position equality is sufficient. If
// that ever fails (gaps, branches), the remaining coordinates are appended
// in their original order so the slice still works approximately.

const key = (p: Position) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`

export function stitchLineStrings(
  fc: FeatureCollection,
  nameFilter: (name: string) => boolean
): Feature<LineString> | null {
  const ways: Position[][] = []
  for (const f of fc.features) {
    const name = (f.properties?.name as string) ?? ''
    if (!nameFilter(name)) continue
    if (f.geometry.type === 'LineString') {
      ways.push(f.geometry.coordinates.slice())
    } else if (f.geometry.type === 'MultiLineString') {
      for (const c of f.geometry.coordinates) ways.push(c.slice())
    }
  }
  if (ways.length === 0) return null
  if (ways.length === 1) return linestring(ways[0])

  // Build endpoint index: key → list of way indices whose end is at that point.
  const endpoints = new Map<string, number[]>()
  const addEndpoint = (k: string, i: number) => {
    const list = endpoints.get(k) ?? []
    list.push(i)
    endpoints.set(k, list)
  }
  ways.forEach((w, i) => {
    addEndpoint(key(w[0]), i)
    addEndpoint(key(w[w.length - 1]), i)
  })

  // Pick the southernmost endpoint as the start (upstream at Port Republic).
  let startKey: string | null = null
  let startLat = Infinity
  let startIdx = -1
  for (const [k, idxs] of endpoints) {
    if (idxs.length !== 1) continue // Interior junction, not a free end
    const i = idxs[0]
    const way = ways[i]
    const isFirst = key(way[0]) === k
    const point = isFirst ? way[0] : way[way.length - 1]
    if (point[1] < startLat) {
      startLat = point[1]
      startKey = k
      startIdx = i
    }
  }
  if (startKey === null) {
    // Closed or unusual graph — fall back to concatenation in listed order.
    return linestring(ways.flat())
  }

  const used = new Set<number>()
  const out: Position[] = []
  let cursorKey = startKey
  let cursorWay = startIdx

  while (cursorWay !== -1 && !used.has(cursorWay)) {
    used.add(cursorWay)
    const way = ways[cursorWay]
    const oriented =
      key(way[0]) === cursorKey ? way : way.slice().reverse()
    // Avoid duplicating the shared node between consecutive ways.
    if (out.length === 0) out.push(...oriented)
    else out.push(...oriented.slice(1))
    cursorKey = key(oriented[oriented.length - 1])
    const candidates = (endpoints.get(cursorKey) ?? []).filter(
      (i) => !used.has(i)
    )
    cursorWay = candidates[0] ?? -1
  }

  // If some ways didn't connect (gap in the graph), append them so we still
  // have all river coordinates. Slicing will ignore parts that lie outside
  // the main chain.
  for (let i = 0; i < ways.length; i++) {
    if (used.has(i)) continue
    out.push(...ways[i])
  }

  return linestring(out)
}

function linestring(coords: Position[]): Feature<LineString> {
  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'LineString', coordinates: coords },
  }
}
