# Evidence médií CQ-CINE-00

Identita publikovaných souborů a jejich alternativy jsou v `tools/cq-intro-release.cjs`. Původ a licence jsou u historických prostředků evidované jen v rozsahu dohledaných schvalovacích dokladů. Potvrzení vlastníkem a technická dostupnost nejsou dokladem licence.

| Prostředek | Účel, formát a velikost | Alternativa a stav |
|---|---|---|
| intro-v1.2 | Úvod, WebM 4 030 153 B / MP4 5 072 022 B, cca 10,05 s. Historický checkpoint identifikuje Kling klip. | Automatický přechod nebo přeskočení na atlas, bez videa při omezeném pohybu. Stávající referenční prostředek, původní licenční doklad k doložení. |
| parol-atlas-v1 | Přechod Filipíny–Kolumbie, WebM 673 866 B / MP4 3 028 858 B, cca 4,58 s. | Stejný atlas s vybranou Kolumbií bez videa. Původ a licence k doložení. |
| finale-v1 | Závěr, WebM 1 041 431 B / MP4 4 965 842 B, cca 9,02 s. | Přímý přechod do sbírky. Původ a licence k doložení. |
| atlas-jingle-v1 | Znělka atlasu, MP3 154 687 B, cca 9,64 s. | Ztlumený atlas, jedna znělka při prvním zvukovém přechodu. Původ a licence k doložení. |
| intro-audio-prime | Technická audio inicializace, MP3 566 B. | Přehrávač má vlastní fallback, přenos zvuku kryje stávající sada testů. |
| Vložená grafika | Neprázdné obrázkové datové URI v herním balíku. | Inventarizovat jednotlivé prostředky při vyčleňování nebo novém návrhu, doložit původ a licence. |
| Aurora S01–S07 a A1–A3 | Společné efekty a ambience, deset povinných zvuků z inventáře v1. | Zatím plán. Nejdřív poslechová dávka S01, S03, S04, A1 a I02. |
| Aurora I01–I04, M01–M02, D01, P01–P02; H01 | devět doporučených vzhledem k dokončitelnosti scény, H01 je samostatně volitelná hudba. | Zatím plán. Před generováním či nahráváním potvrdit zdroj, použití, náklady a evidovat formáty, hlasitost, spouštění, fallback a licenci. |

## První poslechová dávka zapojená do vývojového kandidáta

| ID | Zdroj CC0 1.0 | Lokální soubor a délka | Spouštění |
|---|---|---|---|
| S01 A | [Glockenspiel E4, cabled_mess](https://freesound.org/people/cabled_mess/sounds/348920/) | S01_nalez.mp3, 0,85 s | Odhalená stopa na okně, správně nastavené saně a nalezený úkryt na Islandu. Ukázka v nastavení efektů. |
| S03 B | [Nice, simple knock on door, ndhfilms](https://freesound.org/people/ndhfilms/sounds/243786/) | S03_chyba.mp3, 0,36 s | Nesprávná stopa, špatné nastavení saní nebo výběr schránky na Islandu. |
| S04 A | [gentle chime tree, johnnyguitar01](https://freesound.org/people/johnnyguitar01/sounds/418164/) | S04_artefakt.mp3, 2,40 s | První převzetí islandského artefaktu v aktuálním průchodu. |
| A1 A | [Quiet Winter Night, TSP-Talk](https://freesound.org/people/TSP-Talk/sounds/845502/) | A1_zimni_prostredi.mp3, 32,00 s, stereo | Atlas po znělce a Island při povolené hudbě. Smyčka se zastaví při pauze, přechodu, skrytí stránky a ztlumení hudby. |
| I02 B | [Footsteps in Snow, SoundBiterSFX](https://freesound.org/people/SoundBiterSFX/sounds/730914/) | I02_kroky_snih.mp3, 1,42 s | Potvrzená správná stopa, jedna zvuková reakce za interakci. |

Vše MP3, 44,1 kHz, ze schválených MP3 předposlechů. Efekty jsou mono, A1 má uvnitř souboru 2s prolínání. Původní WAV vyžadují přihlášení ke stažení. Kontrolní součty a přesné cesty jsou v `tools/cq-intro-release.cjs`. Při selhání média hra zachovává textovou a vizuální odezvu a pokračuje. Náklady 0 Kč. Test plynulosti fyzického iPadu a poslech v kandidátovi vlastníkem čekají na přejímku.
