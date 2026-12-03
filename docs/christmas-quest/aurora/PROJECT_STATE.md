# Christmas Quest Aurora — CQ-CINE-00

- Výchozí SHA hry: `cd6f34c6289bd816902d7606d265ab8ee3d6e74b` (main, merge PR #214). Větev: `cq/aurora-cinematic`. Tato etapa dodává výhradně projektovou dokumentaci.
- Produkce 3. 12. 2026: 12/12 kontrolních součtů odpovídá manifestu na výchozím SHA. Zámek vývojářského náhledu byl viditelný v čistém prohlížeči. Interní checkout historické opravy 1d477df sloužil jako pomocný podklad, jeho runtime i přehrávač mají stejné kontrolní součty.
- S1 čeká na rozhodnutí vlastníka. Stav výkonnostních limitů, plánu výuky, přístupu žáků a další etapy: návrh. GPT realizátor, nezávislý oponent pro Gate A a B dosud neurčen.
- Výtvarný prototyp se jmenoval `Christmas_Quest_Cinematic_Prototype.html` (The Frozen Workshop 0.1, 26. 11.). Historický odkaz ze staršího vlákna zpřístupňuje jen název a původní umístění. Soubory se nepodařilo získat z aktuálních podkladů, repozitáře ani hledáním podle názvu. Před výtvarnou přejímkou je potřeba původní soubor nebo schválená náhradní reference.
- Pro produkční vydání kontrolovat main, konkrétní SHA, nezávislou revizi, akceptační matici, média, přístup a skutečné Pages nasazení. Publikaci řídí ruční `.github/workflows/lsh-pages-approved-publish.yml`. Při poruše zachovat save v3 i dřívější migrační zálohy, vracet cíleným novým commitem na výchozí kompatibilní runtime (main, manifest i media jako celek), provést stejnou kontrolu a získat schválení. Před migrací ověřit čitelnost starších i novějších uložených postupů. Detail staršího kompatibilního rollbacku v `language-skills-hub/docs/CHRISTMAS-QUEST-DEVELOPER-PREVIEW.md`.

## Mapa implementace

- `language-skills-hub/konverzace/christmas-quest/index.html` je publikovaný standalone balík. Obsahuje kampaň, vyhodnocování, lokální uložení v3, hostitele misí, vestavěná data a výtvarné prostředky, UI, CSP a blokaci. Má samostatné cesty pro detailní scénu Islandu, moduly dalších misí a vložené prostředky pozdějších destinací. `intro-v1.2.html` je samostatný přehrávač v rámci odemčené hry.
- `tools/cq-intro-release.cjs` eviduje soubory a SHA-256. `tools/build-lsh-pages-preview.cjs` aplikuje publikační seznam. Historické generační a validační kroky jsou v `docs/christmas-quest/` a `language-skills-hub/tests/`. Jedinou udržovanou zdrojovou cestu pro budoucí úpravy potvrdit podle konkrétních změn, protože historické build skripty řeší jednotlivá vydání.
- `language-skills-hub/data/cards.json` a `language-skills-hub/assets/hub.js` řídí katalog a předání parametrů. `renderVocab` ve hře volá sdílené LSH_MODEL a LSH_STORE. Ukládání slov fyzicky na iOS/iPadOS zůstává k ověření.
- Osm destinací v kampani: Island, Mexiko, Španělsko, Filipíny, Kolumbie, Japonsko, Austrálie a Etiopie. EN/ES/DE/FR, A1–C2 seskupené do tří pásem, SOLO/PAIR. Návrh pořadí modernizace po Islandu a atlasu: Filipíny + Kolumbie kvůli sdílenému přechodu, Mexiko + Španělsko, potom Japonsko + Austrálie, nakonec Etiopie. Dávky lze dělit nebo odložit podle výkonu a výsledků Gate A. Vizuální a jazykové změny odděleně podle schváleného rozsahu.

## Předání

Další autorizovaný krok závisí na S1. Pro termín výuky 14.–18. 12. platí teprve po potvrzení rozpočtů a termínů Gate B do 12. 12., produkční vydání do 13. 12. 18:00 a zmrazení do 18. 12. Při skluzu má přednost funkčnost osmi destinací, audio, Island a atlas. Studentské využití vyžaduje samostatné rozhodnutí o přístupu.

## CQ-CINE-01 · kandidát první dávky

První zvuky jsou připojené na Islandu a atlasu. Obsah ostatních misí, vývojářský zámek, uložený postup v3 a přístup ke hře zůstávají z výchozího stavu. Prostředí čte stávající volbu hudby, krátké zvuky stávající volbu efektů. Schválené položky a vazby jsou v ASSET_REGISTRY. Nasazení v této etapě není autorizované.

Přejímka dávky: ověřit hlasitost S03, S04 a A1 s ostatními zvuky přímo v kandidátovi. Poté zopakovat poslech ztlumení, pauzy, návratu a švu smyčky v Safari na skutečném iPadu. Cílené automatizované scénáře v Chromiu a linuxovém WebKitu pokryly všech pět zvuků, přechod na atlas, ztlumenou hru bez nových zvukových požadavků a dokončení části mise při chybě média. Lokální publikační preflight ověřil 36 karet a 96 PDF.
