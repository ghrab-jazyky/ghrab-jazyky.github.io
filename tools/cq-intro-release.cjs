'use strict';

// Christmas Quest intro v1.2 candidate identities for Pages and regression checks.
const files=Object.freeze({
  "game": "language-skills-hub/konverzace/christmas-quest/index.html",
  "player": "language-skills-hub/konverzace/christmas-quest/intro-v1.2.html",
  "mp4": "language-skills-hub/konverzace/christmas-quest/intro-v1.2.mp4",
  "webm": "language-skills-hub/konverzace/christmas-quest/intro-v1.2.webm",
  "finaleMp4": "language-skills-hub/konverzace/christmas-quest/finale-v1.mp4",
  "finaleWebm": "language-skills-hub/konverzace/christmas-quest/finale-v1.webm",
  "parolAtlasMp4": "language-skills-hub/konverzace/christmas-quest/parol-atlas-v1.mp4",
  "parolAtlasWebm": "language-skills-hub/konverzace/christmas-quest/parol-atlas-v1.webm",
  "introAudioPrime": "language-skills-hub/konverzace/christmas-quest/intro-audio-prime.mp3",
  "atlasJingle": "language-skills-hub/konverzace/christmas-quest/atlas-jingle-v1.mp3",
  "changelog": "language-skills-hub/data/teacher-changelog.json",
  "version": "language-skills-hub/version.json"
});
const sha256=Object.freeze({
  "game": "2f8e42bbb640e93627e0d1dbbd7e45ad4cb58130e7becfdddd1b463154e2bc0f",
  "player": "aa4e47e435c087f92e4367a660ebbec1236511e2db83bb872488aec8a4af4566",
  "mp4": "3c31e3b8bb7b6691ed39da9bd03f9d818731c8c3b28cba92f1e192a6413479e6",
  "webm": "feaa566c729f6d950f218b46b021238ac85a8300abc37c35dbeec335f98d56be",
  "finaleMp4": "2473fe0b0b62323f02896947056db0edcc7e8a6a6568853b14b67eaf4e07e0ba",
  "finaleWebm": "60b729b880c95c3cc13dc224c44a2709e4c26332ca4c678b8a0048de58f3439d",
  "parolAtlasMp4": "bad0897811cd4f621819d94e0955bac1fe06ae8eea4a50f68d1c5905ffc11fce",
  "parolAtlasWebm": "07015b97e42aacb6813450ac10b1df65913e97a4938fedffca2c7c4b81f933cb",
  "introAudioPrime": "7a1677bbe28e45e514f41fb8bb558461bcebee2d9b4adaaf4caced5bf886750f",
  "atlasJingle": "c1da5b40589911e21ffc9d1ea342aeb5bd19e58b6b157e5a9702a0b732f8c84b",
  "changelog": "b7ca87a29b05f43be22e6a51cf8d54a6ebf236647d8fb363a7ebecd4ea6f9c60",
  "version": "36e63cab3d3e5cf7ce32301f816ae0e4a297afa5e05e17da9c76c44ead03611a"
});
const historicalCommit='ebc0b08961aede42133271f5d98c57cc78f1437a';
const historicalGameSha256='0ff699ed43cef8d93f319c21031b671fcaea91811bbd8f718251fb3a0dc52939';
const publicPaths=Object.freeze([files.game,files.player,files.mp4,files.webm,files.finaleMp4,files.finaleWebm,files.parolAtlasMp4,files.parolAtlasWebm,files.atlasJingle,files.introAudioPrime]);
// The Japan navigation hotfix supersedes only the game and catalog manifest.
const japanHotfix=Object.freeze({
  game:'6215454acfa326e9d06470ec5939df335d0165de441f8d5505495478f1155b8a',
  japanDocument:'79b05bd6ac37cdbccf688d66ff64fc367a408b5a511eb8831e9417863e212ead',
  version:'8e296cd693794a7afb6bfe9b9e7fdfef6235d2305a499b37fe863eb38d6f66cf'
});
// This manifest includes the independently certified CL-CRISIS typography update.
const sceneViewRelease=Object.freeze({
  game:'c03da68af5de1d38d9aa70ff80465867aca97d0f99bc3be34691baa9ae52f0d3',
  version:'bcc65364b5d4d07ec23833dec2ac81a704864763bbcf6026f81ebc4d588399dc'
});
const instructionsRelease=Object.freeze({
  game:'eed0b56d3c47b6bffdb1d91dd6ea0cf3d7bef7cd8051cd1d833e7ca6db273ed6',
  version:'63fd9933b09714927e404f1d4493514a4da8a87e7260f7a6f39e78940d660faa'
});
const localeRelease=Object.freeze({
  game:'dbcd994d7d0003ca83a17302cde54e414026bac76b615b3fc146c0952a4d56ac',
  version:'53619dc0bec4ef02f1242377f2c499b5a25ca161e2b519ef38d5805b4d59b772',
  australiaDocument:'710093b553bc10825d9a9bc9ad0a9694c461f208895cff178d660f5ec13d66ca'
});
// Preserve the independently released teacher changelog.
const currentSha256=Object.freeze({...sha256,game:localeRelease.game,version:localeRelease.version,changelog:'284450b929190ae64bb95a1f9b8019fc1deb8401d104e355284db7572442f2cd'});
module.exports={files,sha256,currentSha256,japanHotfix,sceneViewRelease,instructionsRelease,localeRelease,historicalCommit,historicalGameSha256,publicPaths};
