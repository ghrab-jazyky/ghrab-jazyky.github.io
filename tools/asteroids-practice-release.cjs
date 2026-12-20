'use strict';
const certified='a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1';
const practice='96207030659b4b4edc676bbbcd9a3e6ff1fa586d8eb655a386f3dd3867888c3f';
const pdfManifest='a736ef0b14b9bb794c47b6ed4d76f8ba8889c86b8fe092f969e3c85a052d7f48';
const withPractice=text=>text.replace(certified,practice);
const beforePractice=text=>text.replace(practice,certified);
const feedbackFiles=Object.freeze({
 'self-check/reading/reading-annotations.css':'c13b1e2bba503368ab6f793bf3a8de38fe1b6c371af5874fe804626dd2740673',
 'self-check/reading/reading-annotations.js':'9c9b9601b71a5a9364be97f81fd9133f0a2da20f25f31c1529d3e54dffef0481',
 'self-check/reading/reading.css':'a8f9f888389c18ff05cfcc02c0d1e42a91d7633fb6a313e43d58401993faf304',
 'self-check/reading/reading.js':'efaebdffc7279de81b3054780cd45c6aa11f0b0cbe239de20afbf55b114c8d49',
 'scripts/smart-feedback-practice-runtime.js':'6e9ec255d62012fa776d007438ea0b6d3fc538b2cb05bdead7a1682c6ca956f3',
 'self-check/reading/reading-practice-annotations.js':'310ed8a7ed3c8a244e65f42b92ff968e96a2aa2b6563611ae0d07165a29159c4'
});
module.exports={feedbackFiles,certified,practice,pdfManifest,withPractice,beforePractice};
