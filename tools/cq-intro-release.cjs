'use strict';

// Christmas Quest intro v1.2 candidate identities for Pages and regression checks.
const auroraAudio=Object.freeze({
  auroraA1: 'language-skills-hub/konverzace/christmas-quest/audio/A1_zimni_prostredi.mp3',
  auroraA2: 'language-skills-hub/konverzace/christmas-quest/audio/A2_teple_prostredi.mp3',
  auroraI01: 'language-skills-hub/konverzace/christmas-quest/audio/I01_zvonek.mp3',
  auroraI02: 'language-skills-hub/konverzace/christmas-quest/audio/I02_kroky_snih.mp3',
  auroraS01: 'language-skills-hub/konverzace/christmas-quest/audio/S01_nalez.mp3',
  auroraS02: 'language-skills-hub/konverzace/christmas-quest/audio/S02_splneno.mp3',
  auroraS03: 'language-skills-hub/konverzace/christmas-quest/audio/S03_chyba.mp3',
  auroraS04: 'language-skills-hub/konverzace/christmas-quest/audio/S04_artefakt.mp3',
  auroraS05: 'language-skills-hub/konverzace/christmas-quest/audio/S05_razitko.mp3',
  auroraS06: 'language-skills-hub/konverzace/christmas-quest/audio/S06_tajemstvi.mp3',
  auroraS07: 'language-skills-hub/konverzace/christmas-quest/audio/S07_dopis.mp3',
});
const files=Object.freeze({
  ...auroraAudio,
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
const publicPaths=Object.freeze([files.game,files.player,files.mp4,files.webm,files.finaleMp4,files.finaleWebm,files.parolAtlasMp4,files.parolAtlasWebm,files.atlasJingle,files.introAudioPrime,...Object.values(auroraAudio)]);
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
const audioRelease=Object.freeze({
  game: '63a796470923547aa567d77c35d3840ad4e01136a453a3542c41addaf6798e08',
  version: 'd5c2a365b0eb156d0e97af4c0e70c0c8150c211ab64447f3919886e5ed87fcc4',
  childDocuments: Object.freeze({
    CQ_CO_DOCUMENT: '8979f5c3a15c5c00f1fc306965227885603f4b8522b01d8413a6a23ba971cf00',
    CQ_JP_DOCUMENT: '093436c54a82f65e34775bb87efe09a5288fb63ced83fcc9d2efcf239c7ccefe',
    CQ_AU_DOCUMENT: '59d6921c94f9aa7d879a5241e6179958b833a87826cde65f698ee22f4cb1fb6f',
    CQ_ET_DOCUMENT: '927ca20871f76636572ec238bd83d6d1611655ef159aab0439e6e2db4b1cd4ca',
  }),
  audio: Object.freeze({
    auroraA1: 'a37e49d4bb8d83fede0000c084ae38c9da390ee204c0a66f7897fa5fe95a2e89',
    auroraA2: '49aeeee10acbff0b746725518f31039b9ba8a9d06be0b87ed7e3823b293e363a',
    auroraI01: 'c4dc0f3c3614367a8bcd457459da1ede4c5df290d0ddc055bd9eddb9be0759b6',
    auroraI02: '7338fe22a45b0c141c3a38320c9b481cadcae269f9d8a22323246a6e0e4da5cb',
    auroraS01: '3e71d9217fa2822fb78853dad486b8d5a4a5c05a501dbbc6fbde60c1bbf1345c',
    auroraS02: 'aa74e2c20595a5f5ab717eb6403d6e1ee6885db4166286f89b1b8655bda0a6df',
    auroraS03: 'c1daf58eb52af75c739e64a2b5d9caac0753688b8ed69e045f6ee7ec6447d895',
    auroraS04: '3c03557098e93e667f67af07efab257e18251f1b1641e920eb3ab637925d778c',
    auroraS05: 'cfa30a0bce7f553bb7cd28e4332ec3e31ef800c6f536b8e8a3102c3b18c2935a',
    auroraS06: 'd087b23489905ad4ab9aebbe480b98d2fad58b0158e46008f76a61d668e7572e',
    auroraS07: 'feae3757949f4f722901b3f21f19b4fbe31362abc4e42dd28e06223198dbe89b',
  })
});
const passportRelease=Object.freeze({
  game:'32b8ca5d14678e410b3f991cc4ca186fd1237d0f6108a55ce336d405fa09ea2c',
  version:'4c139ca5f32ea8953d30250facd8acf1e1a21fe2bed3469cfc8bb984dc3d5387'
});
const mexicoSceneRelease=Object.freeze({
  game:'dcad37fcbe35285219de0a48a1b9980dcd8ef9bcc324fc2543a2e62e01aa7eed',
  version:'09f8d10906c4ec883de97592caf0ea7ba9ed59de3de585242359e32ba3d20670'
});
const chapterPlayRelease=Object.freeze({
  game:'50b21f22c5bb26d255b90ec10db5694dafd1abc120b7beac258291e47e54f160',
  version:'002d443beccfef07e55233041e7cc51faea7f4a7110823ab5c33ddac0c5cace3',
  colombiaDocument:'11012687905ee4b7c4e09dfb05f266095dec9a4fba16be6d6899ddd5edd8cfd7',
  japanDocument:'cbfdfd98223530fcd752212224684431d13e368fa7f8107b89bbe28214774f6c',
  australiaDocument:'f2bd16e6aea861a292a2bdb43d73029d81b1ccc5bb2d6d7b717271e31339ed1b'
});
const colombiaCompletionRelease=Object.freeze({
  ...chapterPlayRelease,
  game:'f26019f641ef8fea4c7effcb789bb933f66446a5739b7bb94a115b2d6ad02901',
  version:'cf8669ea234cb81cde44faef35cb968fc9f7b89a771a67ec1a9b03b97a606c76',
  colombiaDocument:'9159bf22c9a5690abe48a219988c004abf6cf46407c8ef94f2c0f0871431f200'
});
const ethiopiaRouteRelease=Object.freeze({
  ...colombiaCompletionRelease,
  game:'d1d7abb244ad4c94cb030151075a713b5fab2b894023da10d71529e36ae4b57a',
  version:'2f8147b101196ca37a6f42085b5a02f7d182a78a9ccbc9479af9d598fe882ee6',
  ethiopiaDocument:'34c4dd1d33add085ceee7a7c560603f3563d15077a46eacd6f542e5a3815a4b3'
});
const ethiopiaDirectPlayRelease=Object.freeze({
  ...ethiopiaRouteRelease,
  game:'d9a77e22be15ccde096433cc78db30d7045517e5b6f82169b6fef91030be0b43',
  version:'346aad3a29f7fbb9091169c1327133d4181239774b21a9f332353eda3bb073f0',
  ethiopiaDocument:'f8691a0a1911ac1168c42e379178d31cf21ccced4fd6435100cca473ee1be773'
});
const deviceLayoutRelease=Object.freeze({
  game:'c7d534362dd2ed58b1553b566c19bca23436d909728a546b4cc12d0f9a9886db',
  version:'1e9920251584420b355878e746732300a149812c58e813bb2ee0b785a479aed9',
  colombiaDocument:'54fb2f111fad1220f36cb34e950f5b69ee153ad5065a1b55a24d6d2cf97ef73f',
  japanDocument:'6953e23b9c0d729e2c444b50c7827296be8db7793b2a6ca9fcc0a444d91d3d40',
  australiaDocument:'46c5e4607a66f64b1c0b5bc9168f4a2fc4c7933fe2353a008466a6b15edf9300',
  ethiopiaDocument:'9a519d4e2e6792f74859b1e04724250243dd129b30e2b3c21632fc4f3c56c70b'
});
const playerCopyRelease=Object.freeze({
  ...deviceLayoutRelease,
  australiaDocument:'b4744982aa5f351a879de28196d57086baa6d5108b353891a9f39aed33c7a518',
  game:'aa32c1d5787777571d49b593b88e3ec20b5d2a91ffdde1ef7651f1282c1cd53e',
  version:'6243ffe646046b40a9daf2c14190298afb61c841b9bda2b405ec1d0094cd83f4',
  cards:'f82fe887a83c95eda693b94be44ce11a70332874f027b0828d8490e6881d106b',
  i18n:'268ccce14f97d2a031c428bcf74e89000ea87a47cfc8c3ebeb032f70b91a560d'
});
const publicRelease=Object.freeze({
  ...playerCopyRelease,
  game:'4af81f222507d2e30c05051230f965d4426fa870404a18d178507d5605d88eeb',
  version:'312ca2683839fd6aaadaab01b5f1b1b41ecd66748e46d7ce0680940583fdf702',
  hub:'53ba3a7563b542d221edda834e03d0a8b6dc793143a8f35a22bfc43759f95ad1',
  catalog:'844a20b18ce004920b1bf1fe5e3321269767da1322d5607fe9bda02e1b4c8a14'
});
const landscapeControlsRelease=Object.freeze({
  ...publicRelease,
  game:'2637bd89fc94d3359ddf234616286b98db58863dcb20b976eaa3ccc35b59255c',
  version:'21cfb3d63ca339657f99574dd65975022d827048ea8e1464e3bb3762c4e79f89'
});
const finaleScreenRelease=Object.freeze({
  ...landscapeControlsRelease,
  game:'c3affc996955cb79f1393f90f75aa213c8fb45cd7dc74b0f001cb126c929dc85',
  version:'38ac246994eca5997687836636b5cc6b7cea188b5d3bf6c7ebf120b05f03b96a'
});
const phoneLandscapeRelease=Object.freeze({
  ...finaleScreenRelease,
  game:'8f9b817c7683db5e655aba2df420e064d3b5fd0a932c49a625567af18f9dab2f',
  version:'2d60c9849d2ccbad483e2aaffd865feb3313e4a439dd3842c57e02d4bdd76221',
  colombiaDocument:'9f403c5983d4adec49d9b2b5896bcd5a7168ff79f3a53d21bca1ac9e89df051e'
});
const mobileStageRelease=Object.freeze({
  ...phoneLandscapeRelease,
  game:'9f941f2e151c4dce0770b92e6221bf90b3c17f1db39b7b5a9152a9d6fd7ec9c2',
  version:'fc8560555e0be7adbaae795a12c1caa040d19c05dd7582b268c85db1cc60cf07'
});
const mobileFullscreenRelease=Object.freeze({
  ...mobileStageRelease,
  game:'8f9ba5e481b179df9d4fcf123ded364a8ecf64b75a378f87334b9ae8e290c7b4',
  version:'d8791962ee2fabe62e598ddc1f81fc089a0381961b2d4594a4974fc5d8e9472b'
});
// Preserve the independently released teacher changelog.
const pictureAndJoystickRelease=Object.freeze({
  ...mobileFullscreenRelease,
  game:'c07bc3813975d1aee5539e6e33528e831863488a1df34139db34a1717fbc5f4c',
  version:'4de9562769930d0238706c6fe8f05551c753664a3e2b57a507fbaac92c9b6ed3',
  colombiaDocument:'4f51fb5e720798df36104dd162c5439707cca1ca10cba3b1c37c241cf4ce7f02'
});
const glowBurstPositionRelease=Object.freeze({
  ...pictureAndJoystickRelease,
  game:'9c715a00368be44e29cc6807b41089e2512a44d9e9ad7a9f466a0bfaaa9a621e',
  version:'b06f9c431f359560940d512f0e1bcd3c7f993df33e851d399404fa3eae5ed042',
  colombiaDocument:'6ec26582a55c6de85be9586ee4739ae32941de261e45f40952ebfb8b03ad35c4'
});
const roundJoystickRelease=Object.freeze({
  ...glowBurstPositionRelease,
  game:'9d52083059475b22018bc15c7b7fb8aade1c8b365849e27b384ec76ea67cb4fd',
  version:'7b3323c02093c549b7d5db90dbd8457e5a0a75cba4ea6e2cf27fec56f4a4d1d0',
  colombiaDocument:'ee8b1740dfd0ee76fae99332ffbd6832bd22f6b7685691a23b2bd22884bf193b'
});
const ethiopiaJoystickRelease=Object.freeze({
  ...roundJoystickRelease,
  game:'7c5618b63b9e0f256a482530b9c68dfcec0727a718821e55348d56c712eb4443',
  version:'2f05ee004b7d4e19b0536d89876777ea2158bfb6c7f045bddb9fdbcc6ddb0dcd',
  ethiopiaDocument:'74d2c6fcf86da7431d91691da7d5d86287ad6cff2afe8e16eda46401908c82f8'
});
const ethiopiaPulseLayoutRelease=Object.freeze({
  ...ethiopiaJoystickRelease,
  game:'32654dfaed388f91002e713677a7cfc0edee0e671ec665a38aa204c1199203e6',
  version:'9c4e28b0887ce99bb0d59bbb0f79e3def53d0c8e0b26619fff1511231c2ae1be',
  ethiopiaDocument:'97a2cf2c8a9f6f37d028b758b7e1d672ad93880efbe77cde4354288baee2f6df'
});
const sceneZoomRelease=Object.freeze({
  ...ethiopiaPulseLayoutRelease,
  game:'c4fc6d67361d1820d616abe044d2adf980c5b4c6ec7307cdacb43ba49853341e',
  version:'00a2c9b6a1b7e5f400c7658c3c4f8fdfea656fd9d8dd90ed8129213c36092bf1'
});
const classroomRelease=Object.freeze({
  ...sceneZoomRelease,
  game:'ffa5add45047cdec3c97691b69b2cec2ff0ba8c5db874fa58631ebbb7a6e276b',
  version:'cfd309a3769e8951377680a55d5be63115b715d23b0bbbd16b5165a72b886af4',
  player:'cd6d09ebb0a645c6c4f0aa734d88310c8807fd053bbc9c2da5835cef949a45f5',
  colombiaDocument:'3b422a4e1b9734093f87602208d2edcbec2164549a73ba62bc3ab74e736d6c3d',
  japanDocument:'b9073d7e924c05584013150b758d1ddfa4e513d0decd1727e79e3cca46f23a76',
  australiaDocument:'7422e38af804c972ace06d70757ce63c4e67539718de6586775e89a911f87c05',
});
const mobileInstructionsRelease=Object.freeze({
  ...classroomRelease,
  game:'6527b44e7fc7d07d34f2526f5230c3645615320f751ba590fc56f9698d3c41aa',
  version:'e6c41b905409ff94e6113f9cf6e6ae98c47b097b191151c8ad949e6807cc0bbd',
  colombiaDocument:'e2070173f6ab1ab0891adbb38049a1575e055c503495c77bfa556c011b248d33',
  japanDocument:'8e8fc39e62e02ffa51dea3e5dc172cd64e2a82d34476a287023e8740faee6efe',
  australiaDocument:'dcf779d9d533c85c225e5d85e47e994871c6c5d2677d4f7aad16093e54e66743',
  ethiopiaDocument:'3928420595e52d21614686a343bcafe2686901833635dafe2e6a230a8480425e'
});
const icelandDialogsRelease=Object.freeze({
  ...mobileInstructionsRelease,
  game:'e9861b2c5a512b79bd7d87f18d7df7d6d3641bceae60907882ccf15960f986b5',
  version:'a4d6eb41fe4cec371658d2857b8ff9123aa7f186e427ebf4c302708caef93e40',
  colombiaDocument:'e2070173f6ab1ab0891adbb38049a1575e055c503495c77bfa556c011b248d33',
  japanDocument:'8e8fc39e62e02ffa51dea3e5dc172cd64e2a82d34476a287023e8740faee6efe',
  australiaDocument:'dcf779d9d533c85c225e5d85e47e994871c6c5d2677d4f7aad16093e54e66743',
  ethiopiaDocument:'3928420595e52d21614686a343bcafe2686901833635dafe2e6a230a8480425e'
});
const passportLandscapeRelease=Object.freeze({
  ...icelandDialogsRelease,
  game:'91dcdfaa1861144e53640b4ac35a0b344c8919c093223325e1ebc563fa72eab5',
  version:'f803f63d6258120d20ac3b5553332a74f14e226eda65034b4da2625aaa40e454',
  colombiaDocument:'e2070173f6ab1ab0891adbb38049a1575e055c503495c77bfa556c011b248d33',
  japanDocument:'8e8fc39e62e02ffa51dea3e5dc172cd64e2a82d34476a287023e8740faee6efe',
  australiaDocument:'dcf779d9d533c85c225e5d85e47e994871c6c5d2677d4f7aad16093e54e66743',
  ethiopiaDocument:'3928420595e52d21614686a343bcafe2686901833635dafe2e6a230a8480425e'
});
const landscapeCompletionRelease=Object.freeze({
  ...passportLandscapeRelease,
  game:'651c1547f8305e42206c408014c4ae3a415b182124294d9a8c8b8d4f57cee12f',
  version:'a18204999b07aba0a565af28413264f65b66ede6662458c1b0b4f28ff80d3174',
  colombiaDocument:'05d27e167428b55475cbc72196729793b99d2500646d51117aa2764d3761f315',
  japanDocument:'56fc9abbf2fc70e24666bf8060f4d548f2349f088fdba4dc421e0b15849fa760',
  australiaDocument:'dcf779d9d533c85c225e5d85e47e994871c6c5d2677d4f7aad16093e54e66743',
  ethiopiaDocument:'3928420595e52d21614686a343bcafe2686901833635dafe2e6a230a8480425e'
});
const landscapePlayRelease=Object.freeze({
  ...landscapeCompletionRelease,
  game:'345bd22441d638ea85680aa493149aa97395bb21b82908fc604285cf4dc27a5e',
  version:'38548bad804c030b3e7b1500119cb7e5f01e87a24477cb8496511c9cb3c84eb8',
  colombiaDocument:'05d27e167428b55475cbc72196729793b99d2500646d51117aa2764d3761f315',
  japanDocument:'bb4d1fd6074214b39391520c52b231a1d0f6cb12b82a83e678516d27d5be4b37',
  australiaDocument:'678947ea475eb439ddbb3be0e7b69d88053156d95ce2a4dfee62703e30c5b9e1',
  ethiopiaDocument:'3928420595e52d21614686a343bcafe2686901833635dafe2e6a230a8480425e'
});
const landscapePlayFixRelease=Object.freeze({
  ...landscapePlayRelease,
  game:'5ff06227397447d3d6d9398ea6bdd55b3377970894fa9ffdfdaa507c9e77496b',
  version:'c07961acde029d85e2c3b378cd49545fd94c85c08c876a7b8983d526ec5578d9',
  colombiaDocument:'05d27e167428b55475cbc72196729793b99d2500646d51117aa2764d3761f315',
  japanDocument:'bb4d1fd6074214b39391520c52b231a1d0f6cb12b82a83e678516d27d5be4b37',
  australiaDocument:'678947ea475eb439ddbb3be0e7b69d88053156d95ce2a4dfee62703e30c5b9e1',
  ethiopiaDocument:'3928420595e52d21614686a343bcafe2686901833635dafe2e6a230a8480425e'
});
const landscapeLetterRelease=Object.freeze({
  ...landscapePlayFixRelease,
  game:'270c469e9884ff3a0c84b09e5f23a9769f227d4cb0a704338d6e1f8d56fc7d7b',
  version:'cb6088a5d5c82fc397d1c695a0b837cbee882188d75d487e545208731ca8372a',
  colombiaDocument:'05d27e167428b55475cbc72196729793b99d2500646d51117aa2764d3761f315',
  japanDocument:'bb4d1fd6074214b39391520c52b231a1d0f6cb12b82a83e678516d27d5be4b37',
  australiaDocument:'678947ea475eb439ddbb3be0e7b69d88053156d95ce2a4dfee62703e30c5b9e1',
  ethiopiaDocument:'3928420595e52d21614686a343bcafe2686901833635dafe2e6a230a8480425e'
});
const jpCoverRelease=Object.freeze({
  ...landscapeLetterRelease,
  game:'e1277494ac984941cf15a631fb5410c5d555cd21e3107f0988cba2749cf2023d',
  version:'f4f6f3490e2beaad1d27158ae9c22e282b0ab6a211c51cb31632a945e7e6a2db',
  colombiaDocument:'05d27e167428b55475cbc72196729793b99d2500646d51117aa2764d3761f315',
  japanDocument:'13542e0a96f984256510613b974b61d37f484daeadbdbc64afceb3166d5eac16',
  australiaDocument:'678947ea475eb439ddbb3be0e7b69d88053156d95ce2a4dfee62703e30c5b9e1',
  ethiopiaDocument:'3928420595e52d21614686a343bcafe2686901833635dafe2e6a230a8480425e'
});
const etExplorerRelease=Object.freeze({
  ...jpCoverRelease,
  game:'43c82f441ed79608ffd4851b2d1701261f2077d7650886ae144616f5f6f97ce9',
  version:'3336bebfe701aa4d1c86c2d820c19b31d83d5789d26ef4d1f5c7a1d99acb9a7d',
  colombiaDocument:'05d27e167428b55475cbc72196729793b99d2500646d51117aa2764d3761f315',
  japanDocument:'13542e0a96f984256510613b974b61d37f484daeadbdbc64afceb3166d5eac16',
  australiaDocument:'678947ea475eb439ddbb3be0e7b69d88053156d95ce2a4dfee62703e30c5b9e1',
  ethiopiaDocument:'830d951d9950f9772887d6d800223701c9c6a736248e833c11174d0fe70978fd'
});
const etDossierRelease=Object.freeze({
  ...etExplorerRelease,
  game:'87110ca3550a603418764a46f0c0cdc5efdc2b0bb7d8ac8371e202f26ea2acb9',
  version:'1e437013c0e824376a198dcebc24496b736154c6592dccc11a004978f29e4cf3',
  colombiaDocument:'05d27e167428b55475cbc72196729793b99d2500646d51117aa2764d3761f315',
  japanDocument:'13542e0a96f984256510613b974b61d37f484daeadbdbc64afceb3166d5eac16',
  australiaDocument:'678947ea475eb439ddbb3be0e7b69d88053156d95ce2a4dfee62703e30c5b9e1',
  ethiopiaDocument:'5c76c1ef1ad1d776a8a354ba57b35239804c2219177e203478263793a5a696e8'
});
const tabletRelease=Object.freeze({
  ...etDossierRelease,
  game:'5b086c985f6523da3b1540e3ca14705b0ad98efbc744e825364419cf6d83f998',
  version:'ade517cca82357ca9c64eb65de18b0449f30a4cf97121b465b79917ced5962db',
  colombiaDocument:'878bee1c4c33bd3bf890f3c06a6bb80c2127e6b5e3c12dc56b5cfbdb9905bc75',
  japanDocument:'8c47541e16236a60a4dd8f9504cb485e115092c00678fac6db8b868fdb39bfb7',
  australiaDocument:'678947ea475eb439ddbb3be0e7b69d88053156d95ce2a4dfee62703e30c5b9e1',
  ethiopiaDocument:'73908826dd5728e8112fe1ac48ae861f9eb99fc981fa737adc79f7b81a8957af'
});
const lumiLandscapeRelease=Object.freeze({
  ...tabletRelease,
  game:'109019670e951a4f9946768e1069433185f696b6f100090483c3ffd4e0909ea1',
  version:'b9969f146e3c7da98381d472ea4f2bb5ce9e29b2e109dbfd0c44916da4894eb6',
  colombiaDocument:'878bee1c4c33bd3bf890f3c06a6bb80c2127e6b5e3c12dc56b5cfbdb9905bc75',
  japanDocument:'8c47541e16236a60a4dd8f9504cb485e115092c00678fac6db8b868fdb39bfb7',
  australiaDocument:'678947ea475eb439ddbb3be0e7b69d88053156d95ce2a4dfee62703e30c5b9e1',
  ethiopiaDocument:'73908826dd5728e8112fe1ac48ae861f9eb99fc981fa737adc79f7b81a8957af'
});
const noVocabRelease=Object.freeze({
  ...lumiLandscapeRelease,
  game:'c7b347f31254e3901ac131285942f8d1c334bd9403f8a4fa9cc39c1fa726ce1a',
  version:'6dd727793c7521e589ca4911bf25c83b0d79fbf8e5b10ff5c6c153d4e3e6cb42',
  colombiaDocument:'088344490dfd621f59f99fa4c273b1b5947d53188e89667624f70b2c11ed3cb8',
  japanDocument:'8c47541e16236a60a4dd8f9504cb485e115092c00678fac6db8b868fdb39bfb7',
  australiaDocument:'678947ea475eb439ddbb3be0e7b69d88053156d95ce2a4dfee62703e30c5b9e1',
  ethiopiaDocument:'73908826dd5728e8112fe1ac48ae861f9eb99fc981fa737adc79f7b81a8957af'
});
const phoneSceneRelease=Object.freeze({
  ...noVocabRelease,
  game:'f8f361ee074a55b27a905e99842db1cc9875b64b47abc994c6236d371e97cb91',
  version:'0d99417a24e3e91b810d650d0f76fe8a867d26c0633571b0e349e62c0e803ee4',
  colombiaDocument:'088344490dfd621f59f99fa4c273b1b5947d53188e89667624f70b2c11ed3cb8',
  japanDocument:'8c47541e16236a60a4dd8f9504cb485e115092c00678fac6db8b868fdb39bfb7',
  australiaDocument:'678947ea475eb439ddbb3be0e7b69d88053156d95ce2a4dfee62703e30c5b9e1',
  ethiopiaDocument:'73908826dd5728e8112fe1ac48ae861f9eb99fc981fa737adc79f7b81a8957af'
});
const noAltControlsRelease=Object.freeze({
  ...phoneSceneRelease,
  game:'d8f1a357442a15319a6207a9dc1f07d6cb363f7f06dd676910ce9b2d0713e1ac',
  version:'f5c5aeab53a8f1ce17131233c0ec8a8361adf7a3a3d8f4bb530337369e6bcd30',
  colombiaDocument:'088344490dfd621f59f99fa4c273b1b5947d53188e89667624f70b2c11ed3cb8',
  japanDocument:'8c47541e16236a60a4dd8f9504cb485e115092c00678fac6db8b868fdb39bfb7',
  australiaDocument:'678947ea475eb439ddbb3be0e7b69d88053156d95ce2a4dfee62703e30c5b9e1',
  ethiopiaDocument:'73908826dd5728e8112fe1ac48ae861f9eb99fc981fa737adc79f7b81a8957af'
});
const taskFontRelease=Object.freeze({
  ...noAltControlsRelease,
  game:'7d65386f917815ecf1b1ffa59b2f6a2db3f83602fe0564793e8eb3ae23aaa559',
  version:'a7767217259b7a714bc0026d3f2e94569fc73735d029964b0f064863266fa075',
  colombiaDocument:'088344490dfd621f59f99fa4c273b1b5947d53188e89667624f70b2c11ed3cb8',
  japanDocument:'8c47541e16236a60a4dd8f9504cb485e115092c00678fac6db8b868fdb39bfb7',
  australiaDocument:'678947ea475eb439ddbb3be0e7b69d88053156d95ce2a4dfee62703e30c5b9e1',
  ethiopiaDocument:'73908826dd5728e8112fe1ac48ae861f9eb99fc981fa737adc79f7b81a8957af'
});
const esPhoneRelease=Object.freeze({
  ...taskFontRelease,
  game:'09f7a48a299159c5125b0f75f61015aafa7137728fd0792a6abd1f4a3fe40e72',
  version:'5681023982709e669f6afe9d97c1901aa8b957508639041761c42a933f95ecc4',
  colombiaDocument:'088344490dfd621f59f99fa4c273b1b5947d53188e89667624f70b2c11ed3cb8',
  japanDocument:'8c47541e16236a60a4dd8f9504cb485e115092c00678fac6db8b868fdb39bfb7',
  australiaDocument:'678947ea475eb439ddbb3be0e7b69d88053156d95ce2a4dfee62703e30c5b9e1',
  ethiopiaDocument:'73908826dd5728e8112fe1ac48ae861f9eb99fc981fa737adc79f7b81a8957af'
});
// CL-CRISIS content rework (2026-12-16) changes only the crisis card hash in version.json.
const currentSha256=Object.freeze({...sha256,...audioRelease.audio,game:esPhoneRelease.game,version:'e9ae60a4bee4fb08a36f800814522c368b54db2f1aedffd6b6e1c821dce56309',player:esPhoneRelease.player,changelog:'284450b929190ae64bb95a1f9b8019fc1deb8401d104e355284db7572442f2cd'});
module.exports={files,auroraAudio,audioRelease,passportRelease,mexicoSceneRelease,chapterPlayRelease,colombiaCompletionRelease,ethiopiaRouteRelease,ethiopiaDirectPlayRelease,deviceLayoutRelease,playerCopyRelease,publicRelease,landscapeControlsRelease,finaleScreenRelease,phoneLandscapeRelease,mobileStageRelease,mobileFullscreenRelease,pictureAndJoystickRelease,glowBurstPositionRelease,roundJoystickRelease,ethiopiaJoystickRelease,ethiopiaPulseLayoutRelease,sceneZoomRelease,classroomRelease,mobileInstructionsRelease,icelandDialogsRelease,passportLandscapeRelease,landscapeCompletionRelease,landscapePlayRelease,landscapePlayFixRelease,landscapeLetterRelease,jpCoverRelease,etExplorerRelease,etDossierRelease,tabletRelease,lumiLandscapeRelease,noVocabRelease,phoneSceneRelease,noAltControlsRelease,taskFontRelease,esPhoneRelease,sha256,currentSha256,japanHotfix,sceneViewRelease,instructionsRelease,localeRelease,historicalCommit,historicalGameSha256,publicPaths};
