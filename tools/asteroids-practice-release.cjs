'use strict';
const certified='a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1';
const practice='96207030659b4b4edc676bbbcd9a3e6ff1fa586d8eb655a386f3dd3867888c3f';
const pdfManifest='73fb2e7e4cd4dddd0178d987f93f67cf025674fcb465ed9c4eeb6f86876c6f99';
const previousMistakes='4b2ad4d8a43047259cc45e0efe9351e989c731eadb7ee7c1a15084eb246a2be3';
const mistakes='a0c8d4f131d8f3a17a61d890d3640254b8cfa3e314b2aa42c9a066c2f828c635';
const previousPlastic='d6159bbf23f2cb492ab7fabc99d4cc05c4acc1635673a6b8b742b0fb208fc782';
const plastic='bfd1d97f3d468eb31b4b857389cc2dee91a1c613310314c3db511817f07229eb';
const withPractice=text=>text.replace(certified,practice).replace(previousMistakes,mistakes).replace(previousPlastic,plastic);
const beforePractice=text=>text.replace(practice,certified).replace(mistakes,previousMistakes).replace(plastic,previousPlastic);
const feedbackFiles=Object.freeze({
 'self-check/reading/reading-core.js':'14cf9f87ac0511429ac958a00c51f444dda0459ed04c74ac979ce7b424f07eaf',
 'self-check/reading/reading-annotations.css':'c13b1e2bba503368ab6f793bf3a8de38fe1b6c371af5874fe804626dd2740673',
 'self-check/reading/reading-annotations.js':'97b5e1e1a496a1e21e5d031133e06a42d2800d6dd068d2fa60077c288ddeb320',
 'self-check/reading/reading.css':'a8f9f888389c18ff05cfcc02c0d1e42a91d7633fb6a313e43d58401993faf304',
 'self-check/reading/reading.js':'1114508281faea18bdfd2a6deed05d79bbb37b7d8f7217722916398ee000fd75',
 'scripts/smart-feedback-practice-runtime.js':'9e9935a2abe2433b1120b83bf3116e58e09dd7da6a927711438000b41177d0ea',
 'self-check/reading/reading-practice-annotations.js':'f689ef6bfd2bbb4e1e073e8f502f7794f88eb51f812f183d096aae3e183849d7'
});
module.exports={plastic,previousPlastic,mistakes,previousMistakes,feedbackFiles,certified,practice,pdfManifest,withPractice,beforePractice};
