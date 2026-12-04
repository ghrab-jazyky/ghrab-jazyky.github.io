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

## Druhá dávka – D05, schválený výběr, zatím nezapojeno

Zdrojové stránky všech pěti externích nahrávek byly ověřeny 3. 12. 2026: licence Creative Commons 0 (CC0), náklady 0 Kč. Přímý binární přístup z aktuálního prostředí selhal (DNS); žádné nové MP3 zatím nejsou přidané, zpracování a poslech nejsou doloženy. Následující délky a názvy výstupu jsou návrh realizátora v mezích inventáře, nikoliv naměřené parametry.

| ID | Schválený zdroj a původní délka | Plánovaný výstup a použití |
|---|---|---|
| S02 A | [Chime, schreibsel](https://freesound.org/people/schreibsel/sounds/539915/) (MP3 1,416 s) | S02_splneno.mp3, cca 1–1,5 s; správně dokončený dílčí úkol, ne každé kliknutí. |
| S05 B | [Wax seal, Cerise_Virtuelle](https://freesound.org/people/Cerise_Virtuelle/sounds/759526/) (WAV 1,311 s) | S05_razitko.mp3, cca 0,5–1 s; jednou při nově získaném razítku, ne při opakovaném otevření pasu. |
| S06 A | Odvozenina schváleného S04 A (johnnyguitar01, CC0; identita původního MP3 dle release manifestu). | S06_tajemstvi.mp3, cca 1–1,5 s; pouze první nalezení skrytého bonusu, odlišit od odměny S04. |
| S07 B | [Opening and closing a letter, Aurelon](https://freesound.org/people/Aurelon/sounds/698199/) (MP3 36,965 s) | S07_dopis.mp3, cca 1–1,5 s; vybrat skutečný úsek otevírání, ne vkládání dopisu zpět; spustit po potvrzeném otevření. |
| A2 A | [Crickets – Warm Summer Night – Ambient.wav, Speziax](https://freesound.org/people/Speziax/sounds/645329/) (WAV 115,885 s) | A2_teple_prostredi.mp3, 30–60 s; klidná smyčka pro vhodné venkovní scény podle Art Bible. |
| A3 A | [Fireplace Fire Crackling, RyanKingArt](https://freesound.org/people/RyanKingArt/sounds/717579/) (M4A 60,836 s) | A3_ohen.mp3, 30–60 s; pouze pro vhodné interiéry podle Art Bible. |

Před integrací získat autorizované originály nebo veřejné CC0 předposlechy, uchovat původ, SHA-256 a skutečné parametry, otestovat dekódování, střih, přechody smyček a hlasitost. Při absenci vzorku nebo selhání audio dekodéru nesmí vzniknout překážka ve hře. S04 má přednost před slabšími efekty; nedoplnit druhou souběžnou ambientní vrstvu. Původní média první dávky se nemění. H01 nadále není schváleno.

## D05 – aktualizace akvizice 4. 12. 2026
Vlastník dodal AURORA_DAVKA_02_INPUT.zip. CG0: 6/6 velikostí a SHA-256 dle acquisition.json souhlasí; S06 zdroj má hash schváleného S04. Cena 0 Kč. Zdroje nejsou finální audio, dekódování a zpracování NOT RUN. Surový archiv ponechat mimo veřejný GitHub. Odvozený AURORA_MEDIA_MANIFEST.json eviduje zmrazená média z připnutého release manifestu; nejedná se o novou binární verifikaci. Původ, licence a stav schválení nadále zde.

## MOD – obrazová evidence
107 unikátních původních obrázků (105 hra, 2 intro) bezeztrátově vyčleněno ze 109 výskytů. SHA-256 názvy a explicitní release pins v tools/cq-intro-release.cjs. MOD01_MEDIA_EVIDENCE.json a MOD_SOURCE_EVIDENCE.json dokládají identitu a rekonstrukci. JP WebP 396 856 B ve zdrojové složce jen pro build sandboxovaného dokumentu, není v publikačním allowlistu. Původ/licenční stav zděděn z původního balíku. 13/13 audio/video blobů nezměněno.
