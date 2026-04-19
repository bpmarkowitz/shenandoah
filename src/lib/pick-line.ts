import type { Feature, FeatureCollection, LineString } from 'geojson'

// OSM often has the same river mapped multiple times — historic alternate
// channels, braided side channels, or stale edits — with several shorter
// fragments plus one definitive full-length way. For our purposes (slicing
// segments between landings) we want that single canonical way.
//
// This walks the FeatureCollection looking for features whose name matches
// and whose geometry contributes LineString coordinates (either directly or
// as sub-lines of a MultiLineString), and returns the single longest one.
export function pickLongestLine(
  fc: FeatureCollection,
  name: string
): Feature<LineString> | null {
  let best: Feature<LineString> | null = null
  let bestLen = 0

  for (const f of fc.features) {
    if (f.properties?.name !== name) continue

    if (f.geometry.type === 'LineString') {
      if (f.geometry.coordinates.length > bestLen) {
        bestLen = f.geometry.coordinates.length
        best = {
          type: 'Feature',
          properties: { ...(f.properties ?? {}) },
          geometry: { type: 'LineString', coordinates: f.geometry.coordinates },
        }
      }
    } else if (f.geometry.type === 'MultiLineString') {
      for (const coords of f.geometry.coordinates) {
        if (coords.length > bestLen) {
          bestLen = coords.length
          best = {
            type: 'Feature',
            properties: { ...(f.properties ?? {}) },
            geometry: { type: 'LineString', coordinates: coords },
          }
        }
      }
    }
  }

  return best
}
