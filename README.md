# Clever Clogs

A family quiz race for one TV and a pocketful of phones. Gusta the windmill hosts on the big screen, players join by QR code, and painted clogs race round a 3D board collecting cogs.

## Play

Needs Node 20 or newer.

```
npm install
npm start
```

Open `http://localhost:3000/tv` on the computer plugged into the TV, press **Open the mill**, and scan the code. Phones must be on the same Wi-Fi. The first phone to join is the captain: it picks the board, length and difficulty, and can pause or skip.

Trying it alone? `npm run bots -- CODE 3` adds three pretend teams.

### Sound recording

Browsers only allow the microphone on secure addresses. Press **Turn on sound recording** in the lobby to switch the QR code to `https://`. Each phone shows a certificate warning once, because the certificate is home-made. Everything except recording works without this. Hosting the game (below) avoids the warning.

## Rules

1. Everyone rolls at once, then chooses forwards or backwards.
2. Every team plays every question. Answer correctly while standing on that colour and you win its cog, worth 300 points.
3. Black spaces are hazards, orange are lucky parcels, pink start a show and tell.
4. Every third round the board itself attacks, with a quick phone game.
5. The first team to the cog target (or the last round) triggers a final question with a wager. Most points wins.

A team can share one phone or use several; the first answer counts. Junior teams get two choices instead of four, and kinder marking.

| Board | Hazard | Board attack |
| --- | --- | --- |
| Cinder Isle | Lava: lose 75, back 3 | Tap to outrun the eruption |
| Frostbite Lake | Black ice: skid 1 to 4, lose 40 | Stop the needle |
| Out to Orbit | Black hole: random space, lose 50 | Reaction test |
| Midnight Manor | Ghost gives 75 of your points to last place | Stop at 7 seconds |

## Questions

Questions are generated, not listed. Flags, outlines, capitals, borders and map pins come from open country data; the rest combines the facts in `server/questions/facts.js` with number, rhythm and melody generators.

To add photos of landmarks, animals and paintings plus population figures from Wikidata and Wikimedia Commons:

```
npm run wiki -- you@example.com
```

It downloads everything into `data/wiki`, so parties work offline. Credits are at `/credits`. Skim the pictures before playing with children, and delete any you don't want.

**Add a question type:** write a generator in `server/questions/index.js`. **Add a board:** add an entry to `shared/boards.js`, plus its look and scenery in `public/tv/world.js`.

## Host it online

The `Dockerfile` runs on any host that supports WebSockets. Run one instance, because games live in memory. Set `PUBLIC_URL` if the join address is wrong.

## Privacy

Photos and recordings stay in memory and vanish when the game closes. Nothing is written to disk.

## Tests

`npm test` plays full games on every board with pretend phones.

## Credits

Code: MIT. Flags: flag-icons (MIT). Countries: world-countries (ODbL). Maps: world-atlas, from Natural Earth. Fonts: Bagel Fat One and Atkinson Hyperlegible Next (OFL). 3D: three.js (MIT). Tunes are traditional or long out of copyright.
