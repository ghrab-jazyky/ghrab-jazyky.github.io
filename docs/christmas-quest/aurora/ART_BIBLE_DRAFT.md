# Aurora / CQ-CINE-02 — Art Bible v0.1 (NÁVRH)
**Stav: výtvarná reference v0.1 schválena vlastníkem D10; nejde o implementovanou scénu ani úplné S2.** Herní základ D05.1 c73d2835a1965c92ca8a6b9466c14ebd3afe1be2. Původní The Frozen Workshop 0.1 (26. 11.) není dostupný; tato Art Bible vychází z master promptu v1.8, modulárních zdrojů hry a schválených zvuků. Náhradní výtvarnou referenci musí výslovně schválit vlastník. Nezavádět nový runtime ani další náklady.
## 1. Vizuální identita
Cíl: filmově působící, živý svět s jasně čitelnými vzdělávacími úkoly. Konzistentní ovládání, různorodé destinace. Nikoli fotorealistický obraz za cenu plynulosti, nikoli mechanické převzetí všech severních zimních efektů. Výchozí paleta master promptu: Midnight #0C1628 (základ), Winter #27465D (vrstvy), Frost #C0D6E4 (sekundární text), Gold #D4AE63 (odměny a důležité akce), Christmas #8C3039 (příležitostný akcent). Primární text světlý #F3F6FA. Kontrast textu ověřit na skutečném výsledném pozadí; u významů nespoléhat jen na barvu.
Typografie: systémová, bez dalších fontových požadavků; jasná hierarchie název lokace / jeden hlavní úkol / instrukce / sekundární nápověda. Nadpis 24–36 px dle viewportu; instrukce minimálně 16 px, čitelná délka; text se nezmenšuje při delších DE/FR/ES překladech. Tlačítka min. 44×44 CSS px pro dotyk; viditelný kontrastní fokus, disabled s popiskem. Jedna hlavní CTA na úkol. Stav odměny má ikonku, text a případně schválený zvuk; nezávisí pouze na animaci.
## 2. Prezentační vrstvy
1. Pozadí a vzdálená scenérie: statický schválený asset.
2. Střední plán: lokalizované světlo a neblokující atmosféra.
3. Interaktivní objekty: hotspoty ukotvené k normalizovaným souřadnicím scény, klávesnicová alternativa, stav hover/focus/visited/selected/disabled.
4. Odměna: krátký vizuální akcent, žádné zdržení při opakovaném vstupu; S04 → S05 pouze na novou odměnu.
5. UI mimo scénu: fáze, úkol, ovládání, instrukce, dostupná nápověda a stávající slovníček.
Přechod neblokuje uložený postup. Při reduced motion odstranit parallax, částečky a pohyb kamery; výsledný úkol, informace, CTA a odměna zůstávají. Performance: statické vrstvy, žádná aktivní animační smyčka mimo scénu; běžný režim max. jedna prezentační smyčka na aktivní scénu, bez násobení listeners. Nepřidávat externí runtime knihovny, video ani inline Base64 do autorských zdrojů.
## 3. Briefy podle aktuálních misí
| Destinace | Návrh prostoru, světla a materiálu | Zachovat herní identitu |
|---|---|---|
| Island | Chladná modř, matný sníh, námraza, teplé bodové světlo. Jemná hloubka, omezené sněžení. | Okno, stopy, sáně, schránky, Christmas shoe; A1. |
| Mexiko | Teplé večerní nádvoří, papír, dřevo, měkké zlaté světlo. Bez severského sněhu. | Hledání pomůcek, příprava a piñata; A2 až na nádvoří. |
| Španělsko | Městská mapa, náměstí, pekárna/knihovna, teplé osvětlení, čitelné trasy. | Dopis, rozvoz, fontána, Royal crown; S07 při prvním otevření. |
| Filipíny | Papírové a bambusové vrstvy, barevné paroly, dílna a teplé nádvoří. | Sestavení, rozsvícení a zavěšení parolu; přechod PH→CO beze změny filmových bajtů. |
| Kolumbie | Noční ulice a lokální světla farolů, jasné kontrasty dráhy. | Tři čtvrti, lucerny a stíny; A2, neobětovat čitelnost arcade. |
| Japonsko | Zimní světla, čisté neonové akcenty a detail potravin. | Čtení objednávky a výběr/slice; žádný nový stereotypní obsah. |
| Austrálie | Letní pláž za soumraku, odrazy a barvy světel. | Match-3, Sunburst, tři kola; A2. |
| Etiopie | Tři místnosti, jasné odlišení průchodů, měkké směrové osvětlení. | Fragmenty, obnovovaný kalendář, pořadí a orientace; žádný vymyšlený krb. |
Vizuální návrhy nejsou nové kulturní či didaktické tvrzení; zdroje, texty a mechanismy ponechat. Nové kulturní údaje vyžadují samostatnou validaci. A3 lze použít jen po schválení skutečné scény s ohněm (např. budoucí návrh zimní dílny); dnes DEFERRED.
## 4. Rozvržení referenčního pilotu — schematické wireframy
Desktop 1440×900: horní nav + lokace/fáze; vlevo široká interaktivní scéna cca 2/3, vpravo úkol/nápověda cca 1/3; spodní status/odměny. Bez dekorací přes hotspoty.
Tablet 768×1024 nebo 1024×768: na výšku název, scéna, instrukce/alternativní ovládání, odměna; na šířku podle skutečné dostupné výšky dva sloupce. Respektovat safe area, možnost rozbalení detailu, orientaci bez ztráty stavu.
Telefon 390×844 (minimum 320): krátký horní stav, jeden hlavní úkol, poměrově stabilní scéna, čitelné ovládání pod ní, skrolovatelná nápověda. Žádné vodorovné rolování či hotspot pod sticky CTA. Klávesnice i dotyk použitelné.
Wireframy doplňuje samostatný návrh HTML + screenshoty desktop/mobil/tablet. Viz níže. Před S2 vyžaduje skutečné estetické posouzení a schválení náhradní reference vlastníkem; nejde o srovnání s nedostupným originálem.
## 5. Asset a performance pravidla
Reuse 107 lokálních content-addressed obrázků a existujících filmů; nezměnit původních 13 A/V, D04 a schválené D05. Preferovat vhodné WebP/JPEG a SVG pro vektory, responzivní varianty jen dle měření. Bez nových datových URI v autorském kódu. Nové assety jen explicitní hash + licence + byte size + manifest; žádná placená generace. Nevymýšlet schválený výkon: návrhy S1 z ACCEPTANCE_MATRIX (2 MB / 3,5 s před filmem, 8 MB včetně zvoleného intra, p95 frame interval 33,3 ms, 30 klientů p95 10 s při 100 Mb/s) stále čekají na potvrzení/měření. Plán pilotu musí být realizovatelný i při skluzu termínu.
## 6. Převzetí S2 a hranice
Povinné: autoritativní nová nebo původní reference; ukázky skutečného návrhu pro tři velikosti; schválené vizuální principy a audio; manuální kontrola hlasitosti, kontextu, přechodů a fyzického iOS/iPadOS dle plánu. Výchozí zvuková konfigurace a H01 otevřeny, nic neměnit implicitně. S1 potvrzení limitů/pořadí/termínů a nezávislé revize zůstává samostatné. Návrh pilotu Island + atlas, následně PH/CO, MX/ES, JP/AU, ET. Po S2 teprve CQ-CINE-03/04 na izolovaném pilotu, STOP GATE A. Žádný redesign hry v tomto dokumentačním commitu.

## 7. Referenční náhled v0.1
- [Zdroj návrhu (validační větev, přesný commit)](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/blob/cab950c02a9f36e3fa6e457a467e9bb0d26a5490/docs/christmas-quest/aurora/ART_BIBLE_REFERENCE_DRAFT.html)
- [CI layout QA](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47313960234) PASS 1440×900, 768×1024, 390×844, 320×640, 1024×768. Tři existující připnuté vizuální assety, bez horizontálního přetečení, přepínač reduced motion a rozbalení detailu PASS, bez externí sítě.
- [ZIP referenčního návrhu](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47313960234/artifacts/15830720775) (14 dnů), otevřít OTEVRIT_REFERENCE.html; nepotřebuje server. Obsahuje tři screenshoty a QA JSON. Návrh neobsahuje skutečnou herní logiku, nepoužívá runtime CSP a není součástí produkčního allowlistu.
- Vlastník schválí/vrátí směr, nikoli ještě S2 či implementaci. Nezávislé vizuální posouzení screenshotů a reálný hardware zbývají.

## 8. D10 – vlastník schválil výtvarný směr
D10 – 4. 12. 2026 vlastník výslovně schválil výtvarný směr předložený v referenčním návrhu Aurora v0.1 (schvaluji). Náhradní reference za nedostupný The Frozen Workshop, Art Bible v0.1 a její kompozice, paleta, responzivní rozvržení; přesný HTML blob e7f47a16aa909ad847f37466d48d4e760966787b z cab950c02a9f36e3fa6e457a467e9bb0d26a5490. Automatická layout QA 5/5, CI 47313960234. Nejde o schválení hotové scény, S1/S2, implementace ani produkčního vydání.
Přesný HTML zdroj je archivován v ART_BIBLE_REFERENCE_v0.1.html. Je to výtvarná předloha, nikoli náhrada herního souboru. Při reprodukci použít pouze stávající assety z allowlistu: compass.svg → dd27983fa2d333dd9ee48a76473d82a9d9aa7ad9a2b01208cf7ab004d60682a7.svg; village.webp → 5d12305f6c71536685c564a505c0a20be45848f5b40d428dcde02859a93984d4.webp; shoe.webp → 65848808817b7f809add5f4a1a26c174ab19d9f4c9c322ce2e13e0e4378a9d87.webp. Bez kopírování binárních assetů do docs.

D11: podmíněné GO k izolované implementaci CQ-CINE-03/04; vzhled skutečné mise podléhá GATE A. Zbývající manuální/zařízení kontroly před GATE A, nikoli automaticky PASS.
