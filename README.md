# 武林群英傳 Wulin Heroes

A wuxia tactical RPG (SLG) on a world map in the manner of Tactics Ogre (皇家騎士團), with Diablo II's loot, playable in
the browser (three.js). It is built on the engine of 龍門武林 (Longmen Wulin).

## The world map

- About 110 places on a map of China, joined by roads:
  - 20 towns, with a shop, a smith and the storehouse;
  - 24 sect gates: the 16 great sects (寒江閣、暴龍崖、幽冥教、龍門刀莊、千佛寺、馭妖宗、少林寺、武當派、峨嵋派、華山派、崑崙派、崆峒派、丐幫、唐門、天山派、明教) and the 8 lesser ones;
  - about 46 wild places, each held by one of the small schools of its region (幫、會、鏢局、拳館、家莊… more than 70 of them);
  - 20 caves and old tombs.
- A place's level is how many roads it is from 龍門, from 1 to about 30.
- Double-click a place to walk there. You can go anywhere you have been, and one step beyond.
- **Grind anywhere:** at any place you have reached, press Enter to fight there. Each battle is new, at that place's
  level. Wild ground brings the land's monsters and the local small school (sometimes its chief). A sect brings its
  disciples, elders and sometimes the master. Caves and tombs bring their creatures and sometimes a monster boss. You
  can also challenge a legend or a hero who is at the place.

## Battles (SLG)

- **The board:** a grid with heights, in the land's colours, with rocks, trees and coffins in the way. Your party
  starts on the left and the foes on the right.
- **Turns:** units act in order of speed (the strip at the top shows the next ten). On a unit's turn it can **move**
  (up to its move, climbing no more than its jump) and **act**: attack, use one of its school's skills, or give a
  potion to itself or a neighbour. Then it waits.
- **Facing and height:** a hit from the side does 15% more damage, and from behind 35% more and is easier to land. A
  hit from higher ground is stronger too.
- **Skills on the grid:** every school's skills work on the grid. Darts and sword-qi are ranged. Whirlwinds hit the
  tiles around you. Sword rain hits an area you aim at. Thrusts hit a line, a dash rushes through a line, and there
  are buffs, heals and summons. Frost slows, freezing and stunning cost a turn, and burning and poison hurt every turn.
- **AI:** the enemies think for themselves (where to stand, whom to hit, when to use a big move or heal). **Auto
  battle** (A) gives your side to the same AI, and you can set the speed to ×1, ×2 or ×4 (S).
- **The party:** up to eight. You start with two friends from the road. Towns have taverns where you can hire more,
  and heroes you beat may ask to join. Each member has their own level, stats, skill tree, gear and paper doll. The
  pack, gold and potion belt are shared. Everyone is rested after each battle.
- **Moves:** each weapon has several plain attacks, picked at random each time:
  - sword: slashes and a stab
  - sabre: an overhead chop and a heavy slash
  - spear: a thrust, a lunge and a spinning sweep
  - darts: a throw, a flick and a two-handed toss
  - fan: a wave and a sweep
  - fists: jab, cross, hook, front kick, roundhouse and palm strike
  - sabre and shield: a shield bash

  Each kind of skill has its own move: whirlwinds spin, sword rain leaps into the air, thrusts lunge, buffs power up,
  heals clasp the hands. The greatest skills (level 12 and up) play as 絕招, with the camera closing in, slow motion,
  a combo and a flash. Blows land one by one with their own numbers and a moment of stillness. Moves are clips from
  the animation library strung together, the body carried with them, and poses laid over them where the library has
  nothing (kicks, palms, spear thrusts): see `js/moves.js`.
- **Save slots:** six. The title screen lists them; in game, L saves to another slot or loads one.
- **Results:** experience goes to the one who strikes the blow, with a share for the rest. Loot (gold, gear, runes, a
  legend's unique) is counted at the end. Lose, and you wake in the nearest town.

## The 108 heroes and the 108 legends

- **108 famous heroes** (江湖榜) wander from place to place and gain renown. Their deeds appear as news, and blue
  marks on the map show where they are. Meet one and beat them, and you take part of their renown.
- **108 legendary monsters** (傳說魔物): each is a giant monster in its element's colour (fire, frost, poison,
  thunder, shadow, blood, gold, ghost, sand), with that element's big moves (rings of shots, charges, stomps,
  summoning). Each has a name of its own, a lair on the map (red marks) and a unique item only it drops. Beaten, it
  returns five minutes later. The bestiary (B) records the ones you have seen and beaten.

## 盤古巨魔

- **Where:** a giant of stone appears at a random place on the world map, marked with a large 巨 and its HP bar.
- **HP that never heals:** its HP is huge (tens of thousands and up) and never regenerates. Every fight against it
  wears it down, and the next fight starts where the last one stopped. Win, lose or retreat, the damage you dealt
  stays. Losing to it costs nothing, and each fight pays experience and gold for the damage done.
- **How it fights:** it stomps, charges, throws rings of shots and calls up 山魅.
- **Its fall:** brings three uniques, two set pieces, high runes, a heap of gold and a great deal of renown, and the
  whole 江湖 hears of it.
- **The next one:** twenty minutes later a stronger one rises somewhere else.
- **Auto-play** leaves it alone; you choose when to fight it.

## Loot

- **White, blue (1–2 affixes), yellow (3–5 affixes) and gold uniques**, plus each legend's own unique.
- **Sockets and runes (符文):** 24 runes, from 金 to 太極. Each gives one thing in a weapon and another in armour.
  Click a rune, then an item with a free socket.
- **Runewords (符文之語):** the right runes, in order, in a white item with exactly that many sockets: 天雷、寒江、焚天、
  龍吟、鐵壁、玄武、鳳翼、太極、明目、靈台、虎威、麟甲. The list is in the 江湖 panel (J).
- **Sets (套裝):** 8 sets of 3–5 pieces (江湖遊俠、寒江、暴龍、幽冥、金剛、刀莊、馭妖、天下第一). The more pieces you wear,
  the more bonuses you get.

## Weapon and armour properties

Magic, rare, unique, set and runeword items can roll properties that act in battle:
- **On a hit:** 流血 (bleeding), 中毒, 點燃, 冰凍 and 麻痺 (lose a turn), 封穴 (no skills), 虛弱 (deals less), 詛咒 (takes
  more).
- **Extra damage:** 壓碎 (a share of the target's current life), 真實傷害 (ignores defence), 破甲, 斬殺 (more against
  the wounded), 連擊 (a second blow), 橫掃 (splash to neighbours), 擊退 (knocked back a tile, more hurt against a wall).
- **Gain:** 偷取 (silver, or a piece of the enemy's gear), 吸血, 吸內, 嗜殺 (healing on a kill), 悟性 (experience),
  財運 (silver).
- **When struck:** 反擊 (a counterattack) and 荊棘 (thorns).
- **Battle movement:** 輕身 and 神行 (faster turns, more tiles), 省力 (cheaper skills), 金鐘 (damage reduction).

Every property is explained in the item tooltips and in the help (H).

**Enemies wear gear too.** People carry a weapon and a piece or two; some beasts carry something; legends and the
盤古巨魔 carry treasures. Their gear really changes them, and you can see it by selecting them. Each piece may drop
when they fall, or you can **steal** it. 幽冥教 and 馭妖宗 have 妙手空空, and weapons with 偷取 steal on a hit. Stolen
things are kept even if the battle is lost.

**The treasure lists** hold 227 uniques (including each legend's own), 58 sets and 111 runewords. The new ones are
built around themes (blood, frost, thunder, poison, fire, the thief, the crusher, the iron wall, the sage, shadow,
life). **寶物譜** (G) lists them all, can be searched, and marks the ones you have had.

**The interface:**
- 說明 (H) explains controls, the map, combat, properties and loot.
- Click a belt slot to take potions off or sell them.
- The pack holds 200 and the storehouse 1000. Both have filters (kind, rarity, with sockets, words in the name or
  affixes) and act on what is filtered: store it all, take it all back, or sell it all (never uniques, sets or
  runewords).
- 整理 sorts the pack.
- Tooltips compare an item with what the chosen companion wears.
- The character sheet lists the gear's properties.

## Your hero

- Six schools, each with a skill tree of three branches:

| School | Leader | Weapon | Branches |
|---|---|---|---|
| 寒江閣 | 柳寒煙 | sword | 寒江劍法 (sword-qi, sword rain, ten thousand swords), 冰心訣 (frost and freezing), 踏雪身法 (dash, whirlwind, crit) |
| 暴龍崖 | 冷笑天 | spear | 暴龍槍法 (thrust, sweep, the fire-dragon charge), 龍炎 (fire and burning), 霸體 (charge, war-cry, damage cut) |
| 幽冥教 | 屠千秋 | darts and poison | 暗器 (fans of darts, piercing nails, 暴雨梨花, 閻王帖), 毒功 (poison), 鬼影 (smoke, dodging, shadow clones) |
| 龍門刀莊 | 奕叡 | sabre | 龍門刀法 (cleave, blade waves, 龍門斬), 刀盾 (shield bash, rattan shield, thorns), 刀莊心法 (fury, lifesteal) |
| 千佛寺 | 苦禪 | fists | 羅漢拳 (fists, golden palm, 如來神掌), 金鐘罩 (shields, toughness), 禪心 (lion's roar, healing, finger strikes) |
| 馭妖宗 | 墨無涯 | fan | 召妖 (summons 山魈, fox spirits, jiangshi, a bull demon), 妖術 (fox-fire, gusts, ghosts), 御妖 (stronger summons) |

- **Weapon proficiency** with no cap; renown and titles; the **paper doll** (V) for build, face, hair, beard, skin
  and accessories. Everyone you meet looks different.
- **Auto-play** (Z on the world map):
  - it fights at a place with auto battle, comes out and goes back in, and after a set number of wins walks on to a new
    place within the level limit;
  - when the pack is full or the potions run out, it walks to the nearest town to sell, store and restock, then walks
    back;
  - after a defeat it restocks and carries on.

**Controls:** World map: drag to look, wheel to zoom, double-click to travel, Enter to fight. In battle: choose from the
menu, click a tile; right click or Esc to go back; A auto battle; S speed; [ ] to turn the view; wheel to zoom.
Anywhere: P party, I pack and gear, C stats, K skills, V paper doll, J 江湖, B bestiary, Z auto-play, O auto settings.

## Files

- `js/main.js`: the game: world map and battle modes, the party, travel, who you fight where, heroes and legends, saving.
- `js/moves.js`: how blows look (combos, lunges, leaps, spins, kicks and palms laid over the clips, 絕招).
- `js/tactics.js`: the tactical battle (with the battlefield art from `assets/battle`): the board, turns, moves, skills read as tactical ones, damage, the AI, its UI.
- `js/worldmap.js`: the world map screen.
- `assets/`: the painted world map (built by `tools/build_worldmap.py` from open elevation and Natural Earth data) and the place icons.
- `js/data/atlas.js`: the places and roads (seeded).
- `js/data/fieldgen.js`: a place's battle map. `js/data/gen.js`: the biomes.
- `js/data/legends.js`: the 108 legends and their uniques.
- `js/data/loot.js`: runes, runewords, sets.
- `js/items.js`: making items, sockets, set bonuses, tooltips, drops.
- `js/data/jianghu.js`: sects, regions, small schools, the 108 heroes, titles, proficiency.
- `js/world.js`, `js/actors.js`, `js/fx.js`, `js/ui.js`, `js/auto.js`, `js/rig/`: the engine from 龍門武林.

## Licences

- **3D characters and animations:** Quaternius's Universal Base Characters, Modular Character Outfits – Fantasy and
  Universal Animation Library 1 & 2 (CC0).
- **Map icons:** by Delapouite and Lorc, from game-icons.net, licensed under CC BY 3.0
  (https://creativecommons.org/licenses/by/3.0/). Recoloured.
- **Elevation data:** Mapzen Terrain Tiles (AWS Open Data), including SRTM, GMTED2010 and ETOPO1; see
  https://github.com/tilezen/joerd/blob/master/docs/attribution.md
- **Rivers, lakes, coasts and borders:** made with Natural Earth (public domain).
- **Battlefield textures:** ambientCG and Poly Haven (CC0). **Battlefield models:** Kenney (Nature, Graveyard and
  Survival kits) and Quaternius (CC0); "Japanese Stone Lamp" by Flopsi (https://poly.pizza/m/5gZfOZIW92k), licensed
  under CC BY 3.0.
- **Everything else** is original. The code is MIT licensed. Details are in `assets/LICENSES.md`.

## Moves and effects
- Fist schools fight with real martial arts from motion capture (CMU database): karate kicks and punches, a tornado kick,
  and tai chi for gathering qi and healing. Weapon schools keep their sword clips, and add a kick here and there.
- Ranged skills show what they are: a flying sword (seven gathered in the air for a 絕招), spinning darts, a palm of qi
  rippling the air, crescents of blade-qi, rains of swords or a giant falling palm.
- Blows leave ink brushstrokes. A skill's name is written in brush calligraphy. A 絕招 gets a war drum, a low side
  camera and slow motion.
- Sounds are synthesised in the browser (no audio files); M mutes them.
- Auto-play equips anything better that it picks up, for the whole party; 一鍵換裝 in the pack does the same.

## Beasts
Real animated animals and monsters (Quaternius, CC0) on their own models (js/rig/beasts.js): wolves, red foxes, deer
spirits, wild horses, yaks, spider spirits, snake demons, toad spirits, ghosts, skull ghosts, imps, red demons, yetis and
yaksha, plus the black dragon, the white dragon horse and the wolf king. They live in each land's battles and in caves
and tombs, and legendary monsters can grow from them.

## Chinese clothes
Made on the body (js/rig/hanfu.js): a robe skirt of four panels skinned to the hips and thighs (its slits open on a stride,
its front swings with a kick) in three lengths, wide bell sleeves, a crossed collar (right over left), a broad waist band
with a jade pendant, a monk's kasaya, bracers and the official's 幞頭 cap. People wear them by kind (heroes in long robes,
scholars in floor-length ones with wide sleeves, bandits in short ones), and the 紙娃娃 panel offers them all.

## What you wear is what you see
Each armour base shows on the body (js/rig/gearlook.js): cloth robes and collars, leather, steel or black-lacquer
lamellar with a chest mirror, war skirts, helmets with a red plume, iron bamboo hats, official caps and gold crowns,
shoulder plates, bracers, wide sleeves, capes, jade pendants. Each piece has its own colours (a unique's or a set's
from its dye), and its trim shows its rarity: plain, blue, gold, and shining for uniques, sets and runewords. New bases:
長衫, 道袍, 錦袍, 頭巾, 幞頭, 鐵盔, 束髮金冠, 披風, 廣袖. Enemies show the armour they carry.

## Sound and music
Nothing synthesised: battle sounds are recordings (CC0 sword swings and clashes from StarNinjas and artisticdude on
OpenGameArt, Kenney's punches and falls) and a war drum, cymbal and koto chime played from a sound font's recorded
instruments, several takes of each, pitched a little differently every time. The music was composed for the game and
played by sampled koto, flute, pan flute, fiddle, harp, strings, choir, brass and timpani (no Japanese instruments) (GeneralUser GS,
rendered by tools/audio/music3.py with a small SoundFont player, sf2.py): 江湖行, 山水 and 俠客行 on the map, 市井 and 茶樓 in
towns, 刀光劍影 and 風雲 in battle, 幽冥 in caves and tombs, 決戰 against the great ones, 盤古 against the giant, one
after another within a scene, and stings for a win or a loss. The 聲 panel (U) sets the music's and the sounds' volumes;
M toggles all sound, N the music.
