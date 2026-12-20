'use strict';
const certified='a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1';
const practice='96207030659b4b4edc676bbbcd9a3e6ff1fa586d8eb655a386f3dd3867888c3f';
const pdfManifest='a736ef0b14b9bb794c47b6ed4d76f8ba8889c86b8fe092f969e3c85a052d7f48';
const withPractice=text=>text.replace(certified,practice);
const beforePractice=text=>text.replace(practice,certified);
const feedbackFiles=Object.freeze({
 'self-check/reading/reading-annotations.css':'c13b1e2bba503368ab6f793bf3a8de38fe1b6c371af5874fe804626dd2740673',
 'self-check/reading/reading-annotations.js':'97b5e1e1a496a1e21e5d031133e06a42d2800d6dd068d2fa60077c288ddeb320',
 'self-check/reading/reading.css':'a8f9f888389c18ff05cfcc02c0d1e42a91d7633fb6a313e43d58401993faf304',
 'self-check/reading/reading.js':'1114508281faea18bdfd2a6deed05d79bbb37b7d8f7217722916398ee000fd75',
 'scripts/smart-feedback-practice-runtime.js':'9e9935a2abe2433b1120b83bf3116e58e09dd7da6a927711438000b41177d0ea',
 'self-check/reading/reading-practice-annotations.js':'a5b1af14b5507801c4e402d2cbd8396809c8101224803f1e0fa1b3c603ed6c8e'
});
module.exports={feedbackFiles,certified,practice,pdfManifest,withPractice,beforePractice};
