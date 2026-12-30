'use strict';
const certified='a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1';
const practice='96207030659b4b4edc676bbbcd9a3e6ff1fa586d8eb655a386f3dd3867888c3f';
const pdfManifest='0eece9f6ee32d81e0ba7768ee0a598298d906d3ff030cc9198618bc08181a76d';
const previousMistakes='4b2ad4d8a43047259cc45e0efe9351e989c731eadb7ee7c1a15084eb246a2be3';
const mistakes='a0c8d4f131d8f3a17a61d890d3640254b8cfa3e314b2aa42c9a066c2f828c635';
const previousPlastic='d6159bbf23f2cb492ab7fabc99d4cc05c4acc1635673a6b8b742b0fb208fc782';
const plastic='bfd1d97f3d468eb31b4b857389cc2dee91a1c613310314c3db511817f07229eb';
const previousEmail='764829e4c0efa4b2c499c7bb741c489d7506250abc32bc27a145cf9c309575b7';
const email='26264167bf0cf8dc50b40192fac009f96e4d3d3d1718284a5d80790b470889a0';
const withPractice=text=>text.replace(certified,practice).replace(previousMistakes,mistakes).replace(previousPlastic,plastic).replace(previousEmail,email);
const beforePractice=text=>text.replace(practice,certified).replace(mistakes,previousMistakes).replace(plastic,previousPlastic).replace(email,previousEmail);
const feedbackFiles=Object.freeze({
 'self-check/reading/reading-core.js':'f7ff95e1a3e6012815eb0c5b1609a3c765a668dee4fb6c3a7995ed657e25143a',
 'self-check/reading/reading-annotations.css':'c13b1e2bba503368ab6f793bf3a8de38fe1b6c371af5874fe804626dd2740673',
 'self-check/reading/reading-annotations.js':'97b5e1e1a496a1e21e5d031133e06a42d2800d6dd068d2fa60077c288ddeb320',
 'self-check/reading/reading.css':'a8f9f888389c18ff05cfcc02c0d1e42a91d7633fb6a313e43d58401993faf304',
 'self-check/reading/reading.js':'1114508281faea18bdfd2a6deed05d79bbb37b7d8f7217722916398ee000fd75',
 'scripts/smart-feedback-practice-runtime.js':'9e9935a2abe2433b1120b83bf3116e58e09dd7da6a927711438000b41177d0ea',
 'self-check/reading/reading-practice-annotations.js':'d98857c43cfc91a064f654dea77ee0998a0452a82febd6f4b51da15f8d954f8d'
});
module.exports={email,previousEmail,plastic,previousPlastic,mistakes,previousMistakes,feedbackFiles,certified,practice,pdfManifest,withPractice,beforePractice};
