'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('Launch candidate is dormant, independently gated and uses exact original LUMI artwork',()=>{
 const app=read('assets/whats-new-app.js'),hub=read('assets/hub.js'),game=read('konverzace/christmas-quest/index.html');
 a.match(app,/const CQ_LAUNCH_AT=null;/,'Separate owner-approved activation required');
 a.match(app,/publicRelease!==true/);
 a.match(app,/options\?\.christmasQuestPublic===true/);
 a.match(app,/CQ_DURATION_MS=14\*CQ_DAY_MS/);
 a.match(hub,/function isChristmasPreview\(e\)\{return e\.id==='cl-christmas-quest'\}/,'Developer lock remains active');
 a.match(hub,/LSHWhatsNew\.offerInitial\(goToChooser\)/,'No public-release capability supplied by locked catalog');
 const original=game.match(/"assets\/lumi-elf\.webp":"data:image\/webp;base64,([A-Za-z0-9+/=]+)"/);
 a.ok(original);a.deepEqual(fs.readFileSync(path.join(root,'assets/cq-launch-lumi.webp')),Buffer.from(original[1],'base64'));
 a.match(read('assets/whats-new.css'),/dialog\.cq-launch-dialog/);
});
