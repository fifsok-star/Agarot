# Agarot

Przeglądarkowy hack and slash (PWA) w Three.js: pięć klas, cztery rasy, cztery krainy, cytadela Okumena, krypty i co-op do 4 osób. Działa na telefonie i komputerze.

## Pliki

- `index.html`: interfejs i style. `game.js`: rozgrywka, okna, sterowanie
- `data.js`: rasy, przedmioty, legendy. `classes.js`: klasy, umiejętności, drzewka. `zones.js`: krainy, potwory, zadania, krypty
- `story.js`: treść dodatkowych zadań i zagadki słowne. Łamigłówki, eskorty i tropy: `addPuzzle`, `placeField` w `game.js`
- `skills.js`: działanie umiejętności. `boss.js`: bossowie. `net.js`: co-op (PeerJS, gospodarz liczy świat)
- `world.js`, `actor.js`, `doll.js`, `physics.js`, `audio.js`: teren, postacie, podgląd bohatera, fizyka (Rapier), muzyka
- `assets.js`: modele, generowane przez `tools/build-assets.mjs` z `tools/custom*-src.glb` (modele z Blendera) i paczek CC0
- `sw.js`, `manifest.webmanifest`: instalacja jako aplikacja i gra bez internetu

## Gdzie zmienić balans

- Doświadczenie na poziom: `need`, najwyższy poziom: `LMAX`, przelicznik skali: `E` w `game.js`
- Siła potworów: `spawn` w `game.js`, bossów: początek `boss.js`
- Poziomy krain i zawartość krypt: `zones.js` (`lvl`, `dungeon`), fale: `hordeTick` w `game.js`

Uruchomienie lokalne: `npx serve .`

`tools/bot.mjs` przechodzi grę automatycznie, `tools/t23.mjs` sprawdza co-op na dwóch przeglądarkach (Playwright).

- `look.js`: wygląd bohaterów (fryzury, brody, skóra, znaki, sylwetka). Części głowy robi Blender: `tools/looks-make.py` i `tools/looks-styles.py`
- `sounds.js`: bank dźwięków, składa go `tools/mk-sounds.py`

Dźwięki: efekty wygenerowane w ElevenLabs na koncie właściciela oraz nagrania CC0 (Kenney, OpenGameArt, SFX Kit by Wyzowl).

Licencje: modele KayKit (Kay Lousberg) i Mesh2Motion na CC0, three.js i PeerJS na MIT, Rapier na Apache 2.0.
