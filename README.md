# Morya Complex, Karad — 3D website

A scroll-driven 3D website for a G+5 building: 4 office spaces on the ground floor and 4 × 2 BHK flats on each of floors 1–5. See [PLAN.md](PLAN.md) for the full plan.

> **All project details are dummy placeholders.** The address, RERA number, prices, phone, WhatsApp number, flat status and landmarks all need replacing with real details.

## Run

```powershell
npm install
npm run dev
```

Open http://localhost:3000.

## Scroll story

| Section | What happens in 3D |
|---|---|
| Hero | Building at dusk, slowly swaying |
| Location | Camera rises to an aerial view, landmark pins appear |
| Building | Floors separate (exploded view) with labels |
| Choose your flat | Floors above the chosen one fly away; units are coloured by status and clickable |
| Step inside | Walls of a sample 2 BHK rise from the floor, with room hotspots |
| Amenities → Contact | Regular page sections: amenities, specs, progress, EMI calculator, enquiry form |

## Where to change things

- **All text and data** (flats, prices, status, landmarks, amenities, specs, contact): `content/project.ts`
- **Camera positions per section**: `lib/sceneState.ts` → `getKeyframes`
- **Building model** (procedural, no 3D files yet): `components/three/Building.tsx`
- **Sample flat layout**: `components/three/FlatInterior.tsx`
- **Neighbourhood, roads, landmark pins**: `components/three/Surroundings.tsx`
- **Styles**: `app/globals.css`

## Not done yet

- The enquiry form doesn't send anything yet. It shows a thank-you message and opens WhatsApp with a pre-filled message. Connect it to email or a Google Sheet once real contact details exist.
- The building is made from simple boxes. Swap in a Blender model (GLB) once there are real plans.
- The page is in English apart from the Marathi tagline. There's no Marathi version yet.
- The "Download floor plan" button only scrolls to the contact form. There's no brochure PDF yet.

## Real assets (CC0, Poly Haven)

Downloaded from polyhaven.com (CC0, free for commercial use, no attribution required):

- `public/hdri/sky.hdr`: "Kloofendal 48d Partly Cloudy (Pure Sky)", used for lighting and the sky backdrop.
- `public/textures/<id>/`: photo-scanned materials (asphalt, interlocking pavers, stone tiles, grass, plaster, concrete, laminate floor, marble, bathroom tiles). Each folder has `diff.jpg`, `nor.jpg` and `arm.jpg`; they are loaded by `lib/pbr.ts`.
- `public/models/<id>.glb`: furniture, plants, garden lamps and benches, compressed with gltf-transform (meshopt geometry + 512 px WebP textures, 2.7 MB in total). Placed by `components/three/Models.tsx`; placements are in `FURNITURE` (`FlatInterior.tsx`) and `gardenPatch` (`Surroundings.tsx`).

To add another Poly Haven model: download its 1k glTF, then run `npx @gltf-transform/cli optimize <in.gltf> public/models/<id>.glb --compress meshopt --texture-compress webp --texture-size 512` and add the id to `ModelId`.

The mountains are generated in `components/three/Mountains.tsx` (Sahyadri-style stepped basalt ridges), so they need no download.
