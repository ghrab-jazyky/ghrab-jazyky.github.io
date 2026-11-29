# Nezávislý release audit Christmas Quest 0.9.0 — JP5b
Datum auditu: 2026-11-29 (není datem vydání).

## Rozhodnutí
- **Funkční implementace JP5b: PASS v doloženém rozsahu.**
- **Omezená vývojářská verze: podmíněně vhodná po uzavření release blockerů.**
- **Merge do main / publikace: NO-GO.** A01–A03 níže musí být uzavřeny; vlastník musí schválit přesný release SHA. Žádné otevření studentům.
- Audit provedl ChatGPT v oddělené auditorské roli, nikoli externí nezávislý dodavatel. Codex ani Claude nebyli zapojeni. Runtime ani produkce nebyly auditorem změněny.

## 1. Přesná identita
Auditovaný vývojový commit: 2d3f3f863f6d98c433bc87a54b0a0ae420a7c375
Main při auditu: 32857aa4b7a232788ad611d3c6064c60a6fde90b
Větev cq/japan-v0.9.0-jp5b; ahead 15, behind 0.
HTML: language-skills-hub/konverzace/christmas-quest/index.html
Git blob: 99c8ae3abe860a2a75e1146f73d12d3459a0d97e
SHA-256: 7f29f1048e3c6a53c8bc621ff98559cf32bb52948c5d13643afc69606c269d96
Child SHA-256: 0ce40f4d57a71730f45d391f95b478d0126cca3ac1e6e43625146875d4dd096b
Archive SHA-256: 80e13ea8f58c3a3dc61745fd488cbf9444247e8767c5eb2da731a446f4d8b7b8
Baseline v0.8.1 SHA-256: efb43df3583bf3a920c5d3ec27b36ee7d7e9840f0a1fb4a0d864ecbe3e5283d0
Version.json: proti main přesně jediná změna, contentHashes.cl-christmas-quest. Ostatní klíče, piny 35 karet, Asteroids, publikace a katalog nezměněny. Doložená integrační brána běžela na stejných runtime bytes, následné změny jsou CI/QA/dokumentace/fixture a převzatý Plural CI.

## 2. Evidence, ne přepočítání stejných testů
| Důkaz | Výsledek a hranice platnosti |
|---|---|
| Recovery archive JP5a_QA_RESULTS.json | Historických 48/48 konfigurací, 1056 dílčích kontrol. Řízené fixtures, ne nepřerušené hraní ani fyzické zařízení. Schválený standalone vstup 1155be298079e37d8d64b4cc20a401cd0b50c1e7878c36fff77f8ccb33f9053a. |
| QA/JP5b_RULES_QA.json + QA/JP5b_STATIC_QA.json | Historických 2595 asercí, 48 kombinací, kontrola syntaxe a hash CSP. |
| [46156353345](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46156353345) | Cílený kontrolovaný Chromium parent-child harness PASS. |
| [46232758518](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46232758518) | 9 cílených statických testů PASS; 36/36 karet, 96/96 PDF, 342 allowlisted souborů (tehdejší strom), 4/4 lock a katalogové browser testy Chromium/WebKit. Důkazy 15298453584 a 15298044973. |
| [46234330101](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46234330101) | Reálný HTTP startup přesného kandidáta PASS. Není gameplay. |
| [46236001808](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46236001808), job 141262062000 | Celá přirozeně generovaná JP mise EN/B2 PAIR, 3/3 kola, 36 správných zásahů, bomba i chybný předmět, role, pauza, reload, artefakt, pas, migrace, explicitní rollback. Celá úloha byla FAIL kvůli neobslouženému potvrzení replay; dva sandbox serviceWorker errors byly spojeny s testovacím nastavením serviceWorkers:block, ne přepsány jako zelená úloha. |
| [46236556639](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46236556639), jobs 141263763211 a 141263763352 | Chromium replay/cancel/reset mise PASS před chybou testovací navigace. WebKit FR/A2 SOLO 3/3 přirozená kola, 36 správných zásahů, 6905 bodů; po persistenci posledního kola chyba lokální proměnné testu. Všech 18 CSP hlášení výhradně v capture fázi, všech 8 parent style elements + child style aplikovány a pokryty CSP hashi. Nelze označit celé původní úlohy za PASS. |
| [46236751433](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46236751433), jobs 141264367485 a 141264367245 | Obě úlohy success, 5/5 Chromium a 9/9 WebKit, 0 JS chyb, 0 CSP porušení, 0 externích požadavků. Chromium z reálného uloženého checkpointu PAIR; WebKit lifecycle z rekonstruovaného fixture s reálnými SOLO round records, nikoli z přesných původních raw storage bytes. Artefakt Chromium 15299684675 SHA-256 20a24d599f3e2b8834de575ebc13be907d746598074faf1b7e84d48c76b9ec40; WebKit 15300477209 SHA-256 7a8b7eb67744d6b6a96193895684b3b6f4dfe486df7718e3eadfa852864eb440. |
Závěr: auditované zdrojové bajty jsou shodné. Funkční důkazy se doplňují; nejedná se o jeden souvislý zelený E2E běh všech 48 konfigurací. Předchozí destinace byly reprezentovány platnými testovacími fixture, nikoli znovu celé hrány. Ověřené výsledky logů a metadat artefaktů; bez nového fyzického zařízení a bez vizuálního pixelového přezkumu stažených screenshotů.

## 3. Architektura a zabezpečení
- Přezkoumány jp_rules.js, jp_bridge_parent.js, jp_bridge_child.js, build_jp5b.py v exact recovery archive, navazující hash/build evidence a skutečné browser logy.
- Child srcdoc iframe sandbox allow-scripts bez allow-same-origin; parent ověřuje source, origin null, aktivní scénu a session. Child přijímá zprávy pouze od parent a se session. Wildcard postMessage je použit pro opaque-origin child, nikoli jako autorizace libovolného příjemce.
- Parent vlastní stav, validuje pořadí kola, počty 5+5, 6+6, 7+7, omezení statistik a jazyk/režim. Reward je přidělen na dokončení třetího kola; staré/stale záznamy odmítány/sanitizovány. Replay zachovává odměnu, reset ji odstraní. Aplikační CSP bez unsafe-inline/unsafe-eval a connect-src none. Žádný nový backend/API.
- Lock je lokální UI blokace pro stejný profil/origin, nikoli autentizace; zdrojový kód dostupný v repozitáři. Sdílení/QR jsou vypnuty. Nevhodné jako test proti podvádění.
- Rollback je funkční jen s explicitní zálohou v2. Starý engine JP nezná; jeho spuštění může přepsat JP část stavu. Záloha musí předcházet prvnímu otevření 0.8.1; uchovat klíče v1, v2 a existující zálohy. Po návratu na 0.9.0 obnovit přesnou kopii, ověřit JP round records a staré artefakty. Pro jediný autorizovaný vývojářský profil akceptovatelné jako provozní podmínka, nikoli automatická bezztrátová migrace. Před student pilotem řešit podporovaný export/import nebo verzovanou zálohu.
- Zero external requests po načtení není garance offline startu, PWA cache ani produkční dostupnosti.

## 4. Didaktika a obsah
Staticky zkontrolován kompletní bank 4 jazyků × 6 úrovní × 3 kola = 72 obsahových bloků, 144 indicií, 72 kulturních textů a 72 mluvních zadání. Všechny bloky strukturálně úplné; 133 UI klíčů, nulový chybějící klíč oproti EN. Pročteny A1–C2 v EN/ES/DE/FR, bez zjevného zásadního významového nesouladu. Nejde o externí rodilou jazykovou certifikaci.
- A1 přímý pokyn, A2 opis předmětu, B1/B2 přesnější definice a vysvětlení, C1/C2 nuance, argumentace a kvalifikace kulturních tvrzení. Kulturní fakta jsou ve třech pásmech a lexikální jádro je šest položek. To je přiměřená diferenciace aktivity, nikoli měření dosažené úrovně CEFR.
- SOLO procvičuje porozumění a lexikální rozpoznání. PAIR vyžaduje metodicky navigátora a hráče, sdílené skóre a střídání rolí; při třech kolech vychází dvě kola pro jednu roli a jedno pro druhou. Mluvení je volitelné a není vyhodnocováno. Žáci mohou pracovat i vizuálně bez ústní komunikace. Nepoužívat skóre jako známku z jazyka. Před třídním pilotem přidat metodický návod pro ústní výstup a vyrovnání rolí.
- Faktografická kontrola: běžný jahodovo-smetanový dort, obliba smaženého kuřete ovlivněná reklamou, zimní illuminations, společenský/romantický charakter Vánoc a rodinný Nový rok jsou podloženy JNTO; mikan jako sezónní plod nikoli výhradně vánoční je v souladu s MAFF (sklizeň i na podzim a v prosinci). Vyšší úrovně výslovně nezevšeobecňují všechny domácnosti. Doplnit bibliografii učitele/pasu; nynější label sources odkazuje jen na vlastní modul.
Zdroje ověřené pro audit (ne runtime síťové requesty):
- https://www.japan.travel/en/blog/finding-new-traditions-with-christmas-and-new-year-s-eve-in-japan/
- https://www.japan.travel/en/uk/inspiration/christmas-in-japan-5-fun-facts/
- https://www.japan.travel/en/au/media-releases/a-guide-to-the-best-winter-experiences-in-japan/
- https://www.maff.go.jp/e/policies/market/k_ryouri/search_menu/5310/index.html

## 5. Findings — release gates
| ID | Závažnost | Stav | Důkaz, dopad a akceptace |
|---|---|---|---|
| A01 | P1 / release blocker | OPEN | R35 .github/workflows/lsh-r35-school-branding-and-cloze.yml spouští na PR do main při language-skills-hub/** statickou sadu přes find ... -name '*.test.cjs' ! -name '*browser.test.cjs'. Nový christmas-quest-jp5b-full-app.test.cjs přímo require('playwright') a spouští Chromium; statický job Playwright neinstaluje. Konflikt je doložen porovnáním zdroje, nikoli skutečně spuštěným R35 PR fail. Přejmenovat startup-inspekci např. na .inspect.cjs a upravit její dedikovaný workflow; zachovat původní static discovery a ověřit syntaxe/inventory. |
| A02 | P1 / release blocker | OPEN | Release contract vyžaduje učitelský changelog s vlastníkem potvrzeným datem. Main i kandidát mají announcement sequence 10/revision 6. Připravit sequence 11/revision 7 až po potvrzení data; zachovat původních 10 položek beze změny. Stage-F static i browser mají přesné pinované pořadí/obsah a musí se přizpůsobit přírůstku bez znehodnocení historických testů. Zatím žádný datovaný veřejný záznam. |
| A03 | P1 / release gate | OPEN | Na kandidáta není otevřený PR do main; celá relevantní PR sada a nový publish-preview manifest finálního release stromu dosud nedoloženy. Po A01/A02 izolovaný release PR, relevantní gate results a approval přesného SHA; pouze owner-approved ruční publish z main. |
| A04 | P2 / data continuity | CONDITIONAL | Před rollbackem ruční záloha v2 nutná; doložena obnovitelnost s backupem, ne bez něj. Pro locked developer preview zapsat a přijmout jako omezení. Pro studentské vydání přezkoumat export/import či automatické zálohy. |
| A05 | P2 / device qualification | OPEN | Headless Chromium/WebKit desktop a historické kontrolované layout fixtures. Žádný fyzický iPad/Safari, úplný touch/fullscreen/pointer cancel test přes integrovaný iframe ani reálný pomalý mobilní výkon. Manuální iPad check před otevřením studentům; pro omezený developer preview výslovně přijmout omezení. |
| A06 | P2 / packaging hygiene | OPEN | Recovery archive (obsahuje odemčenou referenční JP hru) a write-enabled recovery workflow patří na vývojovou větev. Publikační allowlist je vylučuje, ale publikace do veřejného git repozitáře je odlišná od Pages. Na release PR preferovat čistý diff, nepromovat historický ZIP a jednorázovou obnovovací workflow. Žádná tvrzení o utajení zdroje nebo zámku jako autentizaci. |
| A07 | P3 / pedagogical quality | OPEN | Odkazy na nezávislé kulturní zdroje, výslovný ústní výstup pro PAIR a vyrovnání rolí. Vhodné před studentským pilotem; rozšíření nevyžadovat pro owner-only preview. |
| A08 | P3 / performance | OPEN | HTML má 13 567 877 B proti 12 155 430 B v0.8.1 (+1 412 447 B, cca 11,6 %). Nejde o naměřenou přenosovou velikost, dobu načtení ani paměť. Bez měření necertifikovat výkon na fyzickém iPadu; zachovat nynější identický build, optimalizaci pouze při prokázaném problému. |

## 6. Připravený návrh changelogu (nepublikovat před potvrzením data)
Title: Christmas Quest: Japonsko
Area: conversation; category: content
Title of change: Japonsko ve vývojářské verzi Christmas Questu
Description: Do připravované hry Christmas Quest přibyla šestá destinace – Japonsko. Hra má tři kola zaměřená na vánoční jídlo a zimní tradice, samostatnou hru i spolupráci ve dvojicích. Postup se ukládá po dokončeném kole. Karta zatím zůstává uzamčena pro běžné použití a nelze ji sdílet se studenty.
Teacher benefit: Po budoucím zpřístupnění nabídne hra propojení slovní zásoby, porozumění pokynům, spolupráce a kulturních reálií.
Navržené pořadí 11; datum neurčeno. Nikde neměnit veřejnou historii ani owner approval.

## 7. Doporučený krátký release postup
1. Opravit A01 pouze ve způsobu zařazení testu; nezasahovat do runtime.
2. Udržet obnovovací podklady v dev historii, připravit čistý release diff a A02 v souladu s potvrzeným datem.
3. Ověřit relevantní PR gate; vyhnout se novému ručnímu opakování nezměněné přirozené hry. Pokud změna runtime nebo content pinů, obnovit dotčené důkazy.
4. Uzavřít A01–A03, akceptovat A04/A05 pro vývojářskou verzi, předložit exact SHA a rozhodnutí vlastníkovi. Merge a publish jsou samostatné kroky. Bez explicitního souhlasu žádné nasazení.
