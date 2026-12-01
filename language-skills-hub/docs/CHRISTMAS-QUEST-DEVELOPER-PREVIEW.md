# Christmas Quest 0.12.0 v Language Skills Hub (kandidát – NEPUBLIKOVÁNO)

Karta Christmas Quest v Conversation Lab nabízí osm hratelných destinací (IS, MX, ES, PH, CO, JP, AU, ET), čtyři jazyky (EN, ES, DE, FR) a šest úrovní (A1–C2). S City Quest používá označení „Interaktivní hra“. Katalog zachovává parametry `lang`, `level`, `zamek` a `practice`. Sdílení se studenty a QR jsou vypnuté i ve vývojářském režimu.

## Vývojářský režim

Karta používá stávající vývojářský příznak testů Reading a Listening Lab ve stejném profilu prohlížeče a na stejném originu. Neaktivovaný profil zobrazí oznámení v katalogu i při přímém otevření hry. Zámek je klientská UI blokace. Zdrojový kód zůstává dostupný ve veřejném repozitáři. Pro lokální HTTP platí stejná výjimka pro localhost a 127.0.0.1 jako v Reading a Listening Lab.

Herní skript je ve výchozím stavu inertní. CSP povoluje přesné hashe původního skriptu a blokace. Při odebrání výjimky v jiné záložce nebo obnovení ze stránky v historii se stav znovu ověří. Postup zůstává uložený.

## Ověření vydání

Publikační allowlist pro Christmas Quest obsahuje jedinou cestu `language-skills-hub/konverzace/christmas-quest/index.html`. SHA-256 tohoto HTML je `e9828d143b57fe2f5069d513a21a566b53250d83a6313199636e99e60dbec31e`. Původní neuzamčené HTML nepublikovat. Kompatibilní rollback je uložený jako artefakt CI mimo publikační allowlist.

Omezené vydání vyžaduje ověřený changelog „Co je nového“ s potvrzeným datem, kontrolu migrace a rollbacku, prohlížečové regrese a nezávislou revizi konkrétního commitu. Publikaci z `main` provádí výhradně ruční workflow `lsh-pages-approved-publish.yml` po schválení přesného SHA vlastníkem. Studentský pilot do této etapy nepatří.

## Rollback

**Od verze 0.12.0 je návrat na původní 0.10.0/0.11.0 zakázán.** Použijte výhradně níže popsaný kompatibilní rollback. Historické pokyny v tomto dokumentu se vztahují pouze k dřívějším vydáním.

Integraci stáhněte cíleným novým commitem. Ponechte klíče `lsh.cq.progress.v1`, `lsh.cq.progress.v2` a jejich zálohy. Verze 0.7.4 může měnit v1. Verze 0.8.1 po návratu použije v2 a případné mezitím provedené změny v1 automaticky nesloučí. Při odvolání záznamu v učitelském changelogu zachovejte dosavadní historii a monotónní sekvenci oznámení. Sdílený příznak zámku a aktivaci ponechte, dokud je používá alespoň jedna část LSH.


## JP5b — kandidát 0.9.0
Japonsko jako šestá hratelná destinace; 3 kola, SOLO/PAIR, stejné čtyři jazyky a šest úrovní. Checkpoint po dokončení kola; rozpracované kolo se obnoví od začátku. Zámek zůstává aktivní. Návrat na 0.8.1 nepodporuje japonské checkpointy; před rollbackem zálohovat hodnotu lsh.cq.progress.v2. Audit a publikace zůstávají samostatné brány.

## AU5 — kandidát 0.10.0
Austrálie jako sedmá hratelná destinace: Beach Lights Pop, tři kola (6/8/10 cílových skupin), SOLO/PAIR, 288 nepovinných jazykových úloh ve 24 variantách. Konfiguraci přebírá z kampaně. Postup se ukládá po dokončeném kole, rozpracované kolo se obnoví od začátku. Etiopie zůstává plánovaná. Vývojářský zámek a zákaz sdílení/QR jsou zachovány. Arkádové ovládání zůstává anglické. Před případným návratem na 0.9.0 zálohovat `lsh.cq.progress.v2`; starší verze neumí zachovat australské checkpointy. Ověření HTTP/HTTPS a WebKit, CI, audit a schválení data changelogu a publikace zůstávají samostatné brány.

## ET8 — kandidát 0.11.0
Etiopie je osmá a poslední destinace; tři místnosti, 12 fragmentů, SOLO/PAIR, EN/ES/DE/FR, A1–C2. Ukládají se dokončené místnosti. Po osmi artefaktech je dostupné skutečné finále celé kampaně. Certifikace ET6: CI 46498697748; ET7: CI 46500022556. Při rollbacku na 0.10.0 nejdříve zálohovat postup v lsh.cq.progress.v2; starší verze nezná etiopské checkpointy. Datum 1. 12. 2026 je návrh vydání, nikoli doklad publikace. Vývojářský zámek, zákaz sdílení a schválení přesného main SHA zůstávají povinné.

## CQ-R7 — historický předchozí kandidát 0.12.0 (nahrazen R8-F01)
- Přesný certifikovaný herní soubor SHA-256 `63fb85a001f90259aa1a92027edde512f42950dc969c1645a96cf8a5667cfd00`, R6 CI 46704699528 a 46704699256 (8/8). Integrační preflight R7-A 46706986629 (36 karet, 96 PDF, pět negativních kontrol, 18 statických a 4 prohlížečové testy).
- Ochrana lokálního postupu používá `lsh.cq.progress.v3`, marker `.initialized.v1`, původní migraci archivuje v `.migration-source.v1`. Původní klíče a archiv nemažte. Chráněná data se neslučují s novějšími změnami historické verze; při chybě hra zastaví relaci.
- Kompatibilní návratový kandidát `a69b31257dec5732be6ac769c5978a7a365b3a1e0e35f7173716e3ec17f99a4b` (R6 build artefakt 15518535665, R7-A artefakt 15518119600) používá stejné herní jádro, ochranu a osm destinací, pouze předchozí vzhled finále. Nikdy nenasazovat neupravené starší verze. Skutečné vydání rollbacku musí mít vlastní přesnou integraci manifestu, nové kontrolní součty publikačního nástroje, regresi a schválení vlastníkem.
- Centrální slovníček je oddělený; hra nemá dodatečné síťové požadavky ani externí skripty. Herní skóre není ověřená známka. Zámek a zákaz sdílení/QR zůstávají aktivní. Není schváleno studentské použití.
- Changelog návrh `christmas-quest-r7-changelog-draft.json`, sekvence 16/revize 12, datum null; veřejná historie zůstává na sekvenci 15. Před publikací potvrdit datum, zkontrolovat aktuální main, navazující testy a přesný release SHA. CI tohoto kandidátu nesmí publikovat.

## CQ-R8-F01 — finální integrační kandidát (NEPUBLIKOVÁNO)
- Aktuální herní SHA-256 `e9828d143b57fe2f5069d513a21a566b53250d83a6313199636e99e60dbec31e`, opravená zpětná vazba při opětovném otevření pečetě; skóre a pravidla beze změny. Přesná reverzibilní změna jediného herního handleru a odpovídajících CSP hashů. CI 46711475976 (4096/4096 simulovaných stavů skutečné funkce) a 46711476249 (8/8 skutečné prohlížečové retesty).
- Aktualizovaný kompatibilní rollback SHA-256 `e9918df82bc75cbcb1d54acbc49fb0df1c401b8619835b1cf72bdc6e6e56d850` v artefaktu 15521832265. Předchozí dvojice R7 zůstává historickým dokladem, nikoli novým schválením vydání. Pro skutečný rollback stále platí samostatná certifikace a schválení vlastníkem.
- Nový integrační kandidát odvozen z přesného R7-B `ce8502627c762878dffd4c7b027a80e6e232fcb4`; datum vydání není schválené, nezávislá přejímka není uzavřena, žádná změna produkce ani vývojářského zámku.
