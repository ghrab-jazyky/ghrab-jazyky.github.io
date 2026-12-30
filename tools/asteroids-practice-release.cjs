'use strict';
const certified='a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1';
const practice='96207030659b4b4edc676bbbcd9a3e6ff1fa586d8eb655a386f3dd3867888c3f';
const pdfManifest='7319d1c2a15badc9b3840aa3db696f9fea96ef3cf6871aaa8f991c0e02d012ef';
const previousMistakes='4b2ad4d8a43047259cc45e0efe9351e989c731eadb7ee7c1a15084eb246a2be3';
const mistakes='a0c8d4f131d8f3a17a61d890d3640254b8cfa3e314b2aa42c9a066c2f828c635';
const previousPlastic='d6159bbf23f2cb492ab7fabc99d4cc05c4acc1635673a6b8b742b0fb208fc782';
const plastic='bfd1d97f3d468eb31b4b857389cc2dee91a1c613310314c3db511817f07229eb';
const previousEmail='764829e4c0efa4b2c499c7bb741c489d7506250abc32bc27a145cf9c309575b7';
const email='26264167bf0cf8dc50b40192fac009f96e4d3d3d1718284a5d80790b470889a0';
const previousInstant='a6cdf6496fd6eaacf55f082623e717931de38e26d60166c39afe892ef9f45a62';
const instant='7de5b9bc0ea94ed31e57aeaff1c9a6f907eb7ecd0b9bef60310a522199cc5693';
const withPractice=text=>text.replace(certified,practice).replace(previousMistakes,mistakes).replace(previousPlastic,plastic).replace(previousEmail,email).replace(previousInstant,instant);
const beforePractice=text=>text.replace(practice,certified).replace(mistakes,previousMistakes).replace(plastic,previousPlastic).replace(email,previousEmail).replace(instant,previousInstant);
const feedbackFiles=Object.freeze({
 'self-check/reading/reading-core.js':'d988854510c08cca499f9ecb5c52a4d16d909afadb9d8fcfaf31f7f891347db3',
 'self-check/reading/reading-annotations.css':'c13b1e2bba503368ab6f793bf3a8de38fe1b6c371af5874fe804626dd2740673',
 'self-check/reading/reading-annotations.js':'97b5e1e1a496a1e21e5d031133e06a42d2800d6dd068d2fa60077c288ddeb320',
 'self-check/reading/reading.css':'a8f9f888389c18ff05cfcc02c0d1e42a91d7633fb6a313e43d58401993faf304',
 'self-check/reading/reading.js':'1114508281faea18bdfd2a6deed05d79bbb37b7d8f7217722916398ee000fd75',
 'scripts/smart-feedback-practice-runtime.js':'9e9935a2abe2433b1120b83bf3116e58e09dd7da6a927711438000b41177d0ea',
 'self-check/reading/reading-practice-annotations.js':'2b4e660b8cf0a8a14d868add3689a7a987d112bfcfbbfec0c29439a914496258'
});
module.exports={instant,previousInstant,email,previousEmail,plastic,previousPlastic,mistakes,previousMistakes,feedbackFiles,certified,practice,pdfManifest,withPractice,beforePractice};
