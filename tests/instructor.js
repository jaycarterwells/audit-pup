// Loads unreported.js, compare.js (Instructor mode's comparison) and library.js (its comment library, with the built-in copy) after the reading engine, as build_html.js does, and gives the
// golden return of each case as pages, from cases/<case>/golden.json (what the page uses) or from the golden PDF.
const fs=require('fs'), path=require('path'), vm=require('vm');
const { loadEngine, readPdf, ROOT }=require('./engine');
function loadCompare(){ const E=loadEngine(); if(!global.compareReturn){ for(const f of ['unreported.js','compare.js','library.js']) vm.runInThisContext(fs.readFileSync(path.join(ROOT,'source',f),'utf8'),{filename:'source/'+f});
  // the comment library built into the release, as build_html.js makes it
  global.LIBRARY_SNAPSHOT={ comments:fs.readFileSync(path.join(ROOT,'source','library','comments.csv'),'utf8'), version:fs.readFileSync(path.join(ROOT,'source','library','version.csv'),'utf8'),
    added:fs.readFileSync(path.join(ROOT,'source','library','added.csv'),'utf8') }; }
  return E; }
const CASE_FILES={quinn:'Quinn',baylor:'Baylor',graham:'Graham',parks:'Parks',kent:'Kent'};
function goldenJson(c){ return JSON.parse(fs.readFileSync(path.join(ROOT,'cases',c,'golden.json'),'utf8')); }
// the golden pages exactly as the page builds them from golden.json (instructor.js goldenPages)
function goldenPages(c,E){ const names=((E.CASES||global.CASES).find(x=>x.id===c)||{}).goldenPageNames||{};
  return goldenJson(c).pages.map((p,i)=>{ const items=p.map(a=>({x:a[0],y:a[1],s:a[2]})); return {page:i+1, form:E.classifyPage(items), items, title:names[i+1]}; }); }
// every golden return of a case, as instructor.js goldenSets builds them: the golden file, then its variants
function goldenSets(c,E){ const base=goldenPages(c,E), cs=(E.CASES||global.CASES).find(x=>x.id===c)||{};
  return [{id:'', name:'the golden file', pages:base}].concat((cs.goldenVariants||[]).map(v=>{
    const other=JSON.parse(fs.readFileSync(path.join(ROOT,'cases',c,'golden_'+v.id+'.json'),'utf8')).pages.map((p,i)=>{ const items=p.map(a=>({x:a[0],y:a[1],s:a[2]})); return {page:i+1, form:E.classifyPage(items), items}; });
    return {id:v.id, name:v.name, pages:E.goldenVariant(base,other,v)}; })); }
const studentFile=(c,who='JD')=>path.join(__dirname,'fixtures','instructor',`${who} ${CASE_FILES[c]}.pdf`);
const goldenPdf=c=>path.join(ROOT,'cases',c,`${CASE_FILES[c]}_Golden.pdf`);
module.exports={ loadCompare, goldenPages, goldenSets, goldenJson, studentFile, goldenPdf, readPdf, CASES:Object.keys(CASE_FILES) };
