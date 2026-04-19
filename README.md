# Shenandoah

A visual-foundation prototype: a full-screen map where the Shenandoah River is treated as a *designed object* rather than a utility feature.

> This is not about functionality. It answers one question:
> **What does the Shenandoah River look like when treated as a designed object?**

## Stack

- Vite + React + TypeScript
- Mapbox GL JS (`dark-v11` basemap, further muted at runtime)
- River geometry: OpenStreetMap via Overpass API (fetched once, checked in)

## Setup

1. **Install dependencies**

   ```sh
   npm install
   ```

2. **Get a Mapbox token**

   - Sign up at [mapbox.com](https://mapbox.com) (free tier is generous).
   - Go to **Account → Tokens**.
   - Click **Create a token** (the default public scopes are fine) or copy your default public token.
   - The token starts with `pk.`.

3. **Configure the token**

   ```sh
   cp .env.example .env.local
   # then edit .env.local and paste your pk.... token
   ```

4. **(Already done, but if you ever want to refresh the river data)**

   ```sh
   npm run fetch-river
   ```

   This queries Overpass for the three Shenandoah rivers (North Fork, South Fork, Main Stem) within the Virginia/West Virginia watershed bbox and writes `public/data/shenandoah.geojson`. It's committed to the repo, so you only need to re-run for fresher data.

5. **Run the dev server**

   ```sh
   npm run dev
   ```

   Open [http://localhost:5173](http://localhost:5173).

## What you should see

- A dark, near-black map centered on the Shenandoah watershed.
- A luminous cyan river (with a soft glow casing) flowing from the southern forks up to Harpers Ferry.
- Roads and labels muted well below the river visually.
- Standard pan/zoom. No popups, markers, hover states, or UI chrome — by design.

## Structure

```
public/data/shenandoah.geojson   # river geometry (static)
scripts/fetch-river.mjs          # one-shot Overpass fetch
src/components/RiverMap.tsx      # the map
src/App.tsx                      # full-bleed shell
```
