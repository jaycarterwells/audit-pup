// Choose PDF opens the file window in Downloads (Carter, November 29: the hardest part for counselors is finding the PDF
// TaxSlayer saved). Where the browser has the File System Access picker (Chrome and Chromebooks), Audit Pup asks for it to
// start in Downloads, with an id so Chrome remembers the folder used last; the PDF picked is used like a dropped one.
// Cancelling changes nothing. Without the picker (Safari), Choose PDF opens the usual file window. The real picker cannot
// be driven by a test, so a stand-in records what Audit Pup asked for and hands back a practice PDF. Instructor mode's
// Choose PDFs works the same way, several files at once.
const path=require('path'), fs=require('fs');
const { expect }=require('./expect');
const { chromium }=require('playwright');
const { open, offline }=require('./page');
const PAGE='file://'+path.join(__dirname,'..','source','tax-aide-quinn-checker.html');
const pdf=fs.readFileSync(path.join(__dirname,'..','cases','quinn','Quinn_Sec_A.pdf')).toString('base64');
// a stand-in for the browser's picker: records each request; 'cancel' rejects as a person closing the window would
const STANDIN=`(()=>{ window.__picks=[]; window.__answer='file';
  window.showOpenFilePicker=function(opts){ window.__picks.push(opts);
    if(window.__answer==='cancel') return Promise.reject(new DOMException('closed','AbortError'));
    const bytes=Uint8Array.from(atob(window.__pdf),c=>c.charCodeAt(0)), n=opts.multiple?2:1, out=[];
    for(let i=0;i<n;i++) out.push({ getFile:()=>Promise.resolve(new File([bytes], i?'DH Kent.pdf':'Quinn step A.pdf', {type:'application/pdf'})) });
    return Promise.resolve(out); }; })();`;
(async()=>{ const b=await chromium.launch();
  // Chrome: the picker starts in Downloads
  let ctx=await b.newContext(); await offline(ctx);
  await ctx.addInitScript(`window.__pdf=${JSON.stringify(pdf)};`); await ctx.addInitScript(STANDIN);
  let p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await open(p,PAGE);
  await p.evaluate(()=>{ window.__answer='cancel'; }); await p.click('#choose');
  await p.waitForFunction(()=>window.__picks.length===1);
  expect('Choose PDF asks the browser to start in Downloads, remembering the folder for Audit Pup, PDFs only',
    await p.evaluate(()=>{ const o=window.__picks[0]; return o.startIn==='downloads' && o.id==='auditpup-pdf' && !o.multiple && /pdf/.test(JSON.stringify(o.types)); }));
  expect('cancelling the file window changes nothing', await p.isDisabled('#grade') && !(await p.textContent('#filename')).trim());
  await p.evaluate(()=>{ window.__answer='file'; }); await p.click('#choose');
  await p.waitForFunction(()=>document.getElementById('grade').dataset.state==='ready' && !document.getElementById('grade').disabled);
  expect('the PDF picked in the window is used like a dropped one', /Selected: Quinn step A\.pdf/.test(await p.textContent('#filename')));
  await p.click('#grade'); await p.waitForSelector('#results:not(.hidden)');
  expect('and it checks', /\d+\/\d+/.test(await p.textContent('#score')));
  // Instructor mode: several PDFs at once, also from Downloads
  await p.evaluate(()=>{ localStorage.setItem('auditpup.instructor','1'); }); await p.reload();
  await p.click('#ichoose');
  await p.waitForFunction(()=>window.__picks.length===1 && document.getElementById('ireport').dataset.state==='ready',null,{timeout:180000});
  expect('Instructor mode\'s Choose PDFs also starts in Downloads and takes several files',
    await p.evaluate(()=>{ const o=window.__picks[0]; return o.startIn==='downloads' && o.multiple===true; }) && await p.locator('.icase').count()>=1);
  expect('no page errors', !errs.length, errs.join(' | '));
  await ctx.close();
  // Safari and other browsers without the picker: the usual file window
  ctx=await b.newContext(); await offline(ctx); await ctx.addInitScript(()=>{ delete window.showOpenFilePicker; });
  p=await ctx.newPage(); await open(p,PAGE);
  const [chooser]=await Promise.all([p.waitForEvent('filechooser'), p.click('#choose')]);
  expect('without the picker, Choose PDF opens the usual file window', !!chooser && !chooser.isMultiple());
  await b.close();
  console.log('file picker checked');
})().catch(e=>{ console.error(e); process.exit(1); });
