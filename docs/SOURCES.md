# Feshane, October 1920: what is documented and what is not

## The raid

| In the scene | Basis |
| --- | --- |
| Feshane held confiscated Ottoman arms, and arms were smuggled out of it | Documented in Turkish accounts of the İmalat-ı Harbiye group |
| A single night raid by boat **on Feshane** | **Not found.** No source I could open describes one |
| Two motorboats, *İsmet* and *Avniye*; *Avniye*'s engine under repair; *İsmet* leaves first at a shout that a British warship is coming; both must leave the Haliç at dawn | Documented for the raid on the **Karaağaç depot** at Sütlüce, on the opposite shore about 800 m away, October 1920 |
| *Avniye* as the loud boat | Inferred from her half-repaired engine. No source I read says she was loud |
| The night of 21 October | **Chosen.** The sources I read say only "October 1920" |

The İSAM article on the raid would not open for an automated reader. I know it only from search summaries. It may give the day.

- https://makale.isam.org.tr/server/api/core/bitstreams/1e863435-b34b-4db5-b215-843c6b794889/content (not opened)
- https://kocaeliaydinlarocagi.org.tr/karsiyakanin-beyleri-zafer-ve-cumhuriyet/
- http://rifatgunday.blogspot.com/2017/03/tarihimiz-ve-olaylar-4-rizenin.html
- https://www.caginpolisi.com.tr/eski_sitemiz/130/43-44-45-46.htm
- https://sinantavukcu.com/2011/12/30/istiklal-harbinde-silah-kacakciligi-ve-ingiliz-fransiz-yardimlari-1/
- http://kuramsalaktarim.blogspot.com/2017/11/mustafa-kemal-ve-gizli-orgutler.html

## The building

| In the scene | Basis |
| --- | --- |
| Marble gate, arms of the Sultan, wings, windows, parapet | Photographs on Wikimedia Commons and one late 19th century view from the water |
| Verses on the gate | My own reading from a photograph. Have an Ottoman reader check them before a close-up |
| Outline of the great hall, about 63 × 132 m | OpenStreetMap |
| Iron columns, "PROVIDENCE / MARCHIENNE / BELGIQUE" | Photographs of the interior |
| Direction of the roof glazing, back walls, older limewashed works | Inferred; partly from the period view |
| Inner brick corridor with arches | Exists, **not modelled** |
| Shore close to the façade | Period view; the exact width of the quay is estimated |

- https://islamansiklopedisi.org.tr/feshane
- https://tr.wikipedia.org/wiki/Feshane
- https://www.mimarizm.com/makale/dunden-bugune-feshane_113705
- https://commons.wikimedia.org/wiki/Category:Feshane

## The depot and the British

Stacked shells, wagons, grass in the yard, sheds with iron doors and the long quay follow Harold Armstrong,
*Turkey in Travail* (1925), pp. 143–145, on "the great depot on the Golden Horn" in early 1921. He doesn't name
Feshane. The arrangement inside the hall, the guards' hut, the signs and their wording are invented.

Vehicles: Thornycroft J lorry, Crossley tender and a military motorcycle, all types the British army used then.
Registration numbers are invented. None is documented at Feshane.

- https://archive.org/details/in.ernet.dli.2015.61410
- https://en.wikipedia.org/wiki/Thornycroft_J_Type
- https://en.wikipedia.org/wiki/Crossley_Motors

## Arms, vehicles and stores

Modelled for this scene in Blender (scripts in `tools/`) after published overall measures. Shapes between those measures are
drawn from general knowledge of the types, not from factory drawings; have an armourer look before an extreme close-up.

| Model | Basis |
| --- | --- |
| Rifle: Ottoman Mauser of 1903, 1.247 m | Main infantry rifle of the army; length and calibre as published |
| 7.5 cm Krupp field gun M1903, breech blocks removed | Standard Ottoman field gun. Removal of blocks and bolts is what the armistice commissions did; that it was done at Feshane is assumed |
| Maxim gun 08 on its sledge | Type used by the army |
| Racks, looms, desk, bales, chests, hut, sentry box | Invented in the manner of the time |
| Disorder, damage and dirt | Invented |

## Scanned surfaces and objects

All from Poly Haven (https://polyhaven.com), licence CC0, no credit required. Colours, wear and dirt were changed here;
modern English stencils on the crate `wooden_military_crate` were painted over.

- Surfaces: bark_platanus, brown_leather, brown_mud_02, brown_mud_leaves_01, clay_roof_tiles_02, cobblestone_floor_04,
  damaged_plaster, hessian_230, large_sandstone_blocks_01, leaves_forest_ground, medieval_red_brick, muddy_tracks,
  old_stone_wall, rock_tile_floor, rough_linen, rough_wood, rusty_metal_02, rusty_metal_04, rusty_metal_05,
  weathered_plank_siding, weathered_planks, wood_planks_dirt, worn_corrugated_iron, worn_mossy_plasterwall
- Objects: bark_debris_01, dry_branches_medium_01, grass_medium_01, grass_medium_02, Lantern_01, namaqualand_stones_01,
  nettle_plant, rusted_spade_01, weed_plant_02, wine_barrel_01, wooden_barrels_01, wooden_bucket_01, wooden_crate_01,
  wooden_military_crate

They are scans of modern objects and foreign ground: right in kind, not pieces of Istanbul.

## Weather, moon and light

- Rain, cloud, temperature and wind are daily means from the NOAA-CIRES-DOE 20th Century Reanalysis v3 for 1 to 31
  October 1920. This is a model fed with pressure readings, not a measurement at Istanbul. The hours between are estimated.
- The Kandilli observatory measured 138.4 mm that month, the wettest of 1920.
- Sun and moon are computed for the place and the hour (GMT+2).
- Lamplight that bounces from floors, walls and roof is measured in the scene itself (`feshane.measure()`) and kept in
  `public/light.bin`. Measure again after walls or lamps have moved.
- "Extra film moonlight" and the other weathers are for the camera, not history.

- https://psl.noaa.gov/data/gridded/data.20thC_ReanV3.html
- https://rdr.ucl.ac.uk/articles/dataset/Rescued_Ottoman_Monthly_Rainfall_Data_in_Istanbul_T_rkiye_1856-1936_/26163916

## The city

Mosques, churches, the Greek school, the land walls, Galata Tower (without its cone, lost in 1875), the Silahtarağa power
station and Karaağaç stand at their real places. Hills come from the Open-Meteo elevation API, shorelines and
outlines from OpenStreetMap (© OpenStreetMap contributors, ODbL). The houses are generated in the style of the
time; no single house is a portrait. The forms of Karaağaç's sheds are invented.

## Sound

All sound is synthesised in the browser. Nothing is a recording.
