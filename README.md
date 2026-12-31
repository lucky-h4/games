# Games Shop

Little ad-free games at https://games.luckins.im. Plain HTML, CSS and JavaScript: no build step, no trackers, nothing loaded from other sites.

| Folder | Game |
| --- | --- |
| `hole/` | Hungry Hole: swallow the town, race four rivals or play with no clock |
| `sky/` | Sky Pilot: throttle, yoke, flaps and landing gear; three airports, star rings, landing practice, fuel, a fuel truck and mid-air refuelling, fighter jets and a smoke-trailing Red Arrow with a real G and stall model (`sky/flight.js`) or easy flying, Mach numbers and sonic booms, and landing on a moving aircraft carrier. Two looks, chosen on the menu: Toybox (`game.js`) and Sim, which is its own set of files in real units: `sim.js` the game, `simfly.js` the physics (real drag, thrust, air density and the sound barrier) and each aircraft's published flight envelope, which level flight is held to, `simworld.js` terrain, sea, sky, clouds and airports, `simplanes.js` the aircraft. The Sim throttle has a stop at MIL power for jets with afterburners, and six aircraft are hidden for players to discover. `simmissions.js` holds the missions and their star rules, and `simcockpit.js` draws a different cockpit for each aircraft |
| `world/` | Little World: a pretend-play dolls' house with fourteen places, where people wander about by themselves and the one you pick comes with you. Buildings show one floor at a time (stairs, ladders and lifts change floor) or the whole house at once. `draw.js` drawing helpers and outlines, `people.js` characters in jointed parts (also used by the pizza shop), `things.js` every object, `manor.js` the mansion's furniture, `kit.js` furniture, `scenes.js` the places, `sprites.js` turns the drawings into pictures once so the canvas is quick, `brain.js` walking, route-finding and deciding what to do, `map.js` the town map |
| `salon/` | Animal Salon: nine whole animals to wash, dry, trim, pamper, dye, make up, dress and photograph, with a makeup remover wipe that shows what it picked up. `animals.js` drawings, `rig.js` the jointed animal and its paint layers, `wear.js` clothes, hair and stickers, `tools.js` the tools, `room.js` the six rooms (furniture shared with `world/`), `noises.js` tool sounds |
| `colouring/` | Colouring Book: ten pages, fill or brush |
| `bubbles/` | Bubble Pop |
| `words/` | Word Search: nine themes, three levels |
| `sort/` | Colour Sort |
| `fruit/` | Fruit Drop: two the same squash into a bigger one |
| `driver/` | Hill Driver: four vehicles, four places, upgrades |
| `pizza/` | Pizza Shop: roll, top, bake and slice to order |
| `runner/` | Island Runner: an endless run around the south of the Isle of Man. Names typed for the runners stay on the device |
| `tt/` | TT Racer: a pocket Mountain Course, five bikes, tuning, weather, a rev counter, 1 to 3 lap races with fuel, tyre wear and pit stops, time trial against your ghost |
| `tower/` | Airport Tower: draw lines to land planes safely |

`shared/` holds the common top bar, sounds, saves and pop-ups. Progress is saved in the browser on each device.

To run it locally: `python3 -m http.server`, then open http://localhost:8000.

**Tilt controls:** optional in TT Racer, Sky Pilot and Hungry Hole (`shared/tilt.js`).

**Updates:** just push. Installed copies notice the new publish time, refresh their saved files and reload themselves, but never part-way through a game (`shared/update.js`).

**Adding a game:** make a folder with `index.html`, `game.js` and `game.css`, add a tile to `index.html`, add a `shared/thumbs/<name>.webp`, and add the folder name to `GAMES` in `sw.js` (and any extra files to `FILES`) so it works offline.

Third-party: [three.js](https://threejs.org) (MIT) and the Grandstander font (OFL); licences are in `shared/`.
