import { useEffect, useRef } from 'react'
import mapboxgl from 'mapbox-gl'
import bbox from '@turf/bbox'
import lineSlice from '@turf/line-slice'
import nearestPointOnLine from '@turf/nearest-point-on-line'
import { point } from '@turf/helpers'
import type { FeatureCollection } from 'geojson'
import 'mapbox-gl/dist/mapbox-gl.css'
import { stitchLineStrings } from '../lib/stitch-river'

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined
const RIVER_URL = '/data/shenandoah.geojson'
const LANDINGS_URL = '/data/south-fork-landings.geojson'

// Single blue family — the river is one system, not multiple overlays.
const RIVER_COLOR = '#2B6CB0'       // base river — always present, never disappears into the background
const SEGMENT_COLOR = '#63B3ED'     // active segment — brighter step up in the same family
const GLOW_COLOR = '#2B6CB0'        // subtle halo, never neon
const LANDING_COLOR = '#9CA3AF'     // muted gray — recedes until hovered

// When a segment is active, the rest of the river steps back just enough
// that the active portion reads as "lit." Opacity, not color, preserves
// the sense of a single continuous river.
const RIVER_DIM_OPACITY = 0.7

// Highlighted section of the South Fork between two landings, by name.
const HIGHLIGHT_FROM = 'Alma'
const HIGHLIGHT_TO = 'White House'

export default function RiverMap() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return
    if (!TOKEN) return

    mapboxgl.accessToken = TOKEN

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [-78.3, 38.8],
      zoom: 7.5,
      attributionControl: false,
    })

    map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-right')
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right')

    let cancelled = false

    map.on('load', async () => {
      if (cancelled) return

      const [riverRes, landingsRes] = await Promise.all([
        fetch(RIVER_URL),
        fetch(LANDINGS_URL),
      ])
      const [river, landings] = (await Promise.all([
        riverRes.json(),
        landingsRes.json(),
      ])) as [FeatureCollection, FeatureCollection]
      if (cancelled) return

      map.addSource('shenandoah', { type: 'geojson', data: river })
      map.addSource('south-fork-landings', { type: 'geojson', data: landings })

      const segment = buildHighlightSegment(river, landings, HIGHLIGHT_FROM, HIGHLIGHT_TO)
      const segmentActive = segment !== null

      // Subtle halo — never neon. Tightened blur, lower opacity.
      map.addLayer({
        id: 'shenandoah-glow',
        type: 'line',
        source: 'shenandoah',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': GLOW_COLOR,
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 4, 10, 10, 14, 20],
          'line-blur': ['interpolate', ['linear'], ['zoom'], 6, 2, 14, 6],
          'line-opacity': segmentActive ? 0.12 : 0.18,
        },
      })

      // Base river. Stays in the same blue; when a segment is active, it
      // just recedes slightly via opacity — still visibly the river.
      map.addLayer({
        id: 'shenandoah-line',
        type: 'line',
        source: 'shenandoah',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': RIVER_COLOR,
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.4, 10, 3, 14, 5.5],
          'line-opacity': segmentActive ? RIVER_DIM_OPACITY : 1,
        },
      })

      // Active segment: same blue family, brighter and slightly thicker —
      // a state change in the river, not a different layer.
      if (segment) {
        map.addSource('highlight-segment', { type: 'geojson', data: segment })

        map.addLayer({
          id: 'highlight-segment-line',
          type: 'line',
          source: 'highlight-segment',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': SEGMENT_COLOR,
            'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.8, 10, 3.8, 14, 7],
            'line-opacity': 1,
          },
        })
      }

      // Landings: muted gray, smaller — they recede until hovered.
      map.addLayer({
        id: 'landings-dot',
        type: 'circle',
        source: 'south-fork-landings',
        paint: {
          'circle-color': LANDING_COLOR,
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, 1.5, 10, 2.5, 14, 4],
          'circle-stroke-color': '#0e1419',
          'circle-stroke-width': 0.75,
          'circle-opacity': 0.65,
        },
      })

      const [minX, minY, maxX, maxY] = bbox(river)
      map.fitBounds(
        [
          [minX, minY],
          [maxX, maxY],
        ],
        { padding: 80, duration: 0 }
      )

      // Hover tooltip for landing dots. One Popup instance, moved around.
      const tooltip = new mapboxgl.Popup({
        closeButton: false,
        closeOnClick: false,
        offset: 12,
        className: 'landing-tooltip',
      })

      map.on('mouseenter', 'landings-dot', (e) => {
        map.getCanvas().style.cursor = 'pointer'
        const feature = e.features?.[0]
        if (!feature || feature.geometry.type !== 'Point') return
        const name = (feature.properties?.name as string) ?? ''
        const [lng, lat] = feature.geometry.coordinates as [number, number]
        tooltip
          .setLngLat([lng, lat])
          .setHTML(`<div class="landing-tooltip__name">${escapeHtml(name)}</div>`)
          .addTo(map)
      })

      map.on('mouseleave', 'landings-dot', () => {
        map.getCanvas().style.cursor = ''
        tooltip.remove()
      })
    })

    return () => {
      cancelled = true
      map.remove()
    }
  }, [])

  if (!TOKEN) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: '100%',
          padding: 24,
          textAlign: 'center',
          background: '#0e1419',
          color: '#9aa4ad',
          fontSize: 15,
        }}
      >
        <div style={{ maxWidth: 460 }}>
          <div style={{ color: '#e6edf2', fontSize: 18, marginBottom: 8 }}>
            Mapbox token missing
          </div>
          Create a public token at mapbox.com and add it to <code>.env.local</code> as{' '}
          <code>VITE_MAPBOX_TOKEN=pk....</code>, then restart the dev server.
        </div>
      </div>
    )
  }

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
}

function buildHighlightSegment(
  river: FeatureCollection,
  landings: FeatureCollection,
  fromName: string,
  toName: string
) {
  const from = findLanding(landings, fromName)
  const to = findLanding(landings, toName)
  if (!from || !to) return null

  const southFork = stitchLineStrings(river, (n) => n === 'South Fork Shenandoah River')
  if (!southFork) return null

  const startSnap = nearestPointOnLine(southFork, point(from))
  const endSnap = nearestPointOnLine(southFork, point(to))
  return lineSlice(startSnap, endSnap, southFork)
}

function findLanding(fc: FeatureCollection, name: string): [number, number] | null {
  for (const f of fc.features) {
    if (f.properties?.name === name && f.geometry.type === 'Point') {
      return f.geometry.coordinates as [number, number]
    }
  }
  return null
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case '&': return '&amp;'
      case '<': return '&lt;'
      case '>': return '&gt;'
      case '"': return '&quot;'
      default: return '&#39;'
    }
  })
}

