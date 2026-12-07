# Christmas Quest Aurora D30 – zadání závěrečné nezávislé revize

Zkontroluj vývojový kandidát [`e826e2e`](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/commit/e826e2e69bed597f2a22f4971047d115f185882d). Výchozí stav je [auditovaný D25](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/commit/d1a3c7a07e99b7fb59d1e0a4330da08bc1415354). [Souhrnný rozdíl D25 → D30](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/compare/d1a3c7a07e99b7fb59d1e0a4330da08bc1415354...e826e2e69bed597f2a22f4971047d115f185882d) obsahuje 28 změněných cest. Pracuj s přesným commitem a u každého výsledku uveď, jestli byl samostatně reprodukován, odkazuje na autorské CI, nebo zůstal neověřený.

| Otázka k přezkoumání | Co ověřit | Důkaz z vývoje |
|---|---|---|
| Fokus v Japonsku | Po přechodu klávesnicí je indikátor skutečně viditelný na herním plátně. | [Cílený retest D26](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47665901585), [Firefox](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47666218024). |
| Zvonek na Islandu | Po ztišení o 15 dB je běžný zvonek rozlišitelný od zvuku prvního tajemství. Pauza a ztlumení zastaví zvuk podle nastavení. | [Technické D27](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47674241308) a [poslech vlastníka](AUDIT_FINDINGS.md). Současný soubor je shodný s D27. |
| Otevření atlasu | Se zvukem jednou zazní původní rolničky v animaci trasy. Ověř ovládání mapy během animace, tichý start, opakování intra, odchod na Island a nástup podkresu při nedostupnosti obou videí. | [Cílené D30](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47764862174). Statická sada 577/577. |
| Kampaň a uložení | Osm odměn, jednorázové finále, návrat do rozehrané mise a obnovení slovníčku. Vyzkoušej ručně alespoň jednu část, v níž automatizace volá přímo herní engine. | [Chromium a WebKit](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47766123151), [Firefox s aktivním zvukovým výstupem](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47819717096/job/146630794799). |
| Přístup a publikační balík | V katalogu i při přímém otevření je běžný návštěvník u vývojářského zámku. Herní výstup odpovídá 130 povoleným a připnutým souborům včetně WebM a MP4 animace. | [CI D30](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/47764862174) a [kontrola publikačního balíku](PROJECT_STATE.md). |
| Média a fyzická zařízení | Zhodnoť chybějící údaje o původu grafiky a případných externích vstupech filmů. Zapiš výsledky reálného Safari na iPhonu nebo iPadu a Chromu na Androidu, pokud jsou dostupné. | [Registr médií](ASSET_REGISTRY.md), [mapa grafiky](V1_IMAGE_SOURCE_MAP.md) a [protokol pro zařízení](AUDIT_FINDINGS.md). |

## Reprodukce na plném klonu

Pro přípravu výstupu použij Node 24 a plnou historii Git. Publikační kontrola potřebuje historické připnuté commity. Spouštěj v samostatném pracovním adresáři pro revizi.

```bash
git switch --detach e826e2e69bed597f2a22f4971047d115f185882d
git rev-parse HEAD
node tools/build-cq-modular.cjs --check
node tools/cq-context-guard.cjs
node tools/build-lsh-pages-preview.cjs
```

Po sestavení porovnej SHA-256 `language-skills-hub/konverzace/christmas-quest/index.html` s hodnotou `c4bd3e4165752badf94f334b5564769a0323e26415336691fa24d8ea28027cc7`. Postup pro běh celé kampaně a rozdíl ve zvukovém výstupu Firefoxu jsou popsané ve výše uvedených bězích CI.

## Čas průchodu

Na soukromém D30 začni s prázdným postupem a zaznamenej jazyk, úroveň, režim Single nebo Pair a zařízení. Měř od kliknutí na **Begin expedition** po zobrazení závěrečné sbírky. Zahrň čtení, rozhodování, nápovědy a přehrávání filmů stejně jako při běžné hře. Zvlášť zapiš přerušení a místo, kde se průchod nejvíc zdržel. Výsledek porovnej s cílem 45 minut. Čas zkoušky vlastníka či kolegy eviduj jako zkoušku nanečisto. U případné pozdější výukové zkoušky použij anonymní záznam.

## Výstup oponenta

U každého nálezu uveď závažnost, dopad na hráče, kroky k reprodukci, prostředí a důkaz. Označ, které nálezy brání schválení vydání a které mohou počkat. Zaznamenej výsledek pro osm kritérií Gate A podle [akceptační matice](ACCEPTANCE_MATRIX.md) a svůj závěr pro Gate B. Fyzické zkoušky a skutečný čas průchodu jsou k doložení. Schválení vydání a cílový režim přístupu rozhodne vlastník.
