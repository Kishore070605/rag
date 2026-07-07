import pdf from 'pdf-parse';
console.log("pdf-parse type:", typeof pdf);
console.log("pdf-parse keys:", Object.keys(pdf || {}));
console.log("pdf-parse stringified:", String(pdf));
