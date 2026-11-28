# 武林群英傳 Wulin Heroes

A Diablo II-style wuxia action RPG on a world map in the manner of Tactics Ogre (皇家騎士團), playable in the browser
(three.js). It is built on the engine of 龍門武林 (Longmen Wulin).

## The world map

- About 110 places on a map of China, joined by roads:
  - 20 towns, with a shop, a smith and the storehouse;
  - 24 sect gates: the 16 great sects (寒江閣、暴龍崖、幽冥教、龍門刀莊、千佛寺、馭妖宗、少林寺、武當派、峨嵋派、華山派、崑崙派、崆峒派、丐幫、唐門、天山派、明教) and the 8 lesser ones;
  - about 46 wild places, each held by one of the small schools of its region (幫、會、鏢局、拳館、家莊… more than 70 of them);
  - 20 caves and old tombs.
- A place's level is how many roads it is from 龍門, from 1 to about 30.
- Double-click a place to walk there. You can go anywhere you have been, and one step beyond.
- **Grind anywhere:** at any place you have reached, press Enter to go in. Each time you enter you get a new battle
  map at that place's level:
  - wild ground has the land's monsters and the local small school, with its chief or a big monster at the far end;
  - a sect has sparring with its disciples and elders, and finally the master;
  - a cave or tomb gets harder the further in you go, with a monster boss in the depths.
  - T takes you back to the world map.

## The 108 heroes and the 108 legends

- **108 famous heroes** (江湖榜) wander from place to place and gain renown. Their deeds appear as news, and blue
  marks on the map show where they are. Meet one and beat them, and you take part of their renown.
- **108 legendary monsters** (傳說魔物): each is a giant monster in its element's colour (fire, frost, poison,
  thunder, shadow, blood, gold, ghost, sand), with that element's big moves (rings of shots, charges, stomps,
  summoning). Each has a name of its own, a lair on the map (red marks) and a unique item only it drops. Beaten, it
  returns five minutes later. The bestiary (B) records the ones you have seen and beaten.

## Loot

- **White, blue (1–2 affixes), yellow (3–5 affixes) and gold uniques**, plus each legend's own unique.
- **Sockets and runes (符文):** 24 runes, from 金 to 太極. Each gives one thing in a weapon and another in armour.
  Click a rune, then an item with a free socket.
- **Runewords (符文之語):** the right runes, in order, in a white item with exactly that many sockets: 天雷、寒江、焚天、
  龍吟、鐵壁、玄武、鳳翼、太極、明目、靈台、虎威、麟甲. The list is in the 江湖 panel (J).
- **Sets (套裝):** 8 sets of 3–5 pieces (江湖遊俠、寒江、暴龍、幽冥、金剛、刀莊、馭妖、天下第一). The more pieces you wear,
  the more bonuses you get.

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
- **Auto-play** (Z on the world map or in the field):
  - it grinds a place, comes out and goes back in, and after a set number of clears walks on to a new place within
    the level limit;
  - when the pack is full or the potions run out, it walks to the nearest town to sell, store and restock, then walks
    back;
  - if it dies, it gets up in town and carries on.

**Controls:** world map: drag, wheel, double-click; Enter to go in. Field: left click to move, attack and pick up;
Q W E R or right click for skills; 1–4 potions; T back to the world map. I pack, C character, K skills, V paper doll,
J 江湖, B bestiary, Z auto, O auto settings.

## Files

- `js/main.js`: the game, in two modes (world map and field), travel, entering places, the heroes and legends, saving.
- `js/worldmap.js`: the world map screen.
- `js/data/atlas.js`: the places and roads (seeded).
- `js/data/fieldgen.js`: a place's battle map. `js/data/gen.js`: the biomes.
- `js/data/legends.js`: the 108 legends and their uniques.
- `js/data/loot.js`: runes, runewords, sets.
- `js/items.js`: making items, sockets, set bonuses, tooltips, drops.
- `js/data/jianghu.js`: sects, regions, small schools, the 108 heroes, titles, proficiency.
- `js/world.js`, `js/actors.js`, `js/fx.js`, `js/ui.js`, `js/auto.js`, `js/rig/`: the engine from 龍門武林.

## Licences

The 3D characters and animations are Quaternius's Universal Base Characters, Modular Character Outfits – Fantasy and
Universal Animation Library 1 & 2 (CC0). Everything else is original. The code is MIT licensed.
