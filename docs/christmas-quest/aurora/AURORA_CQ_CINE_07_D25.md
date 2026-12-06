# Christmas Quest · CQ-CINE-07 · D25

**Stav k 6. 12. 2026.** Automatizované ověření připravené pro nezávislou revizi. GATE B zůstává otevřená. Produkční nasazení neproběhlo.

| Položka | Hodnota |
|---|---|
| Výchozí D24 | `c5629496b0b62b80445cb901f6e43c3968e46cd7` |
| Vývojový D25 | `d1a3c7a07e99b7fb59d1e0a4330da08bc1415354` |
| Git tree D25 | `1ac1a4df135d9ca9792008443ad5ddd0792abcae` |
| Herní HTML SHA-256 | `4a0a77b183e744f7816f71ce6817a44cfdbd9d57b7a6b7d7aa2fec37586526c1` |
| Přehrávač SHA-256 | `b8dcc4072e0451dd44cb73ab701c8da7092b2086f87b44d9b71c9d659f604a28` |
| Main | `cd6f34c6289bd816902d7606d265ab8ee3d6e74b` |

## Změny

- **CQ-A06.** Přehrávač respektuje jazyk kampaně. EN, ES, DE a FR pokrývají volbu zvuku, přehrát, pauzu, pokračování, přeskočení, opakování a přístupné popisky. Film a zvukové nahrávky mají původní bajty.
- **CQ-A07.** Metadata hlavní hry uvádějí 0.12.0 stejně jako rozhraní. Verze filmu v1.2 a klíč uložení v3 zůstávají samostatné identity.
- **CQ-A05.** Dosavadní rozhraní modulů je zachováno. Plošné sjednocení vykreslování odloženo kvůli rozsahu diffu a riziku pro již ověřené mise.

## Ověření

| Oblast | Výsledek | Důkaz |
|---|---|---|
| D25 sestavení a publikační preflight | PASS, 592 kontrol mimo prohlížeč, přesné výstupy a CSP, zmrazená média | [D25 CI](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47616726037) |
| Kampaň, odměny a finále | PASS, D24 Chromium a WebKit, D25 Firefox. Island přes UI, další úlohy kombinací UI a platných akcí herní logiky. Po obnově 8 unikátních artefaktů a jeden automatický film. | [D24 kampaň](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47616076000) · [D25 Firefox](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47616726037/artifacts/15973014323) |
| Ukládání v3 | PASS, 12 simulovaných čistých průchodů D25. Pět šířek atlasu 320, 390, 768, 1024 a 1440 px, obnovení rozehrané stopy po otočení, start klávesnicí. | D24 kampaň a D25 Firefox |
| Intro, nouzové scénáře a zvuk | PASS v ověřených scénářích Chromium, WebKit a Firefox. Přeskočení klávesnicí a přeložené volby při 320 px, výpadek přehrávače, ztlumení, omezený pohyb a ztráta povolení k přístupu. | [D25 CI](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47616726037) · [Firefox se zvukovým výstupem](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47617260000) |

Původní běh Firefoxu přerušil znělku s chybou `OnMediaSinkAudioError`. Na stejném D24 prošel po připojení virtuálního zvukového výstupu, s výchozí politikou prohlížeče. Plná zvuková sada D25 poté prošla. WebKit v jednom běhu zachytil o jednu událost `playing` více než očekává test zvonku. Opakování stejného sestavení prošlo. Odchylka evidována pro další revizi.

## Laboratorní výkon

Chromium na Linuxu, úzký emulovaný displej 390 × 844, 10/2 Mb/s, odezva 80 ms, CPU ×4. Přenos v desetinných MB. Třída simulovaná 30 současně přistupujícími kontexty při sdíleném limitu 100 Mb/s. [D25 měření](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47616726037/artifacts/15974100698) · [D17 srovnávací běh](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47548669073)

| Metrika | Limit | D17 | D25 |
|---|---:|---:|---:|
| Přenos před volbou intra, maximum | 2 MB | 1,307 MB | 1,312 MB |
| První ovládací prvek, medián | 3,5 s | 1,235 s | 1,244 s |
| Přenos s přehráním intra, maximum | 8 MB | 6,760 MB | 6,770 MB |
| 30 současných startů, p95 | 10 s | 3,574 s | 3,673 s |
| Island, p95 mezi snímky v mobilní emulaci | 33,3 ms | 16,8 ms | 16,8 ms |

D25 hlavní HTML má 2 345 287 B. Audit CQ-CINE-00 evidoval 14 094 952 B. Přímé srovnání velikosti souboru ukazuje pokles o 83,4 %. Síťové a časové metriky v tabulce používají stejný postup od D17. U D24 se v jednom mobilním běhu objevilo 33,4 ms. Oba běhy D25 naměřily 16,8 ms.

## Otevřené před GATE B

- Fyzická zařízení, výkon Islandu, ovládání dotykem a ukládání na iOS/iPadOS a Androidu. Laboratorní emulace je doložená samostatně.
- Délka skutečného žákovského průchodu včetně výuky do 45 minut. Simulace ověřuje posloupnost a uložení.
- Úplná ruční matice ovládání, kontrastu, všech jazyků, úrovní a režimu PAIR. Uvedené průchody dokládají provedené kombinace.
- Nezávislá revize CQ-CINE-08, schválení konkrétního kandidáta a rozhodnutí o režimu přístupu. Do té doby zůstává kandidát na vývojové větvi.
