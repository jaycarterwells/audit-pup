// Instructor review aids (architecture document, Appendix B): No comment needed (the tick, dimming, the handled count,
// Hide handled rows, and the ticks kept in this browser by counselor and case after a reload), the golden PDFs kept in the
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
  expect('the setup box asks for the golden PDFs once, and says they stay on this computer',
    /Golden files on this computer \(optional\)/.test(await p.textContent('#igset')) && /never sends them anywhere/.test(await p.textContent('#igset')));
  // a counselor's return is not a golden file
  await p.setInputFiles('#igfile',[path.join(FIX,'JD Quinn.pdf')]);
  await p.waitForFunction(()=>/JD Quinn\.pdf is a Quinn return, but not the golden file/.test(document.getElementById('igset').textContent),null,{timeout:60000});
  expect('a counselor\'s return picked as a golden PDF is refused and named', true);
  await p.setInputFiles('#igfile',GOLDEN);
  await p.waitForFunction(()=>/6 golden PDFs kept/.test(document.getElementById('igset').textContent),null,{timeout:120000});
  expect('the six golden PDFs are kept: Baylor, Graham, Graham itemized, Kent, Parks and Quinn',
    /6 golden PDFs kept: Baylor, Graham, Graham itemized, Kent, Parks and Quinn, each the version Audit Pup compares with\./.test(await p.textContent('#igset')), await p.textContent('#igset'));
  await p.screenshot({path:path.join(OUT,type+'_review_setup.png')});
  await p.setInputFiles('#ifile',['Baylor','Graham'].map(c=>path.join(FIX,`EF ${c}.pdf`))); await ready(p);
  const graham=p.locator('.icase',{hasText:'EF Graham.pdf'}), baylor=p.locator('.icase',{hasText:'EF Baylor.pdf'});
  const n=await graham.locator('tbody.igroup').count();
  expect('each row of the report has No comment needed and Show both pages', n>5 && await graham.locator('.inocombox').count()===n && await graham.locator('.ishow:not(.hidden)').count()===n, String(n));
  expect('the case heading counts the rows handled', await graham.locator('.icount').textContent()===`0 of ${n} rows handled`, await graham.locator('.icount').textContent());
  await graham.locator('.inocombox').nth(0).check(); await graham.locator('.inocombox').nth(2).check();
  await graham.locator('tbody.igroup').nth(3).locator('.ipickbox').first().check().catch(()=>{});
  const picked=await graham.locator('tbody.igroup').nth(3).locator('.ipickbox:checked').count();
  expect('ticking No comment needed, or picking a comment, dims the row and counts it',
    await graham.locator('tbody.igroup.handled').count()===2+picked && await graham.locator('.icount').textContent()===`${2+picked} of ${n} rows handled` &&
    await graham.locator('tbody.igroup').nth(0).evaluate(g=>{ const other=[...document.querySelectorAll('tbody.igroup:not(.handled) tr.idiff td.ibad')][0];
      return getComputedStyle(g.querySelector('tr.idiff td.ibad')).color!==getComputedStyle(other).color; }), await graham.locator('.icount').textContent());
  await graham.locator('.ihidebox').check();
  expect('Hide handled rows leaves only the rows still to decide', await graham.locator('tbody.igroup:visible').count()===n-2-picked);
  await graham.locator('.ihidebox').uncheck();
  expect('Clear the ticks shows once the case has a tick', await graham.locator('.iclearbtn').isVisible() && await baylor.locator('.iclearbtn').isHidden());
  await graham.locator('.iclearbtn').click();
  expect('Clear the ticks asks first, naming the case', /Clear every No comment needed tick for Graham\?/.test(await graham.locator('.iclearask').textContent()));
  await graham.locator('.iclearno').click();
  expect('Keep them leaves every tick', await graham.locator('.inocombox:checked').count()===2);
  await baylor.locator('.inocombox').first().check();
  await graham.locator('.iclearbtn').click(); await graham.locator('.iclearyes').click();
  expect('Clear the ticks clears that case\'s No comment needed ticks only; comments ticked and the other case stay',
    await graham.locator('.inocombox:checked').count()===0 && await graham.locator('.ipickbox:checked').count()===picked && await baylor.locator('.inocombox:checked').count()===1 &&
    await graham.locator('.icount').textContent()===`${picked} of ${n} rows handled`, await graham.locator('.icount').textContent());
  await reload(p); await p.setInputFiles('#ifile',['Baylor','Graham'].map(c=>path.join(FIX,`EF ${c}.pdf`))); await ready(p);
  expect('after a reload the cleared case has no ticks and the other case keeps its tick', await graham.locator('.inocombox:checked').count()===0 && await baylor.locator('.inocombox:checked').count()===1);
  await baylor.locator('.inocombox').first().uncheck();
  await graham.locator('.inocombox').nth(0).check(); await graham.locator('.inocombox').nth(2).check();
  expect('the ticks never go into the report text', !/No comment needed|handled/.test(await p.evaluate(()=>reportText())));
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
  expect('after a reload, the same counselor\'s No comment needed ticks are still there', await p.locator('.icase .inocombox:checked').count()===2 && await p.textContent('.icase .icount')===`2 of ${n} rows handled`, await p.textContent('.icase .icount'));
  expect('the golden PDFs are still kept after a reload', /6 golden PDFs kept/.test(await p.textContent('#igset')));
  await p.setInputFiles('#ifile',[path.join(FIX,'JD Graham.pdf')]); await ready(p);
  expect('another counselor\'s report starts with no ticks', await p.locator('.icase .inocombox:checked').count()===0);
  await p.click('#igremove'); await p.waitForSelector('text=The golden PDFs were removed from this computer.');
  expect('Remove the copies clears them, and the Show both pages buttons go away', await p.locator('.ishow:not(.hidden)').count()===0 && await p.isVisible('#igchoose'));
  expect('no page errors', errs.length===0, errs.join(' | '));
  await b.close();
}
(async()=>{ await run('chromium'); await run('webkit'); })().catch(e=>{ console.error(e); process.exit(1); });
