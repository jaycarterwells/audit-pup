// Instructor review aids (architecture document, Appendix B): No comment needed (the tick, dimming, the reviewed count,
// Hide reviewed rows, and the ticks kept in this browser by counselor and case after a reload), the golden PDFs kept in the
// browser (IndexedDB) with the setup box, a wrong PDF refused, and Show both pages (both pages drawn, the row boxed,
// Previous row and Next row, zoom, Close). Also the footer's outlined Instructor mode button.
// Runs in Chromium (Chromebooks, and Chrome on a Mac) and in WebKit, Safari's engine, since the instructors use Safari
// on Macs. WebKit is installed on GitHub; where it is not installed that half reports SKIPPED, and on GitHub a missing
// WebKit is a failure, as in webkit_check.js.
const expectBase=require('./expect').expect;
const playwright=require('playwright'); const path=require('path'), fs=require('fs');
const ROOT=path.join(__dirname,'..'), PAGE=path.join(ROOT,'source','tax-aide-quinn-checker.html'), OUT=path.join(__dirname,'output'); fs.mkdirSync(OUT,{recursive:true});
const FIX=path.join(__dirname,'fixtures','instructor');
const { open, reload, offline, servePage }=require('./page');
const ready=async p=>{ await p.waitForFunction(()=>/^(ready|ask)$/.test(document.getElementById('ireport').dataset.state),null,{timeout:180000});
  if(await p.evaluate(()=>document.getElementById('ireport').dataset.state==='ask')){ await p.click('#iasknew');
    await p.waitForFunction(()=>document.getElementById('ireport').dataset.state==='ready',null,{timeout:180000}); } };
const GOLDEN=['baylor/Baylor_Golden.pdf','graham/Graham_Golden.pdf','graham/Graham_Golden_Itemized.pdf','kent/Kent_Golden.pdf','parks/Parks_Golden.pdf','quinn/Quinn_Golden.pdf'].map(f=>path.join(ROOT,'cases',f));
let engine='', expect=(what,ok,detail)=>expectBase(engine+what,ok,detail);
async function run(type){
  let b;
  try{ b=await playwright[type].launch(); }
  catch(e){
    if(type==='chromium' || process.env.CI){ expectBase(type+' is installed', false, e.message.split('\n')[0]); return; }
    console.log('SKIPPED: WebKit is not installed here (GitHub runs this half). '+e.message.split('\n')[0]); return;
  }
  engine=type==='webkit' ? 'WebKit: ' : '';
  const ctx=await b.newContext({viewport:{width:1366,height:768}}); await offline(ctx);
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  const SITE=await servePage(ctx,PAGE); await open(p,SITE);
  const btn=await p.$eval('#instrlink',e=>({text:e.textContent, cls:e.className, border:getComputedStyle(e).borderTopStyle}));
  expect('the footer has an outlined Instructor mode button', btn.text==='Instructor mode' && btn.cls==='outbtn' && btn.border==='solid', JSON.stringify(btn));
  await p.click('#instrlink'); await p.fill('#pcinput','AARP'); await p.click('#pcform button[type=submit]');
  await p.waitForSelector('#igchoose');
  expect('the setup box asks for the golden PDFs once, and says they stay in this browser',
    /Golden PDFs \(optional\)/.test(await p.textContent('#igset')) && /remembered in this browser only and never sent anywhere/.test(await p.textContent('#igset')) && await p.textContent('#igchoose')==='Pick golden PDFs');
  // a counselor's return is not a golden file
  await p.setInputFiles('#igfile',[path.join(FIX,'JD Quinn.pdf')]);
  await p.waitForFunction(()=>/JD Quinn\.pdf is a Quinn return, but not the golden file/.test(document.getElementById('igset').textContent),null,{timeout:60000});
  expect('a counselor\'s return picked as a golden PDF is refused and named', true);
  // the golden file printed again on another day (only its print dates differ) is still that golden file (Carter, December 17)
  await p.setInputFiles('#igfile',[path.join(FIX,'Graham golden reprint.pdf')]);
  await p.waitForFunction(()=>/Golden PDFs: 1 of 6 remembered in this browser\./.test(document.getElementById('igset').textContent),null,{timeout:60000});
  expect('a golden PDF printed again on another day is remembered as that golden file',
    /Still to pick: Baylor, Graham itemized, Kent, Parks and Quinn\./.test(await p.textContent('#igset')) && !/not the golden file/.test(await p.textContent('#igset')), await p.textContent('#igset'));
  await p.setInputFiles('#igfile',GOLDEN);
  await p.waitForFunction(()=>/Golden PDFs: all 6 remembered in this browser\./.test(document.getElementById('igset').textContent),null,{timeout:120000});
  expect('all six golden PDFs are remembered, with nothing still to pick', !/Still to pick/.test(await p.textContent('#igset')), await p.textContent('#igset'));
  await p.screenshot({path:path.join(OUT,type+'_review_setup.png')});
  await p.setInputFiles('#ifile',['Baylor','Graham'].map(c=>path.join(FIX,`EF ${c}.pdf`))); await ready(p);
  const graham=p.locator('.icase',{hasText:'EF Graham.pdf'}), baylor=p.locator('.icase',{hasText:'EF Baylor.pdf'});
  const n=await graham.locator('tbody.igroup').count(), tg=await graham.locator('.itsrow').count();
  expect('each row of the report has No comment needed and Show both pages', n>5 && await graham.locator('.inocombox').count()===n && await graham.locator('.ishow:not(.hidden)').count()===n, String(n));
  expect('the case heading counts the rows reviewed', await graham.locator('.icount').textContent().then(t=>t===`0 of ${n+tg} reviewed`), await graham.locator('.icount').textContent());
  await graham.locator('.inocombox').nth(0).check(); await graham.locator('.inocombox').nth(2).check();
  await graham.locator('tbody.igroup').nth(3).locator('.ipickbox').first().check().catch(()=>{});
  const picked=await graham.locator('tbody.igroup').nth(3).locator('.ipickbox:checked').count();
  expect('ticking No comment needed, or picking a comment, dims the row and counts it',
    await graham.locator('tbody.igroup.handled').count()===2+picked && await graham.locator('.icount').textContent().then(t=>t===`${2+picked} of ${n+tg} reviewed`) &&
    await graham.locator('tbody.igroup').nth(0).evaluate(g=>{ const other=[...document.querySelectorAll('tbody.igroup:not(.handled) tr.idiff td.ibad')][0];
      return getComputedStyle(g.querySelector('tr.idiff td.ibad')).color!==getComputedStyle(other).color; }), await graham.locator('.icount').textContent());
  await graham.locator('.ihidebox').check();
  expect('Hide reviewed rows leaves only the rows still to decide', await graham.locator('tbody.igroup:visible').count()===n-2-picked);
  await graham.locator('.ihidebox').uncheck();
  // the live summary at the top: one button per case with its rows reviewed, the total, and a button that goes to the case
  const nb=await baylor.locator('tbody.igroup').count(), chips=await p.textContent('#ichips');
  const tb=await baylor.locator('.itsrow').count();
  expect('the summary at the top counts each case\'s rows and TS Notes as one count, and the total', tb>0 && tg>0 && chips.includes(`Baylor: 0 of ${nb+tb} reviewed`) &&
    chips.includes(`Graham: ${2+picked} of ${n+tg} reviewed`) && chips.includes(`In all: ${2+picked} of ${n+nb+tb+tg} reviewed.`), chips);
  // a TS Note marked counts; a case is green only when every row and every TS Note is done
  await baylor.locator('.itsrow').first().locator('input').first().check();
  expect('a TS Note marked is counted', await baylor.locator('.icount').textContent()===`1 of ${nb+tb} reviewed`, await baylor.locator('.icount').textContent());
  for(let i=0;i<nb;i++) await baylor.locator('tbody.igroup').nth(i).locator('.inocombox').check();
  expect('every row reviewed but TS Notes left: not green', !(await baylor.locator('.icount').getAttribute('class')).includes('all'));
  for(let i=1;i<tb;i++) await baylor.locator('.itsrow').nth(i).locator('input').first().check();
  expect('every row and TS Note done: green, in the heading and the summary', (await baylor.locator('.icount').getAttribute('class')).includes('all') &&
    (await p.locator('.ichip',{hasText:'Baylor'}).getAttribute('class')).includes('all'));
  for(let i=0;i<nb;i++) await baylor.locator('tbody.igroup').nth(i).locator('.inocombox').uncheck();
  await baylor.locator('.iclearbtn').click(); await baylor.locator('.iclearyes').click();
  await p.locator('.ichip',{hasText:'Graham'}).click();
  expect('a summary button goes to its case', await p.evaluate(()=>document.activeElement.tagName==='H3' && /^Graham/.test(document.activeElement.textContent)));
  // the whole review is kept for the next visit: ticks, comments ticked (as edited) and written, and the TS Notes checklist
  const pick=graham.locator('tbody.igroup').nth(3).locator('.ipick').first();
  if(picked) await pick.locator('textarea').fill('Edited for this counselor.');
  await graham.locator('tbody.igroup').nth(4).locator('.isug .iwrite').click();
  await graham.locator('tbody.igroup').nth(4).locator('.icustom textarea').fill('My own words for this row.');
  await graham.locator(':scope > .iacts .iwrite').click(); await graham.locator(':scope > .icustom textarea').last().fill('A note for the whole case.');
  const tsCount=await graham.locator('.itsrow').count(); if(tsCount) await graham.locator('.itsrow').first().locator('input[value="improve"]').check();
  await baylor.locator('.inocombox').first().check();
  const letter=await p.evaluate(()=>JSON.stringify(letterPicks()));
  await reload(p); await p.setInputFiles('#ifile',['Baylor','Graham'].map(c=>path.join(FIX,`EF ${c}.pdf`))); await ready(p);
  expect('after a reload the whole review is back: ticks, comments ticked and edited, comments written, the TS Notes checklist',
    await graham.locator('.inocombox:checked').count()===2 && await graham.locator('.ipickbox:checked').count()===picked && (!picked || await pick.locator('textarea').inputValue()==='Edited for this counselor.') &&
    await graham.locator('tbody.igroup').nth(4).locator('.icustom textarea').inputValue()==='My own words for this row.' &&
    await graham.locator(':scope > .icustom textarea').last().inputValue()==='A note for the whole case.' &&
    (!tsCount || await graham.locator('.itsrow').first().locator('input[value="improve"]').isChecked()) && await baylor.locator('.inocombox:checked').count()===1 &&
    await graham.locator('.icount').textContent().then(t=>t===`${4+picked} of ${n+tg} reviewed`), await graham.locator('.icount').textContent());
  expect('the feedback letter after a reload is the same as before it', await p.evaluate(()=>JSON.stringify(letterPicks()))===letter);
  expect('Clear this review shows only for a case with something marked', await graham.locator('.iclearbtn').isVisible() && await baylor.locator('.iclearbtn').isVisible());
  await graham.locator('.iclearbtn').click();
  expect('Clear this review asks first, naming the case', /Clear everything you marked for Graham/.test(await graham.locator('.iclearask').textContent()));
  await graham.locator('.iclearno').click();
  expect('Keep it leaves everything', await graham.locator('.inocombox:checked').count()===2 && await graham.locator('.icustom').count()===2);
  await graham.locator('.iclearbtn').click(); await graham.locator('.iclearyes').click();
  expect('Clear it clears everything marked for that case only',
    await graham.locator('.inocombox:checked').count()===0 && await graham.locator('.ipickbox:checked').count()===0 && await graham.locator('.icustom').count()===0 &&
    await graham.locator('.itsrow input:checked').count()===0 && await baylor.locator('.inocombox:checked').count()===1 &&
    await graham.locator('.icount').textContent().then(t=>t===`0 of ${n+tg} reviewed`) && await graham.locator('.iclearbtn').isHidden(), await graham.locator('.icount').textContent());
  await reload(p); await p.setInputFiles('#ifile',['Baylor','Graham'].map(c=>path.join(FIX,`EF ${c}.pdf`))); await ready(p);
  expect('after a reload the cleared case stays clear and the other case keeps its tick', await graham.locator('.inocombox:checked').count()===0 && await graham.locator('.icustom').count()===0 && await baylor.locator('.inocombox:checked').count()===1);
  await baylor.locator('.inocombox').first().uncheck();
  await graham.locator('.inocombox').nth(0).check(); await graham.locator('.inocombox').nth(2).check();
  expect('the No comment needed checkboxes never go into the report text', !/No comment needed|reviewed/.test(await p.evaluate(()=>reportText())));
  // Show both pages
  const row=graham.locator('tbody.igroup[data-kind="r"]').first();
  await row.locator('.ishow').click();
  const drawn=()=>p.waitForFunction(()=>document.getElementById('bpback').dataset.state==='ready',null,{timeout:60000});
  await drawn();
  const v=await p.evaluate(()=>({title:document.getElementById('bptitle').textContent, count:document.getElementById('bpcount').textContent,
    g:document.getElementById('bpgcap').textContent, s:document.getElementById('bpscap').textContent,
    gw:document.getElementById('bpgc').width, sw:document.getElementById('bpsc').width, gl:document.getElementById('bpgc').getAttribute('aria-label'), sl:document.getElementById('bpsc').getAttribute('aria-label')}));
  expect('Show both pages opens over the report with the golden page and the counselor\'s page, the row boxed on both',
    await p.isVisible('#bp') && v.gw>300 && v.sw>300 && /the row boxed/.test(v.gl) && /the row boxed/.test(v.sl) && /^Golden file, page \d+ \(Graham_Golden(_Itemized)?\.pdf\)$/.test(v.g) && /^Counselor EF, page \d+ \(EF Graham\.pdf\)$/.test(v.s), JSON.stringify(v));
  await p.screenshot({path:path.join(OUT,type+'_review_both_pages.png')});
  const at=+v.count.match(/^Row (\d+)/)[1]; await p.click('#bpnext'); await drawn();
  expect('Next row moves to the next row of the case', await p.textContent('#bpcount')===`Row ${at+1} of ${n}`, await p.textContent('#bpcount'));
  for(let k=at+1;k>1;k--){ await p.click('#bpprev'); await drawn(); }
  expect('Previous row goes back, and is off on the first row', await p.textContent('#bpcount')===`Row 1 of ${n}` && await p.isDisabled('#bpprev'), await p.textContent('#bpcount'));
  const w0=await p.$eval('#bpgc',c=>c.style.width); await p.click('.bpzoom[data-side="g"][data-dir="1"]'); await drawn();
  expect('zoom in draws the page larger', parseInt(await p.$eval('#bpgc',c=>c.style.width))>parseInt(w0), w0+' '+await p.$eval('#bpgc',c=>c.style.width));
  await p.keyboard.press('Escape');
  expect('Escape closes the window and puts the focus back on the row\'s button', await p.isHidden('#bpback') && await p.evaluate(()=>document.activeElement.classList.contains('ishow')));
  // a missing page: only the golden page; Baylor's report has one
  const miss=baylor.locator('tbody.igroup[data-kind="m"]').first();
  if(await miss.count()){ await miss.locator('.ishow').click(); await drawn();
    expect('a missing page shows the golden page, and says the counselor\'s return does not have it', await p.isVisible('#bpgc') && /not in the counselor's return/.test(await p.textContent('#bpsm')));
    await p.click('#bpclose'); }
  // the ticks are kept for this counselor and case after the page is closed and opened again
  await reload(p); await p.setInputFiles('#ifile',['Graham'].map(c=>path.join(FIX,`EF ${c}.pdf`))); await ready(p);
  expect('after a reload with only the Graham PDF, its ticks are still there', await p.locator('.icase .inocombox:checked').count()===2 && await p.textContent('.icase .icount').then(t=>t===`2 of ${n+tg} reviewed`), await p.textContent('.icase .icount'));
  expect('the golden PDFs are still remembered after a reload', /all 6 remembered in this browser/.test(await p.textContent('#igset')));
  await p.setInputFiles('#ifile',[path.join(FIX,'JD Graham.pdf')]); await ready(p);
  expect('another counselor\'s report starts with nothing marked', await p.locator('.icase .inocombox:checked').count()===0 && await p.locator('.icase .icustom').count()===0);
  expect('the golden box offers Pick golden PDFs and no remove button', await p.textContent('#igchoose')==='Pick golden PDFs' && !(await p.$('#igremove')));
  expect('no page errors', errs.length===0, errs.join(' | '));
  await b.close();
}
(async()=>{ await run('chromium'); await run('webkit'); })().catch(e=>{ console.error(e); process.exit(1); });
