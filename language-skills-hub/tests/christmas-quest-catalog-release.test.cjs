'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p)),json=p=>JSON.parse(read(p));
const id='cl-christmas-quest',pin='e9828d143b57fe2f5069d513a21a566b53250d83a6313199636e99e60dbec31e';
test('Christmas Quest registered as second isolated interactive game; existing card integrity and catalog counts',()=>{
 const cards=json('data/cards.json'),version=json('version.json'),i18n=json('data/catalog-i18n.json');const e=cards.entries.find(x=>x.id===id);
 assert.equal(cards.entries.length,36);assert.equal(new Set(cards.entries.map(x=>x.id)).size,36);
 assert.equal(cards.entries.filter(x=>x.skill==='konverzace').length,25);assert.equal(cards.entries.filter(x=>x.skill==='cteni').length,5);assert.equal(cards.entries.filter(x=>x.skill==='poslech').length,6);
 assert.equal(cards.entries.reduce((n,x)=>n+x.languages.length*x.levels.length,0),750);assert.equal(version.topicCount,36);assert.equal(version.variantCount,750);
 assert.deepEqual(cards.entries.filter(x=>x.cardType==='interactive-language-game').map(x=>x.id).sort(),[id,'cl-city-quest-f2'].sort());
 assert.equal(e.relative,'konverzace/christmas-quest/index.html');assert.equal(e.skill,'konverzace');assert.equal(e.lockSource,null);assert.deepEqual(e.languages,['en','es','de','fr']);assert.deepEqual(e.levels,['A1','A2','B1','B2','C1','C2']);
 assert.deepEqual(Object.keys(i18n.entries[id]).sort(),['cs','de','en','es','fr']);assert.equal(Object.keys(i18n.entries).length,36);
 assert.equal(Object.keys(version.contentHashes).length,36);assert.equal(version.contentHashes[id],pin);
 for(const c of cards.entries)assert.equal(crypto.createHash('sha256').update(read(c.relative)).digest('hex'),version.contentHashes[c.id],c.id);
 const html=read(e.relative).toString('utf8');assert.match(html,/data-lsh-topic-id="cl-christmas-quest"/);assert.match(html,/lsh\.cq\.progress\.v2/);assert.match(html,/connect-src 'none'/);
 const hub=read('assets/hub.js').toString('utf8'),lock=read('assets/temporary-test-lock.js').toString('utf8');
 assert.match(hub,/cs:'Interaktivní hra'/);
 assert.match(hub,/isChristmasPreview/);assert.match(hub,/share\.disabled=true/);
 assert.match(lock,/christmas\?'Christmas Quest je zatím ve vývoji'/);
 assert.match(html,/data-cq-access="locked"/);assert.match(html,/type="application\/x-cq-gated" id="cqGatedRuntime"/);
 const script=html.match(/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/)[1];
 assert.equal(crypto.createHash('sha256').update(script).digest('base64'),'j3khO/nKW4VFJ3I9IuZ91OvZhXQbibYAQJ2762xI7Ds=');
 assert.match(html,/lsh:temporary-test-lock:developer:v1/);assert.doesNotMatch(html.slice(0,html.indexOf('<title>')),/unsafe-inline|unsafe-eval/);
 assert.equal(cards.gradedTestsEnabled,false);assert.equal(version.gradedTestsEnabled,false);assert.equal(version.officialGradesEnabled,false);
});

const expectedSummaries={
  "cs": "Interaktivní jazyková hra. Poznej vánoční tradice Islandu, Mexika, Španělska, Filipín, Kolumbie, Japonska, Austrálie a Etiopie. Osm hratelných misí ve vývojářském náhledu. EN/ES/DE/FR, A1–C2.",
  "en": "Discover Christmas traditions in Iceland, Mexico, Spain, the Philippines, Colombia, Japan, Australia and Ethiopia. Eight playable missions in the developer preview. EN/ES/DE/FR, A1–C2.",
  "es": "Descubre las tradiciones navideñas de Islandia, México, España, Filipinas, Colombia, Japón, Australia y Etiopía. Ocho misiones jugables en la versión preliminar para desarrolladores. EN/ES/DE/FR, A1–C2.",
  "de": "Entdecke Weihnachtstraditionen in Island, Mexiko, Spanien, auf den Philippinen, in Kolumbien, Japan, Australien und Äthiopien. Acht spielbare Missionen in der Entwicklervorschau. EN/ES/DE/FR, A1–C2.",
  "fr": "Découvre les traditions de Noël en Islande, au Mexique, en Espagne, aux Philippines, en Colombie, au Japon, en Australie et en Éthiopie. Huit missions jouables dans l’aperçu de développement. EN/ES/DE/FR, A1–C2."
};
test('R7 exact protected runtime, approved R4 catalogue summaries, standalone vocabulary and no new requests',()=>{
 const cards=json('data/cards.json'),i18n=json('data/catalog-i18n.json'),e=cards.entries.find(x=>x.id===id),html=read(e.relative).toString('utf8');
 assert.equal(e.summary,expectedSummaries.cs);for(const [lang,summary] of Object.entries(expectedSummaries))assert.equal(i18n.entries[id][lang].summary,summary);
 assert.match(html,/KEY='lsh\.cq\.progress\.v3',LEGACY_KEY='lsh\.cq\.progress\.v2'/);
 assert.match(html,/initialized\.v1/);assert.match(html,/migration-source\.v1/);
 assert.doesNotMatch(html,/<script[^>]*\bsrc\s*=|card-bridge\.js|card-vocabulary\.js|indexedDB/);
 assert.match(html,/id="grandFinale"/);assert.match(html,/connect-src 'none'/);
 assert.equal(json('data/teacher-changelog.json').latestAnnouncementSequence,15,'public history remains unchanged until approval');
});
