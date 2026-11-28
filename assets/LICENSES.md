# Asset licences

## worldmap.jpg

Built by `tools/build_worldmap.py` from the data below. Projection: plate carrée, lon 70°E–138°E, lat 15°N–56°N, 40 px per degree (2720 × 1640). x = (lon − 70) · 40, y = (56 − lat) · 40.

### Elevation: Terrain Tiles (Mapzen / AWS Open Data)
- Source: `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png` (Terrarium encoding, zoom 6), https://registry.opendata.aws/terrain-tiles/
- Licence: free to use with attribution. The underlying sources each have their own terms. See https://github.com/tilezen/joerd/blob/master/docs/attribution.md
- Attribution text required:

  > Elevation data: Mapzen Terrain Tiles (AWS Open Data). Contains data from ETOPO1 (NOAA), GMTED2010 (USGS), SRTM (NASA/USGS), NED (USGS), ETOPO and other sources; see https://github.com/tilezen/joerd/blob/master/docs/attribution.md

  (Some regional sources inside the tile set, such as Canada's CDEM, the EU-DEM and others, fall outside this map's extent. The sources for East Asia are SRTM, GMTED2010 and ETOPO1, which are public domain or US-government works.)

### Coastlines, land, country borders, lakes, rivers: Natural Earth
- Source: https://github.com/nvkelso/natural-earth-vector (GeoJSON 1:10m: `ne_10m_land`, `ne_10m_admin_0_countries`, `ne_10m_lakes`, `ne_10m_rivers_lake_centerlines`)
- Licence: public domain (https://www.naturalearthdata.com/about/terms-of-use/). No attribution is required. A credit is welcome:

  > Made with Natural Earth. Free vector and raster map data @ naturalearthdata.com.

Paper texture, colours, hatching and wave marks are generated procedurally by the build script (no third-party content).

## icons/

All six icons come from game-icons.net and are licensed **CC BY 3.0** (https://creativecommons.org/licenses/by/3.0/). Changes made: recoloured (warm fill, dark ink outline, parchment halo) and given padding. The cave icon also has a dark mouth shape added.

| File | Original icon | Author | URL |
|---|---|---|---|
| `icons/town.svg` | Castle | Delapouite | https://game-icons.net/1x1/delapouite/castle.html |
| `icons/sect.svg` | Pagoda | Delapouite | https://game-icons.net/1x1/delapouite/pagoda.html |
| `icons/wild.svg` | Forest camp | Delapouite | https://game-icons.net/1x1/delapouite/forest-camp.html |
| `icons/cave.svg` | Cave entrance | Delapouite | https://game-icons.net/1x1/delapouite/cave-entrance.html |
| `icons/tomb.svg` | Tombstone | Lorc | https://game-icons.net/1x1/lorc/tombstone.html |
| `icons/banner.svg` | Flying flag | Lorc | https://game-icons.net/1x1/lorc/flying-flag.html |

Attribution text required (CC BY 3.0):

> Map icons by Delapouite and Lorc, from game-icons.net, licensed under CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/). Recoloured.

Each SVG file also carries its own attribution in a comment.
