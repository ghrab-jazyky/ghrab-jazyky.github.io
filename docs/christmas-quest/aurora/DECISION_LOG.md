# Rozhodnutí Aurora
| ID | Rozhodnutí | Stav |
|---|---|---|
| D00 | Vlastník 3. 12. 2026 schválil zahájení výchozího auditu CQ-CINE-00, izolovanou větev a report S1. | Schváleno |
| AUR-DEC-01 | Termín výuky 14.–18. 12., termíny Gate B a vydání, zmrazení. | K rozhodnutí na S1 |
| AUR-DEC-02 | Dodat prototyp The Frozen Workshop nebo výslovně schválit náhradní referenci. | VYŘEŠENO D10: schválena náhradní reference v0.1. |
| AUR-DEC-03 | Zdroj/licence/náklady, poslechová dávka S01, S03, S04, A1 a I02 po dvou, hudba H01 a výchozí stav zvuku. | Částečně: D02–D05, H01 a výchozí stav otevřeny |
| AUR-DEC-04 | Zámek pro vlastníka, pilot pro vybraný okruh nebo přístup žákům. Sdílení žákům a QR jsou dnes vypnuté. | Samostatná autorizace před změnou přístupu |
| AUR-DEC-05 | Výkonnostní rozpočet, výsledky měření, rozsah a pořadí destinací. | K rozhodnutí na S1 |
| AUR-DEC-06 | Nezávislý oponent Gate A/B. | Otevřeno |
| D01 | Název větve cq/aurora-cinematic a dokumentace docs/christmas-quest/aurora podle existující struktury. | Provozní volba realizátora v rámci CQ-CINE-00 |
| D02 | Rozpočet zvuku 0 Kč. Podkladem první dávky jsou vybrané nahrávky CC0. | Potvrzeno vlastníkem |
| D03 | Vlastník vybral S01 A, S03 B, S04 A, A1 A a I02 B a schválil jejich zapojení do vývojové větve. | Potvrzeno, viz D04 |
| D04 | Vlastník 3. 12. 2026 odpověděl na přejímku kandidáta ee8af15 (S01, S03, S04, A1, I02) „souhlasím se vším“. První dávku ponechat bez požadavku na změnu hlasitosti či zdroje, pokračovat přípravou zbývajících šesti povinných zvuků s rozpočtem 0 Kč. | Schváleno vlastníkem; konkrétní poslechový protokol a fyzický iPad nejsou doloženy; S2 ani release tím nejsou uzavřeny. |
| D05 | Vlastník schválil druhou dávku: S02 A, S05 B, S06 A, S07 B, A2 A, A3 A; pokračovat podle výběru. Zachovat první dávku a rozpočet 0 Kč. | Výběr schválen. Pět zdrojových stránek CC0 ověřeno 3. 12. 2026; S06 odvozenina S04. Binární stažení, zpracování, integrace a přejímka čekají; nejde o schválení GATE A, S2 nebo release. |
| D06 | 4. 12. 2026 vlastník schválil CG0 a CG-01 až CG-08. CG1 pouze CG-01–06 v izolované větvi; CG-07/08 jen roadmapa, samostatná implementační brána po D05. Bez merge/deploy. | Schváleno; přejímka CG1 otevřena. |

| D07 | 4. 12. 2026 vlastník autorizoval skutečnou modularizaci před D05. MOD-01/02 vyčlenění obrázků; MOD-03/04 autorské zdroje, MOD-05 přejímka. Samostatná větev od CG1. Bez release/přístupového schválení. | Kandidát vytvořen, CI a přejímka otevřeny. |


## Historický checkpoint – D07 / příprava D05 (překonáno níže)

D07/CG1 technical acceptance on 179bdf42321ac4a79f405990508a25f3d0356c96: PR #215 comment 7404747916; preflight 47289364566 and integration 47289364811 PASS; no release approval.
D05 local integration candidate prepared on exact D07 base. S02/S05/S06/S07/A2/A3 asset pins added; A3 intentionally not activated (no verified fireplace scene). S07 first cut tentative; alternative remains offline. All six from approved variants, 0 CZK. Isolated audio and Chromium fixture validation completed; child audio pause/resume is synchronized by session-checked messages in CO/JP/AU/ET; actual checkout, full browser regression, physical iPad, listening and Gate A/B remain unverified until separately recorded. No merge/deploy/access change.

## Novější rozhodnutí (4. 12. 2026)
| ID | Rozhodnutí | Stav |
|---|---|---|
| D08 | Vlastník schválil S02, S05, S07 a A2; následně S06, bez uvedených připomínek. Všech pět aktivních nových zvuků přesného D05.1 kandidáta ponechat. | SCHVÁLENO 5/5; komentáře 7408157552, 7408171451. Nejde o potvrzení sedmi celkových kontrol. |
| D09 | Vlastník výslovně schválil variantu B: A3 připravené, DEFERRED pro budoucí scénu s krbem; nemá blokovat dokončení D05. Bez nové generace, bez záměrného spouštění v neodpovídajících scénách. Pokračovat podle plánu. | SCHVÁLENO v konverzaci 4. 12. 2026. A3 poslechově neschváleno. |
| D07-R | Technická přejímka D07/CG1 na 179bdf423, PR #215 komentář 7404747916. | PASS, historické čekání ukončeno; ne release. |

D05.1 důkazy a otevřená rozhodnutí viz PROJECT_STATE a ACCEPTANCE_MATRIX. S1, S2, přístup, termíny, rozpočet výkonu, výtvarná reference a nezávislý oponent nezískávají implicitní GO.

D10 – 4. 12. 2026 vlastník výslovně schválil výtvarný směr předložený v referenčním návrhu Aurora v0.1 (schvaluji). Náhradní reference za nedostupný The Frozen Workshop, Art Bible v0.1 a její kompozice, paleta, responzivní rozvržení; přesný HTML blob e7f47a16aa909ad847f37466d48d4e760966787b z cab950c02a9f36e3fa6e457a467e9bb0d26a5490. Automatická layout QA 5/5, CI 47313960234. Nejde o schválení hotové scény, S1/S2, implementace ani produkčního vydání.

D11 — 4. 12. 2026 11:23 CET. Vlastník: „Schvaluji navržená rozhodnutí S1/S2, cílové výkonnostní limity a zahájení CQ-CINE-03/04 na izolovaném pilotu Islandu. Zbývající kontroly jsou povinné před GATE A. Bez produkčního nasazení.“ Tím je autorizován pouze izolovaný Island a jeho prezentační engine podle PILOT_ISLAND_IMPLEMENTATION_PLAN.md. S1 rozhodnutí potvrzena; S2 podmíněné GO do pilotu, nikoli PASS manuálních či fyzických kontrol. H01 a A3 odloženy; výchozí zvuk beze změny; 0 Kč. GATE B 12.12.; případný release 13.12. 18:00 a zmrazení do 18.12. jen po příslušných branách; při nesplnění ponechat produkci. Claude jako navržený nezávislý oponent, přístup a skutečnou nezávislost ověřit. GATE A STOP. Bez přístupu žáků, merge, deploy, změn dalších destinací či atlasu.

D12 – 4. 12. 2026: vlastník po předložení hratelného pilotu D11 (game commit bb7d3bd6aa9de1506bde766ca94897316db5f705, Windows ZIP artifact 15837043408) uvedl „za mě dobré“. Zaznamenáno jako celkové uživatelské schválení předloženého pilotu, bez uvedené připomínky. Nejde o potvrzení každé ze sedmi jednotlivých manuálních zvukových položek, fyzických iOS/iPadOS testů, samostatné technické reprodukce ani GATE A. Uživatel žádá podklady pro Claude jako nezávislého oponenta. GATE A STOP; žádná změna runtime, přístupu, dalších destinací, merge či deploy.

D13 – 4.12.2026: vlastník výslovně schválil variantu B a CQ-CINE-04R podle navrženého plánu: výraznější filmová modernizace Islandu, odstranění relevantních nálezů auditu, následná recertifikace, 0 Kč, izolovaná větev, zákaz produkčního nasazení. D11/D12 ponechat jako stabilní rollback. Nová větev cq/aurora-island-remediation. H1 autorizován; R1 vizuální vrstvy, L4/L5, M2 trvalé QA, L7 registry; R2 I01 a případné gain změny vyžadují zvláštní poslechovou přejímku dle plánu. L3 fyzický Safari, L6 samostatné měření. L1 zachovat okamžité ticho při pause/mute/hidden/leave. Neuděluje GATE A ani rozšíření na jiné destinace.

D14 – 4. 12. 2026: vlastník schválil D13-R2 I01 B, S05 A, S07 A. Přesný I01 HQ preview SHA256 a1a5fe38bf809a0daf2d05d90d01b203162c27a34adeaf67f5f642c151f324cd; S05/S07 původní bajty i gain. Poslechová přejímka není finální herní přejímka. Bez release, merge, access change. R1B opravuje nestabilní CSS motion přes existující RAF, žádný nový renderer.

## 6. 12. 2026 – dodatečný záznam vývojových přejímek D15–D25

Zdrojem je navazující vývojová konverzace a technické důkazy v uvedených commitech. Doložený pokyn pokračovat vykládáme v kontextu právě předložené dílčí etapy. Formální rozhodnutí GATE A, GATE B a přístup ke hře jsou samostatné položky.

| Etapa | Vývojový commit | Doložený podklad |
|---|---|---|
| D15 Island | `08bd31f037bac92a7d3d3dfadbde9a9432f3a029` | D13 a D14 autorizují izolovanou opravu a konkrétní zvuky. V navazující konverzaci uživatel přijal zobrazený výsledek a žádal pokračování. |
| D16 slovníček | `eb88d6daf90e3e0c320d950fa98fd89b4e52e513` | Vývojové obnovení sdíleného slovníčku v rámci navazující práce uživatele. Samostatný výslovný výrok k této verzi nedohledán. |
| D17 atlas | `b2ea24fd7c7dc33a4c577eead75e1904f07521c0` | Vývojová návaznost atlasu. Po předložení stavu Islandu uživatel potvrdil pokračování k další destinaci. Fyzické měření Islandu zůstalo otevřené. |
| D18 Mexiko | `e156619020218c87c77d883bd1b97ef5a11d8f45` | Pokyn „pokračuj“ po předložení Mexika, dále Španělsko na vývojové větvi. |
| D19 Španělsko | `ef7980d18999cde788264a07c3faddeadfd40156` | Pokyn „pokračuj“ po předložení Španělska, dále Filipíny. |
| D20 Filipíny | `ec85eed73867351267ea4b4dfbd94fa0da7eed89` | Pokyn „pokračuj“ po předložení Filipín, dále Kolumbie. |
| D21 Kolumbie | `620b88972c20b463915fd05bb4caa1534c5779f2` | Pokyn „pokračuj“ po předložení Kolumbie, dále Japonsko. |
| D22 Japonsko | `be810a7e86e6723c74de534b705b3690545541e7` | Pokyn „pokračuj“ po předložení Japonska, dále Austrálie. |
| D23 Austrálie | `b2f7883aa1b4b48dd5edea4666a9dbd6afb20e82` | Pokyn „pokračuj“ po předložení Austrálie, dále Etiopie. |
| D24 Etiopie | `c5629496b0b62b80445cb901f6e43c3968e46cd7` | Pokyn „pokračuj“ po předložení Etiopie, následuje CQ-CINE-07. |
| D25 intro a zpevnění | `d1a3c7a07e99b7fb59d1e0a4330da08bc1415354` | Pokyn „pokračuj“ po předložení D25, následuje CQ-CINE-08. Doručen nezávislý TXT s verdiktem NO-GO. |

**GATE A:** samostatné formální schválení a úplné fyzické důkazy nedohledány. Přejímky etap dokládají vývojovou návaznost a ponechávají formální bránu otevřenou.
**GATE B:** NO-GO. Výslovné schválení konkrétního kandidáta pro release, režimu přístupu ani přijetí důkazů CI vlastníkem nebylo doloženo.
**Poslech v herním mixu:** NOT RUN na fyzickém iPhonu nebo iPadu. D14 schválil konkrétní zdroj mimo herní mix. Změnu gainu předložit k samostatné zvukové přejímce.

## D27 – poslechová přejímka zvonku, 7. 12. 2026

Vlastník potvrdil, že mu předložený soukromý náhled D27 vyhovuje. Přejímka uzavírá D25-S1 pro zvonek I01 B ve verzi se ztišením o 15 dB (`a249e65263c10eb8f976f448d468d78b37be8d2f`). Výsledek se týká poslechu zvonku ve hře. Fyzický mobilní Safari a další ověření se evidují podle skutečně uvedeného zařízení a scénářů.

## D30 – rozdělení závěrečné přejímky, 8. 12. 2026

- Vlastník provede fyzickou zkoušku a změří skutečný průchod. Oba výsledky se doplní až po dodání.
- Vlastník potvrdil, že média pro Auroru vytvářel sám v Kling AI. Na jeho pokyn je dohledávání podkladů k původu média ukončeno a prohlášení je evidováno v [registru médií](ASSET_REGISTRY.md). Dříve identifikované externí zvuky zůstávají přiřazeny k původním zdrojům.
- Pro aktuální `52152c8` probíhá cílený retest Islandu po změně Auto. Rozhodnutí o schválení vydání a režimu přístupu má samostatný krok.
