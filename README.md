# Humanity Patch

**The world has bugs. Let's fix a few.**

[**Play on your phone**](https://billdoor7.github.io/humanity-patch/)

[![Scan to open Humanity Patch](Play.png)](https://billdoor7.github.io/humanity-patch/)

## Explore Long Beach

1. Pick a neighborhood from the Long Beach menu, or drag and pinch the map. A numbered pin opens a group. Each group sits at one of the reported points. Use **Show on map** to see an individual location.
2. Open **Issues** to search the loaded reports by case number, topic, ZIP or district. The filter button switches between open and closed city cases, community reports and categories. Zoom in and tap **Search this area** to request more local tickets.
3. Open a pin to see its source. **Follow** saves the issue and grants 5 XP. **Log a check** records an observation and grants 15 XP. A first check also grants the discovery points if you skipped Follow. Edits grant no extra points. Visit **My patches** to review saved records.
4. If you prefer the original illustrated game, open the profile portrait and select [Play the beach demo](https://billdoor7.github.io/humanity-patch/dist/belmont.html). The 12 Belmont Shore missions and outcomes are fictional. Saved beach progress remains separate and the city profile adds XP from both modes.

Checks are personal observations. The app never files, modifies or closes public tickets. Only observe from safe public places. Leave hazards to the appropriate professionals.

## City records and reporting

Choose **View city record** on a city issue to read the published fields in the game. The last known record stays visible as the game checks the case number against the city feed. A failed update leaves the dated record on screen. The open data feed omits descriptions and photos. When those are publicly available, select **Copy number**, open [All Requests](https://golongbeach.my.site.com/s/public-requests?language=en_US), paste the number into **Search by Request Number**, press Enter, then select **List View** and **See Details**.

Tap **Report issue** on the map to open the city’s [New Request form](https://golongbeach.my.site.com/s/?language=en_US) for a non-emergency issue. Check for an existing case first. Pick the category, enter the issue location and details, then review and submit on the city site. Opening the link sends no ticket, home address or observation. [Go Long Beach instructions and mobile app](https://www.longbeach.gov/golongbeach/) are also available.

## Set home

Open **Home**, enter a street number and street name without a unit, tap **Search address**, and select a match. You can also choose **Place pin on map** directly. Drag the map under the house or tap a position, then **Save home**. Verify the location first. Home unlocks distance filters and sorts issues by straight-line distance. **Home** also lets you change or remove the pin.

The search queries [LA County CAMS address points](https://services.arcgis.com/RmCCgQtiZLDCtblq/ArcGIS/rest/services/eGIS_Addressing_ADDRESS_POINTSv2/FeatureServer/0) on ArcGIS with the house number and city. Street matching runs in the browser. The manual option skips the address request entirely. If you type an address and place a pin manually, that text becomes the local label. Addresses outside the index or with unusual spellings may need manual placement.

The pin, label and journal are kept in this browser's site storage. They do not sync across devices. Anyone using that browser profile can view them. Clearing site data can erase them. Map providers receive the area viewed, and neighborhood searches send a rounded bounding box to the city. No GPS permission is used.

## Records and coverage

- [Go Long Beach service requests](https://data.longbeach.gov/explore/assets/service-requests/) from the City of Long Beach, CC BY. The game filters [public records](https://data.longbeach.gov/api/explore/v2.1/catalog/datasets/service-requests/records) to selected public works categories with coordinates. Pins show the provided point, dates, case number, status and available district and ZIP. No missing narratives are invented. A closure can include a referral and does not guarantee a repair.
- The app requests up to 100 recent open cases, 90 open infrastructure cases and 60 recent closures, then deduplicates and filters. It also checks up to 50 followed city cases. **Search this area** loads up to 100 reports in a rounded area at zoom 13 or closer. These are samples of a larger backlog. Refresh the feed or a single case for a new status check. A labeled backup of 30 actual records from December 20, 2026 covers all nine council districts.
- [r/longbeach](https://www.reddit.com/r/longbeach/) supplies ten manually selected community discussions. Each pin has a dated summary, an approximate location and a link to the thread. These accounts are unverified. No association with an official ticket is implied.
- Streets use [MapLibre GL JS](https://maplibre.org/) and a recolored [OpenFreeMap](https://openfreemap.org/) Liberty style with [OpenMapTiles](https://openmaptiles.org/) and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). A standard OpenStreetMap layer is available for browsers without WebGL. Map tiles and live lookups require network access.

## Development

Static HTML, CSS and JavaScript. No install, API key or build step. Serve the project root with `python -m http.server 8000` and visit `http://localhost:8000/`. Run `node --test tests/civic.test.cjs tests/rules.test.cjs` with Node 20 or later.

The city interface lives in `dist/city.js`, request and scoring rules in `dist/civic.js`, and the two street renderers in `dist/streets.js` and `dist/raster.js`. Forum sources and the backup sample are in `dist/forums.json` and `dist/city-snapshot.json`. The original game uses `dist/belmont.html`, `dist/rules.js` and `dist/missions.js`.

Jersey 10 and Nunito are bundled under the SIL Open Font License. See the license files in `dist/`. The original illustrated beach map was created with OpenAI image generation.
