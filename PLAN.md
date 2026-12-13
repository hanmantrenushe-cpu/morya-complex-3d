# Morya Complex, Karad — 3D Website Plan

## 1. Reference and creative direction

**Reference:** the Facebook reel shared (NoirPixel Agency, "BAYOU" concept). It is an immersive, **scroll-driven 3D** food website: as the user scrolls, a 3D burger's ingredients separate, float and reassemble, and the text changes with each step. The camera is controlled by the scroll, so the page feels like a film the visitor plays.

**How we use it for Morya Complex:** we keep the same storytelling idea, but the "burger" becomes the **building**:

| BAYOU (food)                         | Morya Complex (real estate)                                  |
|--------------------------------------|---------------------------------------------------------------|
| Ingredients float apart on scroll    | The building **separates floor by floor** (exploded view)      |
| Each layer shows one ingredient      | Each floor shows its **flats, shops or amenities**              |
| Close-up on texture                  | Camera flies **into a sample flat** (interior walkthrough)     |
| Final "order now" call to action     | Final **"Book a site visit / Enquire on WhatsApp"**              |

**Feel:** premium but local. Dark night-sky hero with warm golden lighting on the building, a saffron/gold accent (fits the "Morya" / Ganpati name), clean white sections for details. Bilingual text: **English + Marathi**.

## 2. Goals

1. Make visitors *feel* the project before they visit the site (3D building, flat walkthrough).
2. Get leads: site-visit bookings, WhatsApp chats, phone calls, brochure downloads.
3. Load fast on mid-range Android phones on 4G (most Karad buyers will use mobile).
4. Rank on Google for searches like "flats in Karad", "shops for sale Karad", "Morya Complex Karad".

## 3. Information we need from the client

- Approved building plans (floor plans, elevations) — CAD/PDF
- Number of floors, wings, flat types (1/2/3 BHK), shop units, carpet areas
- Amenities list, parking details, lift, water, power backup
- Exact location (Google Maps pin), nearby landmarks (bus stand, Krishna river, colleges, hospitals, highway NH-48)
- RERA registration number (must be shown on the site by law)
- Price ranges or "price on request", offers, loan partner banks
- Logo, brand colours, real site photos, construction progress photos
- Contact phone, WhatsApp number, office address, email for leads

## 4. Site map (single long scroll page + a few sub-pages)

**Home (scroll story)**
1. **Hero** — 3D building at dusk, slowly rotating. Title "Morya Complex, Karad", tagline, "Book a site visit" button.
2. **Location** — camera rises to a stylised 3D map of Karad; pins for landmarks with travel times.
3. **Exploded building** — on scroll the floors lift apart; each floor shows labels (Ground: shops + parking, 1st–Nth: flats, terrace: amenities).
4. **Choose your flat** — click a floor → floor plate highlights → click a flat → card with BHK type, carpet area, facing, status (available / booked).
5. **Inside the flat** — camera flies into a sample 2 BHK; hotspots on hall, kitchen, bedroom, balcony with specs (tiles, fittings, windows).
6. **Amenities** — small 3D vignettes or animated icons (lift, parking, CCTV, garden, power backup).
7. **Specifications** — structure, flooring, kitchen, doors, electrical, plumbing.
8. **Construction progress** — timeline with dated photos.
9. **Price / EMI calculator** — simple loan EMI calculator.
10. **Contact / Enquiry** — form, WhatsApp button, call button, Google Map, RERA number.

**Other pages:** Gallery, Floor plans (downloadable PDF brochure), About the builder, Privacy policy.

## 5. Technology

| Part              | Choice                                       | Why                                                      |
|-------------------|----------------------------------------------|----------------------------------------------------------|
| Framework         | **Next.js (React)**                           | Fast, SEO-friendly, easy to host                          |
| 3D engine         | **Three.js** via **React Three Fiber + Drei** | Standard for web 3D; good loaders and helpers             |
| Scroll animation  | **GSAP + ScrollTrigger**, Lenis smooth scroll | Same technique as the reference reel                      |
| UI animation      | Framer Motion                                 | Text and card transitions                                 |
| Styling           | Tailwind CSS                                  | Fast to build, consistent                                 |
| 3D modelling      | **Blender** (from the CAD plans)              | Free; exports glTF/GLB for the web                        |
| 3D compression    | glTF + **Draco** mesh compression, **KTX2** textures | Keeps the model small (target < 8 MB total)        |
| Lighting          | Baked lighting in Blender                     | Looks realistic while staying light on phones             |
| Forms / leads     | Server action → email + Google Sheet; WhatsApp link | Simple, no CRM needed at first                     |
| Hosting           | Vercel (or Netlify) + custom domain           | Free/cheap, global CDN                                    |
| Analytics         | Google Analytics 4 + Search Console           | Track leads and searches                                  |

## 6. 3D asset plan

1. **Building exterior** — modelled from elevations; separate object per floor so they can split apart. Target ~150k triangles.
2. **Floor plates** — simple extruded plans per floor, each flat a separate clickable mesh.
3. **Sample flat interior** — one 2 BHK, furnished, baked lighting.
4. **Surroundings** — low-detail road, trees, neighbouring blocks (keeps focus on the building).
5. **Karad map** — stylised low-poly map with landmark pins.
6. **Fallbacks** — rendered images/video for very old phones, and a "Skip 3D" option.

## 7. Performance and accessibility rules

- Show a branded loader with progress; load the interior model only when the user nears that section.
- Lower quality automatically on mobile (fewer shadows, smaller textures, lower pixel ratio).
- Target: first content in < 2.5 s on 4G, smooth 50–60 fps on a mid-range phone.
- All important text is real HTML (not inside the 3D canvas) so Google and screen readers can read it.
- Respect "reduce motion" settings: swap the scroll animation for still images.

## 8. SEO and local marketing

- Page titles/descriptions in English and Marathi; local keywords (Karad, Satara district, flats, shops).
- Structured data (`RealEstateListing`, `LocalBusiness`) and a Google Business Profile for the site office.
- Fast-loading share preview images for WhatsApp/Facebook/Instagram.
- Short screen recordings of the 3D site to use as Instagram/Facebook reels (same style as the reference).

## 9. Phases and timeline (about 7–8 weeks)

| Week | Phase                    | Output                                                                 |
|------|--------------------------|-------------------------------------------------------------------------|
| 1    | Discovery and content    | Collect plans, photos, details; confirm sections and wording           |
| 1–2  | Design                   | Moodboard, Figma mockups (mobile + desktop), scroll storyboard         |
| 2–4  | 3D modelling             | Building, floor plates, sample flat, map — optimised GLB files         |
| 3–5  | Development              | Next.js site, scroll scenes, flat selector, forms, EMI calculator      |
| 6    | Content, SEO, Marathi    | All text, translations, structured data, analytics                     |
| 7    | Testing                  | Real-device tests (low/mid Android, iPhone), speed, forms, browsers     |
| 7–8  | Launch                   | Domain, hosting, Google Business Profile, handover and training        |

## 10. Folder structure (proposed)

```
RealEstate 3D Website/
├─ app/                 # Next.js pages and layout
├─ components/
│  ├─ three/            # 3D scenes: Building, FloorExplode, FlatInterior, KaradMap
│  ├─ sections/         # Hero, Location, Amenities, Specs, Progress, Contact
│  └─ ui/               # Buttons, cards, forms, loader
├─ lib/                 # scroll timelines, flat data, EMI maths
├─ public/
│  ├─ models/           # .glb files (Draco compressed)
│  ├─ textures/         # .ktx2 textures
│  └─ images/           # photos, fallbacks, brochure PDF
├─ content/             # flats.json, amenities.json, en/mr text
└─ blender/             # source .blend files (not deployed)
```

## 11. Risks and how we handle them

| Risk                                   | Plan                                                         |
|----------------------------------------|--------------------------------------------------------------|
| Heavy 3D slows phones                  | Compression, lazy loading, quality tiers, image fallback     |
| Plans not ready or changing            | Build with placeholder blocks first; swap in final model later |
| Flat availability goes out of date     | Keep availability in one `flats.json` (or a Google Sheet) that's easy to edit |
| Legal (RERA)                           | Show RERA number and disclaimer on every page                |

## 12. Next steps

1. Get the client inputs from section 3.
2. Approve the scroll storyboard (sections 4.1–4.10).
3. Set up the Next.js + React Three Fiber project and build the hero with a placeholder building.
