// Export the South Fork paddle route (Port Republic → Riverton) as a single
// SVG path. Uses an equirectangular projection with a latitude-based x-scale
// correction — accurate enough visually for a ~1° region like the Shenandoah.
//
//   npm run export-svg         (writes shenandoah-river.svg)
//   npm run export-svg foo.svg (writes foo.svg)
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import lineSlice from '@turf/line-slice'
import nearestPointOnLine from '@turf/nearest-point-on-line'
import { point } from '@turf/helpers'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')

const VIEWBOX_WIDTH = 800
const PADDING = 24
const STROKE_WIDTH = 2

const outPath = resolve(root, process.argv[2] ?? 'shenandoah-river.svg')

const rivers = JSON.parse(
  readFileSync(resolve(root, 'public/data/shenandoah.geojson'), 'utf8')
)
const landings = JSON.parse(
  readFileSync(resolve(root, 'public/data/south-fork-landings.geojson'), 'utf8')
)

// Canonical South Fork line: the longest LineString (the full Port
// Republic → confluence path lives as a sub-line inside a MultiLineString).
function pickLongestLine(fc, name) {
  let best = null
  let bestLen = 0
  for (const f of fc.features) {
    if (f.properties?.name !== name) continue
    if (f.geometry.type === 'LineString') {
      if (f.geometry.coordinates.length > bestLen) {
        bestLen = f.geometry.coordinates.length
        best = { type: 'Feature', properties: {}, geometry: f.geometry }
      }
    } else if (f.geometry.type === 'MultiLineString') {
      for (const coords of f.geometry.coordinates) {
        if (coords.length > bestLen) {
          bestLen = coords.length
          best = {
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: coords },
          }
        }
      }
    }
  }
  return best
}

const sf = pickLongestLine(rivers, 'South Fork Shenandoah River')
const ms = pickLongestLine(rivers, 'Shenandoah River')
if (!sf) throw new Error('South Fork not found')

const rivertonLanding = landings.features.find(
  (f) => f.properties?.name === 'Riverton'
)
const riverton = rivertonLanding?.geometry.coordinates

const coords = [...sf.geometry.coordinates]
if (ms && riverton) {
  const start = nearestPointOnLine(ms, point(ms.geometry.coordinates[0]))
  const end = nearestPointOnLine(ms, point(riverton))
  const tail = lineSlice(start, end, ms)
  coords.push(...tail.geometry.coordinates.slice(1))
}

// Project (lng, lat) → (x, y) with latitude correction so the x-axis isn't
// stretched. Flip y so north is up in SVG space.
let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity
for (const [lng, lat] of coords) {
  if (lng < minLng) minLng = lng
  if (lng > maxLng) maxLng = lng
  if (lat < minLat) minLat = lat
  if (lat > maxLat) maxLat = lat
}
const centerLat = (minLat + maxLat) / 2
const latFactor = Math.cos((centerLat * Math.PI) / 180)

const rawWidth = (maxLng - minLng) * latFactor
const rawHeight = maxLat - minLat
const innerW = VIEWBOX_WIDTH - PADDING * 2
const scale = innerW / rawWidth
const innerH = rawHeight * scale
const viewboxHeight = innerH + PADDING * 2

const toSvg = ([lng, lat]) => {
  const x = (lng - minLng) * latFactor * scale + PADDING
  const y = (maxLat - lat) * scale + PADDING
  return [x, y]
}

let d = ''
for (let i = 0; i < coords.length; i++) {
  const [x, y] = toSvg(coords[i])
  d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2) + (i === coords.length - 1 ? '' : ' ')
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEWBOX_WIDTH} ${viewboxHeight.toFixed(2)}" fill="none">
  <path d="${d}" stroke="currentColor" stroke-width="${STROKE_WIDTH}" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`

writeFileSync(outPath, svg)
console.log(`Wrote ${outPath}`)
console.log(`  viewBox: 0 0 ${VIEWBOX_WIDTH} ${viewboxHeight.toFixed(2)}`)
console.log(`  ${coords.length} coords → ${(svg.length / 1024).toFixed(1)} KB`)
