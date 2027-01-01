# Sluglines Asset Register

> **Salvaged 2026-08-22 from the `codex/phase-1` snapshot (`e7b0f49`) during the issue #11 triage,
> and adopted as normative.** The branch it came from is superseded in every other respect — its
> email/password auth and its nine-table schema are both dead — but this file is the only written
> image-rights and image-privacy policy the project has, and issue #18 migrates photographs from
> `sluglines.com` now. Adopted as written; the "Phase 1" in the section heading below is the phase
> it was authored for, not a limit on when it applies. See `Docs/DECISIONS.md` **D-38**.
>
> **The rule #18 turns on:** *"Location pages: reserve a stable 4:3 media area, but show a neutral
> route graphic until a current approved photograph exists."* 18 of the 50 spots have no photograph
> and will not get one from migration. A reserved media area with a designed neutral state is the
> answer this project had already written down — not a broken `<img>`, not stretched filler, and not
> a satellite tile standing in for a photograph nobody took.

The legacy archive at `C:\Users\kalai\OneDrive\Sluglines` is read-only research material. Nothing is copied into production until rights, privacy, and operational accuracy are established.

| Asset group | Decision | Reason |
| --- | --- | --- |
| Code-native route illustration | Approved for Phase 1 | Original, lightweight, accessible, and independent of image rights |
| Current project logo created for the new site | Approved after final brand review | Must be original and include scalable SVG plus raster fallbacks |
| I-395 traffic photograph | Hold | Strong context, but visible plates require cropping or redaction and ownership confirmation |
| Crystal City curbside pickup photograph | Hold | Authentic scene, but people and a vehicle plate are identifiable |
| Pentagon slug-lane sign photograph | Hold | No obvious personal data, but the sign and pickup location need current verification |
| Staffordboro and Pentagon route diagrams from 2018-2019 | Historical only | Operational directions may have changed and embedded map imagery has separate terms |
| Legacy mobile UI slices and PSD/XCF sources | Archive | Useful design history but visually obsolete and not web-ready |
| WordPress generated thumbnails and ShortPixel backups | Do not import | Redundant derivatives with uncertain rights and weak source metadata |
| Facebook saved-page assets | Do not import | Platform assets, duplicated web resources, and unclear publication rights |
| Photos with commuters, readable plates, or incident details | Do not publish without remediation | Privacy, consent, and safety concerns |

## Phase 1 visual requirements

- Hero: original route-line composition that works without JavaScript and respects reduced motion.
- Location pages: reserve a stable 4:3 media area, but show a neutral route graphic until a current approved photograph exists.
- Images: use `next/image`, explicit dimensions, responsive `sizes`, descriptive alt text, and no decorative text baked into the bitmap.
- Photography intake: record creator, capture date, location, consent status, rights, privacy remediation, and verification date.
- Never ship an image directly from the OneDrive archive path.

## Appendix — `sluglines.com/images/slugging_locations/`, classified 2026-08-22

Every asset under that path was pulled and **visually inspected** for issue #18. 27 distinct files, referenced by 25 of the 42 legacy spot pages. All 42 pages were reachable and **no URL was dead**.

**None of the 27 is a photograph of a location.**

| Kind | Count | What it actually is |
|---|---|---|
| Satellite / aerial tile | 12 | Google Maps imagery, several carrying a visible `Google` credit, `Map data ©2016 Google`, and a `www.sluglines.com` watermark. `Route17.jpg` and `Mine_Road.jpg` are unannotated tiles. |
| Third-party transit or parking schematic | 8 | VDOT, VRE, WMATA and Fairfax County lot diagrams — bus-bay listings, space counts, ADA and bicycle-parking legends. `Crystal_City_12th_St.jpg` and `Crystal_City_23rd_St.jpg` are the **same** WMATA station map. |
| Annotated aerial route diagram | 6 | 2018–2019 change notices: *"Changes to Slug pickup location at the Pentagon going to Stafford"*, *"New traffic pattern at the pentagon starting feb 26 2018"*, *"Directions from Frontier Garage to I-95 Express Lanes"*. |
| Promotional flyer | 1 | `21st-Street.jpg` — a marketing graphic with a speech bubble, the Sluglines logo, a Facebook group URL, a Twitter handle and `admin@SlugLines.com`. |
| **Photograph of a spot** | **0** | — |

### Consequences under the rules above

- **The satellite tiles fail the "not a satellite tile posing as a photograph" line outright**, and they embed Google Maps imagery, which this register already flags: *"embedded map imagery has separate terms."*
- **The route diagrams are the entry this register already classifies as `Historical only`** — *"Staffordboro and Pentagon route diagrams from 2018-2019 … operational directions may have changed."* Two of them are dated 2018 in their own filenames.
- **The transit schematics are third-party operator material**, usable by link rather than by copy, per `Docs/content-sources.md`'s hierarchy (*"link to the operator rather than copying"*).
- **The flyer carries contact details** and is a publication artefact, not a location record.

So under D-39 **no asset was migrated**, and all 50 spots rendered the reserved no-photograph
state.

### Superseded in part — D-58, 2026-08-22

The owner directed that legacy content and images be migrated. **8 of the 27 were**: the
third-party transit and parking schematics — drawn agency lot diagrams with bus-bay listings,
space counts and legends. They ship as *diagrams*, never captioned as photographs, with their
`sourceUrl` recorded and the issuing agency's credit left in the pixels.

**19 were held out, and the reason differs by kind:**

| Kind | Held out because |
|---|---|
| Satellite / aerial tile (12) | Google Maps imagery carrying Google's own credit and terms. Rehosting it in this repo is the one thing on this list that is not the owner's to license. |
| Annotated aerial route diagram (6) | Dated 2018-2019. In a media slot with no date on it they would read as current operational instructions, which is the failure D-31 and D-33 exist to prevent. They belong to the content migration, where a date can be shown. |
| Promotional flyer (1) | `21st-Street.jpg` is a marketing graphic carrying `admin@SlugLines.com`, a Facebook URL and a Twitter handle. It is not a record of a location at all. |

The 8 that shipped, and the spots they serve: `Bobs.jpg`, `14th_St_at_Commerce_Dept.jpg`,
`Crystal_City_12th_St.jpg` (**two** spots — 12th St and 23rd St publish the same WMATA station
map), `Lorton.jpg`, `Rolling_Valley.jpg`, `Saratoga.jpg`, `Sydenstricker.jpg`. Seven files, eight
spots. The remaining 42 spots still render the reserved no-diagram state.

`tests/spot-photos.test.mjs` pins the count at 8 and refuses any image whose `sourceUrl` is not
under `slugging_locations/` — which is also what keeps the three `/images/`-root assets
(`Franconia-Springfield.jpg`, `Landmark-Mall.jpg`, `Van-Dorn-St.jpg`) out, all three being Google
aerials.

### Two audit corrections

1. Issue #18 recorded *"32 legacy spots with a photo, 10 without"*. The real figure is **25 with an asset, 17 without**. The gap is exactly the assets the issue's own guidance excludes: 3 spots whose only image sits at `sluglines.com/images/` rather than `…/slugging_locations/` (`Franconia-Springfield.jpg`, `Landmark-Mall.jpg`, `Van-Dorn-St.jpg`), 3 whose only image is an `lh5.googleusercontent.com` commenter avatar (`mark-center`, `navy-yard`, `rosslyn`), and 1 whose only image is the `direction.png` UI icon (`telegraph-rd`). 25 + 3 + 3 + 1 = 32.
2. The live site now references one asset the 2026-07-11 snapshot missed: `sydenstricker-rd` also loads `Saratoga.jpg`, the same file the `saratoga` page uses. Not a new photograph — the same schematic on two pages.

**10 legacy pages carry an `lh5.googleusercontent.com` avatar**: `bobs-old-keene-mill-rd`, `landmark-mall`, `mark-center`, `navy-yard`, `rosslyn`, `route-234`, `route-3-gordon-rd`, `route-610-mine-rd`, `state-department`, `the-pentagon`. These are commenters' faces. They are never migrated, and the test in `tests/spot-photos.test.mjs` refuses any image whose source is not under `slugging_locations/`.

## Old-site pictures, 2026-12-28 (D-128)

The owner reviewed the pictures the archived pages use and declared all of them their own. They are served from `public/wp-content/uploads/` and `public/images/`. That statement is the rights record for every file there. Where the picture itself suggests another source, it is noted here so a later complaint can be answered quickly:

| Signs of another source | Files |
|---|---|
| Google map or imagery | `2013/06/Sluglines-2Bdot-2Bcom*`, `2018/10/Staffordboro-Slug-lines*`, `2019/05/Bobs-Springfield-sluglines-Relocation-plan.jpg`, `2019/07/OmniRide.jpg`, `2019/09/Drivers-Dropping-off-Slugs-at-the-Pentagon.jpg`, `2019/11/Potomac-Neabsco-Mills-Commuter-Garage.jpg`, `2020/03/I-395-Express-Lanes-Closure-1024x552.png` |
| Agency or company name or logo | `2014/11/Staffordboro_Boulevard_Park_Ride_Map*` (VDOT), `2015/11/PRTC*`, `2018/08/prtc.png`, `2019/08/OmniRide.jpg`, `2019/11/New-Omniride-Commuter-Bus-from-Stafford.jpg` (OmniRide), `2018/09/Sydenstricker-Hooes-Road-Parking-Map.png` (Fairfax County), `2019/09/express-lanes-395-carpool.png` (Express Lanes), `2020/02/Parking-Lot-Closures-at-Orange-Line-Metro-Stations.jpg` (Metro), `2015/10/Pope*` (D.C. government), `2019/01/2019-Commuter-Benefits-1024x422.png` (IRS), `2019/05/{facebook,twitter,youtube}-70x70*` |
| The page credits a contributor | `2018/08/15th-and-NY.jpg`, `2018/09/I-66-Tolls-09052018-0830*`, `2019/08/Accident-on-I-395-08152019.jpg` |
| File name of a stock photo site | `StockSnap_*`, `2012/09/office-1209640_1280-600x400.jpg` |

This is the exception to "WordPress generated thumbnails: do not import": where a page names a resized copy, that exact address has to answer.

## Old-site PDFs, 2026-12-28 (D-131)

Nine PDFs that pages link to, served at their old addresses. Five are Sluglines' own flyers. The other four came from others, and the owner's statement about pictures does not cover them:

| Source | File under `public/wp-content/uploads/` |
|---|---|
| VDOT, WHS and Express Lanes | `2019/01/WHS_2019_I395express-{AM,PM}.pdf` |
| Transurban (Express Lanes) | `2019/11/395-Express-Lanes-One-Pager-Fall-2019.pdf`; one employee's contact line removed |
| Map with a Virginia state seal, maker not named | `2017/11/Mine-Road-and-Staffordboro-Commuter-Lot-Slug-Pickup-Signs.pdf` |

## Pickup page pictures, 2026-12-28 (D-136)

This corrects the appendix above: `Franconia-Springfield.jpg`, `Landmark-Mall.jpg` and `Van-Dorn-St.jpg` are **photographs taken at the spot**, not Google aerials. No faces or readable plates.

| File under `public/spots/` | What it is | Signs of another source |
|---|---|---|
| `Franconia-Springfield.jpg`, `Landmark-Mall.jpg`, `Van-Dorn-St.jpg` | Photographs with a Sluglines label | None |
| `Springfield-Town-Center-Slug-Line.jpg` | Map | "Fairfax County, Virginia" printed on it |
| `Route-3-Gordon-Rd.jpg`, `Staffordboro_Blvd.jpg` | Road planning maps over aerial imagery | Maker not named |
| `New-traffic-pattern-at-the-pentagon-starting-feb-26-2018.jpg`, `Changes-to-Slug-pickup-location-at-the-Pentagon-going-to-Stafford.png` | Pentagon slug station maps over aerial imagery | Maker not named |

The rights record is the owner's statement of 2026-12-28, "all pictures are mine" (D-128), and the owner's choice to add these. Still held out: the 12 Google aerials, `Directions-from-Frontier-Garage-to-I-95-Express-Lanes.png` (a Google Maps screenshot; its steps are on the page as text) and the `21st-Street.jpg` flyer.

## Pickup spot maps, 2026-12-29 (D-140)

`public/spots/maps/*.svg` are our own drawings, made by `scripts/spot-maps/draw.py` from Overture Maps Foundation release 2026-12-16.0, which includes OpenStreetMap data (ODbL). The credit under each map is required. They stand in for the 12 Google aerials and the Frontier Garage screenshot.

## Redesign pictures, 2026-12-29 (D-141)

`public/images/design/` holds pictures from the old home page, rules page and articles, resized. The rights record is the owner's statement of 2026-12-28 (D-128) and the owner's choice of the design that shows them.

| File | Note |
|---|---|
| `slug-line-vienna.jpg` | Faces and the plate are already blurred in the original |
| `i-395-traffic.jpg` | Releases the "Hold" above: at 1024px no plate can be read |
| `stafford-lot-sign.jpg` | A sign in a commuter lot, no people |
| `driver-calling-destination.jpg`, `carpool-ride.jpg` | Recognizable people. The owner confirmed on 2026-12-29 that both may be used |
| `slugging-etiquette-sign*.png`, `no-*.png` | The Sluglines sign, with the bar on the Photos picture corrected |

`public/images/sluglines-logo.svg` is traced from the wordmark on that sign.

## Pictures for the remaining pages, 2026-12-30 (D-142)

More files in `public/images/design/`, resized from the old site's uploads. The rights record is the same as for D-141.

| File | Note |
|---|---|
| `gainesville-pentagon-slugs-sign.jpg`, `gainesville-slug-shelter.jpg` | A commuter lot, no people close enough to recognize |
| `pentagon-slug-lane-sign.jpg`, `14th-and-new-york-slug-sign.jpg` | Pickup signs |
| `rosslyn-slug-signs.jpg` | One person, whose face is already blurred in the original |
| `lost-keys.jpg` | The keys in the 2018 article |
| `slug-line-map-2020.jpg` | Sluglines' own map, cropped to the lines. The page links to the full one |

The blog and news lists also show the first picture of each article, from the file the article already uses.

## Shared-link picture, 2027-01-01 (D-147)

`public/images/share.jpg` is `slug-line-vienna.jpg` beside the site's logo and a headline. Faces and the plate are blurred, as in the source.
