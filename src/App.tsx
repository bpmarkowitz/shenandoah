import { useEffect, useMemo, useState } from 'react'
import type { FeatureCollection } from 'geojson'
import RiverMap from './components/RiverMap'
import SegmentsPanel from './components/SegmentsPanel'
import { buildPaddleRoute, buildSegments, type Segment } from './lib/segments'

const RIVER_URL = '/data/shenandoah.geojson'
const LANDINGS_URL = '/data/south-fork-landings.geojson'

// Keep the map padding in sync with the panel width so the river doesn't
// hide behind the panel.
const PANEL_WIDTH_PX = 480
const PANEL_MARGIN_PX = 24

export default function App() {
  const [segments, setSegments] = useState<Segment[]>([])
  const [landings, setLandings] = useState<FeatureCollection | null>(null)
  const [hoveredSegmentId, setHoveredSegmentId] = useState<number | null>(null)
  const [focusedSegmentId, setFocusedSegmentId] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([fetch(RIVER_URL), fetch(LANDINGS_URL)])
      .then(([r, l]) => Promise.all([r.json(), l.json()]))
      .then(([rivers, landingsFc]: [FeatureCollection, FeatureCollection]) => {
        if (cancelled) return
        const route = buildPaddleRoute(rivers, landingsFc)
        if (!route) return
        setSegments(buildSegments(route, landingsFc))
        setLandings(landingsFc)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const mapPadding = useMemo(
    () => ({
      top: 80,
      right: 80,
      bottom: 80,
      left: PANEL_WIDTH_PX + PANEL_MARGIN_PX * 2,
    }),
    []
  )

  return (
    <div className="shell">
      {landings && (
        <RiverMap
          segments={segments}
          landings={landings}
          padding={mapPadding}
          hoveredSegmentId={hoveredSegmentId}
          onHoverSegment={setHoveredSegmentId}
          focusedSegmentId={focusedSegmentId}
          onFocusSegment={setFocusedSegmentId}
        />
      )}
      <SegmentsPanel
        segments={segments}
        hoveredSegmentId={hoveredSegmentId}
        onHoverSegment={setHoveredSegmentId}
        focusedSegmentId={focusedSegmentId}
        onFocusSegment={setFocusedSegmentId}
      />
    </div>
  )
}
