# RA-04B — didaktická revize C2 a řízené odhalování mezery

**Základ:** `64bd50a078c3afbc225bb02912064b0f5d45acdd` (RA04A).
**Rozhodnutí:** schváleno jako návrh k implementaci / desk review; změny nejsou vloženy do produkčního ani vývojového runtime karty. Před nasazením je nezbytné vyřešit verzování historických pokusů. Nejde o psychometrickou certifikaci CEFR.

## 1. Rozsah a důkazy

RA04A workflow 46308550991: 11/11 kontraktních testů, 16/16 browserových testů, 2/2 R44 a 6/6 vybraných anotací (35/35; všechny tři joby PASS). Full matrix 24 variants × Chromium/WebKit, bez dodatečných síťových požadavků.

Přečteny všechny čtyři texty C2 a 84 otázek (21 na jazyk, sedm kompetencí × tři položky), včetně možností, klíčů, původní opory a vybraných Smart Feedback vysvětlení. Strukturální kontrola celé C2: 423 stavů, 88 původních citací a 92 citací Smart Feedback, žádný nesoulad indexu, chybějící rada nebo citace mimo zdroj. Tato kontrola není důkazem didaktické kvality každého vysvětlení; klasifikace položek je odborný desk review bez žákovského pilotu.

`ITEM_REVIEW.json`: úplná evidence 84 položek a důvod každého rozhodnutí.
- KEEP 26; KEEP_MONITOR 27 (platné položky s výhradami).
- UPGRADE_LATER 23 (slabší rozlišovací schopnost, nikoli neplatný klíč).
- REVISED_PROPOSAL 8 (2 × 4 jazyky).

## 2. C2 — silné a slabé stránky

| Kompetence | Závěr |
| --- | --- |
| Gist | Rozlišení komunikačního rámce a hlavní argumentace je smysluplné; hlavní myšlenka je někdy téměř převzata ze závěru. |
| Scanning | Všech 12 položek hledá doslovně uvedené adjektivum/substantivum. Scanning je legitimní samostatná dovednost, nikoli však sám o sobě dostatečný ukazatel C2. Ve všech čtyřech jazycích shodné pořadí klíčů A/A/B; později zvýšit náročnost pomocí přesných parafrází a vyrovnat pozice. |
| Inference | Platné rozlišení přesnosti a úplnosti, revize odhadu a omezené zobecnitelnosti experimentu; příliš jednoznačné krajní distraktory. |
| Tone | Dobré rozlišování postoje i důvodu v konkrétním výroku, některé karikaturní distraktory. |
| Critical reading | Správné odlišení důkazu a zobecnění, ale „každý budoucí dopad“ / přímá negace jsou výrazné signály. ES/DE/FR critical-3 převážně parafráze, jeden distraktor opakuje předpoklad v zadání. |
| Matching | Platná lokalizace, často snadná lexikální shoda. EN pět odstavců a pět možností, ostatní čtyři. |
| Structure | Největší priorita: čtyři gap položky a čtyři referenční položky structure-2. Structure-3 ponechat; EN původní oporu později rozšířit o větu s however, FR elipsa je legitimní syntaktická koheze. |
| Reflection | Vhodné otevřené posouzení vztahu informace a inženýrství; nehodnotit automaticky. V budoucnu volitelný rámec argument–důkaz–protiargument–závěr. |

C2 EN: 726 slov / 5 odstavců; ES 491 / 4; DE 497 / 4; FR 556 / 4. Všechny 21 otázek. EN obsahuje navíc samostatný odstavec Apophis. Počet slov sám o sobě neprokazuje rozdíl CEFR ani psychometrickou ekvivalenci. Rozdílná pracovní zátěž a počet alternativ u matching jsou důvodem pro pilotní měření času a úspěšnosti, nikoli svévolnou normalizaci časovače.

## 3. F13 — revidované položky a Smart Feedback

`PROPOSAL.json` obsahuje přesné znění před/po, nové vysvětlení ve studovaném jazyce, český Smart Feedback pro každý distraktor a nezodpovězenou úlohu, původní i nové variantové fingerprinty. Zůstává 360 klíčů a identifikátorů; klíčový index i skutečná chybějící věta se nemění. Správná alternativa structure-2 je zpřesněna (revize odhadu v důsledku nových měření, nikoli pouze jeden konkrétní průběh růstu/poklesu).

- Gap: tři věrohodné argumentační směry místo smyšlených empirických tvrzení: pokračování experimentálního srovnání, návrat k výběrovosti pozorování, rozlišení jazykových způsobů komunikace. Klíč jako přechod od podmíněné technické proveditelnosti k politickému rozhodování a alokaci zdrojů. Opora nově zahrnuje konec předchozího odstavce, doplněnou větu a bezprostřední pokračování.
- Structure-2: věrohodné sousední koncepty (katalog, přístroje, veřejná interpretace). Student musí určit anaforický referent a odlišit ho od příčiny a interpretace. U všech čtyř jazyků je plná dvojvětná opora převzata z původního validovaného banku.
- Přímý modelový retest návrhu: 24/24 validních banků, 360/360 otázek, 1689/1689 stavů, 24/24 nezměněných čtecích textů, 360/360 původních správných indexů, osm upravených položek. Všech 96 tiskových projekcí porovnáno: 8 C2 worksheets (practice-all/test-all) se změní, 88 je totožných. Jde o tiskové MODELY, nikoli již vygenerovaná PDF.
- Před živou implementací je nutné skutečné PDF znovu sestavit s připnutým generátorem, ověřit 96 assetů, zachovat 88 nezměněných PDF bajtově, pokud se kanonický render shoduje, vizuálně zkontrolovat změněné worksheets a jejich počet stran. Nezměněná struktura a obsah čtecích odstavců umožňují zachovat odstavcové anotace.

## 4. F14 — nový kontrakt mezery (16 variant B1–C2)

Aktuálně `renderReading()` odvozuje odhalení z `checked('structure')`. Klik na Check nebo Check all tedy zpřístupní větu i při špatné/nezodpovězené úloze. To podkopává strategii dalšího pokusu RA04A. Nestačí schovat jen verdikt CSS.

| Stav | Mezery | Zpětná vazba |
| --- | --- | --- |
| před kontrolou | skrytá | žádné řešení |
| kontrola, chybně / prázdné | skrytá | nápověda, další pokus |
| kontrola, správně | odhalená | úspěch a volitelný rozbor |
| kontrola, chybně / prázdné, explicitně otevřené řešení této úlohy | odhalená | podrobný rozbor a zdrojová opora |
| změna odpovědi/clear/reset | znovu skrytá při nezkontrolovaném stavu | invalidace předchozího verdiktu |

Implementační pravidlo: odhalení = zkontrolovaná příslušná úloha a (správná volba nebo explicitní odhalení). Uložení explicitní volby v existujícím záznamu varianty, validace a reset po změně/clear; žádný nový síťový požadavek. Zavření rozboru po explicitním odhalení samo text znovu neschovává (student jej již viděl). Pouhé přepnutí jiné dovednosti nesmí odhalovat větu. Stávající invalidace celé záložky při změně její položky má přednost. Check all se řídí stejným pravidlem. Evidence jiné otázky může zvýraznit pouze viditelný text; pokud opora leží ve skryté větě, upozornit na samostatný krok explicitního odhalení mezery. Neodhalit ji jako vedlejší účinek. Správný klíč a rozbor chybné/nezodpovězené gap úlohy včetně legacy fallbacku nesmějí být viditelné před explicitním odhalením. Při vadném banku musí fungovat samostatný přístup k původnímu řešení. Všechna rozhodnutí platí pouze pro procvičování; TEST zachová skrytou větu před odevzdáním, původní scoring a export.

`scripts/review-ra04b-c2.cjs` ověřuje návrh odhalovacího predikátu nad 16 skutečnými variantami (160 modelových scénářů). Jde o vykonatelnou specifikaci, ne změnu runtime ani prohlížečový test. Skutečná implementace musí doplnit browser scénáře pro obě jádra, mobilní layout, oba motivy, korektní i vadný bank, přepnutí dovednosti/jazyka/CEFR, reload, Check all, přechod wrong→correct a explicitní odhalení, přesné evidence, anotace v odstavci s mezerou a nezměněný první pokus.

## 5. Blokátor obsahu — historické časované pokusy

`self-check/session/attempt-core.js:23–30, 33–58, 70–83` klíčuje pokus podle skill/topic/lang/level/timer/attempt; uložený snapshot nemá obsahovou revizi. `self-check/reading/reading.js:627–645, 734–747` načte aktuální variantu a obnoví uložené indexy. Změna distraktoru by zachovala číselné skóre, ale mohla by při reloadu nebo exportu podsunout starému pokusu jiné znění zvolené odpovědi. Toto je nový prokázaný statický rizikový scénář, nikoli zaznamenaný incident.

Před aplikací návrhu:
1. Zachovat identitu pokusu a jeho deadline, stav, záznamy, skóre a exporty. Zavést pevnou vazbu na obsahovou revizi od zahájení. Staré existující C2 snapshoty bez revize musí zůstat čitelné s předchozí verzí, nové použijí novou. Nelze staré pokusy automaticky znovu spustit, přepsat nebo vymazat; nelze měnit pravidlo jednoho pokusu na zařízení.
2. Historická verze osmi položek/feedbacku je v ledgeru přesně uložená. Vybrat správnou verzi před renderem a obnovením pokusu; žádné dodatečné post-READY requesty. Neměnit hodnotící algoritmus ani bezpečnostní upozornění.
3. Procvičování: revizně oddělit změněné položky a jejich first-attempt výsledky, zachovat nezměněné otázky i starou historii. Anotace k pozměněným alternativám nesmí být mapovány na jiné znění, pokud přesná shoda neplatí; archivovat/oddělit revizně, nikoli tiše přepsat.
4. Regrese: uložený old C2 wrong/blank/correct, aktivní i odevzdaný pokus, obnovení po aktualizaci, stejné staré answer labels/score/PDF/CSV; nový C2 pokus s novými možnostmi, žádný reset limitu ani dodatečné síťové požadavky. Nezměněné A1–C1 a Listening zůstanou beze změny.

## 6. Rozhodnutí a další práce

GO pro implementační návrh (8 položek + řízené odhalení); NO-GO pro přepsání živé karty, dokud není verzování historických pokusů navrženo a ověřeno. Tato větev je review-only, ne kandidát k merge do main. Pro změnu obsahu musí být revidovány historické důkazní ledgery, manifest, tiskové assety, cache a plná integrovaná certifikace. 
Další didaktická opatření: 23 položek UPGRADE_LATER v novém, cíleném cyklu; F08 větší prostor pro reflexi ve C1 ES/FR (nekrátit čitelnost ani přidat stránku); F05 učitelská politika shodné otázky practice/test (bez tvrzení o zabezpečeném testu); F06 pilot s různými jazykovými skupinami. Plošná migrace až po referenční certifikaci. 

Cílová skupina revidované sady: C2 / pokročilí studenti gymnázia, typicky vyšší ročníky. Cíl: argumentační návaznost, referenční koheze a práce s důkazem, nikoli znalosti astronomie. Čas pro dvě revidované položky: orientačně 5–8 minut, nevalidovaný odhad; celá karta má vlastní časový údaj. Slabší žáci: nehodnocené procvičování a strategie/kontext po kontrole, nikoli předem zobrazený klíč. Silnější: vysvětlit, proč jsou věrohodné distraktory lokálně možné, ale v dané argumentaci nenavazují, a doložit spojovací jazyk. 
