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

## battle/ (tactical battlefield textures and props)

The index is `battle/manifest.json`. Each entry has a `source` field that names its original asset.

### Textures: `battle/tex/*.jpg`

Each texture is the colour (albedo) map only, resized from 1K to 512×512 and toned slightly (saturation ×0.85, contrast ×0.9). All are **CC0 1.0** (https://creativecommons.org/publicdomain/zero/1.0/). No attribution is required. Credit is welcome.

| File | Source asset | Site |
|---|---|---|
| `grass.jpg` | Grass004 | ambientCG, https://ambientcg.com/a/Grass004 |
| `grass_lush.jpg` | Grass007 | ambientCG, https://ambientcg.com/a/Grass007 |
| `grass_dry.jpg` | leafy_grass | Poly Haven, https://polyhaven.com/a/leafy_grass |
| `sand.jpg` | Ground054 | ambientCG, https://ambientcg.com/a/Ground054 |
| `sand_rocky.jpg` | dry_ground_rocks | Poly Haven, https://polyhaven.com/a/dry_ground_rocks |
| `snow.jpg` | Snow010A | ambientCG, https://ambientcg.com/a/Snow010A |
| `snow_patchy.jpg` | Snow015 | ambientCG, https://ambientcg.com/a/Snow015 |
| `rocky_ground.jpg` | rocks_ground_01 | Poly Haven, https://polyhaven.com/a/rocks_ground_01 |
| `forest_floor.jpg` | forest_leaves_02 | Poly Haven, https://polyhaven.com/a/forest_leaves_02 |
| `forest_autumn.jpg` | forest_floor | Poly Haven, https://polyhaven.com/a/forest_floor |
| `loess.jpg` | Ground062S | ambientCG, https://ambientcg.com/a/Ground062S |
| `farm_soil.jpg` | farm_soil | Poly Haven, https://polyhaven.com/a/farm_soil |
| `flagstone.jpg` | stone_tiles_02 | Poly Haven, https://polyhaven.com/a/stone_tiles_02 |
| `cobblestone.jpg` | PavingStones070 | ambientCG, https://ambientcg.com/a/PavingStones070 |
| `cave_floor.jpg` | Ground023 | ambientCG, https://ambientcg.com/a/Ground023 |
| `earth_side.jpg` | excavated_soil_wall | Poly Haven, https://polyhaven.com/a/excavated_soil_wall |
| `rock_side.jpg` | Rock022 | ambientCG, https://ambientcg.com/a/Rock022 |
| `mossy_rock_side.jpg` | rock_wall_02 | Poly Haven, https://polyhaven.com/a/rock_wall_02 |
| `snow_rock_side.jpg` | snow_field_aerial | Poly Haven, https://polyhaven.com/a/snow_field_aerial |
| `sandstone_side.jpg` | cliff_side | Poly Haven, https://polyhaven.com/a/cliff_side |
| `cave_rock_side.jpg` | dark_rock_02 | Poly Haven, https://polyhaven.com/a/dark_rock_02 |
| `stone_brick_side.jpg` | Bricks076A | ambientCG, https://ambientcg.com/a/Bricks076A |

Optional credit:

> Textures from ambientCG (ambientcg.com) and Poly Haven (polyhaven.com), CC0.

### Props: `battle/props/`

The files are unmodified. They are only renamed (each original name is in the manifest's `source` field).

- `props/kenney-nature/`: **Kenney, Nature Kit 2.1**, https://kenney.nl/assets/nature-kit. **CC0 1.0.**
- `props/kenney-graveyard/` (with `Textures/colormap.png`): **Kenney, Graveyard Kit 5.0**, https://kenney.nl/assets/graveyard-kit. **CC0 1.0.**
- `props/kenney-survival/` (with `Textures/colormap.png`): **Kenney, Survival Kit**, https://kenney.nl/assets/survival-kit. **CC0 1.0.**
  Optional credit: "Kenney (www.kenney.nl)".
- `props/quaternius/`: **Quaternius** (https://quaternius.com), downloaded from Poly Pizza. **CC0 1.0.**
  - `bamboo.glb`: Bamboo, https://poly.pizza/m/xBPj13w3JQ
  - `torii_gate.glb`: Torii Gate, https://poly.pizza/m/7SyXZ62xR5
  - `dead_tree.glb`: Dead Tree, https://poly.pizza/m/16MPvqwlmE
  - `dead_tree_snow.glb`: Dead Tree with Snow, https://poly.pizza/m/PILl2nbDNz
  - `crystal_big.glb`: Big Crystal, https://poly.pizza/m/pf5lzmgr2J
  - `crystal_cluster.glb`: Mineral, https://poly.pizza/m/STixpWYaTd
- `props/misc/stone_lantern.glb`: **"Japanese Stone Lamp" by Flopsi**, https://poly.pizza/m/5gZfOZIW92k. Licensed **CC BY 3.0** (https://creativecommons.org/licenses/by/3.0/). Unmodified, only renamed.

Attribution text required (CC BY 3.0):

> "Japanese Stone Lamp" by Flopsi (https://poly.pizza/m/5gZfOZIW92k), licensed under CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/).

## Motion capture (assets/mocap.json)
Martial arts motions from the CMU Graphics Lab Motion Capture Database, http://mocap.cs.cmu.edu (created with funding
from NSF EIA-0196217), retargeted to the Quaternius rig with tools/mocap. The raw data is not redistributed.

## Animals and monsters (models/beasts/)
Animated models by **Quaternius** (https://quaternius.com), downloaded from Poly Pizza (https://poly.pizza), **CC0 1.0**.
They are unmodified. Wolf, Fox, Stag, Deer, Horse, White Horse, Bull, Spider, Snake, Frog, Dragon, Ghost, Ghost Skull,
Demon (two), Yeti and Orc.

## Outfit colourways (models/tex/T_Ranger_3_BaseColor.jpg, T_Peasant_2_BaseColor.jpg)
From **Quaternius**' Modular Character Outfits – Fantasy (Standard), https://quaternius.com, **CC0 1.0**.
Converted from PNG to JPG at 1024×1024.

## Sound effects (assets/sfx/)
Recordings, trimmed and converted to mono MP3:
- blade1-7 (sword swings) and clash1-6 (sword clashes): **StarNinjas**, "20 Sword Sound Effects (Attacks and Clashes)",
  https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes, **CC0 1.0** (credit asked: StarNinjas).
- air1-3 (swings), draw1-3 (sword unsheathe), cloth1-2, mail1 (chainmail), coins: **artisticdude**, "RPG Sound Pack",
  https://opengameart.org/content/rpg-sound-pack, **CC0 1.0** (credit asked: artisticdude).
- punch1-4, punchBig, fall1-2: **Kenney**, Impact Sounds, https://kenney.nl, **CC0 1.0**.
- wardrum, gong, chime, shimmer: played from the recorded taiko, timpani, cymbal, koto and harp of GeneralUser GS (below).

## Music (assets/music/)
Ten pieces composed for this game (tools/audio/music3.py): 江湖行, 山水, 俠客行, 市井, 茶樓, 刀光劍影, 風雲, 幽冥, 決戰, 盤古,
and the win and lose stings; and played by the recorded instrument samples of **GeneralUser GS 1.471**
by S. Christian Collins (http://www.schristiancollins.com), whose licence allows "use without restriction for your own
music creation, private or commercial". The sound font itself is not included.
