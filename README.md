# Agarot

Przeglądarkowy hack and slash (PWA) w Three.js. Część pierwsza: Puszcza.

- `index.html`: interfejs i style
- `game.js`: rozgrywka, okna, sterowanie, boss
- `data.js`: balans, potwory, przedmioty, zadania, dialogi
- `world.js`: teren, rośliny, rekwizyty. `actor.js`: postacie. `physics.js`: fizyka (Rapier). `audio.js`: muzyka i dźwięki
- `assets.js`: modele, generowane przez `tools/build-assets.mjs`. Modele z Blendera: `tools/custom-src.glb`, `tools/custom2-src.glb`
- `sw.js`, `manifest.webmanifest`: instalacja jako aplikacja i gra bez internetu. Pliki pobiera najpierw z sieci, więc nowa wersja wchodzi sama

Uruchomienie lokalne: `npx serve .`

Licencje: modele KayKit (Kay Lousberg) i Mesh2Motion na CC0, three.js na MIT, Rapier na Apache 2.0.
