# Christmas Quest 0.12.0 v Language Skills Hub (schválený uzamčený kandidát – čeká na publikaci)

Karta Christmas Quest v Conversation Lab nabízí osm hratelných destinací (IS, MX, ES, PH, CO, JP, AU, ET), čtyři jazyky (EN, ES, DE, FR) a šest úrovní (A1–C2). S City Quest používá označení „Interaktivní hra“. Katalog zachovává parametry `lang`, `level`, `zamek` a `practice`. Sdílení se studenty a QR jsou vypnuté i ve vývojářském režimu.

## Vývojářský režim

Karta používá stávající vývojářský příznak testů Reading a Listening Lab ve stejném profilu prohlížeče a na stejném originu. Neaktivovaný profil zobrazí oznámení v katalogu i při přímém otevření hry. Zámek je klientská UI blokace. Zdrojový kód zůstává dostupný ve veřejném repozitáři. Pro lokální HTTP platí stejná výjimka pro localhost a 127.0.0.1 jako v Reading a Listening Lab.

Herní skript je ve výchozím stavu inertní. CSP povoluje přesné hashe původního skriptu a blokace. Při odebrání výjimky v jiné záložce nebo obnovení ze stránky v historii se stav znovu ověří. Postup zůstává uložený.

## Ověření vydání

Publikační allowlist pro Christmas Quest obsahuje jedinou cestu `language-skills-hub/konverzace/christmas-quest/index.html`. SHA-256 tohoto HTML je `0ff699ed43cef8d93f319c21031b671fcaea91811bbd8f718251fb3a0dc52939`. Původní neuzamčené HTML a podklady rollbacku se nesmějí publikovat. Přesná dvojice je v artefaktu CI 15580765307.

Vlastník potvrdil datum 2. 12. 2026 a výslovně akceptoval absenci úplného původního auditu R8 a nové nezávislé revize pro tento uzamčený náhled. Technická přejímka je doložena konsolidovaným CI 46833340534. Finální datovaný kandidát musí projít statickou a publikační kontrolou. Publikaci z `main` provádí výhradně ruční workflow `lsh-pages-approved-publish.yml` po schválení přesného SHA vlastníkem. Studentský pilot do této etapy nepatří.

## Rollback

Integraci stáhněte cíleným novým commitem. Ponechte klíče `lsh.cq.progress.v1`, `lsh.cq.progress.v2` a jejich zálohy. Verze 0.7.4 může měnit v1. Verze 0.8.1 po návratu použije v2 a případné mezitím provedené změny v1 automaticky nesloučí. Při odvolání záznamu v učitelském changelogu zachovejte dosavadní historii a monotónní sekvenci oznámení. Sdílený příznak zámku a aktivaci ponechte, dokud je používá alespoň jedna část LSH.


## JP5b — kandidát 0.9.0
Japonsko jako šestá hratelná destinace; 3 kola, SOLO/PAIR, stejné čtyři jazyky a šest úrovní. Checkpoint po dokončení kola; rozpracované kolo se obnoví od začátku. Zámek zůstává aktivní. Návrat na 0.8.1 nepodporuje japonské checkpointy; před rollbackem zálohovat hodnotu lsh.cq.progress.v2. Audit a publikace zůstávají samostatné brány.

## AU5 — kandidát 0.10.0
Austrálie jako sedmá hratelná destinace: Beach Lights Pop, tři kola (6/8/10 cílových skupin), SOLO/PAIR, 288 nepovinných jazykových úloh ve 24 variantách. Konfiguraci přebírá z kampaně. Postup se ukládá po dokončeném kole, rozpracované kolo se obnoví od začátku. Etiopie zůstává plánovaná. Vývojářský zámek a zákaz sdílení/QR jsou zachovány. Arkádové ovládání zůstává anglické. Před případným návratem na 0.9.0 zálohovat `lsh.cq.progress.v2`; starší verze neumí zachovat australské checkpointy. Ověření HTTP/HTTPS a WebKit, CI, audit a schválení data changelogu a publikace zůstávají samostatné brány.

## ET8 — kandidát 0.11.0
Etiopie je osmá a poslední destinace; tři místnosti, 12 fragmentů, SOLO/PAIR, EN/ES/DE/FR, A1–C2. Ukládají se dokončené místnosti. Po osmi artefaktech je dostupné skutečné finále celé kampaně. Certifikace ET6: CI 46498697748; ET7: CI 46500022556. Při rollbacku na 0.10.0 nejdříve zálohovat postup v lsh.cq.progress.v2; starší verze nezná etiopské checkpointy. Datum 1. 12. 2026 je návrh vydání, nikoli doklad publikace. Vývojářský zámek, zákaz sdílení a schválení přesného main SHA zůstávají povinné.

## CQ R9 – aktuální kandidát a kompatibilní návrat

Předchozí pokyny pro 0.11.0 jsou historické. Po migraci do v3 nepoužívat starší HTML 0.10/0.11. Zachovat v1/v2/v3, inicializační marker a migrační zálohy. Kompatibilní rollback SHA-256 1736f35b88962b47bf432078be658c6b6ecc52af8adaf45704137038d1a5e58c v artefaktu 15580765307 zachovává jazykový plán a v3; pouze po samostatné integraci, certifikaci a výslovném schválení. Technická přejímka R9-E prošla; datum 2. 12. 2026 a omezení nezávislého auditu potvrzeny vlastníkem. Zbývá certifikace datovaného kandidáta a ověření skutečné publikace. Zákaz sdílení/QR a vývojářský zámek beze změny. Viz docs/christmas-quest/cq-r9d/R9D_HANDOFF.md.

## Filmový úvod v1.2

Nad kampaní 0.12.0 se při zahájení první výpravy zobrazí volba se zvukem, bez zvuku nebo s přeskočením. Pokračování rozehrané výpravy používá stávající postup v3. Hráč s rozehranou výpravou může film otevřít tlačítkem na úvodní obrazovce. Přehrání nemění uložený postup. Publikační allowlist pro tuto revizi zahrnuje `index.html`, `intro-v1.2.html`, `intro-v1.2.webm` a `intro-v1.2.mp4`. Podklady a identita schváleného média jsou v `docs/christmas-quest/cq-intro/INTRO_V12_RECOVERY_CHECKPOINT.md`.

## Filmové finále

Po získání osmého artefaktu se při prvním otevření závěru automaticky přehraje devítisekundový klip se závěrečným titulkem. Zvuk respektuje nastavení hudby; pokud prohlížeč automatický zvuk nepovolí, klip se spustí ztlumeně. Hráč ho může přeskočit rovnou ke sbírce. Po přehrání se zobrazí stávajících osm artefaktů a volitelná jazyková reflexe. V režimu omezeného pohybu nebo výkonu vede první otevření rovnou ke sbírce. Každý dokončený postup umožňuje ruční přehrání ze závěrečné obrazovky. Přehrání nemění uložené artefakty.

Vydání přidává do publikačního seznamu `finale-v1.mp4` a `finale-v1.webm`. Schválení produkční publikace nadále probíhá přes ruční workflow pro konkrétní SHA.

## Přechod z Filipín do Kolumbie

Při prvním dokončení filipínské mise hra po třetím lampionu uloží hráčův vlastní parol a přehraje krátký film s otevírajícím se atlasem. Po přehrání se v atlasu předvybere Kolumbie. Při omezeném pohybu, výkonovém nastavení nebo nedostupnosti média vede hra do stejného atlasu i bez filmu. Spojení používá místní soubory `parol-atlas-v1.mp4` a `parol-atlas-v1.webm`.

## Znělka při prvním otevření atlasu

Intro plynule dozní a automaticky otevře atlas. Po prvním přechodu zazní přibližně desetisekundová znělka, pokud byl film přehráván se zvukem. Znělka postupně dozní a při odchodu z atlasu se ztiší dříve. Při ztlumeném intru, přeskočení bez zvolení zvuku nebo opakovaném otevření atlasu se znělka nenačítá. Zvukový soubor `atlas-jingle-v1.mp3` se načítá místně.
