// Instructor mode in the page: the Instructor link and passcode, dropping a counselor's five Quality Review PDFs (JD),
// the report (the counselor's initials from the file names, a progress message naming each case, a section per case, rows, missing and extra pages, the unreported
// list, the spot pictures), Copy report, staying on after a reload, and Leave instructor mode. The comparison itself is
// tested in Node by compare_*.js; this proves the screen shows what compare.js finds.
const { expect }=require('./expect');
const { chromium }=require('playwright'); const path=require('path'), fs=require('fs');
const PAGE=path.join(__dirname,'..','source','tax-aide-quinn-checker.html'), OUT=path.join(__dirname,'output'); fs.mkdirSync(OUT,{recursive:true});
const JD=path.join(__dirname,'fixtures','instructor');
const { open, reload, offline, sheetStandIn, noUpdateCheck, servePage }=require('./page');
// the built-in comment library's version, as the page names it ("version 6 \(December 9, 2026\)", escaped for a pattern)
const LIBV=(()=>{ const [v,d]=fs.readFileSync(path.join(__dirname,'..','source','library','version.csv'),'utf8').trim().split(/\r?\n/)[1].split(',');
  const [y,m,day]=d.split('-').map(Number), month=['January','February','March','April','May','June','July','August','September','October','November','December'][m-1];
  return `version ${v} \\(${month} ${day}, ${y}\\)`; })();
// waits for the report; when another counselor's file asks whether to start a new report, answers yes
const reportReady=async p=>{ await p.waitForFunction(()=>/^(ready|ask)$/.test(document.getElementById('ireport').dataset.state),null,{timeout:180000});
  if(await p.evaluate(()=>document.getElementById('ireport').dataset.state==='ask')){ await p.click('#iasknew');
    await p.waitForFunction(()=>document.getElementById('ireport').dataset.state==='ready',null,{timeout:180000}); } };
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
    new RegExp('^Comment library '+LIBV+', read just now\\. \\d+ comments\\.$').test(await p.textContent('.ilib')) && !(await p.$('.iwarn')), await p.textContent('.ilib'));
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
  expect('a library with nothing to fix shows no format check box', !(await p.$('.ichk')));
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
  expect('Graham says which golden return JD\'s return is compared with: the golden file', /^Compared with the golden file, which this return matches best\.$/.test((await grahamSec.locator('.igolden').textContent()).trim()) &&
    /\nCompared with the golden file, which this return matches best\.\n/.test(await p.evaluate(()=>reportText())));
  expect('a case with one golden file does not say which it is compared with', await p.locator('.igolden').count()===1);
  // counselor AB's Graham has an extra page Audit Pup cannot identify (a blank Form 2106 in a font it cannot read): a yellow
  // box tells the instructor to check it by hand and send Carter the case and page (December 5)
  await p.setInputFiles('#ifile',[path.join(JD,'AB Graham.pdf')]); await reportReady(p);
  const unk=(await p.textContent('.iunknown')||'').trim();
  expect('counselor AB entered the Step R2 itemized list, so Graham is compared with the golden file with it',
    /^Compared with the golden file with the Step R2 itemized list, which this return matches best\.$/.test((await p.textContent('.igolden')).trim()));
  expect('an extra page Audit Pup cannot identify gets a yellow box naming the page, to check by hand and send to Carter',
    /^A page Audit Pup cannot identify Page 34 of this PDF is not in the golden file.*Check it by hand, and send Carter Wells the case and page number/.test(unk), unk);
  expect('Copy report includes the page Audit Pup cannot identify', /A page Audit Pup cannot identify: Page 34/.test(await p.evaluate(()=>reportText())));
  // the Sheet cannot be reached (the network is off in this test): the built-in copy, with the yellow warning
  await p.evaluate(()=>{ LIBRARY_SOURCE.comments='https://example.invalid/comments.csv'; instrLibLoading=null; });
  await p.setInputFiles('#ifile',[files[3]]); await reportReady(p);
  expect('when the library cannot be reached, a yellow warning says which copy is used: the one saved in this browser',
    new RegExp('could not be reached\\. Using '+LIBV+', saved in this browser, which may be out of date\\.').test(await p.textContent('.iwarn:not(.inewlib)')), await p.textContent('.iwarn:not(.inewlib)'));
  await p.evaluate(()=>{ localStorage.removeItem(LIBRARY_KEY); instrLibLoading=null; });
  await p.setInputFiles('#ifile',[files[3]]); await reportReady(p);
  expect('with nothing saved in this browser, the warning names the copy built into this version',
    new RegExp('could not be reached\\. Using '+LIBV+', built into this version of Audit Pup, which may be out of date\\.').test(await p.textContent('.iwarn:not(.inewlib)')));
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
    `x,Parks,M,Schedule A,Line 7,"${bait.replace(/"/g,'""')} Check line 7, $xxxx."\nx,"<b>Parks</b>",M,,,"${bait.replace(/"/g,'""')}"\nx,Baylor,S,,,A planted comment for a step Baylor does not have.\nx,Parks,K,Form 1099-R,Box 2b,Forgot to check the Taxable amount not determined box.\n`});
  const p2=await ctx2.newPage(); p2.on('pageerror',e=>errs.push(e.message));
  await open(p2,await servePage(ctx2,PAGE)); await p2.click('#instrlink'); await p2.fill('#pcinput','aarp'); await p2.click('#pcform button[type=submit]');
  await p2.setInputFiles('#ifile',[files[3]]); await reportReady(p2);
  await p2.evaluate(()=>document.querySelectorAll('#ireport details').forEach(d=>{ d.open=true; }));
  const shown=await p2.evaluate(()=>({imgs:[...document.querySelectorAll('#ireport img')].filter(i=>/\/x$/.test(i.src)).length, bolds:[...document.querySelectorAll('#ireport b')].filter(e=>e.textContent==='Parks' && !e.closest('.icases')).length,
    ran:!!window.__x, text:document.getElementById('ireport').textContent}));
  expect('a comment added with the form is offered at once on its row', /Check line 7, (\$[\d,]+|blank)\./.test(shown.text));
  expect('markup typed into a library comment is shown as text, never run', !shown.imgs && !shown.ran && shown.text.indexOf(bait+' Check line 7')>=0, JSON.stringify({imgs:shown.imgs, ran:shown.ran}));
  expect('the format check lists the library rows to fix, with their tab and row number',
    /^1 library row to fix, 1 to check$/.test((await p2.textContent('.ichk summary')).trim()) && /Form Responses row 4 \(Baylor\): Step "S"/.test(await p2.textContent('.ichk')), await p2.textContent('.ichk summary'));
  expect('markup in a library row Audit Pup cannot use is shown as text', !shown.bolds && /Form Responses row 3: unknown case "<b>Parks<\/b>"/.test(shown.text));
  // comments just sent with Add to library that need a look are listed first, in yellow (December 10: three of six this week
  // repeated a library comment, and one was filed with "Line 0")
  const fresh=(await p2.textContent('.inewlib'))||'';
  expect('a yellow box at the top lists the new comments that need a look: cannot use, wrong step, and a repeat',
    /3 comments added with Add to library need a look/.test(fresh) && /Form Responses row 3: Audit Pup cannot use it: unknown case/.test(fresh) && /Form Responses row 4 \(Baylor\): Step "S"/.test(fresh) &&
    /Form Responses row 5 \(Parks\): Much like row \d+ \(Step K, Form 1099-R\)/.test(fresh), fresh);
  // Add to library with a comment much like one the library has asks first, and Cancel opens nothing
  let opened=0; ctx2.on('page',()=>{ opened++; });
  const dupBox=p2.locator('.isug').filter({has:p2.locator('.iaddlib')}).first();
  await dupBox.locator('.iwrite').click();
  await dupBox.locator('.ictext').fill('See answer sheet page 3, Note N7. Line 7 should be $921; your return has $970. This comes from entering $10,000 on the Taxes You Paid screen.');
  const dupAsk=p2.waitForEvent('dialog',{timeout:10000}).then(async d=>{ const t=d.message(); await d.dismiss(); return t; }).catch(()=>'');
  await dupBox.locator('.iaddlib').click({noWaitAfter:true}); const question=await dupAsk;
  await p2.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));
  expect('Add to library with a comment much like a library one asks first, naming it, and Cancel adds nothing',
    /already has a comment much like this one \(Step L, Schedule A\)/.test(question) && opened===0, JSON.stringify({question:question.slice(0,90), opened}));
  expect('no page errors with the stand-in Sheet', !errs.length, errs.join(' | '));
  // a copy of the page opened from a file: Google does not answer it, so it does not ask, and says why
  const p3=await ctx2.newPage(); p3.on('pageerror',e=>errs.push(e.message));
  let asked=0; p3.on('request',r=>{ if(/docs\.google\.com\/spreadsheets/.test(r.url())) asked++; });
  await open(p3,'file://'+PAGE); if(await p3.isHidden('#instructor')){ await p3.click('#instrlink'); await p3.fill('#pcinput','aarp'); await p3.click('#pcform button[type=submit]'); }
  await p3.setInputFiles('#ifile',[files[3]]); await reportReady(p3);
  expect('a copy opened from a file does not ask Google, and its yellow box says to use the website',
    !asked && new RegExp('^This copy of Audit Pup was opened from a file on this computer, and Google lets only the Audit Pup website read the comment library\\. Using '+LIBV+', (saved in this browser|built into this version of Audit Pup), which may be out of date\\. Open Instructor mode on the website for the latest comments\\.$').test((await p3.textContent('.iwarn:not(.inewlib)')).trim()), await p3.textContent('.iwarn:not(.inewlib)'));
  // one report is one counselor (Carter, December 8): files dropped one at a time add to it while their initials match;
  // other initials start a new report and say what the cleared one had; one drop with two counselors' files says so
  const st=async()=>p3.evaluate(()=>({who:document.querySelector('.iwho').textContent, cases:document.querySelector('#icasestext').textContent,
    fresh:(document.querySelector('.inew')||{}).textContent||'', mixed:(document.querySelector('.imixed')||{}).textContent||'', heads:document.querySelectorAll('.icase h3').length}));
  await p3.setInputFiles('#ifile',[path.join(JD,'JD Quinn.pdf')]); await reportReady(p3);
  let s1=await st();
  expect('a second file with the same initials adds to the report, and the cases line lists what it has', s1.who==='Counselor: JD' && s1.heads===2 && !s1.fresh &&
    s1.cases==='Cases in this report: Parks and Quinn (2 of 5). Not added yet: Baylor, Graham and Kent.', JSON.stringify(s1));
  // a report without all five cases is not cleared without asking (Carter, December 8)
  await p3.setInputFiles('#ifile',[path.join(JD,'CD Quinn.pdf')]);
  await p3.waitForFunction(()=>document.getElementById('ireport').dataset.state==='ask');
  const ask=(await p3.textContent('#iask')).replace(/\s+/g,' ');
  expect('a file for another counselor asks before clearing a report that does not have all five cases, and says what it has',
    /^Start a new report\? The file you added is named for CD, but the report on screen is for JD and has only Parks and Quinn \(2 of 5 cases; Baylor, Graham and Kent are not added\)\. Starting a new report clears it\. ?Start a new report for CD Keep the report for JD$/.test(ask.trim()), ask);
  await p3.click('#iaskkeep');
  s1=await st();
  expect('Keep the report leaves the report as it was', s1.who==='Counselor: JD' && s1.heads===2 && !(await p3.$('#iask')), JSON.stringify(s1));
  await p3.setInputFiles('#ifile',[path.join(JD,'CD Quinn.pdf')]);
  await p3.waitForFunction(()=>document.getElementById('ireport').dataset.state==='ask');
  await p3.click('#iasknew'); await reportReady(p3);
  s1=await st();
  expect('a file with other initials starts a new report and says which cases the cleared one had', s1.who==='Counselor: CD' && s1.heads===1 &&
    /^A new report was started\. These files are named for CD, so the report for JD was cleared\. It had Parks and Quinn; Baylor, Graham and Kent were not added\./.test(s1.fresh), JSON.stringify(s1));
  // one drop with files for two counselors reads nothing and keeps the report on screen (Carter, December 16)
  await p3.setInputFiles('#ifile',[path.join(JD,'CD Kent.pdf'),path.join(JD,'JD Kent.pdf')]); await reportReady(p3);
  s1=await st();
  expect('one drop with files for two counselors names both, reads nothing, and keeps the report on screen',
    /^These files are named for different counselors: CD and JD\. Nothing was read\. Drop one counselor's files at a time/.test(s1.mixed) && s1.who==='Counselor: CD' && s1.heads===1 && !(await p3.$('#iask')), JSON.stringify(s1));
  await p3.setInputFiles('#ifile',[path.join(JD,'CD Kent.pdf')]); await reportReady(p3);
  s1=await st();
  expect('the next drop of one counselor\'s files is read, and the yellow box is gone', s1.who==='Counselor: CD' && s1.heads===2 && !s1.mixed, JSON.stringify(s1));
  await b.close();
  console.log('instructor mode checked');
})().catch(e=>{ console.error(e); process.exit(1); });
