# Humanity Patch

**The world has bugs. Let’s fix a few.**

A phone-first, single-player game set in an illustrated Belmont Shore in Long Beach, California. Twelve neighborhood missions, two very opinionated cats, and one release to ship.

[**Play on your phone**](https://billdoor7.github.io/humanity-patch/)

[![Scan to open Humanity Patch](Play.png)](https://billdoor7.github.io/humanity-patch/)

## Play

Open `dist/index.html` in a modern browser, or serve the repository with `python -m http.server 8000` and visit `http://localhost:8000`. The root page opens the game. No install, API key or build step is required.

1. Tap the coral trash can at Granada Beach. Collect the three wrappers.
2. Find the yellow light bulb on Ocean Boulevard. Follow the existing ticket.
3. Advance the simulated week, verify the light and collect Coastal Guardian.
4. Open Patch notes to ship your first Long Beach release. You can continue with any of the remaining missions.

Drag the map and pinch or use the mouse wheel to zoom. Keyboard controls include arrow keys, plus, minus and Home when the map is focused. Missions provides a list of every pin. Tap the cats for an independent review of your work.

## Demo boundaries

The map is stylized and unsuitable for navigation. The missions, ticket numbers, timing and outcomes are fictional. No GPS access, photos, city submissions, background requests or real-world activity are needed. The game saves progress in local storage on the current browser and origin when available. Open Alex’s profile to reset. Shipping patch notes records a release on the device only.

## Development

Plain HTML, CSS and JavaScript. Run `node --test tests/rules.test.cjs` with Node 20 or newer. Game rules live in `dist/rules.js` and mission content and pin coordinates in `dist/missions.js`. The artwork uses a 1536 × 1024 coordinate system. The map and sprites are bundled locally.

Jersey 10 and Nunito are bundled under the SIL Open Font License. See the license files in `dist/`. The original illustrative game map was created with OpenAI image generation.
