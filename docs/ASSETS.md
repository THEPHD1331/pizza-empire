# Art and licensing

## Phase 07 additions

Construction objects use original canvas drawings in src/game/rendering/construction.ts. The editor floor plan uses original SVG geometry. Floor and wall palettes are generated from local color definitions. All are project artwork and can be replaced by updating the drawing functions while retaining footprint anchors. No external assets or audio were added.


Staff use original variants of the chef drawing in src/game/rendering/chef.ts. The chef has a blue uniform and toque band. The cashier has a green cap and scarf. Both use the existing tray artwork and foot anchor.

Little Olive uses original isometric artwork with a terracotta, cream and green palette. The game is silent. All assets ship locally.

| Key or location | Source and use |
| --- | --- |
| garden | Original seeded lawn, flowers, shrubs and fences drawn in src/game/rendering/garden.ts |
| room | Original tiled floor, walls, lamps, sign and window in room.ts. Drawing primitives, plants and pizza in paint.ts |
| store, prep, oven, counter | Original pantry, preparation bench, brick oven and serving counter in stations.ts. Drawn as independent textures with -active variants and temporary per-station occlusion masks |
| owner | Original chef in chef.ts. Texture names append stride (-1, 0, 1) and carrying state (true or false). The foot anchor stays at 119/130 of the texture height. |
| Guests | Original canvas portraits in src/game/rendering/guest.ts. Three appearances use archetype colors, a walk cycle and a shared foot anchor. Kitchen.ts draws the order and satisfaction symbols. Keep variant, stride and archetype keys and the foot anchor at 96/102 when replacing. |
| tray | Original tray, dough, sauce, cheese, topping markers and prepared and baked pizza artwork in props.ts. The picture updates when carried slots change. |
| plant, access, shadow | Planter from paint.ts and green interaction tiles and foot shadow from Kitchen.ts. All are original drawings. |
| Entrance | Steps and welcome mat drawn into the floor in room.ts. |
| Production | Original pizza textures keyed by stage and recipe. Recipe accents and ingredient colors come from src/config. Progress bars, ready markers and hot oven particles are drawn in Kitchen.ts. Keep both stage variants when replacing artwork. |
| pointer | Original marker in src/game/scenes/Kitchen.ts |
| public/slice.svg | Original slice logo and favicon |
| src/ui/App.tsx, KitchenMenu.tsx and style.css | Original bag, coin and button styling. Book, play, pause, expand, minimize, hand, flag, settings, plus, minus, store, pizza, coin, lock, check, upgrade and close symbols come from lucide-react |
| Fredoka 700 and Nunito 800 | Locally packaged Latin fonts from @fontsource under SIL Open Font License 1.1 |

The public/third-party-licenses.txt file carries notices for the fonts, Lucide and runtime libraries and is copied into production output. Lucide includes ISC and inherited MIT terms. Keep the notices synchronized with dependency changes.

## Replacing artwork

Keep stable asset keys separate from entity IDs. Preserve the foot origin, intended orientation and logical tile dimensions of new sprites. Verify depth, scaling, legibility and reduced motion on desktop and mobile. Keep file paths and loading in the presentation layer. Never let pixel dimensions dictate collisions or prices.

Use original work or verified redistribution rights. Record the author, source, license, modifications and attribution with each replacement. Include required license text in public output. Avoid proprietary maps, recognizable characters and copied interfaces. Do not add music unless the user supplies or authorizes it.
