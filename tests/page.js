// Waits on the page's own signals, so the page tests never sleep for a fixed time. Everything the page does after a
// click, a tick, or a typed value happens at once, before the event returns. Only these things take time:
//   * opening the page: the steps are listed and the "did not start" note is hidden (started),
//   * reading a PDF: the Check button's data-state is "busy" until the results are drawn (ready),
//   * motion: CSS transitions and animations (the bar color, the reward's pop) and the smooth scroll to the
//     results (settled; the paw-print burst is decoration and is not waited for),
//   * the reward photo, which comes from the Dog API (dogShown, with the API mocked by the test).
async function started(p){
  await p.waitForFunction(()=>window.CASES && document.getElementById('step').options.length>0 &&
    document.getElementById('startup').classList.contains('hidden'),null,{timeout:30000});
}
async function open(p,url){ await p.goto(url); await started(p); }
async function reload(p){ await p.reload(); await started(p); }
async function settled(p){
  await p.waitForFunction(()=>document.getAnimations().every(a=>{
    const t=a.effect&&a.effect.target; if(t&&t.closest&&t.closest('.burst')) return true;
    return !a.pending && a.playState!=='running'; }),null,{timeout:10000});
  // the scroll position has not moved for four frames in a row
  await p.evaluate(()=>new Promise(res=>{ let y=NaN, same=0;
    (function frame(){ if(window.scrollY===y){ if(++same>=4) return res(); } else { same=0; y=window.scrollY; } requestAnimationFrame(frame); })(); }));
}
async function ready(p,{timeout=60000, settle=true}={}){
  await p.waitForFunction(()=>document.getElementById('grade').dataset.state==='ready',null,{timeout});
  if(settle) await settled(p);
}
// the reward photo is in and faded in (only when the test mocks the Dog API); a missing photo is left to the test's own check
async function dogShown(p){
  await p.waitForSelector('#reward.hasdog',{state:'attached',timeout:10000}).catch(()=>{});
  await settled(p);
}
// Tests never ask the real website whether a newer Audit Pup exists (update_check.js tests that with a stand-in);
// offline() also blocks the Dog API, and answers for the comment library's Google Sheet with a stand-in: the copy built
// into this release (source/library), so Instructor mode reads "the Sheet" the same way on every run.
const fs=require('fs'), path=require('path');
const LIVE='https://jaycarterwells.github.io/**';
const SHEET_TABS={'225978384':'comments.csv','289661037':'version.csv','1584333285':'added.csv'};
async function noUpdateCheck(ctx){ await ctx.route(LIVE,r=>r.abort()); }
async function sheetStandIn(ctx, tabs){
  await ctx.route('https://docs.google.com/**',r=>{
    const gid=(r.request().url().match(/[?&]gid=(\d+)/)||[])[1], f=SHEET_TABS[gid];
    if(!f) return r.abort();
    /* the built-in copy's Comments and Version tabs; the Form Responses tab empty unless a test gives one, so no test depends on
       what the instructors happen to have sent with Add to library */
    const body=(tabs&&tabs[f]!=null) ? tabs[f] : f==='added.csv' ? 'Timestamp,Case,Step,Form,Line or box,Comment\n' : fs.readFileSync(path.join(__dirname,'..','source','library',f),'utf8');
    return r.fulfill({status:200, contentType:'text/csv; charset=utf-8', headers:{'access-control-allow-origin':'*'}, body}); });
  await ctx.route('https://*.googleusercontent.com/**',r=>r.abort());
}
// The page as the website serves it, at a stand-in address (Google lets only a website read the comment library: a page
// opened from a file says so instead). Returns the address to open.
const SITE='https://auditpup.test/';
async function servePage(ctx, file){
  await ctx.route(SITE+'**',r=>r.fulfill({status:200, contentType:'text/html; charset=utf-8', body:fs.readFileSync(file)}));
  return SITE+'index.html';
}
async function offline(ctx){ await ctx.route('https://dog.ceo/**',r=>r.abort()); await noUpdateCheck(ctx); await sheetStandIn(ctx); }
module.exports={ started, open, reload, settled, ready, dogShown, noUpdateCheck, offline, sheetStandIn, servePage, SHEET_TABS };
