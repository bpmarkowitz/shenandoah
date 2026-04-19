// Fetch Shenandoah River geometry from OpenStreetMap via Overpass API.
// Writes a GeoJSON FeatureCollection to public/data/shenandoah.geojson.
// Run once during setup:  npm run fetch-river
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import osmtogeojson from 'osmtogeojson'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT_PATH = resolve(__dirname, '..', 'public', 'data', 'shenandoah.geojson')

const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.openstreetmap.ru/api/interpreter',
]

// Query each river by name, constrained to the Shenandoah watershed bbox
// (Virginia/West Virginia). Without the bbox, OSM returns unrelated features
// named "Shenandoah River" elsewhere in the world.
// bbox: south, west, north, east
const BBOX = '37.5,-79.6,39.8,-77.2'
const QUERY = `
[out:json][timeout:90][bbox:${BBOX}];
(
  way["waterway"="river"]["name"="Shenandoah River"];
  relation["waterway"="river"]["name"="Shenandoah River"];
  way["waterway"="river"]["name"="North Fork Shenandoah River"];
  relation["waterway"="river"]["name"="North Fork Shenandoah River"];
  way["waterway"="river"]["name"="South Fork Shenandoah River"];
  relation["waterway"="river"]["name"="South Fork Shenandoah River"];
);
out geom;
`

async function fetchOverpass() {
  let lastErr
  for (const url of ENDPOINTS) {
    try {
      console.log(`Querying ${url}...`)
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json',
          'User-Agent': 'shenandoah-explorer/0.0 (github.com/bpmarkowitz/shenandoah)',
        },
        body: new URLSearchParams({ data: QUERY }),
      })
      if (!res.ok) {
        lastErr = new Error(`${url} responded ${res.status}`)
        console.warn(`  → ${lastErr.message}, trying next endpoint`)
        continue
      }
      return await res.json()
    } catch (err) {
      lastErr = err
      console.warn(`  → ${err.message}, trying next endpoint`)
    }
  }
  throw lastErr ?? new Error('All Overpass endpoints failed')
}

function summarize(fc) {
  const byName = new Map()
  for (const f of fc.features) {
    const name = f.properties?.name ?? '(unnamed)'
    byName.set(name, (byName.get(name) ?? 0) + 1)
  }
  return [...byName.entries()].map(([n, c]) => `  ${c}× ${n}`).join('\n')
}

const osm = await fetchOverpass()
const geojson = osmtogeojson(osm)

// Keep only LineStrings and MultiLineStrings — these are the river geometries.
// Points (e.g. relation members) are dropped.
geojson.features = geojson.features.filter((f) =>
  f.geometry?.type === 'LineString' || f.geometry?.type === 'MultiLineString'
)

if (geojson.features.length === 0) {
  throw new Error('No river features returned — Overpass query may have changed.')
}

mkdirSync(dirname(OUT_PATH), { recursive: true })
writeFileSync(OUT_PATH, JSON.stringify(geojson))

console.log(`\nWrote ${geojson.features.length} features to ${OUT_PATH}`)
console.log(summarize(geojson))
