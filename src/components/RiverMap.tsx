import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import bbox from '@turf/bbox'
import type { FeatureCollection } from 'geojson'
import 'mapbox-gl/dist/mapbox-gl.css'
import type { Segment } from '../lib/segments'

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined

const RIVER_COLOR = '#63B3ED'
const SEGMENT_HOVER_COLOR = '#90CDF4'
const GLOW_COLOR = '#63B3ED'
const LANDING_COLOR = '#E76F51'

type Props = {
  segments: Segment[]
  landings: FeatureCollection
  padding?: { top: number; right: number; bottom: number; left: number }
  hoveredSegmentId: number | null
  onHoverSegment: (id: number | null) => void
  focusedSegmentId: number | null
  onFocusSegment: (id: number | null) => void
}

export default function RiverMap({
  segments,
  landings,
  padding,
  hoveredSegmentId,
  onHoverSegment,
  focusedSegmentId,
  onFocusSegment,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const hasFitRef = useRef(false)
  const onHoverRef = useRef(onHoverSegment)
  onHoverRef.current = onHoverSegment
  const onFocusRef = useRef(onFocusSegment)
  onFocusRef.current = onFocusSegment

  useEffect(() => {
    if (!containerRef.current) return
    if (!TOKEN) return
    if (segments.length === 0) return

    mapboxgl.accessToken = TOKEN

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/standard',
      center: [-78.3, 38.8],
      zoom: 7.5,
      attributionControl: false,
    })
    mapRef.current = map

    // No user-driven panning or zooming — framing is driven entirely by the
    // panel. Click and hover events on layers still fire (unlike setting
    // `interactive: false` on the map constructor, which would kill those).
    map.scrollZoom.disable()
    map.boxZoom.disable()
    map.dragRotate.disable()
    map.dragPan.disable()
    map.keyboard.disable()
    map.doubleClickZoom.disable()
    map.touchZoomRotate.disable()

    map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-right')

    map.on('style.load', () => {
      map.setConfigProperty('basemap', 'lightPreset', 'dawn')
      map.setConfigProperty('basemap', 'theme', 'faded')
      map.setConfigProperty('basemap', 'showRoadLabels', false)
    })

    let cancelled = false

    map.on('load', () => {
      if (cancelled) return

      map.addSource('segments', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: segments },
      })
      map.addSource('landings', { type: 'geojson', data: landings })

      // Wash the basemap with a cream tint so our river reads as the
      // primary object. Placed in the Standard "top" slot so it fades
      // labels and fills alike; route layers are added after and land
      // above everything.
      map.addLayer({
        id: 'basemap-fade',
        type: 'background',
        slot: 'top',
        paint: {
          'background-color': '#fefff6',
          'background-opacity': 0.6,
        },
      })

      map.addLayer({
        id: 'route-glow',
        type: 'line',
        source: 'segments',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': GLOW_COLOR,
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 4, 10, 10, 14, 20],
          'line-blur': ['interpolate', ['linear'], ['zoom'], 6, 2, 14, 6],
          'line-opacity': 0.18,
        },
      })

      map.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'segments',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': [
            'case',
            ['boolean', ['feature-state', 'hover'], false],
            SEGMENT_HOVER_COLOR,
            RIVER_COLOR,
          ],
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            6,
            ['case', ['boolean', ['feature-state', 'hover'], false], 2.2, 1.8],
            10,
            ['case', ['boolean', ['feature-state', 'hover'], false], 4.5, 3.8],
            14,
            ['case', ['boolean', ['feature-state', 'hover'], false], 9, 7],
          ],
          'line-opacity': 1,
        },
      })

      map.addLayer({
        id: 'route-hit',
        type: 'line',
        source: 'segments',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#000',
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 12, 14, 24],
          'line-opacity': 0,
        },
      })

      map.addLayer({
        id: 'landings-dot',
        type: 'circle',
        source: 'landings',
        paint: {
          'circle-color': LANDING_COLOR,
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, 3.4, 10, 5.6, 14, 9],
          'circle-opacity': 1,
        },
      })

      wireInteractions(map, onHoverRef, onFocusRef)
      setMapLoaded(true)
    })

    return () => {
      cancelled = true
      setMapLoaded(false)
      hasFitRef.current = false
      mapRef.current = null
      map.remove()
    }
    // Re-init the map if data identity changes or padding changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segments, landings, padding?.left, padding?.right, padding?.top, padding?.bottom])

  // Which segment is currently "lit" on the map. Focus beats hover — in
  // detail view the focused segment stays highlighted regardless of where
  // the cursor is.
  useEffect(() => {
    if (!mapLoaded) return
    const map = mapRef.current
    if (!map) return
    const activeId = focusedSegmentId ?? hoveredSegmentId
    let prev: number | null = null
    const apply = (id: number | null) => {
      if (prev !== null && prev !== id) {
        map.setFeatureState({ source: 'segments', id: prev }, { hover: false })
      }
      if (id !== null) {
        map.setFeatureState({ source: 'segments', id }, { hover: true })
      }
      prev = id
    }
    apply(activeId)
    return () => apply(null)
  }, [hoveredSegmentId, focusedSegmentId, mapLoaded])

  // fitBounds driver: framed to the focused segment, or the whole route
  // when nothing is focused. First fit is instant; subsequent focus
  // changes animate.
  useEffect(() => {
    if (!mapLoaded) return
    const map = mapRef.current
    if (!map || segments.length === 0) return

    const target =
      focusedSegmentId === null
        ? ({ type: 'FeatureCollection', features: segments } as FeatureCollection)
        : segments.find((s) => s.id === focusedSegmentId)
    if (!target) return

    const [minX, minY, maxX, maxY] = bbox(target)
    const duration = hasFitRef.current ? 750 : 0
    const basePad = padding ?? { top: 80, right: 80, bottom: 80, left: 80 }
    // Always respect the panel-aware padding so the river sits in the
    // visible area. Zoomed-in views add extra top/right/bottom breathing
    // room so the segment doesn't feel too tight.
    const pad =
      focusedSegmentId === null
        ? basePad
        : { ...basePad, top: 200, right: 200, bottom: 200 }
    map.fitBounds(
      [
        [minX, minY],
        [maxX, maxY],
      ],
      { padding: pad, duration }
    )
    hasFitRef.current = true
  }, [focusedSegmentId, mapLoaded, segments, padding])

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

function wireInteractions(
  map: mapboxgl.Map,
  onHoverRef: { current: (id: number | null) => void },
  onFocusRef: { current: (id: number | null) => void }
) {
  const landingTooltip = new mapboxgl.Popup({
    closeButton: false,
    closeOnClick: false,
    offset: 12,
    className: 'landing-tooltip',
  })
  const segmentTooltip = new mapboxgl.Popup({
    closeButton: false,
    closeOnClick: false,
    offset: 12,
    className: 'segment-tooltip',
  })

  map.on('mouseenter', 'landings-dot', (e) => {
    map.getCanvas().style.cursor = 'pointer'
    const feature = e.features?.[0]
    if (!feature || feature.geometry.type !== 'Point') return
    const name = (feature.properties?.name as string) ?? ''
    const [lng, lat] = feature.geometry.coordinates as [number, number]
    landingTooltip
      .setLngLat([lng, lat])
      .setHTML(`<div class="landing-tooltip__name">${escapeHtml(name)}</div>`)
      .addTo(map)
  })
  map.on('mouseleave', 'landings-dot', () => {
    map.getCanvas().style.cursor = ''
    landingTooltip.remove()
  })

  map.on('mousemove', 'route-hit', (e) => {
    const feature = e.features?.[0]
    if (!feature || typeof feature.id !== 'number') return
    map.getCanvas().style.cursor = 'pointer'
    onHoverRef.current(feature.id)

    const segName = (feature.properties?.name as string) ?? ''
    const miles = feature.properties?.miles as number | undefined
    const hours = feature.properties?.hours as number | undefined
    const metaParts: string[] = []
    if (miles !== undefined) metaParts.push(`${miles}mi`)
    if (hours !== undefined) metaParts.push(`${hours}hr`)
    segmentTooltip
      .setLngLat(e.lngLat)
      .setHTML(
        `<div class="segment-tooltip__name">${escapeHtml(segName)}</div>` +
          (metaParts.length
            ? `<div class="segment-tooltip__meta">${metaParts.join(' ')}</div>`
            : '')
      )
      .addTo(map)
  })

  map.on('mouseleave', 'route-hit', () => {
    map.getCanvas().style.cursor = ''
    onHoverRef.current(null)
    segmentTooltip.remove()
  })

  map.on('click', 'route-hit', (e) => {
    const feature = e.features?.[0]
    if (!feature || typeof feature.id !== 'number') return
    onFocusRef.current(feature.id)
  })
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case '&':
        return '&amp;'
      case '<':
        return '&lt;'
      case '>':
        return '&gt;'
      case '"':
        return '&quot;'
      default:
        return '&#39;'
    }
  })
}
