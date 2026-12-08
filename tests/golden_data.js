// Every case has a golden file and its golden.json matches it: the data Instructor mode compares against is made from
// the PDF by source/tools/golden_data.js, never edited by hand. Run that tool when a golden PDF changes.
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const { expect }=require('./expect');
const { goldenJson, goldenPdf, CASES }=require('./instructor');
for(const c of CASES){
  const pdf=goldenPdf(c), json=path.join(path.dirname(pdf),'golden.json');
  if(!expect(`${c}: golden file and golden.json are in cases/${c}/`, fs.existsSync(pdf) && fs.existsSync(json))) continue;
  const g=goldenJson(c), sha=crypto.createHash('sha256').update(fs.readFileSync(pdf)).digest('hex');
  expect(`${c}: golden.json was made from the golden file as it is now`, g.sha256===sha && g.source===path.basename(pdf), 'run: node source/tools/golden_data.js');
}
// a case's other golden files (Graham_Golden_Itemized.pdf) and their golden_<name>.json, the same way
const { goldenVariants }=require('../source/tools/golden_data');
let variants=0;
for(const c of CASES) for(const v of goldenVariants(c)){ variants++;
  const g=fs.existsSync(v.json) ? JSON.parse(fs.readFileSync(v.json,'utf8')) : {}, sha=crypto.createHash('sha256').update(fs.readFileSync(v.pdf)).digest('hex');
  expect(`${c}: ${path.basename(v.json)} was made from ${path.basename(v.pdf)} as it is now`, g.sha256===sha && g.source===path.basename(v.pdf), 'run: node source/tools/golden_data.js');
  const cs=require('./instructor').loadCompare().CASES||global.CASES, spec=((cs.find(x=>x.id===c)||{}).goldenVariants||[]).find(x=>x.id===v.name);
  expect(`${c}: the case file says which pages of ${path.basename(v.pdf)} to use`, !!spec);
}
expect('Graham has its second golden file, with the Step R2 itemized list', variants===1);
console.log('golden data checked');
