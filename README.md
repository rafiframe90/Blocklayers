# BlockLayers

Plan Minecraft builds in 3D in the browser, slice them along X, Y or Z, and print every layer with building instructions.

## What it does

- **Home page:** ready-made projects and your saved builds. The doors, item sorter, iron farm, raid farm, villager breeder and trading hall are made for Bedrock Edition and come with a build guide.
- **Item finder:** `/items` shows where all 1,545 Bedrock items go in the lava dragon storage. You can search and print it.
- **3D builder:** place, erase, swap, fill, boxes and walls, copy, move, turn, mirror, undo and redo. Builds can be up to 128×128×128.
- **Layers:** draw directly on any layer. Y goes floor by floor. X and Z are slices from the side. Each can start from either end.
- **Printing:** a cover with a 3D picture and materials list, then a plan for each layer with its blocks and written steps. Colour prints use the block pictures. Black and white prints use letters.
- **Saving:** builds save in the browser. **Save file** downloads a copy that you can open on another device.

There is no login, database or environment variable.

## Run it

Needs Node 20.9 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Put it on Vercel

In Vercel, choose **Add New → Project**, import this repository and press **Deploy**. The default Next.js settings work as they are.

## Code map

| Path | What is there |
| --- | --- |
| `lib/blocks.ts` | The list of blocks. Add new ones here. |
| `lib/textures.ts` | Block pictures, drawn in code. None are Minecraft's own files. |
| `lib/projects.ts`, `lib/projects2.ts` | The ready-made projects and their guides. Add new ones here. |
| `lib/projects3.ts`, `lib/dragon.ts`, `lib/places.ts`, `lib/itemdata.ts` | The lava dragon storage, and the place of every item |
| `lib/shapes.ts` | Stairs, slabs, fences, doors and other shapes |
| `lib/layers.ts` | X, Y and Z slicing, and the written steps |
| `lib/scene.ts` | The 3D view |
| `components/PrintDialog.tsx` | The printed pages |

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
