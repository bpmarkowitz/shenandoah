import lineSlice from '@turf/line-slice'
import nearestPointOnLine from '@turf/nearest-point-on-line'
import length from '@turf/length'
import { point } from '@turf/helpers'
import type { Feature, FeatureCollection, LineString, Position } from 'geojson'
import { pickLongestLine } from './pick-line'

// Casual flatwater paddling speed used to estimate hours from miles —
// matches the rate implied by the design mock (9.8 mi / 4.5 hr ≈ 2.18 mph).
const PADDLE_MPH = 2.2

export type SegmentProperties = {
  id: number
  from: string
  to: string
  name: string
  miles: number
  hours: number
}

export type Segment = Feature<LineString, SegmentProperties> & { id: number }

export function buildPaddleRoute(
  allRivers: FeatureCollection,
  landings: FeatureCollection
): Feature<LineString> | null {
  const southFork = pickLongestLine(allRivers, 'South Fork Shenandoah River')
  if (!southFork) return null

  const riverton = findLanding(landings, 'Riverton')
  const tail = riverton ? buildConfluenceToRiverton(allRivers, riverton) : null

  const coords: Position[] = [...southFork.geometry.coordinates]
  if (tail) {
    coords.push(...tail.geometry.coordinates.slice(1))
  }
  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'LineString', coordinates: coords },
  }
}

export function buildSegments(
  route: Feature<LineString>,
  landings: FeatureCollection
): Segment[] {
  type Ordered = {
    name: string
    snap: ReturnType<typeof nearestPointOnLine>
    location: number
  }
  const ordered: Ordered[] = []
  for (const f of landings.features) {
    if (f.geometry.type !== 'Point') continue
    const name = (f.properties?.name as string) ?? ''
    const coord = f.geometry.coordinates as [number, number]
    const snap = nearestPointOnLine(route, point(coord), { units: 'miles' })
    const location = snap.properties.location ?? 0
    ordered.push({ name, snap, location })
  }
  ordered.sort((a, b) => a.location - b.location)

  const segments: Segment[] = []
  for (let i = 0; i < ordered.length - 1; i++) {
    const from = ordered[i]
    const to = ordered[i + 1]
    const slice = lineSlice(from.snap, to.snap, route) as Feature<LineString>
    const miles = length(slice, { units: 'miles' })
    const hours = miles / PADDLE_MPH
    segments.push({
      type: 'Feature',
      id: i,
      properties: {
        id: i,
        from: from.name,
        to: to.name,
        name: `${from.name} → ${to.name}`,
        miles: Math.round(miles * 10) / 10,
        hours: Math.round(hours * 10) / 10,
      },
      geometry: slice.geometry,
    })
  }
  return segments
}

function buildConfluenceToRiverton(
  allRivers: FeatureCollection,
  riverton: [number, number]
): Feature<LineString> | null {
  const mainStemLines = allRivers.features.filter(
    (f) =>
      f.properties?.name === 'Shenandoah River' && f.geometry.type === 'LineString'
  ) as Feature<LineString>[]
  if (mainStemLines.length === 0) return null

  let best: Feature<LineString> | null = null
  let bestDistSq = Infinity
  for (const f of mainStemLines) {
    for (const c of f.geometry.coordinates) {
      const d = (c[0] - riverton[0]) ** 2 + (c[1] - riverton[1]) ** 2
      if (d < bestDistSq) {
        bestDistSq = d
        best = f
      }
    }
  }
  if (!best) return null

  const coords = best.geometry.coordinates as [number, number][]
  const confluence = coords[0]
  const start = nearestPointOnLine(best, point(confluence))
  const end = nearestPointOnLine(best, point(riverton))
  return lineSlice(start, end, best) as Feature<LineString>
}

export function findLanding(
  fc: FeatureCollection,
  name: string
): [number, number] | null {
  for (const f of fc.features) {
    if (f.properties?.name === name && f.geometry.type === 'Point') {
      return f.geometry.coordinates as [number, number]
    }
  }
  return null
}
