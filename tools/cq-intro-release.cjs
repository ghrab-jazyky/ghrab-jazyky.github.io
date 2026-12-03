'use strict';

// Christmas Quest intro v1.2 candidate identities for Pages and regression checks.
const files=Object.freeze({
  "game": "language-skills-hub/konverzace/christmas-quest/index.html",
  "player": "language-skills-hub/konverzace/christmas-quest/intro-v1.2.html",
  "mp4": "language-skills-hub/konverzace/christmas-quest/intro-v1.2.mp4",
  "webm": "language-skills-hub/konverzace/christmas-quest/intro-v1.2.webm",
  "finaleMp4": "language-skills-hub/konverzace/christmas-quest/finale-v1.mp4",
  "finaleWebm": "language-skills-hub/konverzace/christmas-quest/finale-v1.webm",
  "changelog": "language-skills-hub/data/teacher-changelog.json",
  "version": "language-skills-hub/version.json"
});
const sha256=Object.freeze({
  "game": "f055aac41b4ba55a77a09fb0aa1bd9936691a885648d7e4be3178f67dbae63e0",
  "player": "715a3c09f3644483b220b6c00ff9a151cf0900944f0193a74a5f13d8c51c0b16",
  "mp4": "7e3d62e2efddabb44017501f305c305595b0716429cc0c58f3c22382fbc76cd7",
  "webm": "3565351c609a7c6a2b016939b2226b7c6938c8a9b23912ac096bc03996d8d4d3",
  "finaleMp4": "2473fe0b0b62323f02896947056db0edcc7e8a6a6568853b14b67eaf4e07e0ba",
  "finaleWebm": "60b729b880c95c3cc13dc224c44a2709e4c26332ca4c678b8a0048de58f3439d",
  "changelog": "b7ca87a29b05f43be22e6a51cf8d54a6ebf236647d8fb363a7ebecd4ea6f9c60",
  "version": "81dbc71e6b536316e493884c63a7d96713feba2a6eab3753bb42d76db8f389e6"
});
const historicalCommit='ebc0b08961aede42133271f5d98c57cc78f1437a';
const historicalGameSha256='0ff699ed43cef8d93f319c21031b671fcaea91811bbd8f718251fb3a0dc52939';
const publicPaths=Object.freeze([files.game,files.player,files.mp4,files.webm,files.finaleMp4,files.finaleWebm]);
module.exports={files,sha256,historicalCommit,historicalGameSha256,publicPaths};
