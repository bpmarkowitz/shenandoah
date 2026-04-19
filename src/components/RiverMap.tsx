import { useEffect, useRef } from 'react'
import mapboxgl from 'mapbox-gl'
import bbox from '@turf/bbox'
import type { FeatureCollection } from 'geojson'
import 'mapbox-gl/dist/mapbox-gl.css'

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined
const RIVER_URL = '/data/shenandoah.geojson'

const RIVER_COLOR = '#4fc3e3'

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

      muteBasemap(map)

      const res = await fetch(RIVER_URL)
      const river = (await res.json()) as FeatureCollection
      if (cancelled) return

      map.addSource('shenandoah', { type: 'geojson', data: river })

      map.addLayer({
        id: 'shenandoah-glow',
        type: 'line',
        source: 'shenandoah',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': RIVER_COLOR,
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 6, 10, 14, 14, 28],
          'line-blur': ['interpolate', ['linear'], ['zoom'], 6, 4, 14, 10],
          'line-opacity': 0.35,
        },
      })

      map.addLayer({
        id: 'shenandoah-line',
        type: 'line',
        source: 'shenandoah',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': RIVER_COLOR,
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.4, 10, 3, 14, 5.5],
          'line-opacity': 1,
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

// Dial basemap features down so the river dominates. Mapbox's `dark-v11` is
// already subdued, but roads/labels still compete at regional zoom. These
// paint-property overrides push them further back without restyling from
// scratch.
function muteBasemap(map: mapboxgl.Map) {
  const style = map.getStyle()
  if (!style?.layers) return

  for (const layer of style.layers) {
    const id = layer.id
    const type = layer.type

    if (type === 'symbol') {
      // Labels — dim them, and hide POI/transit noise entirely.
      if (/poi|transit|airport|natural-point|water-point/.test(id)) {
        map.setLayoutProperty(id, 'visibility', 'none')
        continue
      }
      try {
        map.setPaintProperty(id, 'text-color', '#5a6370')
        map.setPaintProperty(id, 'text-halo-color', '#0e1419')
        map.setPaintProperty(id, 'text-halo-width', 1)
        map.setPaintProperty(id, 'text-opacity', 0.55)
      } catch {
        // Some symbol layers (e.g. icon-only) don't have text-* paint props.
      }
    }

    if (type === 'line' && /road|bridge|tunnel|motorway|street|path|pedestrian/.test(id)) {
      try {
        map.setPaintProperty(id, 'line-opacity', 0.35)
      } catch { /* ignore */ }
    }

    // Hide Mapbox's built-in waterway rendering so only our custom river shows.
    if (/waterway/.test(id)) {
      map.setLayoutProperty(id, 'visibility', 'none')
    }
  }
}
