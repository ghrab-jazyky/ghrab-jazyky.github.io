# Evidence médií CQ-CINE-00

Identita publikovaných souborů a jejich alternativy jsou v `tools/cq-intro-release.cjs`. Původ a licence jsou u historických prostředků evidované jen v rozsahu dohledaných schvalovacích dokladů. Potvrzení vlastníkem a technická dostupnost nejsou dokladem licence.

| Prostředek | Účel, formát a velikost | Alternativa a stav |
|---|---|---|
| intro-v1.2 | Úvod, WebM 4 030 153 B / MP4 5 072 022 B, cca 10,05 s. Dodaný export Kling přiřazen srovnáním obrazu a zvuku. | Automatický přechod nebo přeskočení na atlas, bez videa při omezeném pohybu. Stávající referenční prostředek, původní licenční doklad k doložení. |
| parol-atlas-v1 | Přechod Filipíny–Kolumbie, WebM 673 866 B / MP4 3 028 858 B, cca 4,58 s. | Stejný atlas s vybranou Kolumbií bez videa. Původ a licence k doložení. |
| finale-v1 | Závěr, WebM 1 041 431 B / MP4 4 965 842 B, cca 9,02 s. | Přímý přechod do sbírky. Původ a licence k doložení. |
| atlas-arrival-v1 | Animace trasy D30, WebM 175 888 B nebo MP4 158 610 B. Zvukovou stopou je původní atlasová znělka. | Jednou při prvním vstupu se zvukem. Po přehrání nebo chybě média naváže A1. Historický soubor `atlas-jingle-v1.mp3` je evidovaný níže. |
| intro-audio-prime | Technická audio inicializace, MP3 566 B. | Přehrávač má vlastní fallback, přenos zvuku kryje stávající sada testů. |
| Vložená grafika | Neprázdné obrázkové datové URI v herním balíku. | Inventarizovat jednotlivé prostředky při vyčleňování nebo novém návrhu, doložit původ a licence. |
| Aurora S01–S07 a A1–A3 | Společné efekty a ambience, deset povinných zvuků z inventáře v1. | Historický plán, již nahrazen D04/D05. Aktuální stav: D04 zapojena; D05.1 pět aktivních vzorků OWNER PASS, A3 DEFERRED. |
| Aurora I01–I04, M01–M02, D01, P01–P02; H01 | devět doporučených vzhledem k dokončitelnosti scény, H01 je samostatně volitelná hudba. | Ve hře jsou I02 z D04 a I01 B z D14. Ztišený I01 vlastník poslechově převzal v D27. Poslech na fyzickém iOS/iPadOS je otevřený. H01 je odložená. Ostatní zdroje, použití a licence potvrdit před integrací. |

## První poslechová dávka zapojená do vývojového kandidáta

| ID | Zdroj CC0 1.0 | Lokální soubor a délka | Spouštění |
|---|---|---|---|
| S01 A | [Glockenspiel E4, cabled_mess](https://freesound.org/people/cabled_mess/sounds/348920/) | S01_nalez.mp3, 0,85 s | Odhalená stopa na okně, správně nastavené saně a nalezený úkryt na Islandu. Ukázka v nastavení efektů. |
| S03 B | [Nice, simple knock on door, ndhfilms](https://freesound.org/people/ndhfilms/sounds/243786/) | S03_chyba.mp3, 0,36 s | Nesprávná stopa, špatné nastavení saní nebo výběr schránky na Islandu. |
| S04 A | [gentle chime tree, johnnyguitar01](https://freesound.org/people/johnnyguitar01/sounds/418164/) | S04_artefakt.mp3, 2,40 s | První převzetí islandského artefaktu v aktuálním průchodu. |
| A1 A | [Quiet Winter Night, TSP-Talk](https://freesound.org/people/TSP-Talk/sounds/845502/) | A1_zimni_prostredi.mp3, 32,00 s, stereo | Atlas po znělce a Island při povolené hudbě. Smyčka se zastaví při pauze, přechodu, skrytí stránky a ztlumení hudby. |
| I02 B | [Footsteps in Snow, SoundBiterSFX](https://freesound.org/people/SoundBiterSFX/sounds/730914/) | I02_kroky_snih.mp3, 1,42 s | Potvrzená správná stopa, jedna zvuková reakce za interakci. |

Vše MP3, 44,1 kHz, ze schválených MP3 předposlechů. Efekty jsou mono, A1 má uvnitř souboru 2s prolínání. Původní WAV vyžadují přihlášení ke stažení. Kontrolní součty a přesné cesty jsou v `tools/cq-intro-release.cjs`. Při selhání média hra zachovává textovou a vizuální odezvu a pokračuje. Náklady 0 Kč. Test plynulosti fyzického iPadu a poslech v kandidátovi vlastníkem čekají na přejímku.

## Historický návrh druhé dávky D05 před integrací

HISTORICKÝ ZÁZNAM PŘED D05.1: Zdrojové stránky pěti externích nahrávek byly ověřeny 3. 12. 2026 (CC0, 0 Kč). Tehdy nebyly soubory přidané; tento stav překonán realizací a přejímkou D05.1 níže. Následující tabulka je původní plán, nikoli aktuální naměřené parametry.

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


## D05 – zpracované soubory a přesné parametry před poslechovou přejímkou

| ID | Source | MP3 | Seconds | Bytes | SHA-256 |
|---|---|---|---:|---:|---|
| S02 A | schreibsel, CC0-1.0 (https://freesound.org/people/schreibsel/sounds/539915/) | S02_splneno.mp3 | 1.316 | 16657 | aa74e2c20595a5f5ab717eb6403d6e1ee6885db4166286f89b1b8655bda0a6df |
| S05 B | Cerise_Virtuelle, CC0-1.0 (https://freesound.org/people/Cerise_Virtuelle/sounds/759526/) | S05_razitko.mp3 | 0.750 | 9761 | cfa30a0bce7f553bb7cd28e4332ec3e31ef800c6f536b8e8a3102c3b18c2935a |
| S06 A | johnnyguitar01, CC0-1.0 (https://raw.githubusercontent.com/ghrab-jazyky/ghrab-jazyky.github.io/ee8af1517aeab85f3ce093a578e0138208a7f909/language-skills-hub/konverzace/christmas-quest/audio/S04_artefakt.mp3) | S06_tajemstvi.mp3 | 1.350 | 16971 | d087b23489905ad4ab9aebbe480b98d2fad58b0158e46008f76a61d668e7572e |
| S07 B | Aurelon, CC0-1.0 (https://freesound.org/people/Aurelon/sounds/698199/) | S07_dopis.mp3 | 1.300 | 16344 | feae3757949f4f722901b3f21f19b4fbe31362abc4e42dd28e06223198dbe89b |
| A2 A | Speziax, CC0-1.0 (https://freesound.org/people/Speziax/sounds/645329/) | A2_teple_prostredi.mp3 | 40.000 | 641192 | 49aeeee10acbff0b746725518f31039b9ba8a9d06be0b87ed7e3823b293e363a |
| A3 A | RyanKingArt, CC0-1.0 (https://freesound.org/people/RyanKingArt/sounds/717579/) | A3_ohen.mp3 | 35.000 | 560944 | 012d8ab75d77176a1346fd27f20ff0486f46611968f731c4763faba0ab583184 |

D05 local integration candidate prepared on exact D07 base. S02/S05/S06/S07/A2/A3 asset pins added; A3 intentionally not activated (no verified fireplace scene). S07 first cut tentative; alternative remains offline. All six from approved variants, 0 CZK. Isolated audio and Chromium fixture validation completed; child audio pause/resume is synchronized by session-checked messages in CO/JP/AU/ET; actual checkout, full browser regression, physical iPad, listening and Gate A/B remain unverified until separately recorded. No merge/deploy/access change.

## D05.1 – aktuální stav po rozhodnutí vlastníka
| Zvuk | Stav | Skutečná vazba / podmínka |
|---|---|---|
| S02 | SCHVÁLENO | Úspěšné mezikroky podle d05MissionCues; IS má vlastní D04 efekty. |
| S05 | SCHVÁLENO | Pouze nová odměna; po S04, ne při pouhém otevření pasu. |
| S06 | SCHVÁLENO | První skutečný nový egg, nikoli opakované kliknutí. |
| S07 | SCHVÁLENO | Přesný první střih kandidáta; první otevření dopisu ES. Alternativa mimo runtime. |
| A2 | SCHVÁLENO | MX nádvoří, PH po zavěšení parolu, CO noční město, AU pláž; jedna ambience. |
| A3 | DEFERRED | D09; přesná 35s smyčka registrována a připnuta, bez aktivního přiřazení. Budoucí vhodná scéna a poslech vyžadují další GO. |

D04 neměnit. Vlastníkovy poslechové souhlasy neznamenají PASS pro všechny manuální kontroly. Bez placené generace, externích runtime požadavků nebo nové hudby H01. Při chybě média zachovat hru; priority a lifecycle v runtime/30-audio.js a runtime/30-audio-events.js. PR #215: #issuecomment-7407911509, #issuecomment-7408157552, #issuecomment-7408171451; následný výslovný souhlas vlastníka 4. 12. 2026 s variantou B pro A3.

## D13-R3 – upřesnění aktuálního registru
D04/D05.1 zůstávají byte-identické; A3 DEFERRED, H01 odloženo. R1 používá jen dekorativní CSS vrstvy a stávající obrázky, nevznikají nové binární prostředky. I01 před integrací musí mít konkrétní schválenou nahrávku, doložený původ, licenci a hash. Původní licence filmů, znělky a grafiky zůstávají k doložení; technická kontrola ani přejímka je nenahrazuje. Fyzický Safari a jednotlivé ruční zvukové kontroly zatím otevřeny.

## D14 – owner-approved I01 B
Freesound creeeeak, bell15.wav, CC0-1.0, 0 Kč. https://freesound.org/people/creeeeak/sounds/531022/ . Exact approved HQ preview a1a5fe38bf809a0daf2d05d90d01b203162c27a34adeaf67f5f642c151f324cd, 48528 B, 1.985306 s. No transcoding or gain adjustment. D14 approved S05 A / S07 A; original MP3 and playback gain retained. In-game acceptance remains pending. I01 normal IS bell; first new secret uses S06 once. A3/H01 deferred. L1 ordinary ambience fades remain separate pending remediation.

## D25 – otevřené doklady k původu a užití (V1)

**Potvrzení vlastníka z 6. 12. 2026.** Videa intra, přechodu Filipíny–Kolumbie a finále byla vytvořena uměle na zadání vlastníka. Vlastník schválil jejich výsledné verze. Technické přiřazení exportů je uvedeno níže. U intra a přechodu je doložen Kling metadaty dodaných exportů. Vlastník následně potvrdil, že finále vzniklo v Kling 4.0. Označení verze nástroje je převzato z jeho potvrzení. Samostatná znělka atlasu má vlastní zdroj uvedený v tabulce.

| Prostředek | Co je doloženo v projektu | Chybějící doklad |
|---|---|---|
| intro-v1.2 | Dodaný export Kling odpovídá obrazu i zvukové stopě herního intra. Délka obou MP4 je 10,041667 s. Porovnání 80 snímků po 125 ms dalo průměrnou odchylku jasu 0,195 z 255. Zvuk je časově shodný s odlišným dozněním v závěru. | Historie vytvoření či doklad ke konkrétnímu exportu, tarif v době vytvoření a původ případných vstupních podkladů k doložení. |
| parol-atlas-v1 | Dodaný export Kling má metadata AIGC a prokazatelně odpovídá obrazu herního přechodu. Porovnání časových řad snímků při 8 fps našlo odpovídající snímky v celém klipu, včetně mírně odlišného tempa. | Doklad k užití tohoto exportu, původ vstupů a potvrzení všech složek zvukové stopy. |
| finale-v1 | Dodaný titulkovaný export je bajtově identický s D25 MP4. Shoda SHA-256 `2473fe0b0b62323f02896947056db0edcc7e8a6a6568853b14b67eaf4e07e0ba`. | Původ obrazových a zvukových podkladů a doklady k oprávnění použít je ve finálním exportu. |
| atlas-jingle-v1 | Grand_Project, [Jingle Bells Orchestra_35sec, Pixabay #172988](https://pixabay.com/music/christmas-jingle-bells-orchestra-35sec-172988/). Zvukový průběh herního MP3 odpovídá úvodnímu úseku dodaného MP3 (normalizovaná korelace PCM 0,992 při 8 kHz). Položka je označena Pixabay Content License a Content ID Registered. | Uchovat případný doklad o stažení. U způsobu distribuce posoudit [úplné podmínky Pixabay](https://pixabay.com/service/terms/), včetně omezení samostatné distribuce nahrávky. |
| Vložená grafika | Vyčleněné soubory mají technické identity, části grafiky zůstávají uvnitř runtime. | Úplný inventář zdrojů, autorství a doklady o právech pro jednotlivé skupiny prostředků. |

V1 je otevřený. Schválení obsahu, stávající publikace a hash plní jiné evidenční účely.

### Podklady přiřazené 6. 12. 2026

- Kling zdroj přechodu SHA-256 `c8b047c9376094210a384313121ee2f2e76dc53ff4b75f606ea5391aa70eca4a`, délka 5,041667 s. D25 MP4 přechodu SHA-256 `bad0897811cd4f621819d94e0955bac1fe06ae8eea4a50f68d1c5905ffc11fce`. Vazba na intro se nepotvrdila.
- Dodaný MP3 podklad pro znělku SHA-256 `4ddcacc12a529df9902f5acb75fc470228e3a9e4dd73b7f5b764bca7aa58f776`. D25 znělka SHA-256 `c1da5b40589911e21ffc9d1ea342aeb5bd19e58b6b157e5a9702a0b732f8c84b`.
- Finále, přechod Filipíny–Kolumbie a znělka byly porovnány s přesnými MP4/MP3 piny D25. Stav doložení práv jednotlivých aktiv je uveden výše.
- Zdroj intra, export Kling s datem 1. 12. 2026 v názvu souboru, SHA-256 `2532387134ea55a91b1b6c930cee35825dacd02f7362ae933549fd256dd700ec`. D25 MP4 intra SHA-256 `3c31e3b8bb7b6691ed39da9bd03f9d818731c8c3b28cba92f1e192a6413479e6`. Metadata dodaného souboru uvádějí Kling jako producenta. Zvuková korelace v prvních devíti sekundách dosahuje po sekundách nejméně 0,998 při zaokrouhlení na tři desetinná místa.


### D26 – evidence grafiky a znělky

- Porovnáno s přesným D25 `d1a3c7a07e99b7fb59d1e0a4330da08bc1415354`. Obě HTML byla z autorských zdrojů znovu sestavena se shodnými SHA-256. Kontrola zahrnula hlavní hru, přehrávač i rozbalené dokumenty CO, JP, AU a ET.
- Publikační seznam obsahuje 107 samostatných obrazových souborů typu JPEG, WebP a SVG s piny v `tools/cq-intro-release.cjs`. Jediný pevný rastrový obraz zakódovaný v HTML je WebP japonské scény, SHA-256 `0bb0cbe70a0c8bc9d516f091f5578272b89d05a227c9d23311580c044a5bfcd0`. Jeho zdroj je v autorském adresáři `media` a mapuje ho položka `jp_festival_image` v `build-spec.json`.
- Ve zdrojích výstupu je 19 výskytů značky SVG. Hra 6, intro 9, CO 2, JP 2. Jde o značky včetně těch, které se vykreslují z šablon při hře. Mimo ně je jeden procentně kódovaný SVG vzor v CSS a SVG artefakt Filipín generovaný z postupu v `runtime/07-ph-rules.js`. Technický soupis eviduje umístění a způsob začlenění. Autorství a doklady o oprávnění k použití zůstávají k ověření.
- `atlas-jingle-v1.mp3` je v `publicPaths` samostatnou položkou a do stránek se kopíruje jako samostatný soubor. Při hře se přehrává v návaznosti na intro a atlas. [Podmínky Pixabay, část 5](https://pixabay.com/service/terms/) omezují samostatnou distribuci nahrávky a pouhý ořez. Začlenění do hry a distribuci samostatného souboru je potřeba posoudit odděleně. Aktuální způsob distribuce zůstává otevřený v D25-V1.

### D27 – varianty nápravy distribuce znělky, 7. 12. 2026

Současný střih znělky trvá 9,639 s. Herní přehrávání i samostatnou položku v publikačním seznamu lze v příští verzi řešit společně. Aktuální oddíl 5 podmínek Pixabay rozlišuje samostatnou distribuci a použití ve výsledném novém díle. Tento záznam nehodnotí právní stav konkrétního dřívějšího vydání.

| Varianta | Dopad na hráče a distribuci |
|---|---|
| A · Rovnou stávající zimní podkres A1 | Po intru navazuje existující atmosféra atlasu. Z budoucího sestavení se odebere původní atlasová MP3 i jednorázová znělka. Nevzniká nový hudební podklad ani výdaj. |
| B · Nová autorská znělka | Krátký hudební nástup zůstává součástí přechodu na atlas. Náhrada potřebuje konkrétní evidovaný zdroj a poslechovou přejímku. |

Doporučená varianta A. Před zařazením změny do kandidáta je třeba ověřit první přechod s povoleným zvukem, tichý start, opakování a přeskočení intra, rychlý vstup do Islandu a automatické spuštění podkresu ve fyzickém Safari. Publikační preflight musí potvrdit absenci původního souboru v novém výstupu. Historické publikace a historie Git jsou samostatný rozsah. Zaznamenané potvrzení vlastníka pro jeho tři filmy platí pro původ a schválení verzí. Části V1 týkající se filmů a grafiky zůstávají otevřené.

### D29 – vyřazení samostatné znělky, 7. 12. 2026

Vlastník schválil variantu A. Kandidát `44e6c55cdbfcba374309a4c7e53ba1f007c50104` po uzavření intra při povolené hudbě rovnou spouští zimní podkres A1. `atlas-jingle-v1.mp3` je odebrán z kandidátního stromu i publikačního seznamu. [Publikační preflight](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47760696707) potvrdil absenci v novém výstupu. Context Guard nadále ověřuje historickou identitu znělky z připnutého commitu a odmítá její návrat do pracovního stromu. Náprava pokrývá budoucí distribuci D29. Dřívější publikace, historie Git a zbývající části V1 týkající se filmů a grafiky mají svůj vlastní rozsah.

### Rozhodnutí vlastníka o rolničkách – 7. 12. 2026

Vlastník upřesnil, že při prvním otevření atlasu po intru chce slyšet původní rolničky. Vývojový kandidát `02324cbb2e97b30a4bfa249f1e367a2a2b2439fb` obnovuje schválenou zvukovou podobu D27 včetně přesných původních bajtů znělky. Varianta D29 bez znělky byla tímto rozhodnutím překonána. Způsob distribuce samostatného MP3 před vydáním zůstává otevřený v D25-V1.


## V1 – prověření podkladů k vydání

Historický kontrolní bod ověřený proti kandidátu `02324cbb2e97b30a4bfa249f1e367a2a2b2439fb` a dodaným zdrojovým souborům. Aktuální způsob použití znělky a doplňující doklady popisují následné oddíly D30.

| Oblast | Nově ověřeno | Otevřeno před vydáním |
|---|---|---|
| Rolničky při prvním otevření atlasu | Oficiální stránka potvrzuje skladbu Grand_Project `Jingle Bells Orchestra_35sec`, položku 172988 a registraci Content ID. SHA-256 dodané delší nahrávky `4ddcacc12a529df9902f5acb75fc470228e3a9e4dd73b7f5b764bca7aa58f776`. Současný krátký střih odpovídá evidovanému SHA-256. Část 5 podmínek Pixabay výslovně řeší samostatnou distribuci i použití v novém tvůrčím díle. | Zvolit konkrétní podobu použití v novém výstupu a před přejímkou prověřit, že kandidát publikuje výslednou scénu bez samostatného MP3 s původním střihem. Aktuální kandidát samostatný soubor nadále obsahuje. |
| Intro, Filipíny–Kolumbie a finále | Zkontrolovány publikovatelné MP4 i WebM ze stejného herního sestavení. Ve vzorcích všech šesti souborů je čitelné označení Kling AI 4.0. Každé MP4 má vlastní audio stopu. Identity zdrojů odpovídají dříve zaevidovaným exportům. MP4 finále se dodanému exportu rovná bajtově. | Ověřit oprávnění k případným převzatým vstupům v obraze a zvuku. Pokud se na použití vztahují další smluvní podmínky, doložit rozsah oprávnění k užití pro zamýšlený režim vydání. |
| Grafika | Ověřeno 107 jednotlivých souborů proti SHA-256. Obsahují 80 WebP, 25 SVG a dva JPEG. Kontrola EXIF/XMP a autorských nebo licenčních značek v SVG nepřinesla doklad o původu. Obraz v japonském dokumentu a vložené SVG jsou dále evidovány v D26. | Dohledat původní zdrojový balík nebo produkční záznamy k použitým sadám. Ke každé skupině přiřadit autora či službu, podmínky užití a vazbu na existující soupis. |

Zdroje jsou [stránka skladby](https://pixabay.com/music/christmas-jingle-bells-orchestra-35sec-172988/), [úplné podmínky Pixabay, část 5](https://pixabay.com/service/terms/) a [podmínky Kling AI, čl. 4.3–4.6](https://kling.ai/docs/user-policy/). Podmínky Klingu zveřejněné s účinností od 21. 4. 2026 řeší oprávnění ke vstupům, označení výstupu i komerční použití. Pozorování označení je doklad k otázce označení výstupu.

### Návrh pro rolničky v atlasu

Ponechat tutéž hudební nahrávku při prvním zvukovém otevření atlasu. Dát ji jako zvukovou stopu do krátké samostatně navržené animace rozsvícení trasy, která je součástí herní scény. Atlas a ovládání zůstávají dostupné po celou dobu. Animaci v režimu s omezeným pohybem nahradí statický vzhled. Při ztlumení respektovat volbu hráče a po doběhnutí zvuku navázat stávajícím zimním podkresem A1. Při odchodu z atlasu znělku zastavit.

Lokální technický pokus spojil samostatně nakreslenou trasu s původním střihem do jednoho MP4 s H.264 a AAC. Výstup má 259 710 B. Korelace dekódované zvukové stopy s původním střihem je 0,999366 při převodu na mono 24 kHz. Pokus dokládá použitelnost způsobu sestavení. Produkční animaci je ještě třeba navrhnout, schválit a prohlížečově ověřit, zvlášť ve fyzickém Safari. Přejímka má dále ověřit první otevření, tichý start, opakování, přeskočení, rychlý vstup do Islandu a funkční podkres při selhání média. Původní MP3 nesmí být samostatnou položkou výsledného publikačního balíku. Stávající historické publikace mají samostatný rozsah.

Při požadavku na zachování současného balení by byl přímým dokladem výslovný souhlas oprávněného držitele s distribucí této konkrétní nahrávky v rozdělení, které hra používá. V1 zůstává otevřený.


### D30 – schválené rolničky v animaci atlasu, 7. 12. 2026

Vlastník schválil začlenění původní nahrávky Grand_Project do nové autorské animace. Při prvním otevření atlasu po intru s povoleným zvukem se přibližně na 2,2 s rozsvítí trasa přes osm skutečných bodů mapy. Původní střih zní přibližně 9,6 s a poté navazuje zimní podkres A1. Mapa je během animace ovladatelná. Při ztlumení nebo omezeném pohybu hra animaci vynechá. Při nedostupnosti videa přejde na A1 podle nastavení hráče.

| Výstup | Obraz a zvuk | SHA-256 |
|---|---|---|
| atlas-arrival-v1.webm | VP9 a Opus, 175 888 B | `e7743badf07b6cd5dfa70afb9438b13883fac3f5a7a6018cf525deed8310b68c` |
| atlas-arrival-v1.mp4 | H.264 a AAC, 158 610 B | `c5a1e3b504b46dfc03289355870bcc57c55bbd2fd1eb49395ac95fb1bbddd20f` |

Původní střih byl překódován do zvukových stop obou souborů. Korelace po dekódování do mono 24 kHz dosáhla 0,9928 u WebM a 0,9889 u MP4. [Kontrola sestavení](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47764862174) potvrdila, že v novém výstupu chybí samostatný soubor `atlas-jingle-v1.mp3`. Ověření v Safari na fyzickém iPhonu nebo iPadu je otevřené. V1 zůstává otevřený pro filmy a grafiku. Historické publikace a historie Git mají samostatný rozsah.

### D30 – doplnění dokladů V1 pro filmy a grafiku

Zdrojové exporty dodal a jako výsledné verze potvrdil vlastník. Pro každý film byly porovnány zvukové stopy původního exportu a obou variant z připnutého herního sestavení D30. Zdrojové cesty ve hře a SHA-256 odpovídají publikačním pinům v `tools/cq-intro-release.cjs`. Zvuk byl dekódován do mono PCM 16 kHz a porovnán normalizovanou korelací v oknech 0,75 s po 0,5 s s lokálním zarovnáním.

| Film | Doložená vazba na dodaný export |
|---|---|
| Intro | MP4 i WebM odpovídají týmž časovým úsekům zdroje Kling. Medián korelace MP4 0,9998 a WebM 0,9923 v 19 oknech. Největší rozdíl je v závěrečném doznění. |
| Filipíny–Kolumbie | MP4 i WebM odpovídají začátku a konci zdroje Kling. Poslední okno, od 3,75 s herního klipu a od 4,236 s zdroje, dosahuje 0,9979 u MP4 a 0,9944 u WebM. Střední část nelze pomocí tohoto porovnání jednoznačně přiřadit v celém rozsahu. Obě herní varianty se přitom v opakované kontrole po 0,25 s shodují v průběhu zvuku s korelací nejméně 0,994 v měřených oknech. Původ jednotlivých složek středního úseku zůstává otevřený. |
| Finále | MP4 je bajtově totožné s dodaným titulkovaným exportem. Všech 16 měřených oken s nenulovým signálem před koncovým tichem odpovídá ve WebM zvuku titulkovaného exportu, korelace 0,9941 až 0,9985. |

[Mapa grafiky](V1_IMAGE_SOURCE_MAP.md) přiřazuje všech 107 distribuovaných obrazových souborů ke konkrétním odkazům v autorském stromu a připomíná zdrojovou cestu vloženého WebP. Kontrola ověřila shodu názvu se SHA-256 všech 107 souborů.

Projekt má doložené schválení tří filmů vlastníkem a technické přiřazení exportů. K dokončení V1 je u filmů potřeba zjistit, zda byly použity přidané fotografie, obrázky, hudba nebo jiné externí vstupy, a případné vstupy doložit. U grafiky je potřeba dohledat zdroj projektu nebo záznamy o jejím vzniku. V dostupných projektových podkladech se takový doklad nenašel. Samostatná znělka je vyřešena technickou změnou D30 popsanou výše. V1 zůstává otevřený.

### D30 – vyjádření vlastníka k médiím, 8. 12. 2026

Vlastník potvrdil, že média pro Auroru vytvářel sám v Kling AI, a uzavřel další dohledávání podkladů k jejich vzniku. Pro grafiku a filmy se eviduje toto prohlášení vlastníka. Dříve identifikované externí zvuky mají zdroje uvedené jednotlivě v tomto registru. Technické přiřazení exportů a dřívější zjištění jsou ponechána výše.
