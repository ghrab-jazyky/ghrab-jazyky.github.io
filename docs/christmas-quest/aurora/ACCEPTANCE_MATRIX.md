# Matice CQ-CINE-00 a příštích bran

| ID | Priorita | Předpoklad a očekávaný výsledek | Výsledek baseline a důkaz |
|---|---|---|---|
| BASE-01 | Povinné | Produkční HTML, média, manifest a changelog odpovídají výchozímu commitu. | PASS, 12/12 SHA-256 podle tools/cq-intro-release.cjs. |
| ACC-01 | Povinné | Bez aktivace se hra nespustí ani přímou cestou. Zamítnuté úložiště, vypnuté JS a odvolání aktivace zachovají blokaci/postup. | PASS v cílených scénářích; přímá produkční cesta ukázala zámek. |
| AUD-01 | Povinné | První explicitní volba zvuku nastaví hudbu i efekty; přetrvá reload a hráč ji nezmění replayem nebo přeskočením před volbou. Bez samočinného zvuku. | PASS v 19scénářové sadě, vlastní Chromium a předchozí CI Chromium + WebKit. |
| VID-01 | Povinné | Intro vede jednou na atlas, znělka jen při prvním povoleném přehrání, přechod PH→CO a finále mají skip/fallback. | PASS v cílených scénářích včetně reduced motion, chybějících médií a uložené sbírky. |
| SAVE-01 | Povinné | Stávající postup v3, přerušení a návrat, odměny bez duplikace. | Cílené uložení a návrat PASS (AUD-01/VID-01). Celý rozsah migrace a všech osmi destinací NOT RUN v CQ-CINE-00. |
| GAME-01 | Povinné | Osm destinací funkčních v EN/ES/DE/FR, A1–C2 a SOLO/PAIR. | Obsah zjištěn v kódu a dokumentaci. Vlastní celokampaňový E2E průchod/GAME-01 NOT RUN. |
| EDU-01 | Povinné | Učitelem předvolená varianta se respektuje, žák ji nemění; studijní obsah, hodnocení a podpora zůstávají. | Výchozí sdílení a QR zablokováno (CQ-A08). Žákovská cesta BLOCKED při výchozím režimu. |
| VOC-01 | Povinné | Uložit slovo přes sdílené LSH úložiště, reload a otevření v hlavním slovníčku. | Cesta v kódu ověřena. Nový E2E a fyzické iOS/iPadOS NOT RUN. |
| UX-01 | Povinné | Klávesnice, dotyk, viditelný fokus, orientace a reduced motion přes relevantní šířky 320, 375/390, 768, 1024 a 1440. | Cílený test intra na desktopu, telefonu na výšku/šířku a tabletu PASS. Celá kampaň a fyzická zařízení NOT RUN. |
| NET-01 | Povinné | Žádné externí požadavky ani CSP chyby při cílených tocích. | PASS cílená sada. Znovu ověřit v plném běhu kandidáta. |
| PERF-01 | Povinné | Přenos, cache, čas do interaktivity, plynulost a odolnost při souběhu. | Základ přenosu a laboratorního načtení naměřen, návrh limitů čeká na S1. 30 klientů školní Wi-Fi NOT RUN. |
| CLASS-01 | Povinné | Vyučovací průchod do 45 min, zohledněny tři pásma a SOLO/PAIR, slabší žáci využijí stávající nápovědy, silnější mohou dokončit reflexi a bonus. | Délka filmových souborů naměřena, čas lidí a úplný průchod NOT RUN. |
| REL-01 | Povinné | Kandidát projde všemi povinnými testy, třemi prohlížeči, nezávislou revizí, schválením SHA a přístupu. | Gate A/B a vydání čekají na budoucí etapy. Firefox a fyzická zařízení NOT RUN. |

Reprodukce cílené sady na checkoutu: `CQ_INTRO_ENGINE=chromium node --test language-skills-hub/tests/christmas-quest-intro.browser.test.cjs`, analogicky WebKit. Místní běh 3. 12. na Node 24 a Chromium 143.0.7499.0, lokální HTTPS a bajty shodné s produkcí, volitelný CQ_CHROMIUM_PATH. PR #214 běh 47154367127 má 19 scénářů pro každý testovaný prohlížeč, navíc statickou regresi a publikační preflight. Evidence pro kandidáta Aurora musí být znovu pořízená na jeho vlastním SHA.

## Výkonnost 3. 12. 2026 a návrh rozpočtu

- Produkční HTTP měření: třikrát `curl --compressed` na index.html přes dostupný síťový segment. Přenesené tělo 9 945 131 B ve všech bězích, TTFB 3,38–8,06 s, celkem 3,84–8,29 s. Samostatné curl požadavky netestují prohlížečovou cache. Pouhý souběžný start 30 zařízení představuje cca 298 MB pro tento jeden soubor, bez videa a dalších požadavků.
- Laboratoř: Chromium 143.0.7499.0, stejné herní bajty, lokální HTTP, gzip, 5 nových kontextů na profil. Čas do viditelného tlačítka ověřeného Playwrightem. Desktop 1440×900 bez omezení: medián 0,51 s při prvním načtení, 0,53 s při opakovaném. Mobil 390×844, 10 Mb/s dolů, 2 Mb/s nahoru, 80 ms, 4× pomalejší CPU: 10,15 s první, 9,68 s opakované. Každé opakované načtení v tomto běhu přeneslo stejných 9 887 019 B podle Navigation Timing. Ověřená cache s nulovým přenosem zůstává k měření.
- Vstup na Island, samostatný nesíťově omezený běh 390×844 s reduced motion: 301 intervalů za 5 s, p95 16,8 ms. Výsledek platí pro krátký klidový vzorek, plynulost při aktivní scéně a běžném pohybu je samostatná kontrola.
- Filmové stopáže z ffprobe: intro 10,05 s + Filipíny–Kolumbie 4,58 s + finále 9,02 s = přibližně 23,65 s. Znělka atlasu 9,64 s může hrát pod atlasem. Čas nezahrnuje čekání na volbu, přenos, přechody ani práci žáka.
- Návrh pro Gate B: hlavní cesta do prvního ovládání před výběrem filmu ≤2,0 MB přenesených a medián ≤3,5 s na uvedeném mobilním profilu. Aktivně zvolené schválené intro včetně cesty před filmem celkem ≤8 MB, média misí načítat po vstupu nebo v neblokujícím fallbacku. Na scénách bez filmů cíl p95 intervalu ≤33,3 ms při běžné interakci v určeném měření. Pro souběh 30 izolovaných studených startů při 100 Mb/s sdíleném limitu ověřit p95 do prvního ovládání ≤10 s, bez hromadného okamžitého stahování filmů. Měření na školní síti odděleně podle možností. Výukový cíl 45 min potvrdit kontrolovaným lidským průchodem, s technickým testem dokončitelnosti všech misí jako samostatnou kontrolou.

## Context Guard CG1 (4. 12. 2026)
| ID | Ověření | Stav |
|---|---|---|
| CG-T01 | node --test tools/cq-context-guard.test.cjs; Node 22.16.0, izolované fixture repozitáře; shodné Git blob SHA s nahranými soubory | PASS 11/11 |
| CG-T02 | Context Guard na plném checkoutu (audit(root)) | PASS v CI 47288545872 na `2dd9c89`; samostatný CLI krok doplněn, retest nového HEAD čeká |
| CG-T03 | Povinné herní/prohlížečové regrese Gate A/B | NOT RUN v CG1; požadavky zůstávají |

## MOD-05
| ID | Ověření | Stav |
|---|---|---|
| MOD-T01 | Zpětná rekonstrukce původního HTML | PASS programově |
| MOD-T02 | Git tree, 107 obrázků, 13/13 audio/video blobů, explicitní allowlist | PASS |
| MOD-T03 | Sestavení obou HTML ze zdrojů | PASS programově před commitem; shodná výstupní SHA |
| MOD-T04 | Builder fixture Node 22.16.0 | PASS 6/6; přesné blob SHA |
| MOD-T05 | Plný checkout, sestavení obou HTML, Context Guard, statické regrese, Pages preflight | PASS na `2dd9c89`: CI 47288545872 + 47288545786; retest nového HEAD čeká |
| MOD-T06 | Cílené Chromium/WebKit intro, zámek, storage, media fallback | PASS na `2dd9c89`: CI 47288545872, oba browser joby; není celokampaňový E2E; retest nového HEAD čeká |
| MOD-T07 | Firefox, fyzický iPad, školní Wi-Fi, nezávislá revize | NOT RUN |
| MOD-T08 | CI path filtry pokrývají authoring, builder, guard a modular test; samostatný --check a guard CLI | Změněno v D07; retest nového HEAD čeká |

Důkazy MOD-05: CI na přesném SHA `2dd9c89d1598ec2bfe8914bde7357e951b55e43c`: [preflight 47288545786](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47288545786) a [CQ intro 47288545872](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47288545872), oba SUCCESS. Statická sada zahrnuje `christmas-quest-modular.test.cjs`: 3 integrační kontroly a import 6+11 fixture testů; `assertGenerated(root)` i `audit(root)` ověřeny na checkoutu. Chromium/WebKit cílené intro/lock/storage/media fallback SUCCESS. Preflight včetně allowlistu a negativních kontrol SUCCESS. Nejde o celokampaňovou certifikaci.


## Historický checkpoint – D07 / příprava D05 (překonáno níže)

D07/CG1 technical acceptance on 179bdf42321ac4a79f405990508a25f3d0356c96: PR #215 comment 7404747916; preflight 47289364566 and integration 47289364811 PASS; no release approval.
D05 local integration candidate prepared on exact D07 base. S02/S05/S06/S07/A2/A3 asset pins added; A3 intentionally not activated (no verified fireplace scene). S07 first cut tentative; alternative remains offline. All six from approved variants, 0 CZK. Isolated audio and Chromium fixture validation completed; child audio pause/resume is synchronized by session-checked messages in CO/JP/AU/ET; actual checkout, full browser regression, physical iPad, listening and Gate A/B remain unverified until separately recorded. No merge/deploy/access change.

## D05.1 / D05.2 – aktuální přejímka (nadřazeno historickým stavům)
| ID | Ověření | Stav a důkaz |
|---|---|---|
| D05-T01 | Přesné vstupy, zpracování, šest připnutých MP3 | PASS; D05_CANDIDATE_MEASUREMENTS.json, ASSET_REGISTRY |
| D05-T02 | Builder, Context Guard, frozen A/V, statická sada, preflight | PASS 31/31 + 17/17 + 550/550, CI 47308929735; 13/13 frozen A/V |
| D05-T03 | Stávající cílená Chromium/WebKit sada | PASS oba, CI 47309150022; ne celý herní průchod |
| D05-T04 | Pět aktivních nových vzorků v kontextu | OWNER PASS 5/5, komentáře 7408157552 a 7408171451 |
| D05-T05 | A3 vhodný interiér | DEFERRED rozhodnutím vlastníka; soubor zachovat, neaktivovat |
| D05-T06 | Cílené nové události S02/S05/S06/S07, A2, mute, pause, A3 | Chromium 6/6 PASS; WebKit PASS; CI 47313886368 |
| D05-T07 | Celkové ruční posouzení kvality, hlasitosti, nerušivosti, přechodů, pauzy, mute, původních médií | 7/7 položek dosud NEPOTVRZENO; není FAIL; automatické důkazy evidovat odděleně |
| D05-T08 | Fyzické iOS/iPadOS, opakované přerušení a poslech švu | NOT RUN |
| D05-T09 | H01 a výchozí režim zvuku | Beze změny; H01 neschváleno, rozhodnutí před S2 |

PR #215: #issuecomment-7407911509, #issuecomment-7408157552, #issuecomment-7408171451; následný výslovný souhlas vlastníka 4. 12. 2026 s variantou B pro A3.

D05.2: přesně šest nových cílených scénářů v oddělené QA kopii stávající browser sady, původní regresní sada doložena CI 47309150022. S06 nový egg jednou, MX S02/A2/pauza/návrat, ES S07 bez duplikace, ES mute bez audio požadavků a se save, CO skutečný sandbox pause/resume, IS S04 → S05. D05.2 QA 47313886368: Chromium PASS 6/6 cílených scénářů; WebKit PASS. Předchozí pokusy 47312839379 a 47313486832 odhalily neplatné testovací fixtures MX (chybějící checkpoint), CO (chybějící validní data artefaktu PH); oprava pouze QA přípravy. Runtime a schválené MP3 nezměněny.

## CQ-CINE-02 / D10
| ID | Ověření | Stav |
|---|---|---|
| ART-01 | Náhradní výtvarná reference | OWNER PASS D10; přesný schválený HTML blob e7f47a16aa909ad847f37466d48d4e760966787b |
| ART-02 | Responzivní mockup, 5 viewportů, reduced motion | PASS automatická QA 47313960234; nejde o herní scénu |
| ART-03 | Přenos vizuálního směru do skutečné scény, přístupnost, kontrast, interakce, výkon | NOT RUN; CQ-CINE-03/04 a GATE A |

S1/S2 zůstávají otevřené; viz návrh další autorizace. D10 – 4. 12. 2026 vlastník výslovně schválil výtvarný směr předložený v referenčním návrhu Aurora v0.1 (schvaluji). Náhradní reference za nedostupný The Frozen Workshop, Art Bible v0.1 a její kompozice, paleta, responzivní rozvržení; přesný HTML blob e7f47a16aa909ad847f37466d48d4e760966787b z cab950c02a9f36e3fa6e457a467e9bb0d26a5490. Automatická layout QA 5/5, CI 47313960234. Nejde o schválení hotové scény, S1/S2, implementace ani produkčního vydání.

## D11 pilot – aktuální stav před GATE A
| ID | Výsledek | Důkaz |
|---|---|---|
| PILOT-P0/P2 | PASS | CI 47316970118, 7/7 Chromium Island, 6/6 unit, 17/17 modular/CG |
| PILOT-P3-STATIC | PASS | CI 47317368117; přesný P3 tree, plná static a preflight |
| PILOT-P3-BROWSER | PASS cílené sady | Chromium + WebKit původních 23, D05 6, Island 7; WebKit Island retest 47326167694 |
| PILOT-CSP | PASS cílené herní toky | Přesná screenshot diagnostika, bez změny CSP či filtrování herních chyb |
| PILOT-PERF | LAB PASS 4/4 měřené cíle | CI 47318148533, omezení viz PROJECT_STATE. Cache 0/5, školní síť a úplná zátěžová plynulost neověřena |
| PILOT-EXE | PASS skutečný Windows smoke | CI 47326459474; nepodepsané EXE; místní PC a automatické otevření nezaručeny |
| PILOT-STAGE | PASS | CI 47326579162, exact tree commit bb7d3bd6aa9de1506bde766ca94897316db5f705, bez změny rollback větve |
| PILOT-OWNER | OWNER PASS (celkové schválení) | D12 „za mě dobré“; jednotlivé ruční audio kontroly a fyzická zařízení nadále nepotvrzeny |
| PILOT-OPPONENT | CONDITIONAL GO | Claude report 4.12.2026: 0 Critical / 1 High / 2 Medium / 7 Low; H1 rozhodnutí a manuální důkazy chybí |

P3 technické dílčí důkazy nejsou úplný GATE A. D11 pilot exact candidate bb7d3bd6aa9de1506bde766ca94897316db5f705, tree 23d75aac866bae2d538f40d08ca60323e6a58890, index SHA256 3aeb84668cb39d51bc45122523d7d93d292bae0ccbb66282e2845f9ce6577a1d, 2 299 686 B (+0,22 %). Staging CI 47326579162 PASS, pouze cq/aurora-island-pilot. PR #215 rollback D05.1 na 5d80863ba65fc2a63d3348908bdc9a6a83ae3673 draft, beze změny. P0/P2 CI 47316970118 PASS 6/6 unit, 17/17 modular/CG, 7/7 skutečné Chromium scénáře, 13/13 frozen A/V, p95 16,7–16,8 ms krátký neomezený vzorek, pět viewportů, bez overflow, stabilní hotspot 44x44. P3 CI 47317368117 static/preflight PASS 36/36 cards, 96/96 PDFs; Chromium původní 23 scénářů + 6 D05 + 7 Island PASS; WebKit původních 23 + 6 D05 PASS. WebKit cílený retest 47326167694 PASS 7/7 bez CSP chyb, screenshot A/B prokázal po 1 style-src-elem inline porušení pouze při screenshotu, nula před/po. Playwright v1.56.1 screenshotter.ts 51–60 a 253–257, webkit/wkPage.ts 1225–1227; screenshoty oddělené od certifikační sady, žádná změna CSP ani runtime, žádné potlačení herních chyb. P3 přesně 10 změněných paths, čtyři child docs a schválené MP3 byte-identical.
Výkon CI 47318148533: 5 cold vzorků 390×844, 10/2 Mb/s, 80 ms, CPU4x; gzip response body 1 297 700 B před volbou, medián prvního ovládání 1 218 ms, konzervativní součet cold prechoice + repeat s explicitním filmem 6 740 745 B; 30/30 kontextů při sdíleném 100 Mb/s, p95 3 615 ms a 0 automatických filmových požadavků. Čtyři měřené cíle PASS v laboratorních podmínkách, warm game cache 0/5 (medián 1 158 ms); bez tvrzení o reálné školní síti či fyzickém iOS. Plynulost krátkého neomezeného vzorku není celý schválený zátěžový profil.
Windows preview 47326459474 PASS actual Windows 2025 runner (EXE SHA256 3750407069207146aa2dee041d5958b7187b4c7e54c7db25109b53b281b9242f): přesný hash hry, audio HTTP 206 64 B, Host 403, traversal 404, loopback-only. 128 allowlisted souborů; ZIP artifact 15837043408, 33 219 917 B, 14 dnů. EXE nepodepsané; auto-open prohlížeče a uživatelův PC dosud neověřeny. Předchozí neúspěchy Windows smoke byly výhradně v testovací detekci stdout, finální ověření přes TCP listener na stejném binárním souboru.
STOP PRE-GATE A: uživatelská hratelná přejímka Islandu, sedm ručních zvukových kontrol, fyzický iPad/iPhone ve schváleném izolovaném prostředí (loopback ZIP z jiného zařízení nepřístupný), nezávislý oponent, všechny zbývající povinné položky GATE A. Firefox a celý průchod, skutečná školní síť a reálná cache zvlášť. Bez merge/deploy, odemčení, dalších zemí, atlasu, placených služeb.

D12 – 4. 12. 2026: vlastník po předložení hratelného pilotu D11 (game commit bb7d3bd6aa9de1506bde766ca94897316db5f705, Windows ZIP artifact 15837043408) uvedl „za mě dobré“. Zaznamenáno jako celkové uživatelské schválení předloženého pilotu, bez uvedené připomínky. Nejde o potvrzení každé ze sedmi jednotlivých manuálních zvukových položek, fyzických iOS/iPadOS testů, samostatné technické reprodukce ani GATE A. Uživatel žádá podklady pro Claude jako nezávislého oponenta. GATE A STOP; žádná změna runtime, přístupu, dalších destinací, merge či deploy.

Nezávislá matice A1–A8: A1/A2/A5/A7/A8 CONDITIONAL (A5 v emulaci PASS), A3/A4/A6 PASS. Nezaměňovat auditorovy vlastní výsledky a dřívější CI. GATE A stále STOP. Nezávislý oponent Claude předložil 4.12.2026 audit D11 (kandidát bb7d3bd6aa9de1506bde766ca94897316db5f705). CONDITIONAL GO technicky; úplné GATE A neuděleno. 0 Critical, 1 High (H1 vizuální rozsah), 2 Medium, 7 Low; A1–A8: 3 PASS, 5 CONDITIONAL, 0 FAIL. Vlastní reprodukce 557/557 statické, preflight, 23/23 Chromium scénářů, identita, 13/13 frozen A/V, CSP, vlastní lifecycle a kompletní SOLO ve 4 viewports PASS dle reportu. Auditor neměl přístup k CI logům a nemohl samostatně spustit WebKit/Firefox. Fyzické iOS a 7 ručních audio kontrol nepotvrzeny. D12 schvaluje současný pilot, ne jeho použití jako definitivní šablony pro ostatní destinace. Doporučená H1 varianta B: doplnění filmových prvků před rolloutem; vlastník ji zatím neschválil. Podrobný návrh nápravy PILOT_GATE_A_REMEDIATION_PLAN.md. Celý dodaný externí report ponechán v konverzaci, nezveřejňován v repozitáři.

## D25 – doplnění nezávislé revize, 6. 12. 2026

| Oblast | Nezávislý D25 | Samostatná autorská evidence a zbývající podmínka |
|---|---|---|
| Identita, modularita, zámek, CSP a preflight | PASS v doloženém rozsahu, zámek v Chromiu. | 592 spuštěných kontrol mimo prohlížeč a CI D25 evidence. |
| Kampaň, save a finále | PASS 8/8 ve čtyřech kombinacích EN/DE/ES/FR, SOLO i PAIR. Po Islandu kombinace UI, validních engine akcí a mostu. | CI 47617809050 a 47616726037. Žákovský průchod na čas NOT RUN. |
| Zvuk | T24–T25 PASS v Chromiu. T26 FAIL S1. Ruční poslech NOT RUN. | D25 zvuková sada ve Firefoxu 47617260000. N1 a N2 evidovány. |
| Prohlížeče | Chromium PASS. WebKit/Firefox BLOCKED u oponenta. | Autorské CI WebKit/Firefox PASS v doloženém rozsahu. Přijetí vlastníkem nebo vlastní reprodukce oponenta zůstává otevřené. |
| Výkon | Přenos a první ovládání PASS. Aktivní p95 NOT RUN, 30 startů v nezávislém prostředí BLOCKED. | Laboratoř D25 CI 47616726037. Fyzická zařízení, školní síť a cache NOT RUN. |
| Původ médií | T29 FAIL V1. | Viz ASSET_REGISTRY, položka V1 otevřená. |
| GATE A a GATE B | Formální GATE A nedoložena. GATE B NO-GO. | Záznam vývojových přejímek viz DECISION_LOG. Vydání vyžaduje výslovné schválení přesného kandidáta a cílového přístupu. |

## D30 – stav pro závěrečnou přejímku

| Oblast | Stav | Doklad nebo zbývající ověření |
|---|---|---|
| Identita, modularita, Context Guard a výstup Pages | PASS technicky | [Zkušební sestavení](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47856721325) z přesného D30. 130 herních souborů odpovídá SHA-256 a allowlistu. Ověřeno také 36 karet a 96 PDF. |
| Atlas, zvuk, kampaň, save a slovníček | PASS v rozsahu autorského CI | [Stav projektu](PROJECT_STATE.md) dokládá všech osm odměn, jednorázové finále, obnovení postupu a přehrání rolniček i náhradního podkresu v Chromiu, WebKitu a Firefoxu s aktivním zvukovým výstupem. |
| Mobilní ovládání a zvuk | NOT RUN fyzicky | [Protokol](AUDIT_FINDINGS.md) pro iOS/iPadOS Safari a Android Chrome. |
| Výukový čas do 45 min | NOT RUN | [Protokol časované zkoušky](D30_REVIEW_HANDOFF.md). |
| Původ grafiky a případných převzatých vstupů filmů | Otevřeno | [Registr médií](ASSET_REGISTRY.md) a [mapa grafiky](V1_IMAGE_SOURCE_MAP.md). |
| Nezávislá revize D30 a schválení vydání | Revize doručena, vydání NO-GO | [Výsledek revize](AUDIT_FINDINGS.md) potvrzuje R1–R5 v Chromiu. WebKit a Firefox mají samostatnou autorskou evidenci. V1, fyzická zařízení, čas a rozhodnutí o vydání zůstávají otevřené. |

### D30 – Gate A / A7 při aktivním ovládání Islandu

Přesný herní commit `e826e2e69bed597f2a22f4971047d115f185882d`. Místní Linux, Chromium 158.0.8127.0 headless, Playwright 1.62.1, místní HTTPS. Tři 15s vzorky na profil. Měření `requestAnimationFrame` v popředí při opakovaném zoomu a posunu klávesnicí, 80–93 vstupů na vzorek. Limit p95 intervalu je 33,3 ms. Kontrola ověřila také změnu kamery a otevření stopy na okně po každém vzorku. [Naměřené intervaly v desetinách ms](D30_GATE_A_FRAME_EVIDENCE.json).

| Profil | p95 v jednotlivých vzorcích | Výsledek |
|---|---|---|
| 1440 × 900, plné efekty, bez zpomalení | 16,7 / 16,8 / 16,8 ms | PASS 3/3 |
| 390 × 844, plné efekty, bez zpomalení | 16,7 / 16,7 / 16,7 ms | PASS 3/3 |
| 390 × 844, plné efekty, CPU 4× pomalejší | 50,0 / 33,4 / 49,9 ms | FAIL 0/3 |
| 390 × 844, režim Výkon, CPU 4× pomalejší | 16,8 / 16,7 / 16,8 ms | PASS 3/3 |
| 390 × 844, výchozí Auto, CPU 4× pomalejší | 50,0 / 49,9 / 50,0 ms | FAIL 0/3 |

Auto přešlo do statického vykreslování v jednom ze tří vzorků. Interakce fungovala v každém profilu. Ovládání v laboratorním testu používalo klávesnici i v mobilním rozměru. Na fyzickém iOS/iPadOS je třeba ověřit plynulost při dotyku a přechod režimu Auto. A7 zůstává částečně doložený. Kód hry i výchozí nastavení mají identitu D30.

### D30 – zkušební úprava Auto pro Island, 8. 12. 2026

[Reprodukovatelná zkušební úprava](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/blob/92239254d7ba0f4e9205977cb316f86272ee3f2c/.github/workflows/aurora-island-auto-trial.yml) vychází z herního D30. Auto na Islandu vyhodnocuje 24 intervalů. Na statické vykreslování přejde při alespoň dvou intervalech nad 34 ms nebo při průměru přes 27 ms. Při ruční volbě plných efektů se výsledek měření Auto nepoužije.

Místní Chromium 158.0.8127.0 headless, Playwright 1.62.1, 390 × 844. Stejná 15s metodika aktivního ovládání klávesnicí jako u D30. Všechny pokusy změnily kameru a po měření šlo otevřít stopu na okně.

| Profil Auto | D30 p95 | Zkušební úprava p95 | Výsledek úpravy |
|---|---|---|---|
| CPU bez zpomalení | Tento profil Auto dříve neměřený | 16,8 / 16,7 / 16,7 ms | 3/3 pod limitem 33,3 ms, plné efekty po celou dobu |
| CPU 4× pomalejší | 50,0 / 49,9 / 50,0 ms | 16,8 / 16,7 / 33,2 ms | 3/3 pod limitem, přechod do statického vykreslování za 0,32 / 0,33 / 3,50 s od začátku měření |

PASS 7/7 jednotkových testů správce animace a osm prohlížečových scénářů Islandu v Chromiu. Zkušební herní HTML má SHA-256 `ce9d23f41907e857d3a26980026be7ed0237260f81186b2e723779f7b6c56f8b`. Intro odpovídá D30 bajtově. Zkouška zůstává oddělená od prověřeného D30 a od integračního kandidáta. Před začleněním zbývá posoudit chování na fyzickém iOS/iPadOS, ověřit dotyk v Safari a znovu prověřit případný nový kandidát. Gate A otevřená.
