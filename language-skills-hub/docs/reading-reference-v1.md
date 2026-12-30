# Reading Lab · referenční verze Asteroidů v1

Značka v Gitu `reading-asteroids-reference-v1` zachycuje pracovní referenční verzi včetně ovládání, generovaných souborů a testů. Stav nasazení se sleduje zvlášť. Výchozí produkční revize byla `12e0f86387d1126b6de704e60b29fe3ad1c047a4`.

## Co zachovat

- Profil `rl-asteroids` odpovídá tématu `asteroids-planetary-defence`. Pokrývá EN, ES, DE a FR od A1 do C2. Celkem jde o 24 variant, 360 úloh, 969 chybných možností a 1 689 stavů včetně nezodpovězených úloh.
- Procvičování uchovává první skóre. Po chybě zobrazí strategii. Nový pokus vymaže jen volbu u dané otázky. Otevření rozboru zpřístupní důkaz a zavření ho opět skryje. Při neplatné sadě zpětné vazby musí zůstat dostupné původní vysvětlení. Sekce Think further se v procvičování nezobrazuje.
- V testu je reflexe dobrovolná a nebodovaná. Po odevzdání jsou odpovědi uzamčené a rozbor volitelný. Před přiřazením známky se procenta zaokrouhlují na celá čísla, půl nahoru. Dolní hranice známek 1 až 4 jsou 88, 74, 59 a 44 %. Pro učitele zůstává PDF, kopírování, označitelný text a CSV.
- Text a úlohy jsou oddělené podle tématu, jazyka a úrovně. ID otázky je jedinečné jen uvnitř karty. Ukládání odpovědí a poznámek musí zachovat dosavadní klíče.
- Při nedostatku místa jsou dostupné šipky a posun prstem. V obou režimech ověřit změnu orientace s rozpracovanou odpovědí. Kontrolovat 44 px u tlačítek navigace a zpětné vazby.
- Přesné kontrolní součty zdroje, manifestu PDF a vydaných souborů rozhraní jsou v `tools/asteroids-practice-release.cjs` v kořeni repozitáře. Původní certifikovaný zdroj tiskových materiálů zůstává zachovaný.

## Pilotní převod Can Mistakes Help Us Learn?

Profil `rl-can-mistakes` používá klíč `can-mistakes-help-us-learn`. Procvičování nadále čte odpovědi v relaci pod verzí `v4.3`. Při načtení se odpovědi nemažou. Test `tests/reading-mistakes.test.cjs` ověřuje původní data a slovník a prochází 24 variant se 360 otázkami, 960 chybnými volbami a 360 možnostmi vynechat otázku. Celkem ověřuje 1 680 stavů.

Při revizi českých vysvětlení porovnávat konkrétní znění otázky a citaci v daném jazyce. Otázky na stejné pozici se mezi jazyky liší. PDF s výsledkem vytváří aplikace po odevzdání testu. Předem připravené pracovní listy Asteroidů mají vlastní nastavení v katalogu.

## Plastic in Our World

Profil `rl-plastic-ocean` zachovává klíč `plastic-ocean-and-our-choices` a verzi odpovědí `v2`. Všech 24 variant obsahuje celkem 360 úloh a 1 038 chybných možností. Spolu s vynechanými odpověďmi jde o 1 758 stavů. Například v A1 se německý text odehrává u jezera a ostatní u moře. U vyšších úrovní se mezi jazyky liší i počet odstavců.

## An Email from a Friend

Profil `rl-email-friend` používá klíč `an-email-from-a-friend` a zachovává odpovědi ve verzi `v2`. Ve 24 variantách je 360 otázek a 969 chybných možností. Včetně vynechaných odpovědí se ověřuje 1 689 stavů.

Přímá adresa vede na `cteni/email-friend/index.html`. Katalog používá také `r11/variant-copies/rl-email-friend.html` podle pole `lockSource`. Oba soubory musejí být totožné. Při každé další změně zkontrolovat obě cesty včetně odkazu s uzamčeným jazykem a úrovní. Sestavení Pages ověřuje shodu obou kopií u všech čtecích karet s tímto polem.

## Instant Messages

Profil `rl-instant-messages` zachovává klíč `instant-messages` a odpovědi ve verzi `v2`. Přímá karta a kopie v `r11/variant-copies/` musí být totožné. Kontroly pokrývají 24 variant, 360 otázek, 1 008 chybných možností a 1 728 stavů včetně vynechaných odpovědí.

Všech pět karet používá společný profil pro procvičování i test. Dohromady obsahují 120 variant a 1 800 otázek. Nabídka předem připravených pracovních listů v katalogu zůstává samostatná.

## Jak připravit další téma

1. Soubor `scripts/reading-profiles.json` mapuje ID katalogu na TOPIC_ID procvičování. Režim `legacy` zachovává stávající funkce. Režim `reference` zapíná profil procvičování a testu včetně navigace. Volitelné pole `catalog` řídí odděleně nabídku učitelských funkcí a tiskových PDF. Rozsah jazyků, úrovně a cesta jsou v `data/cards.json`.
2. Připravit HTML karty, napojení sdílených skriptů, ovládací prvky, zdroje důkazů a vlastní sadu vysvětlení. U každé možnosti zkontrolovat význam nápovědy. Samotné přepnutí režimu tento obsah nevytvoří.
3. Po doplnění profilu spustit generátor s `--write`. Ověří zdroj a vytvoří registr v jádře i katalogu a odpovídající offline balíčky. Přímé úpravy generovaných částí se při příštím sestavení přepíšou.
4. V testech doplnit očekávaný seznam schválených témat a ponechat kontrolu dosud nepřevedených karet. Porovnat rozdíly proti značce v1, prověřit bodování, obsah a izolaci odpovědí. Změny kontrolních součtů pro vydání vyžadují kontrolu skutečných rozdílů.
5. Registr je součástí `reading-core.js`, jednoho z devíti vstupů do kontrolního součtu tiskových materiálů. Pokud se mění jen registr, ověřit původní záznamy všech 96 PDF a přepočítat `sourceSha256` podle `scripts/verify-reading-print-assets.cjs`. Ověřit shodu také s kontrolou inventáře v `lsh-pages-publication-preflight.yml`.

## Ověření

Následující příkazy se spouštějí v adresáři `language-skills-hub` s Node.js 24.

```sh
node scripts/reading-profiles.cjs --check
node --test tests/reading-mistakes.test.cjs tests/reading-profiles.test.cjs tests/ra09-reference.test.cjs tests/smart-feedback-asteroids-f6.test.cjs
```

Pro prohlížečové testy musí webový server na 127.0.0.1 portu 8765 obsluhovat kořen repozitáře a Playwright musí mít k dispozici Chromium a WebKit.

```sh
node --test --test-concurrency=1 tests/ra07-runtime.browser.test.cjs tests/asteroids-touch.browser.test.cjs tests/smart-feedback-asteroids-f6.browser.test.cjs
```

Před publikací spustit také sestavení z čistého pracovního stromu s úplnou historií příkazem `node tools/build-lsh-pages-preview.cjs` v kořeni repozitáře. Sestavení samo nic nepublikuje.
