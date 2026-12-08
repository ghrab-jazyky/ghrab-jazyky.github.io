# Nálezy CQ-CINE-00

| ID | Stav a důkaz | Dopad a návrh |
|---|---|---|
| CQ-A01 | Opraveno a retestováno. PR #214, nezávisle načtené produkční kontrolní součty, nový místní Chromium běh na identických souborech a dřívější CI na PR head v Chromiu a WebKitu. | Obě volby, nastavení hry, uložení, přeskočení i replay fungují ve zkoušených scénářích. Opravu neduplikovat. |
| CQ-A02 | Otevřeno pro Auroru. Technické CI a historické audity dílčích verzí nepokrývají budoucí kandidát. | Povinný nezávislý oponent a důkazy Gate A/B. |
| CQ-A03 | Potvrzeno. Publikované herní HTML 14 094 952 B, celý adresář publikovaných CQ souborů 33 576 123 B, skutečný komprimovaný přenos hlavního HTML 9 945 131 B. 106 neprázdných datových URI obrázků obsahuje 11 817 656 znaků Base64. | Rozdělit data scény a načítat média na vyžádání, při zachování fallbacku a CSP. |
| CQ-A04 | Potvrzeno. Hlavní runtime má sinusový Web Audio oscilátor pro chime a smyčku hudebních tónů. | Nahradit podle inventáře po poslechovém schválení. Zachovat stávající filmový zvuk a znělku jako platné referenční vzorky. |
| CQ-A05 | Potvrzena různorodost integrace. Island má vlastní vykreslování a životní cyklus, běžné mise se připojují přes rozhraní hostitele a pozdější mise přidávají vestavěné prostředky a vlastní adaptéry. | Vymezit prezentační rozhraní na pilotu. Rozsah bezpečného sjednocení doložit před rozšířením, bez plošného přepisu. |
| CQ-A06 | Potvrzeno. Samostatný přehrávač má anglické popisky a stavové texty bez vlastní jazykové varianty, kampaň má čtyři jazyky. | Lokalizovat rozhraní a ověřit delší popisky. |
| CQ-A07 | Potvrzeno. Produkční CQ HTML hlásí 0.11.0, dokumentace kampaně 0.12.0, film má vlastní verzi v1.2. | Popsat rozdíl mezi verzí kampaně, save schématem a verzí média. Verzi kampaně sjednotit až ve schválené etapě. |
| CQ-A08 | Otevřené rozhodnutí. `hub.js` deaktivuje sdílení pro Christmas Quest a dokumentace výslovně uvádí zákaz sdílení/QR i ve vývojářském režimu. | Plán školní výuky má závislost na samostatně autorizovaném režimu přístupu. Zachovat blokaci do rozhodnutí vlastníka. |

## CQ-A03 – retest D07
Odlehčení HTML potvrzeno: 14 098 383 -> 2 286 884 B, intro 513 746 -> 27 663 B. Autoritativní editovatelné zdroje bez velkých opaque Base64, generované srcdoc záměrně zachovány. Cíl 2 MB přenosu, cache, cold/warm, 30 klientů, CSP a fallback ověřit v MOD-05; nelze odvodit z velikosti HTML.

## Retest D05.1
CQ-A03: přesné modulární HTML 2 294 625 B (+7 741 B vůči D07); ne tvrzení o síťovém přenosu. CG PASS 13/13, 0 nových inline payloadů. CQ-A04: pět nových aktivních zvuků schváleno vlastníkem; A3 DEFERRED. Legacy syntetická hudba/chime v nemapovaných situacích zůstávají, jejich případná výměna vyžaduje samostatný návrh a přejímku. Úplná CQ-CINE-01 a fyzické zařízení nejsou certifikovány. CQ-A02, CQ-A05–08 a měření dle S1/Gate A/B zůstávají podle rozsahu otevřené. CI a přesné SHA viz PROJECT_STATE.

## D25 – nezávislá revize CQ-CINE-08, 6. 12. 2026

| Nález | Závažnost a stav | Doklad a další ověření |
|---|---|---|
| D25-V1 | Vysoká, otevřený | Zdroj znělky byl identifikován, dodané exporty Kling byly přiřazeny k intru a přechodu Filipíny–Kolumbie a dodaný MP4 finále odpovídá D25 bajtově. Vlastník potvrdil, že zadal vytvoření všech tří uměle vytvořených videí a výsledné verze schválil. Otevřené zůstávají doklady k užití filmů a vstupů, ověření způsobu distribuce znělky a úplný inventář vložené grafiky. Viz ASSET_REGISTRY. |
| D25-S1 | Střední, potvrzený | Soubor I01 B odpovídá schválenému SHA-256 `a1a5fe38bf809a0daf2d05d90d01b203162c27a34adeaf67f5f642c151f324cd`. Autorský retest EBU R128: −8,8 LUFS, −0,2 dBFS true peak. Lokální simulace `volume=-15dB` → −23,8 LUFS, −15,2 dBFS. Vydávaný soubor nezměněn. Výslednou nahrávku zkontrolovat proti S01/S04 a poslechnout v herním mixu na fyzickém zařízení. |
| D25-S2 | Střední, částečně doložený | Doplněny historie vývojových přejímek, aktuální checkpoint a checklist. Samostatné schválení GATE A a ruční poslech zůstávají nedoložené. |
| D25-N1 | Nízká, otevřený | Slyšitelnost náběhu, doznění a korekce gainu na iOS/iPadOS ověřit fyzicky. |
| D25-N2 | Nízká, otevřený | Restart A1 na přechodu scéna–atlas, oponent nepozoroval překryv. |
| D25-N3 | Nízká, otevřený | Viditelný fokus plátna JP při vstupu klávesnicí, zatím výpočet stylu oponenta. Cílené vizuální ověření a případná oprava v novém kandidátovi. |
| D25-N4 | Nízká, opravený dokumentací | Historický stav I01 v přehledovém řádku ASSET_REGISTRY aktualizován k D25. Zdroj, nahrávka a přehrávání beze změny. |

Verdikt oponenta zůstává NO-GO pro vydání. Úplný audit je podklad vlastníka.


## D26 – evidence před přejímkou

- D25-V1: technický soupis obrazových prostředků a cesta distribuce znělky jsou doložené v [ASSET_REGISTRY.md](ASSET_REGISTRY.md). Doklady k užití filmů a grafiky a stav distribuce znělky zůstávají otevřené.
- D25-S1: opakované měření na připnutých souborech dává S01 −22,9 LUFS a S04 −21,2 LUFS. Zvonek I01 B je o 14,1 a 12,4 dB hlasitější podle integrovaného R128. Korekce −15 dB by dala −23,8 LUFS a špičku −15,2 dBTP. Jde o výpočet nad schválenou nahrávkou. Před změnou zvuku platí přejímka vlastníkem podle D13, poté poslech nové verze v herním mixu.
- D25-N1 a fyzické kontroly: na iPhonu nebo iPadu v Safari a na Androidu v Chromu ověřit spuštění a přeskočení intra, dotykový zoom a posun na Islandu, pauzu, otočení a návrat z pozadí. Při poslechu zkontrolovat běžný zvonek, první tajemství, návrat do atlasu a ztlumení. Po opětovném otevření ověřit stejný postup a uložené slovo ve slovníčku. Zapsat sestavení, model, verzi OS a výsledek jednotlivých kroků. Výsledek stále NOT RUN.
- Skutečný průchod do 45 minut má vlastní položku. Do autorizace výukového ověření lze evidovat čas vlastníka nebo kolegy jako zkoušku nanečisto.


### Výsledek cílených retestů D26

| Nález | Výsledek a důkaz |
|---|---|
| D25-N3 | Opravený a autorsky přetestovaný. D25 vykazoval fokus plátna bez rámečku. D26 vykresluje vnitřní neprůhledný rámeček 3 px. Chromium a WebKit [běh 47665901585](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47665901585), Firefox [cílený retest 47666218024](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47666218024). Test klávesnicí proběhl v rozbaleném dokumentu skutečného sestavení JP. Ve Firefoxu opraven postup: použít Tab z předcházejícího prvku v horní liště, po ověření fokusu při spuštění hry. Kontrola nového kandidáta nezávislým oponentem zůstává otevřená. |
| D25-N2 | Potvrzené chování D25. Při návratu z Islandu na atlas se běžná smyčka A1 znovu spustila od času 0. Chromium zaznamenalo na obou stranách přechodu vždy jednu hrající instanci A1. Poslech přechodu na fyzickém zařízení a rozhodnutí o případné změně zůstávají otevřené. |

### D27 – uzavření poslechu zvonku

D25-S1 uzavřen po technickém retestu a poslechové přejímce vlastníka 7. 12. 2026. Poslech se vztahuje ke konkrétnímu zvonku v soukromém herním náhledu D27, `a249e65263c10eb8f976f448d468d78b37be8d2f`. Útlum ve zdrojovém signálu je 15 dB. Vydávaná nahrávka má −24,1 LUFS a −15,4 dBTP. Z potvrzení nelze určit zařízení ani odvodit výsledky celé fyzické matice. D25-N1 a N2 v rozsahu poslechu na fyzickém iOS/iPadOS zůstávají otevřené.

### D30 – ověření filmových exportů a příprava fyzické přejímky

- D25-V1, vysoká závažnost, otevřený. [Evidence médií](ASSET_REGISTRY.md) dokládá shodu obrazu a části nebo celé zvukové stopy s dodanými exporty podle jednotlivých filmů. [Mapa grafiky](V1_IMAGE_SOURCE_MAP.md) pokrývá všech 107 distribuovaných obrazových souborů. Původ vstupů a grafiky zůstává k doložení. Publikační preflight D30 ověřil odstranění samostatného MP3 rolniček.
- Všechny fyzické kroky zatím NOT RUN. Použít [soukromý náhled D30](https://christmas-quest-d30-rolnicky.gymn-zium-os-2330.chatgpt.site/) na iPhonu nebo iPadu v Safari a na Androidu v Chromu. Zaznamenat model, OS a výsledek po jednotlivých krocích.
- V čistém průchodu spustit intro se zvukem. Na atlasu očekávat rozsvícenou trasu, jedny rolničky a poté zimní podkres. Při dalším startu po resetu otevřít Island ještě během rolniček a po návratu ověřit, že se znělka neopakuje. V samostatném tichém startu ověřit přeskočení intra a přechod bez zvuku. Reset používat jen v náhledu s testovacím postupem.
- Na Islandu ověřit dotykový zoom a posun, nález, zvonek, první tajemství, pauzu, otočení a návrat z jiné aplikace. Zapsat, zda po opětovném otevření přetrval rozehraný checkpoint a zkušební slovo ve slovníčku. Především ověřit slyšitelnost a návaznost zvuků řešenou v D25-N1 a D25-N2.

## D30 – nezávislá revize doručena 7. 12. 2026

Claude testoval čistý checkout `e826e2e69bed597f2a22f4971047d115f185882d` v Chromiu, s Node 22.23.5. Vlastní reprodukce R1–R5 prošly. Kompletní kampaně EN B1 Single a ES C2 Pair použily kombinaci UI a kroků herního enginu. Island a Mexiko oponent ověřil i běžným ovládáním. Autorské výsledky WebKit a Firefox měl k dispozici jako odkazy, vlastní běh obou enginů v jeho prostředí byl blokovaný. Původní zpráva byla předaná vlastníkovi v konverzaci.

| Nález | Stav po revizi |
|---|---|
| D25-V1 | Vysoká závažnost, otevřený. Technická inventarizace a identita exportů doloženy. Původ 107 obrázků a případné převzaté vstupy filmů zbývá doložit. Výslovné přijetí rizika samo nedoplňuje chybějící doklad o oprávnění k použití. |
| D25-S1 a D25-N3 | Nezávisle potvrzena oprava hlasitosti islandského zvonku a viditelného klávesnicového fokusu v Japonsku. |
| D25-S2 | Dílčí rozhodnutí jsou zaznamenaná. Formální rozhodnutí Gate A zůstává otevřené. |
| D25-N1 a D25-N2 | Nízká závažnost. N1, náběh a doznění na fyzickém iOS/iPadOS, ověřit v rámci přejímky. N2, restart podkresu při návratu na atlas, potvrzen oponentem. Případná změna zvuku je odložená. |
| D25-N4 | Aktualizován aktuální stav I01 a zaznamenáno schválení poslechu vlastníkem v D27. |
| D30-N5 | Doplněny obě varianty animace do [evidence médií](AURORA_MEDIA_MANIFEST.json), včetně velikostí a pinů D30. Historická sada Context Guardu má původní rozsah. |

Verdikt oponenta pro vydání je NO-GO. K vydání zbývají doklady V1, fyzické Safari na iPhonu nebo iPadu a Chrome na Androidu, skutečný čas průchodu, vyhodnocení důkazů WebKit/Firefox a výslovné rozhodnutí ke schválenému sestavení a režimu přístupu. Zpráva neobsahuje novou potvrzenou funkční chybu D30.

## AURORA-AUTO-A1 – režim Auto na Islandu, 8. 12. 2026

Nezávislý oponent Claude v `52152c8` potvrdil problém vysoké závažnosti pro vydání. Úvodní intervaly při rozběhu vykreslování způsobovaly předčasný přechod do úsporného režimu i při plynulém běhu. Autorský retest zachoval plné efekty ve 3/10 vstupů a nález reprodukoval v 7/10.

Opravný kandidát [`ff9b5391114cb8d967ec7cb923ab59e13607270a`](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/commit/ff9b5391114cb8d967ec7cb923ab59e13607270a) vynechává první sekundu měření po vstupu nebo obnovení vykreslování. V místním Chromiu ponechal plné efekty 10/10 při běžné rychlosti (390 × 844 a 1280 × 800). Při 4× pomalejším CPU v mobilním rozměru prošly tři 15s pokusy s aktivním zoomem a posunem, p95 16,8 ms. Při zátěži již od načítání krátký desktopový test s aktivním ovládáním přepnul v opakovaném běhu za 1,63–1,86 s ve 3/3 případech. V mobilním rozměru přepnul v 1/3 do 2 s a ve 2/3 ponechal plné efekty s p95 33,4 ms po počáteční sekundě. Limit je 33,3 ms. Povinný limit nebyl dosažen ve všech laboratorních variantách této kontroly.

[CI](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/48023522098) 580/580 statických testů, osm scénářů Islandu v Chromiu a preflight PASS. Výsledek nezávislého retestu opravného kandidáta je otevřený. Známý nález se vztahuje k původnímu `52152c8`.
