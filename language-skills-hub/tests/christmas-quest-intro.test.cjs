'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const release=require('../../tools/cq-intro-release.cjs');
const cq=require('./cq-r9-exact-successor.cjs');
const log=require('./cq-r9-changelog.cjs');

const read=file=>fs.readFileSync(path.resolve(__dirname,'../..',file));

test('The approved cinematic and locked game have exact release hashes',()=>{
 for(const [kind,file] of Object.entries(release.files)){
  assert.equal(cq.sha(read(file)),release.sha256[kind],kind);
 }
 assert.equal(cq.assertLive(),true);
 assert.equal(log.assertIntro(read(release.files.changelog).toString()),true);
 const clip=read(release.files.mp4);
 assert.equal(clip.toString('ascii',4,8),'ftyp');
 assert.equal(read(release.files.webm).readUInt32BE(),0x1a45dfa3);
});

test('The player uses local media, explicit playback and a hash-only policy',()=>{
 const player=read(release.files.player).toString();
 const policy=cq.policy(player);
 const tags=[...player.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)];
 assert.equal(tags.length,2);
 for(const [,tag,content] of tags)assert.ok(policy.includes(cq.token(content)),tag);
 assert.match(policy,/media-src 'self'; connect-src 'none'/);
 assert.doesNotMatch(policy,/unsafe-inline|unsafe-eval/);
 assert.match(player,/<video [^>]+muted playsinline preload="none" [^>]+data-src-webm="intro-v1\.2\.webm" data-src-mp4="intro-v1\.2\.mp4"/);
 assert.doesNotMatch(player,/\b(?:src|href)="https?:/);
 assert.doesNotMatch(player,/id="begin"/);
});
