'use strict';
const certified='a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1';
const practice='96207030659b4b4edc676bbbcd9a3e6ff1fa586d8eb655a386f3dd3867888c3f';
const pdfManifest='a736ef0b14b9bb794c47b6ed4d76f8ba8889c86b8fe092f969e3c85a052d7f48';
const withPractice=text=>text.replace(certified,practice);
const beforePractice=text=>text.replace(practice,certified);
module.exports={certified,practice,pdfManifest,withPractice,beforePractice};
