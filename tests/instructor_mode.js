// Instructor mode in the page: the Instructor link and passcode, dropping a counselor's five Quality Review PDFs (JD),
// the report (the counselor's initials from the file names, a progress message naming each case, a section per case, rows, missing and extra pages, the unreported
// list, the spot pictures), Copy report, staying on after a reload, and Leave instructor mode. The comparison itself is
// tested in Node by compare_*.js; this proves the screen shows what compare.js finds.
const { expect }=require('./expect');
const { chromium }=require('playwright'); const path=require('path'), fs=require('fs');
const PAGE=path.join(__dirname,'..','source','tax-aide-quinn-checker.html'), OUT=path.join(__dirname,'output'); fs.mkdirSync(OUT,{recursive:true});
const JD=path.join(__dirname,'fixtures','instructor');
const { open, reload, offline, sheetStandIn, noUpdateCheck, servePage }=require('./page');
const reportReady=p=>p.waitForFunction(()=>document.getElementById('ireport').dataset.state==='ready',null,{timeout:180000});
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1366,height:768}}); await offline(ctx);
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  const SITE=await servePage(ctx,PAGE); await open(p,SITE);
  expect('the student page opens with Instructor mode off', await p.isHidden('#instructor') && await p.isVisible('#drop'));
  await p.click('#instrlink');
  expect('the Instructor link asks for the passcode', await p.isVisible('#pcinput'));
  await p.fill('#pcinput','wrong'); await p.click('#pcform button[type=submit]');
  expect('a wrong passcode is refused and says so', await p.isVisible('#pcerr') && await p.isHidden('#instructor'));
  await p.fill('#pcinput','aarp'); await p.click('#pcform button[type=submit]');
  expect('the passcode turns Instructor mode on and hides the student screen', await p.isVisible('#instructor') && await p.isHidden('#drop') && await p.isHidden('#instrlink'));
  const files=['Quinn','Baylor','Graham','Parks','Kent'].map(c=>path.join(JD,`JD ${c}.pdf`));
  await p.setInputFiles('#ifile',files);
  await p.waitForFunction(()=>/^Reading and comparing \d of 5: the \w+ case/.test((document.getElementById('ibusy')||{}).textContent||''),null,{timeout:60000});
  expect('while it works, the screen names the file and case it is on', true);
  await reportReady(p);
  const rep=await p.evaluate(()=>({who:document.querySelector('.iwho').textContent, heads:[...document.querySelectorAll('.icase h3')].map(h=>h.textContent),
    rows:[...document.querySelectorAll('.icase tbody tr.idiff')].map(r=>r.textContent), spots:[...document.querySelectorAll('img.ispot')].map(i=>!!i.src && i.naturalWidth>0),
    unrep:[...document.querySelectorAll('.iunrep summary')].map(s=>s.textContent)}));
  expect('the header names the counselor from the file names', rep.who==='Counselor: JD', rep.who);
  expect('one section per case, in alphabetical order by case name', rep.heads.length===5 && rep.heads.map(h=>h.split(':')[0]).join(',')==='Baylor,Graham,Kent,Parks,Quinn' && rep.heads[4]==='Quinn: no differences', rep.heads.join(' | '));
  expect('the report columns say Counselor, not Student', await p.$eval('.icase thead',e=>/Golden\s*Counselor/.test(e.textContent)));
  expect('the Baylor section shows the missing Preparer Notes page and WILLIE for WILLIAM', rep.rows.some(r=>/Preparer Notes.*missing/.test(r)) && rep.rows.some(r=>/WILLIAM.*WILLIE/.test(r)));
  expect('the Parks section shows Schedule A 921 golden, 970 counselor, once, naming the other pages', rep.rows.filter(r=>/^Schedule A \(p\. \d+\).*921970/.test(r)).length===1 && rep.rows.some(r=>/^Schedule A \(p\. \d+\)Also on p\. \d+.*921970/.test(r)), rep.rows.filter(r=>/921/.test(r)).join(' | '));
  expect('the Parks vouchers JD made match the golden file, so they are not extra pages', !rep.rows.some(r=>/Form 1040-ES voucher/.test(r)));
  expect('every difference has its spot picture', rep.spots.length>20 && rep.spots.every(Boolean), `${rep.spots.filter(Boolean).length} of ${rep.spots.length}`);
  expect('each case lists its unreported differences, closed', rep.unrep.length===5 && rep.unrep.every(s=>/^\d+ unreported difference/.test(s)), rep.unrep.join(' | '));
  await p.screenshot({path:path.join(OUT,'instructor_report.png'), fullPage:false});
  await ctx.grantPermissions(['clipboard-read','clipboard-write']);
  await p.click('#icopy');
  const text=await p.evaluate(()=>navigator.clipboard.readText()).catch(()=>'');
  expect('Copy report puts the report on the clipboard as text', /^Audit Pup Instructor report\nCounselor: JD/.test(text) && /Parks: /.test(text) && await p.isVisible('#icopied'), text.slice(0,80));
  // ----- comments from the library, the TS Notes checklist, and the feedback letter -----
  expect('the header names the comment library in use, read just now from the Sheet (a stand-in), with no warning',
    /^Comment library version 4 \(December 5, 2026\), read just now\. \d+ comments\.$/.test(await p.textContent('.ilib')) && !(await p.$('.iwarn')), await p.textContent('.ilib'));
  const add=await p.getAttribute('a.ilink[href*="docs.google.com/forms"]','href').catch(()=>null);
  expect('each row offers Add to library: the instructors\' Google Form with the case and form filled in',
    !!add && /^https:\/\/docs\.google\.com\/forms\/d\/e\/1FAIpQLSdqwl0hc71BeBxXIcpGFGduwUnL6k_nwxBfpW81ws_qratAEQ\/viewform\?usp=pp_url&entry\.229447433=\w+&entry\.979135167=/.test(add), add);
  // a comment written for a row goes into the form with its step (Carter, December 6)
  const sug=p.locator('.isug',{has:p.locator('a.iaddlib')}).first();
  await sug.locator('.iwrite').click();
  await sug.locator('.icustom select').selectOption({index:2});
  await sug.locator('.icustom textarea').fill('Check this line again, $xxxx & more.');
  const step=await sug.locator('.icustom select').inputValue();
  const withText=await sug.locator('a.iaddlib').getAttribute('href');
  expect('Add to library carries the comment written for the row, and its step, into the form',
    withText.indexOf('&entry.406680667='+step+'&')>0 && /&entry\.2071637180=Check%20this%20line%20again%2C%20%24xxxx%20%26%20more\.$/.test(withText), withText);
  await sug.locator('.icustom textarea').fill('');
  expect('with the comment box empty again, the link has no comment or step', !/entry\.2071637180|entry\.406680667/.test(await sug.locator('a.iaddlib').getAttribute('href')));
  expect('the format check lists the library rows to fix and to check, with their row numbers',
    /^2 library rows to fix$/.test((await p.textContent('.ichk summary')).trim()) && /Row 35 \(Baylor\): Step "S"/.test(await p.textContent('.ichk')), await p.textContent('.ichk summary'));
  const n7=p.locator('.ipick',{hasText:'Line 7 should be $921'}).first();
  expect('the Parks Schedule A row suggests answer sheet Note N7 with the counselor\'s $970 filled in', /your return has \$970\./.test(await n7.textContent()));
  expect('each row shows its best comment only (two when they tie), the rest under More comments',
    await p.evaluate(()=>[...document.querySelectorAll('.isug')].every(s=>s.querySelectorAll(':scope > .ipick').length<=2)) && await n7.isVisible());
  await n7.locator('input').check();
  expect('ticking a comment opens its words for editing', await n7.locator('textarea').isVisible() && await n7.locator('.itext').isHidden());
  await n7.locator('textarea').fill('Line 7 should be $921; your return has $970. Please look at the MAGI adjustment.');
  const kentSec=p.locator('.icase',{hasText:'JD Kent.pdf'});
  await kentSec.locator('.iacts > .iwrite').last().click();
  const custom=kentSec.locator('.icustom').last();
  await custom.locator('select').selectOption('K'); await custom.locator('textarea').fill('Please re-check the Schwab entries.');
  expect('each case has a TS Notes checklist with Found, Needs improvement and Missing for each TS Note it expects', await p.locator('.itsn').count()===5 &&
    await kentSec.locator('.itsrow').count()===2 && await kentSec.locator('.itsrow input[value="found"]').count()===2 && await kentSec.locator('.itsrow input[value="improve"]').count()===2 &&
    /Found\s*Needs improvement\s*Missing/.test(await kentSec.locator('.itsrow').first().textContent()));
  await kentSec.locator('.itsrow',{hasText:'Step N'}).locator('input[value="missing"]').check();
  await kentSec.locator('.itsrow',{hasText:'Step Q'}).locator('input[value="improve"]').check();
  await p.click('#iletterbtn');
  const letter=await p.evaluate(()=>navigator.clipboard.readText()).catch(()=>'');
  expect('Copy feedback letter: the chosen comments, edited, grouped by case and step, with the missing TS Note and the written comment',
    /^Homework Problem Review\nCounselor: JD\n\nKent:\nStep K: Brokerage sales \(Schwab 1099-B\)\n\tPlease re-check the Schwab entries\.\n\nStep N: Itemized deductions\n\tThe TS Note for this step is missing\. The example on the answer sheet shows what is needed: STEP N - VA BENEFITS[^\n]*\n\nStep Q: [^\n]+\n\tThe TS Note for this step needs improvement: it should say why and how the entry was made, so next year's counselor understands it\. The example on the answer sheet shows what is needed: STEP Q/.test(letter) &&
    /\nParks:\nStep L: [^\n]+\n\tLine 7 should be \$921; your return has \$970\. Please look at the MAGI adjustment\.\n$/.test(letter) && await p.isVisible('#iletter'), letter);
  // Graham (JD): Schedule C lines whose place can vary are tagged; benefits on one line with the same totals are not rows
  const grahamSec=p.locator('.icase',{hasText:'JD Graham.pdf'});
  // a comment written for several steps is offered once with a step menu; the step chosen there is the one in the letter
  const multi=grahamSec.locator('.ipick',{has:p.locator('select.istepsel')}).first();
  await multi.evaluate(el=>{ const d=el.closest('details'); if(d) d.open=true; });   // it may be under More comments
  const stepsOffered=await multi.locator('select.istepsel option').evaluateAll(o=>o.map(x=>x.value));
  const last=stepsOffered[stepsOffered.length-1], said=(await multi.locator('.itext').textContent()).trim();
  await multi.locator('select.istepsel').selectOption(last); await multi.locator('input.ipickbox').check();
  await p.click('#iletterbtn');
  const letter2=await p.evaluate(()=>navigator.clipboard.readText()).catch(()=>'');
  const at=letter2.indexOf('\nGraham:\n'), under=letter2.slice(at), head=under.indexOf('Step '+last+':');
  expect('a comment written for several steps shows a step menu, and the letter puts it under the step chosen',
    stepsOffered.length>1 && at>=0 && head>=0 && under.indexOf(said)>head, stepsOffered.join(',')+' | '+under.slice(0,300));
  await multi.locator('input.ipickbox').uncheck(); await multi.evaluate(el=>{ const d=el.closest('details'); if(d) d.open=false; });
  expect('Schedule C lines 10 and 23 show Placement may vary, and no other row does', await grahamSec.locator('.ivary').count()===2 && await p.locator('.ivary').count()===2 &&
    await grahamSec.locator('tr.idiff',{hasText:'Commissions and fees'}).locator('.ivary').count()===1);
  expect('Social Security and railroad retirement entered on one line with the same totals is not a row, and is in the unreported list',
    !/13700/.test(await grahamSec.locator('table').textContent()) && /13700[\s\S]*one line or on two/.test(await grahamSec.locator('.iunrep').textContent()));
  expect('JD did not enter the Step R2 itemized list, so Graham has no review box', await p.locator('.ireview').count()===0);
  // a Graham return with the Step R2 list: Schedule A line 17 differs, so the box at the top of the case says to check it by hand
  await p.evaluate(()=>{ const f=instrFiles.find(x=>x.caseId==='graham'); f.result.rows.push({page:22, goldenPage:22, name:'Schedule A', label:'Itemized on Form 1040 or 1040-SR, line 12e 17', golden:'3475', student:'9525', x:540, y:63, also:[], count:1}); renderInstructor(); });
  const rv=await p.locator('.icase',{hasText:'JD Graham.pdf'}).locator('.ireview').textContent();
  expect('a Graham return with the Step R2 itemized list shows the review box with both amounts and Note N15', /^Itemized deductions entered at Step R2\? Schedule A line 17 is \$9,525 on this return; the golden file has \$3,475\..*Note N15.*check Schedule A by hand/.test(rv), rv);
  await p.evaluate(()=>{ const f=instrFiles.find(x=>x.caseId==='graham'); f.result.rows.pop(); renderInstructor(); });
  // counselor AB's Graham has an extra page Audit Pup cannot identify (a blank Form 2106 in a font it cannot read): a yellow
  // box tells the instructor to check it by hand and send Carter the case and page (December 5)
  await p.setInputFiles('#ifile',[path.join(JD,'AB Graham.pdf')]); await reportReady(p);
  const unk=(await p.textContent('.iunknown')||'').trim();
  expect('an extra page Audit Pup cannot identify gets a yellow box naming the page, to check by hand and send to Carter',
    /^A page Audit Pup cannot identify Page 34 of this PDF is not in the golden file.*Check it by hand, and send Carter Wells the case and page number/.test(unk), unk);
  expect('Copy report includes the page Audit Pup cannot identify', /A page Audit Pup cannot identify: Page 34/.test(await p.evaluate(()=>reportText())));
  // the Sheet cannot be reached (the network is off in this test): the built-in copy, with the yellow warning
  await p.evaluate(()=>{ LIBRARY_SOURCE.comments='https://example.invalid/comments.csv'; instrLibLoading=null; });
  await p.setInputFiles('#ifile',[files[3]]); await reportReady(p);
  expect('when the library cannot be reached, a yellow warning says which copy is used: the one saved in this browser',
    /could not be reached\. Using version 4 \(December 5, 2026\), saved in this browser, which may be out of date\./.test(await p.textContent('.iwarn')), await p.textContent('.iwarn'));
  await p.evaluate(()=>{ localStorage.removeItem(LIBRARY_KEY); instrLibLoading=null; });
  await p.setInputFiles('#ifile',[files[3]]); await reportReady(p);
  expect('with nothing saved in this browser, the warning names the copy built into this version',
    /could not be reached\. Using version 4 \(December 5, 2026\), built into this version of Audit Pup, which may be out of date\./.test(await p.textContent('.iwarn')));
  await p.evaluate(()=>{ LIBRARY_SOURCE.comments=LIBRARY_SHEET+'?gid=225978384&single=true&output=csv'; instrLibLoading=null; });
  // a file named any other way gives Unknown initials
  await p.setInputFiles('#ifile',[{name:'final return.pdf', mimeType:'application/pdf', buffer:fs.readFileSync(files[0])}]); await reportReady(p);
  expect('initials that cannot be read from the file names show as Unknown', (await p.textContent('.iwho'))==='Counselor: Unknown');
  await reload(p);
  expect('Instructor mode stays on after a reload in this browser', await p.isVisible('#instructor'));
  await p.click('#ileave');
  expect('Leave instructor mode brings back the student screen', await p.isHidden('#instructor') && await p.isVisible('#drop') && await p.isVisible('#instrlink'));
  await reload(p);
  expect('after leaving, a reload opens the student screen', await p.isHidden('#instructor'));
  expect('no page errors', !errs.length, errs.join(' | '));

  // anyone with the form can add a comment, so the Sheet's text is shown only as text: markup in a comment, or in a
  // row Audit Pup cannot use, never becomes part of the page (December 6 security review)
  const ctx2=await b.newContext({viewport:{width:1366,height:768}}); await ctx2.route('https://dog.ceo/**',r=>r.abort()); await noUpdateCheck(ctx2);
  const bait='<img src=x onerror="window.__x=1">';
  await sheetStandIn(ctx2,{'added.csv':'Timestamp,Case,Step,Form,Line or box,Comment\n'+
    `x,Parks,M,Schedule A (Form 1040),Line 7,"${bait.replace(/"/g,'""')} Check line 7, $xxxx."\nx,"<b>Parks</b>",M,,,"${bait.replace(/"/g,'""')}"\n`});
  const p2=await ctx2.newPage(); p2.on('pageerror',e=>errs.push(e.message));
  await open(p2,await servePage(ctx2,PAGE)); await p2.click('#instrlink'); await p2.fill('#pcinput','aarp'); await p2.click('#pcform button[type=submit]');
  await p2.setInputFiles('#ifile',[files[3]]); await reportReady(p2);
  await p2.evaluate(()=>document.querySelectorAll('#ireport details').forEach(d=>{ d.open=true; }));
  const shown=await p2.evaluate(()=>({imgs:[...document.querySelectorAll('#ireport img')].filter(i=>/\/x$/.test(i.src)).length, bolds:[...document.querySelectorAll('#ireport b')].filter(e=>e.textContent==='Parks').length,
    ran:!!window.__x, text:document.getElementById('ireport').textContent}));
  expect('a comment added with the form is offered at once on its row', /Check line 7, (\$[\d,]+|blank)\./.test(shown.text));
  expect('markup typed into a library comment is shown as text, never run', !shown.imgs && !shown.ran && shown.text.indexOf(bait+' Check line 7')>=0, JSON.stringify({imgs:shown.imgs, ran:shown.ran}));
  expect('markup in a library row Audit Pup cannot use is shown as text', !shown.bolds && /Form Responses row 3: unknown case "<b>Parks<\/b>"/.test(shown.text));
  expect('no page errors with the stand-in Sheet', !errs.length, errs.join(' | '));
  // a copy of the page opened from a file: Google does not answer it, so it does not ask, and says why
  const p3=await ctx2.newPage(); p3.on('pageerror',e=>errs.push(e.message));
  let asked=0; p3.on('request',r=>{ if(/docs\.google\.com\/spreadsheets/.test(r.url())) asked++; });
  await open(p3,'file://'+PAGE); if(await p3.isHidden('#instructor')){ await p3.click('#instrlink'); await p3.fill('#pcinput','aarp'); await p3.click('#pcform button[type=submit]'); }
  await p3.setInputFiles('#ifile',[files[3]]); await reportReady(p3);
  expect('a copy opened from a file does not ask Google, and its yellow box says to use the website',
    !asked && /^This copy of Audit Pup was opened from a file on this computer, and Google lets only the Audit Pup website read the comment library\. Using version 4 \(December 5, 2026\), (saved in this browser|built into this version of Audit Pup), which may be out of date\. Open Instructor mode on the website for the latest comments\.$/.test((await p3.textContent('.iwarn')).trim()), await p3.textContent('.iwarn'));
  await b.close();
  console.log('instructor mode checked');
})().catch(e=>{ console.error(e); process.exit(1); });
