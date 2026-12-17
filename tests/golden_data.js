// Every case has a golden file and its golden.json matches it: the data Instructor mode compares against is made from
// the PDF by source/tools/golden_data.js, never edited by hand. Run that tool when a golden PDF changes.
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const { expect }=require('./expect');
const { goldenJson, goldenPdf, studentFile, loadCompare, CASES }=require('./instructor');
const ROOT=path.join(__dirname,'..');
loadCompare();   // first: tools/golden_data.js loads compare.js alone, without unreported.js
/* global sameReturnReprinted */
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
// A golden PDF printed again on another day (the instructors' shared "JA Graham.pdf", printed December 4, 2026, where the
// golden file was printed October 3) is the same golden return: only the dates after the tax year differ. Anything else,
// even one character, and it is not (Carter, December 17).
(async()=>{
  const { goldenData }=require('../source/tools/golden_data');
  const reprint=await goldenData(path.join(__dirname,'fixtures','instructor','Graham golden reprint.pdf'));
  const json=c=>goldenJson(c).pages, copy=x=>JSON.parse(JSON.stringify(x));
  expect('the reprinted Graham golden PDF differs from golden.json (other print dates)', JSON.stringify(reprint.pages)!==JSON.stringify(json('graham')));
  expect('the reprinted Graham golden PDF is accepted as the Graham golden file', sameReturnReprinted(json('graham'),reprint.pages));
  for(const c of CASES.filter(x=>x!=='graham')) expect(`the reprinted Graham golden PDF is not the ${c} golden file`, !sameReturnReprinted(json(c),reprint.pages));
  expect('the reprinted Graham golden PDF is not the itemized golden file', !sameReturnReprinted(JSON.parse(fs.readFileSync(path.join(ROOT,'cases','graham','golden_itemized.json'),'utf8')).pages,reprint.pages));
  // planted: in every golden file, every date after the tax year moved a year on is accepted; each other planted change is refused
  let planted=0;
  for(const c of CASES){ const g=json(c), year=+(g[0].map(a=>a[2]).join(' ').match(/TAX YEAR:\s*(\d{4})/)||[])[1];
    const later=copy(g); let n=0;
    later.forEach(p=>p.forEach(a=>{ a[2]=a[2].replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g,(m,mo,d,y)=>{ if(+y>year){ n++; return mo+'/'+d+'/'+(+y+1); } return m; }); }));
    expect(`${c}: the golden file printed a year later (${n} dates) is accepted`, n>0 && sameReturnReprinted(g,later));
    for(let p=0;p<g.length;p++) for(let i=0;i<g[p].length;i++){ const t=g[p][i][2];
      const tries=[]; if(t!==later[p][i][2]) continue;   // a print date: covered above
      if(/\d/.test(t) && !/\d{1,2}\/\d{1,2}\/\d{2,4}/.test(t)) tries.push(t.replace(/\d/,d=>String((+d+1)%10)));          // a number changed
      const m=t.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/); if(m && +m[3]<=year) tries.push(t.replace(m[0],m[1]+'/'+m[2]+'/'+(+m[3]-1)));   // a date in the tax year or before
      if(/[A-Z]{3}/.test(t)) tries.push(t.replace(/[A-Z]/,ch=>ch==='Z'?'A':String.fromCharCode(ch.charCodeAt(0)+1)));        // a letter changed
      for(const v of tries){ const bad=later; const keep=bad[p][i][2]; bad[p][i][2]=v; planted++;   // planted in place, then put back
        if(sameReturnReprinted(g,bad)) expect(`${c} page ${p+1}: "${t}" changed to "${v}" is refused`, false);
        bad[p][i][2]=keep; }
      if(i===0){ const y=later[p][i][1]; later[p][i][1]=y+0.1; planted++; if(sameReturnReprinted(g,later)) expect(`${c} page ${p+1}: an item moved is refused`, false); later[p][i][1]=y; }
    }
    const fewer=copy(g); fewer.pop(); planted++; if(sameReturnReprinted(g,fewer)) expect(`${c}: a page left out is refused`, false);
  }
  expect(`every planted change that is not a print date is refused (${planted} tried)`, planted>1000);
  // a counselor's return is never a golden file, even a careful one
  for(const who of ['JD']) for(const c of CASES){ const f=studentFile(c,who); if(!fs.existsSync(f)) continue;
    const s=(await goldenData(f)).pages; expect(`${who} ${c} is not accepted as a golden file`, CASES.every(k=>!sameReturnReprinted(json(k),s))); }
  console.log('golden data checked');
})().catch(e=>{ console.error(e); process.exit(1); });
