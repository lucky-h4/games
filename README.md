# Games Shop

Little ad-free games at https://games.luckins.im. Plain HTML, CSS and JavaScript: no build step, no trackers, nothing loaded from other sites.

| Folder | Game |
| --- | --- |
| `hole/` | Hungry Hole: swallow the town, race four rivals or play with no clock |
| `sky/` | Sky Pilot: throttle, yoke, flaps and landing gear; three airports, star rings, landing practice |
| `world/` | Little World: a pretend-play dolls' house with five places |
| `salon/` | Animal Salon: wash, make up and dress six animals |
| `colouring/` | Colouring Book: ten pages, fill or brush |
| `bubbles/` | Bubble Pop |
| `words/` | Word Search: nine themes, three levels |
| `sort/` | Colour Sort |
| `fruit/` | Fruit Drop: two the same squash into a bigger one |
| `driver/` | Hill Driver: four vehicles, four places, upgrades |
| `pizza/` | Pizza Shop: roll, top, bake and slice to order |
| `tower/` | Airport Tower: draw lines to land planes safely |

`shared/` holds the common top bar, sounds, saves and pop-ups. Progress is saved in the browser on each device.

To run it locally: `python3 -m http.server`, then open http://localhost:8000.

**Adding a game:** make a folder with `index.html`, `game.js` and `game.css`, add a tile to `index.html`, add a `shared/thumbs/<name>.webp`, and add the folder name to `GAMES` in `sw.js` so it works offline.

Third-party: [three.js](https://threejs.org) (MIT) and the Grandstander font (OFL); licences are in `shared/`.
