// Loads every case that has a cases/<case>/case.json, in "order". The generic tests (cases_steps, cases_matrix,
// cases_switch, mutate) run over this list, so a new case needs a case.json and its PDFs, not new test scripts.
const fs=require('fs'), path=require('path');
const { ready } = require('./page');
const ROOT=path.join(__dirname,'..','cases');
const PAGE=path.join(__dirname,'..','source','tax-aide-quinn-checker.html');
function loadCases(){
  return fs.readdirSync(ROOT).filter(d=>fs.existsSync(path.join(ROOT,d,'case.json'))).map(d=>{
    const m=JSON.parse(fs.readFileSync(path.join(ROOT,d,'case.json'),'utf8'));
    m.dir=path.join(ROOT,d);
    m.steps=Object.keys(m.pdf);
    m.pdfPath=s=>path.join(m.dir,m.pdf[s]);
    m.files=[...new Set(Object.values(m.pdf))];                       // each printout once (Baylor P and O share one)
    m.stepsOf=file=>m.steps.filter(s=>m.pdf[s]===file);
    m.todo=m.todo||{}; m.sameReturn=m.sameReturn||[]; m.awaiting=m.awaiting||{}; m.printoutErrors=m.printoutErrors||{};
    // a PDF may pass a step when it is that step's printout or a printout of a step with the same return
    // case.json "finishes": a last step that is an earlier step's return finished in the E-File section ({"R":"O"}). Its
    // printout may pass the earlier step and every step that one may pass; the earlier printout must fail the last step.
    m.finishes=m.finishes||{};
    const same=(s,step)=>s===step||m.sameReturn.some(g=>g.includes(s)&&g.includes(step));
    m.mayPass=(file,step)=>m.stepsOf(file).some(s=>same(s,step)||(m.finishes[s]!==undefined&&same(m.finishes[s],step)));
    // checking lines only (the engine tests): steps whose answer key lines are the same, even when a later one adds a note the
    // earlier printout cannot meet (case.json "sameLines"; Parks M, N and O: O adds the voucher note). Defaults to sameReturn.
    m.sameLines=m.sameLines||m.sameReturn;
    m.mayPassLines=(file,step)=>m.stepsOf(file).some(s=>s===step||m.sameLines.some(g=>g.includes(s)&&g.includes(step)));
    // lines a printout is known to get wrong: while a corrected file is awaited (case.json "awaiting", blocks a release), or
    // for good when the case author confirmed the printout is wrong and no corrected one will come ("printoutErrors").
    // Every other line must pass.
    m.excused=s=>m.awaiting[s]||m.printoutErrors[s];
    m.known=(file,step)=>{ const a=m.stepsOf(file).find(s=>m.excused(s)); return a && m.mayPass(file,step) ? m.excused(a).lines : []; };
    return m;
  }).sort((a,b)=>(a.order||99)-(b.order||99));
}
// the page's own list of cases and steps, so a case.json that drifts from the page is caught
async function pageCases(p){ return p.evaluate(()=>CASES.map(c=>({id:c.id, steps:c.steps.map(s=>s.id)}))); }
// select a case and step, check a PDF, and return the score, rows, warnings, and any on-screen error
async function grade(p,caseId,step,file){
  if(await p.$eval('#assignment',e=>e.value)!==caseId){ await p.selectOption('#assignment',caseId); await p.waitForFunction(id=>document.getElementById('assignment').value===id,caseId); }
  await p.selectOption('#step',step); await p.setInputFiles('#file',file); await p.click('#grade');
  await ready(p,{settle:false});   // the results are drawn before the button says ready; motion does not matter here
  return p.evaluate(()=>({
    score:document.getElementById('score').textContent.replace(/\s/g,''),
    rows:[...document.querySelectorAll('#groups li.check')].map(l=>({line:l.getAttribute('data-line'), off:(l.getAttribute('data-off')||'').split(' ').filter(Boolean), cls:l.className.replace('check','').trim(), name:l.querySelector('.name').textContent, st:l.querySelector('.state').textContent, yours:(l.querySelector('.yours')||{}).textContent||''})),
    warn:document.getElementById('stepwarn').classList.contains('hidden')?'':document.getElementById('stepwarn').textContent,
    err:document.getElementById('error').classList.contains('hidden')?'':document.getElementById('error').textContent }));
}
module.exports={ loadCases, pageCases, grade, PAGE };
