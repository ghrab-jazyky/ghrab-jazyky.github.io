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
