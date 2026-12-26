# Downhill

**[Play it in your browser](https://erenciracioglu-dotcom.github.io/downhill/)**

![First-person view over the handlebars: a rider in a red jacket heads down a grassy ridge under an upside-down city](docs/cover.jpg)

You are on a mountain bike, on a thin ridge, inside an endless lattice of cities. Houses hang from the ceiling, clouds drift over farmland far below, and the only way is down.

Inspired by a video by [@HopeMamaqzc](https://x.com/HopeMamaqzc). The wingsuit mode was inspired by a post from [@ideaoracle](https://x.com/ideaoracle).

**Two ways down.** Pick one in the menu, each keeps its own record.

- **Bike**: on the ridge from top to bottom.
- **Bike + Wingsuit**: the ridge ends in a cliff. Ride off it, let the bike fall, fly between rock towers and land by parachute on the next ridge, where another bike is waiting.

![Red gloves and arms of a wingsuit pilot, a striped ring ahead between white rock towers](docs/wingsuit.jpg)

- **Speed you can feel.** Crest a roll, the ground drops away and you are in the air for seconds. A good boost takes you past 200 km/h.
- **Adrenaline is your speed.** It climbs as you go faster. When it hits the top you cannot go any faster until it drops. Combos raise the ceiling.
- **Combos up to ×10.** Flips, drifts, close calls and perfect landings feed the multiplier, and the music builds with it, layer by layer. It is composed as you ride, with its own key and instruments for every time of day.
- **Pick a gate without stopping.** Three gates, three upgrades that last the run. One of them is always a mystery. It has been known to rain sheep.
- **Crates in the workshop.** Spend the bells you collect on nine permanent parts. You find out what is inside when it opens.
- **The light changes as you descend**, from midday to golden hour, dusk, a night city and dawn.
- **There is a bottom.** It is a very long way down, and we will not say what is there.
- **The same mountain for everyone each day**, or roll a new one whenever you like.

| | |
|---|---|
| ![Sun shafts falling through the lattice, clouds and farmland far below](docs/light.jpg) | ![The three upgrade gates ahead on the trail](docs/gates.jpg) |
| ![Golden hour under the hanging city](docs/golden.jpg) | ![Dusk, lights coming on in the ceiling](docs/dusk.jpg) |
| ![Looking down at the rooftops of the ceiling in the middle of a backflip](docs/flip.jpg) | ![The city lattice lit up at night](docs/night.jpg) |

## Controls

| | Keyboard | Gamepad |
|---|---|---|
| Steer | A D or ← → | left stick |
| Jump | Space, you leave the ground the moment you press | A |
| Higher jump | keep holding Space, or press right at the lip | A |
| Charge jump (switch in the menu, off by default) | hold Space to build power, release to jump | A |
| Perfect landing | tap Space just before touchdown | A |
| Drift (brakes on straights) | C, S or ↓ | B or left trigger |
| Adrenaline boost | Shift | X or right trigger |
| Flip in the air | tap W or S | stick up or down |
| 360 in the air | tap Q or E | bumpers |
| Pause, music, language | Esc, M, L | |

Rolling over a bump without pressing anything is always safe.

In the air with the wingsuit:

| | Keyboard |
|---|---|
| Dive and speed up | W or ↑ |
| Climb and slow down | S or ↓ |
| Bank and turn | A D or ← → |
| Barrel roll | Space |
| Tuck your arms, faster | Shift |

Let go of everything and you glide safely. Rings, and flying close to grass and rock, are where the points are.

On a phone or tablet:

| | Touch |
|---|---|
| Steer | left thumb, a stick appears wherever you put it down |
| Drift, or climb in the air | pull the stick down |
| Front flip, or dive with the wingsuit | push the stick up |
| Jump, higher jump | tap JUMP, hold it |
| Backflip | tap JUMP again in the air |
| Boost, barrel roll, tuck | the buttons on the right |

You pedal by yourself, and the game helps a little with steering. Phones get lighter graphics. Add `?hq` to the address for the full version.

## Offline

`index.html` is the whole game: no server, install or internet needed. Download it and open it. All art is drawn in code and all sound is synthesised. Progress stays in your browser. The online page counts visits with [GoatCounter](https://www.goatcounter.com).

It wants a proper graphics card. The game lowers its resolution by itself when the frame rate drops.

## Build

    npm install
    npm run build

- `src/path.js`: the trail, the ridge and the height of the ground
- `src/terrain.js`, `src/city.js`, `src/sky.js`, `src/models.js`: the world and everything in it
- `src/flight.js`: the gaps, rock towers, rings, suit and parachute of the wingsuit mode
- `src/street.js`: only matters if you make it all the way down
- `src/main.js`: riding, tricks, scoring, camera and the order of events
- `src/data.js`: gates, crates, missions and the light of each level
- `src/post.js`, `src/fx.js`: sun shafts and mist, clouds, motion blur, birds and dust
- `src/audio.js`: sound and the layered music
- `src/ui.js`, `src/i18n.js`, `src/page.html`: menus, texts in both languages

Uses [three.js](https://threejs.org) (MIT, see `THIRD_PARTY.md`).

## Türkçe

Sonsuz bir şehir kafesinin içinde, ince bir sırtın üstünde dağ bisikletiyle aşağı iniyorsun. Evler tavandan sarkıyor, bulutlar çok aşağıda. Tümsekten zıpla, takla at, virajda drift yap, kapılardan geçerek güç topla, çanlarla gizemli sandıkları aç. Aşağıda bir dip var ama çok uzakta, orada ne olduğunu söylemiyoruz. Menüden iki moddan birini seç: baştan sona bisiklet, ya da sırt bitince uçurumdan atlayıp wingsuit ile karşı sırta uçtuğun Bisiklet + Wingsuit. İlham kaynağı, [@HopeMamaqzc](https://x.com/HopeMamaqzc) tarafından paylaşılan bir video. Wingsuit modunu [@ideaoracle](https://x.com/ideaoracle) kullanıcısının gönderisinden esinlenerek geliştirdik. Şarjlı zıplamayı sevenler menüden açabilir: Boşluk'u basılı tut, bırakınca zıpla. Oyun Türkçe ve İngilizce oynanır; dili menüden ya da L tuşuyla değiştirebilirsin.
