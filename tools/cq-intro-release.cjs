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
  "auroraS01": "language-skills-hub/konverzace/christmas-quest/audio/S01_nalez.mp3",
  "auroraS03": "language-skills-hub/konverzace/christmas-quest/audio/S03_chyba.mp3",
  "auroraS04": "language-skills-hub/konverzace/christmas-quest/audio/S04_artefakt.mp3",
  "auroraA1": "language-skills-hub/konverzace/christmas-quest/audio/A1_zimni_prostredi.mp3",
  "auroraI02": "language-skills-hub/konverzace/christmas-quest/audio/I02_kroky_snih.mp3",
  "version": "language-skills-hub/version.json",
  "modImage_ba00e5ade1f03f20cea5043a9b471f221f03b6c9bb7c55dcdec41d6489e8952c": "language-skills-hub/konverzace/christmas-quest/media/images/ba00e5ade1f03f20cea5043a9b471f221f03b6c9bb7c55dcdec41d6489e8952c.jpg",
  "modImage_a08a4a34914b02a361daa28933e7bb460874b887b507f88d355c5ca05aebe325": "language-skills-hub/konverzace/christmas-quest/media/images/a08a4a34914b02a361daa28933e7bb460874b887b507f88d355c5ca05aebe325.jpg"
});
const sha256=Object.freeze({
  "game": "0d1ec0e3586424f3aaa3fe735a9d6ba50f9d95c09bf68e51b906f0dbb602346e",
  "player": "9e5f0cbec024b6b2385fc81a107c07ba1a9ac6ecc0b87c22c0a0e58c9facb1f7",
  "mp4": "3c31e3b8bb7b6691ed39da9bd03f9d818731c8c3b28cba92f1e192a6413479e6",
  "webm": "feaa566c729f6d950f218b46b021238ac85a8300abc37c35dbeec335f98d56be",
  "finaleMp4": "2473fe0b0b62323f02896947056db0edcc7e8a6a6568853b14b67eaf4e07e0ba",
  "finaleWebm": "60b729b880c95c3cc13dc224c44a2709e4c26332ca4c678b8a0048de58f3439d",
  "parolAtlasMp4": "bad0897811cd4f621819d94e0955bac1fe06ae8eea4a50f68d1c5905ffc11fce",
  "parolAtlasWebm": "07015b97e42aacb6813450ac10b1df65913e97a4938fedffca2c7c4b81f933cb",
  "introAudioPrime": "7a1677bbe28e45e514f41fb8bb558461bcebee2d9b4adaaf4caced5bf886750f",
  "atlasJingle": "c1da5b40589911e21ffc9d1ea342aeb5bd19e58b6b157e5a9702a0b732f8c84b",
  "changelog": "b7ca87a29b05f43be22e6a51cf8d54a6ebf236647d8fb363a7ebecd4ea6f9c60",
  "auroraS01": "3e71d9217fa2822fb78853dad486b8d5a4a5c05a501dbbc6fbde60c1bbf1345c",
  "auroraS03": "c1daf58eb52af75c739e64a2b5d9caac0753688b8ed69e045f6ee7ec6447d895",
  "auroraS04": "3c03557098e93e667f67af07efab257e18251f1b1641e920eb3ab637925d778c",
  "auroraA1": "a37e49d4bb8d83fede0000c084ae38c9da390ee204c0a66f7897fa5fe95a2e89",
  "auroraI02": "7338fe22a45b0c141c3a38320c9b481cadcae269f9d8a22323246a6e0e4da5cb",
  "version": "2f1753f09098cb98d8e6ab2840c56fa3f66908b8a7e91e8bb82d151734d10520",
  "modImage_ba00e5ade1f03f20cea5043a9b471f221f03b6c9bb7c55dcdec41d6489e8952c": "ba00e5ade1f03f20cea5043a9b471f221f03b6c9bb7c55dcdec41d6489e8952c",
  "modImage_a08a4a34914b02a361daa28933e7bb460874b887b507f88d355c5ca05aebe325": "a08a4a34914b02a361daa28933e7bb460874b887b507f88d355c5ca05aebe325"
});
const historicalCommit='ebc0b08961aede42133271f5d98c57cc78f1437a';
const historicalGameSha256='0ff699ed43cef8d93f319c21031b671fcaea91811bbd8f718251fb3a0dc52939';
const publicPaths=Object.freeze([files.game,files.player,files.mp4,files.webm,files.finaleMp4,files.finaleWebm,files.parolAtlasMp4,files.parolAtlasWebm,files.atlasJingle,files.introAudioPrime,files.auroraS01,files.auroraS03,files.auroraS04,files.auroraA1,files.auroraI02,...Object.keys(files).filter(k=>k.startsWith('modImage_')).map(k=>files[k])]);
module.exports={files,sha256,historicalCommit,historicalGameSha256,publicPaths};
