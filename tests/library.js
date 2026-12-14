// Instructor mode's comment library (source/library.js), in Node with no browser:
//   * reading the CSV as Google Sheets writes it (quotes, commas and line breaks in a cell, Windows line ends, a BOM);
//   * columns found by name in any order, a missing column refused, rows it cannot use listed with the reason, Retired left out;
//   * the copy built into the release (source/library/comments.csv) reads with no bad rows, for the five cases;
//   * suggestions for counselor JD's report rows: the matching 2026 comment is the one shown, with $xxxx filled in;
//   * suggestions for counselor AB's Baylor and Graham (December 2): for each instructor comment the PDF can show, that
//     comment is the one shown, and few comments that do not apply are shown;
//   * every fallback with the network off: no Sheet set, Sheet unreachable with and without a copy saved in this browser,
//     a Sheet that shrinks by a lot, and a good read saved for next time;
//   * the Add to library link, and the feedback letter grouped by case and step.
const { expect }=require('./expect');
const { loadCompare, goldenPages, studentFile, readPdf }=require('./instructor');
const E=loadCompare();
const NAMES=['Baylor','Graham','Kent','Parks','Quinn'];

// ----- reading CSV -----
const csv=E.parseCsv('﻿A,B,C\r\n1,"two, with comma","say ""hi""\nnext line"\r\n\r\n,,\n4,5,6');
expect('CSV: a BOM, quoted commas, quotes, line breaks in a cell, and Windows line ends', JSON.stringify(csv)===JSON.stringify([['A','B','C'],['1','two, with comma','say "hi"\nnext line'],['4','5','6']]), JSON.stringify(csv));

// ----- reading the library -----
let lib=E.readLibrary('Status,Comment,Line or box,Form,Step,Case\nActive,Moved columns work.,Line 7,Schedule A,l,parks\nRetired,Old one.,,Form 1040,A,Quinn\n,No case here.,,,A,\nActive,,,Form 1040,A,Kent\nActive,Unknown case.,,,A,Smith\n',
  'Version,Date\n7,2026-12-02\n', NAMES);
expect('columns are found by name in any order; case names and step letters are normalized', lib.comments.length===1 && lib.comments[0].caseName==='Parks' && lib.comments[0].step==='L' && lib.comments[0].form==='Schedule A', JSON.stringify(lib.comments));
expect('a Retired comment is left out and counted', lib.retired===1);
expect('rows it cannot use are listed with the reason', JSON.stringify(lib.bad.map(b=>b.row+' '+b.why))===JSON.stringify(['4 no case','5 no comment','6 unknown case "Smith"']), JSON.stringify(lib.bad));
expect('the version and date come from the Version tab', lib.version==='7' && lib.date==='2026-12-02' && E.libraryName(lib)==='version 7 (December 2, 2026)', E.libraryName(lib));
const noCol=E.readLibrary('Case,Step,Form,Comment\nKent,A,Form 1040,x\n','',NAMES);
expect('a library with a missing column is refused, naming it', /no column named Line or box/.test(noCol.error||''), noCol.error);
expect('an empty library is refused', !!E.readLibrary('','',NAMES).error);

const built=E.readLibrary(global.LIBRARY_SNAPSHOT.comments, global.LIBRARY_SNAPSHOT.version, NAMES);
expect('the built-in library reads with no bad rows', !built.error && !built.bad.length && built.comments.length>=100, built.error||JSON.stringify(built.bad));
expect('the built-in library has comments for all five cases', NAMES.every(n=>built.comments.some(c=>c.caseName===n)));
const LONG_DASH=new RegExp('\\u2014|-'+'-');   // the style rule: no long dashes in what instructors and counselors read
expect('every built-in comment is plain text with no long dash', built.comments.every(c=>!LONG_DASH.test(c.comment) && !/<[a-z]/i.test(c.comment)));

// ----- filling in the counselor's value -----
expect('$xxxx becomes the counselor\'s value, with commas', E.fillValue('Line 7 should be $921; your return has $xxxx.','1520')==='Line 7 should be $921; your return has $1,520.');
expect('$xxxx with a blank value says blank', E.fillValue('It is $xxxx.','')==='It is blank.');
expect('a comment without $xxxx is unchanged', E.fillValue('No value here.','970')==='No value here.');

// ----- the format check: every way a row can be entered wrong is flagged with its row number (Carter, December 4) -----
const known=E.libraryKnown(E.CASES, c=>goldenPages(c.id,E));
const planted=E.readLibrary('Case,Step,Form,Line or box,Comment,Status\n'+
  'Kent,N,Schedule A,Line 5b,Fine as it is.,Active\n'+            // row 2: no problem
  'Kent,N,Schedule A,Line 5b,Status typo.,Actve\n'+               // row 3
  'Kent,F,Schedule A,Line 5b,Kent has no Step F.,Active\n'+       // row 4
  'Kent,N,Sched A,Line 5b,Form misspelled.,Active\n'+             // row 5
  'Kent,N,Schedule A,5b,No word before the line.,Active\n'+       // row 6
  'Kent,N,Schedule A,Line 99,No line 99 as text on the form.,Active\n'+   // row 7: no problem (matched by its words)
  'Kent,N,Schedule A,Line 5b,The value was $xx.,Active\n'+        // row 8
  'Kent,N,Schedule A,Line 5b,Fine as it is.,Active\n'+            // row 9: same as row 2
  'Kent,,,,A mistake the PDF cannot show.,\n'+                    // row 10: no problem
  'Kent,R,Form 8962,Line 1,A form the golden file does not print.,Active\n','',NAMES);   // row 11: no problem (Other comments)
const found=E.checkLibrary(planted,known), on=r=>found.filter(x=>x.row===r);
expect('format check: a correct row, a row with no form, a line not printed as text, and a form the golden file does not print are not flagged',
  !on(2).length && !on(7).length && !on(10).length && !on(11).length, JSON.stringify(found));
expect('format check: a misspelled status is flagged', /Status "Actve"/.test((on(3)[0]||{}).problem));
expect('format check: a step the case does not have is flagged', /Step "F" is not one of the steps/.test((on(4)[0]||{}).problem));
expect('format check: a form the golden file does not have is flagged, with the likely name', /Form "Sched A".*Did you mean "Schedule A/.test((on(5)[0]||{}).problem), (on(5)[0]||{}).problem);
expect('format check: a line number with no word in front is flagged', /write "Line 5b"/.test((on(6)[0]||{}).problem));
expect('format check: a misspelled $xxxx is flagged', /\$xxxx/.test((on(8)[0]||{}).problem));
expect('format check: a repeated row is flagged, naming the first', /Same as row 2/.test((on(9)[0]||{}).problem));
expect('format check: the likely name never guesses another form number', !E.libNearName('Form 8949','Form 8962') && E.libNearName('Schedule A','Shedule A'));
// every form in the five golden files, written the short ways people type them (an instructor wrote Sch E and CA 540,
// December 5): each is recognized as that form and as no other (Schedule A is never Schedule B, 1040 never Form 1040-V)
{
  const forms=new Set(); E.CASES.forEach(c=>goldenPages(c.id,E).forEach(p=>forms.add(E.shownName(p))));
  const lower=new Set([...forms].map(n=>n.toLowerCase())), canon=n=>E.libFormWords(n).join(' ');
  const shortWays=n=>{ const a=n.replace(/\s*\((Form 1040|540)\)/,'');
    return [a, a.replace(/^Schedule /,'Sch '), a.replace(/^Schedule /,'Sched '), n.replace(/^Schedule /,'Sch '), n.replace(/^Form /,''),
      n.replace(/^CA Form 540/,'CA 540'), n.replace(/-/g,''), a.replace(/^Schedule /,'Shedule ')].filter(x=>!lower.has(x.toLowerCase())); };
  const missed=[], wrong=[];
  forms.forEach(n=>shortWays(n).forEach(v=>{ if(!E.libNearName(n,v)) missed.push(v+' for '+n);
    forms.forEach(m=>{ if(canon(m)!==canon(n) && E.libNearName(m,v)) wrong.push(v+' taken for '+m); }); }));
  expect('format check: every golden form written the short way (Sch E, CA 540, W2, 8962) is recognized', !missed.length, missed.join(' | '));
  expect('format check: a short form name is never taken for another form', !wrong.length, wrong.join(' | '));
  const near=E.checkLibrary(E.readLibrary('Case,Step,Form,Line or box,Comment,Status\nKent,N,CA 540,Line 19,Union dues.,Active\nParks,E,Sch E,Line 2,Fair rental days.,Active\nGraham,O,Form SSA-1099,Premium,Not printed.,Active\n','',NAMES),known);
  expect('format check: "CA 540" and "Sch E" are flagged with the exact name to use; a form the return does not print is not',
    /Did you mean "CA Form 540"/.test((near.find(x=>x.row===2)||{}).problem) && /Did you mean "Schedule E \(Form 1040\)"/.test((near.find(x=>x.row===3)||{}).problem) && !near.some(x=>x.row===4), JSON.stringify(near));
}
// the same comment written for several steps (Graham's 1099-R state boxes, Steps C to J) is offered once, with every step,
// so the instructor picks the step for the letter (Carter, December 5: keep the step for coaching)
{
  const row={name:'Form 1099-R', label:'Boxes 14 to 16', golden:'500', student:''};
  const all=E.suggestionsFor(built,'Graham',row), list=all.top.concat(all.more), state=list.filter(c=>/no state tax withheld on a 1099-R/.test(c.comment));
  expect('the 1099-R state boxes comment is offered once, with Steps C to J and M', state.length===1 && JSON.stringify(state[0].steps)==='["C","D","E","F","G","H","I","J","M"]', JSON.stringify(state.map(c=>c.steps||c.step)));
  const other=E.otherComments(built,'Graham',[]).filter(c=>/no state tax withheld on a 1099-R/.test(c.comment));
  expect('Other comments lists it once too, with its steps', other.length===1 && other[0].steps.length===9);
  expect('the library keeps every copy (each step\'s row stays in the Sheet)', built.comments.filter(c=>c.caseName==='Graham' && /no state tax withheld on a 1099-R/.test(c.comment)).length===10);   // 9 on Form 1099-R and Step M's twin on the Return summary (an instructor, December 11)
}
expect('format check: every problem is found', found.length===6 && found.every(x=>x.level==='fix'), JSON.stringify(found));
// the built-in copy: these are known and listed in docs/open-issues.md; any other row with a problem fails here
const KNOWN_ISSUES=[];
const builtIssues=E.checkLibrary(built,known).map(x=>x.row+' '+x.level);
expect('format check: the built-in copy has only its known issues (see docs/open-issues.md)', JSON.stringify(builtIssues)===JSON.stringify(KNOWN_ISSUES), JSON.stringify(builtIssues));

// ----- a new comment much like one the library has (December 10: three of the six comments sent that week repeated one) -----
// Only the same step and form make a repeat (an instructor, December 11): the same words for another step, form or box, or on the
// Return summary as well as the 1099-R where the mistake can be caught too, are meant
{ const SMW='The Simplified Method Worksheet in TaxSlayer needs be filled out so TS will carry forward the information. The Bogart tool is required also, as the TS worksheet does not calculate all of the information needed.  It is a two-step process.';
  const STATE='If there is no state tax withheld on a 1099-R you don\u2019t have to enter anything in the state section. Even if Box 15 and 16 are filled in on the paper form.';
  const real=[['Baylor','B','Form W-2','Retirement box in Box 13 was not checked',/Retirement plan box in Box 13/],
    ['Graham','K','form 1099-r',SMW,/Simplified Method Worksheet/],
    ['Graham','M','Form 1099-R',STATE,/no state tax withheld on a 1099-R/]];
  for(const [c,st,f,t,like] of real){ const m=E.similarComment(built.comments,c,t,st,f); expect(`a repeat of a library comment for the same step and form is found: "${t.slice(0,40)}"`, !!m && like.test(m.comment) && m.step===st, m && m.comment); }
  for(const [c,st,f,t] of [['Graham','M','Simplified Method Worksheet',SMW],['Graham','M','Form W-2',STATE],['Baylor','A','Form W-2','Retirement box in Box 13 was not checked'],
      ['Graham','F','Form 1099-R','Forgot to enter the amount in Box 7.'],['Baylor','J','Form 8863','The student did receive a Form 1098-T for the current tax year. Part III line 22 (2) should have been marked Yes.'],['Kent','B','Form 1040','Forgot to enter the amount in Box 1a.']])
    expect(`not a repeat (another step or form, or new words): "${t.slice(0,40)}" (Step ${st}, ${f})`, !E.similarComment(built.comments.filter(x=>!/1098-T for the current/.test(x.comment)),c,t,st,f), (E.similarComment(built.comments,c,t,st,f)||{}).comment);
  // the same words for two steps and two forms, both sent with Add to library (Parks, December 11): neither is called a repeat
  const ADD2='Timestamp,Case,Step,Form,Line or box,Comment\n12/11/2026 9:00:00,Parks,I,Schedule 1,Line 8z,"The $100 from 1099-MISC Box 3 was incorrectly entered directly under Other income."\n12/11/2026 9:05:00,Parks,D,Schedule 1,Line 8j,"The $30 from 1099-NEC Box 1 was incorrectly entered directly under Other income."\n12/11/2026 9:10:00,Parks,D,Schedule 1,Line 8j,"The $30 from the 1099-NEC Box 1 was entered directly under Other income, which is incorrect."\n';
  const lib2=E.readLibrary(global.LIBRARY_SNAPSHOT.comments, global.LIBRARY_SNAPSHOT.version, NAMES, ADD2), notes=E.checkLibrary(lib2,known).filter(x=>/Much like/.test(x.problem)).map(x=>x.row);
  expect('format check: the same words for another step are not a repeat, the same step and form are', JSON.stringify(notes)==='[3,4]', JSON.stringify(notes));
}
// ----- the Form Responses tab: comments added with the Add to library form -----
{ const ADDED='Timestamp,Case,Step,Form,Line or box,Comment\n12/6/2026 10:15:00,Kent,B,Form 1040,Line 1a,"A comment added with the form, $xxxx."\n12/6/2026 10:20:00,Kenty,A,,,Bad case.\n12/6/2026 10:21:00,Kent,A,Form 1040,Line 1a,\n';
  const lib=E.readLibrary(global.LIBRARY_SNAPSHOT.comments, global.LIBRARY_SNAPSHOT.version, NAMES, ADDED), c=lib.comments[lib.comments.length-1];
  expect('a comment added with the form is used at once, Active, after the Comments tab\'s rows', lib.comments.length===built.comments.length+1 && c.comment==='A comment added with the form, $xxxx.' && c.status==='Active' && c.tab==='Form Responses' && c.row===2 && c.id>built.comments[built.comments.length-1].id, JSON.stringify(c));
  expect('a Form Responses row Audit Pup cannot use is listed by its tab and row', JSON.stringify(lib.bad.map(E.libRowName))==='["Form Responses row 3","Form Responses row 4"]', JSON.stringify(lib.bad));
  expect('a Form Responses tab with only its header adds nothing', E.readLibrary(global.LIBRARY_SNAPSHOT.comments,'',NAMES,'Timestamp,Case,Step,Form,Line or box,Comment\n').comments.length===built.comments.length);
  // the built-in copy of the Form Responses tab: every response the instructors sent is a usable comment, after the Comments tab's
  { const rows=E.parseCsv(global.LIBRARY_SNAPSHOT.added).slice(1).filter(r=>r.some(Boolean)), all=E.readLibrary(global.LIBRARY_SNAPSHOT.comments, global.LIBRARY_SNAPSHOT.version, NAMES, global.LIBRARY_SNAPSHOT.added);
    expect('the built-in copy of the Form Responses tab reads, each response a comment', /^Timestamp,Case,Step,Form,Line or box,Comment\s*$/m.test(global.LIBRARY_SNAPSHOT.added.split('\n')[0]) && all.comments.length===built.comments.length+rows.length && !all.bad.some(b=>b.tab==='Form Responses'), rows.length+' responses, '+(all.comments.length-built.comments.length)+' used'); }
  const broken=E.readLibrary(global.LIBRARY_SNAPSHOT.comments,'',NAMES,'Timestamp,Case,Comment\nx,Kent,y\n');
  expect('a Form Responses tab missing a column is an error, so the whole Sheet is not used', /Form Responses tab has no column named Step, Form, Line or box/.test(broken.error||'') && !broken.comments.length, broken.error);
  const dup=E.checkLibrary(E.readLibrary(global.LIBRARY_SNAPSHOT.comments,'',NAMES,'Timestamp,Case,Step,Form,Line or box,Comment\nx,'+[built.comments[0].caseName,built.comments[0].step,built.comments[0].form,built.comments[0].line,'"'+built.comments[0].comment+'"'].join(',')+'\n'),known).filter(x=>x.tab);
  expect('the format check names a form comment that repeats a Comments tab row by both rows', dup.length===1 && E.libRowName(dup[0])==='Form Responses row 2' && /^Same as row 2:/.test(dup[0].problem), JSON.stringify(dup)); }

// ----- where the library lives (Carter, December 6): the instructors' published Sheet and their Google Form -----
expect('the library is read from the instructors\' published Sheet: its Comments, Version and Form Responses tabs',
  ['comments','version','added'].every(k=>E.LIBRARY_SOURCE[k].indexOf('https://docs.google.com/spreadsheets/d/e/')===0 && /&output=csv$/.test(E.LIBRARY_SOURCE[k])) &&
  new Set(Object.values(E.LIBRARY_SOURCE)).size===3);
expect('the Add to library form is the instructors\' Google Form, with all five answers it can fill in',
  /^https:\/\/docs\.google\.com\/forms\/d\/e\/[\w-]+\/viewform$/.test(E.LIBRARY_FORM.url) && Object.values(E.LIBRARY_FORM.fields).length===5 && Object.values(E.LIBRARY_FORM.fields).every(f=>/^entry\.\d+$/.test(f)));
expect('the Add to library link fills in a written comment and its step', /&entry\.406680667=B&entry\.979135167=Form%201040&entry\.551876375=Line%201&entry\.2071637180=Say%20%24xxxx\.$/.test(E.libraryFormLink({caseName:'Kent', step:'B', form:'Form 1040', line:'Line 1', comment:'Say $xxxx.'})||''));
expect('the Add to library link opens the form with the case, form and line', /^https:\/\/docs\.google\.com\/forms\/.*\?usp=pp_url&entry\.229447433=Kent&entry\.979135167=Form%201040&entry\.551876375=Line%201$/.test(E.libraryFormLink({caseName:'Kent', form:'Form 1040', line:'Line 1'})||''), E.libraryFormLink({caseName:'Kent', form:'Form 1040', line:'Line 1'}));

// ----- the Add to library link -----
const FORM=JSON.parse(JSON.stringify(E.LIBRARY_FORM));
E.LIBRARY_FORM.url='';
expect('no Add to library link when the form is not set', E.libraryFormLink({caseName:'Kent', form:'Form 1040', line:'1a'})===null);
E.LIBRARY_FORM.url='https://docs.google.com/forms/d/e/TEST/viewform'; Object.assign(E.LIBRARY_FORM.fields,{caseName:'entry.1', step:'entry.2', form:'entry.3', line:'entry.4'});
expect('the Add to library link fills in the case, form and line', E.libraryFormLink({caseName:'Kent', form:'Schedule D (Form 1040)', line:'Line 6'})==='https://docs.google.com/forms/d/e/TEST/viewform?usp=pp_url&entry.1=Kent&entry.3=Schedule%20D%20(Form%201040)&entry.4=Line%206');
expect('the Add to library link turns the printed row label into its line number', /&entry\.4=Line%2019$/.test(E.libraryFormLink({caseName:'Kent', form:'Schedule CA (540)', line:'Form 2106 if required. See instructions 19'})) &&
  !/entry\.4/.test(E.libraryFormLink({caseName:'Parks', form:'FTB 3853', line:'MARY'})));
Object.assign(E.LIBRARY_FORM, FORM);

// ----- the feedback letter -----
const letter=E.feedbackLetter('JD',[{caseName:'Parks', step:'L', stepName:'Step L: Itemized deductions', text:'Two.'},{caseName:'Baylor', step:'I', stepName:'Step I: Election worker pay', text:'Three.'},
  {caseName:'Parks', step:'A', stepName:'Step A: Basic information', text:'One.'},{caseName:'Parks', step:'L', stepName:'Step L: Itemized deductions', text:'Two b.'}]);
expect('the letter groups comments by case (alphabetical) and step (in order)', letter==='Homework Problem Review\nCounselor: JD\n\nBaylor:\nStep I: Election worker pay\n\tThree.\n\nParks:\nStep A: Basic information\n\tOne.\n\nStep L: Itemized deductions\n\tTwo.\n\tTwo b.\n', JSON.stringify(letter));
expect('a comment chosen twice for the same step is written once (an instructor, December 13: EF\'s Step K comment twice)',
  E.feedbackLetter('EF',[{caseName:'Graham', step:'K', stepName:'Step K', text:'Same.'},{caseName:'Graham', step:'K', stepName:'Step K', text:'Same.'},{caseName:'Graham', step:'M', stepName:'Step M', text:'Same.'}])===
  'Homework Problem Review\nCounselor: EF\n\nGraham:\nStep K\n\tSame.\n\nStep M\n\tSame.\n');
expect('step R2 sorts after R and before S', E.stepOrder('R')<E.stepOrder('R2') && E.stepOrder('R2')<E.stepOrder('S'));

(async()=>{
  // ----- suggestions for counselor JD's report: the 2026 comment for the mistake is the one shown -----
  const reports={};
  for(const c of ['baylor','graham','kent','parks']) reports[c]=E.compareReturn(goldenPages(c,E), await readPdf(studentFile(c),E));
  const shown=(cn,row)=>E.suggestionsFor(built,cn,row).top;
  const want=[
    ['baylor','Baylor','Willie for William on Form 1040', d=>/^WILLIAM\b/.test(d.golden) && /^WILLIE\b/.test(d.student) && [d.page].concat(d.also).indexOf(6)>=0, /Willie instead of/],
    ['kent','Kent','the Box E sale on Schedule D', d=>/Schedule D/.test(d.name) && /27403/.test(d.golden), /\$27,403 cost basis/],
    ['parks','Parks','Schedule A line 7', d=>d.name==='Schedule A' && d.golden==='921', /Line 7 should be \$921/],
    // differences JD's graders did not comment on, but the 2026 list has a comment for (Carter, November 23)
    ['baylor','Baylor','the missing X on the Betts W-2 (box 13)', d=>d.name==='Form W-2' && d.golden==='X', /Box 13/],
    ['graham','Graham','DECEASED missing on Form 1040', d=>/DECEASED/.test(d.golden), /Spouse is Deceased/],
    ['kent','Kent','the combined non-cash donation on Form 8283', d=>d.name==='Form 8283' && /FURNITURE/.test(d.golden), /non-cash donations/],
    ['parks','Parks','the 365 days on Schedule E', d=>/^Schedule E/.test(d.name), /LAND/],
  ];
  for(const [c,cn,what,pick,find] of want){
    const row=reports[c].rows.find(pick);
    expect(`JD ${cn}: the report has the row for ${what}`, !!row);
    if(row){ const t=shown(cn,row); expect(`JD ${cn}: the 2026 comment for ${what} is the one shown`, t.some(x=>find.test(x.comment)), t.map(x=>x.comment.slice(0,40)).join(' | ')); }
  }

  // ----- counselor AB (Baylor and Graham, the instructors' December 2 review): each comment they made that the PDF can show
  // is the one shown for its row; rows they did not comment on show few comments -----
  const ab={};
  for(const c of ['baylor','graham']) ab[c]=E.compareReturn(goldenPages(c,E), await readPdf(studentFile(c,'AB'),E));
  const abWant=[
    ['baylor','Baylor','the SSN typo', d=>d.name==='Return summary, page 2' && /031-00-0025/.test(d.student), /The SSN was entered incorrectly/],
    ['baylor','Baylor','the SSN typo on the W-2', d=>d.name==='Schedule W-2', /The SSN was entered incorrectly/],
    ['baylor','Baylor','the missing Preparer Notes line', d=>d.name==='Return summary' && /PREPARER NOTES/.test(d.golden), /Note NP/],
    ['baylor','Baylor','the direct debit bank numbers', d=>/RTN:/.test(d.golden), /direct debit of the amount owed/],
    ['baylor','Baylor','the direct debit routing number on FTB 8455', d=>d.name==='FTB 8455' && /Routing/.test(d.label), /direct debit of the amount owed/],
    ['baylor','Baylor','itemizing on Schedule A', d=>d.name==='Schedule A' && /17$/.test(d.label), /no benefit to itemizing/],
    ['baylor','Baylor','the Archer MSA contribution on Form 8889', d=>d.name==='Form 8889' && d.student==='1000', /Archer MSA/],
    ['graham','Graham','Stacy on the 1099-NEC', d=>d.name==='Form 1099-NEC' && /STACY/.test(d.student), /first name was misspelled/],
    ['graham','Graham','Stacy on the CA 540', d=>d.name==='CA Form 540' && /STACY/.test(d.student), /first name was misspelled/],
    ['graham','Graham',"Sean's birth date", d=>d.name==='Return summary' && /BIRTH/.test(d.label), /birth date/],
    ['graham','Graham',"Sean's birth date on the CA 540", d=>d.name==='CA Form 540' && /1951/.test(d.golden), /birth date/],
    ['graham','Graham','the business address on Schedule C', d=>/^Schedule C/.test(d.name) && /Business address/.test(d.label), /business address is the home address/],
    ['graham','Graham','other income on Schedule C line 6', d=>/^Schedule C/.test(d.name) && /6$/.test(d.label) && !d.golden, /Gross Receipts/],
    ['graham','Graham','the Total Distribution box', d=>d.name==='Form 1099-R' && /distribution/.test(d.label), /Total Distribution|Box 2b/],
    ['graham','Graham','Box 5 of $650 left out', d=>d.name==='Form 1099-R' && d.golden==='650', /\$650/],
    ['graham','Graham','the RRB payer name', d=>d.name==='Form 1099-R' && /UNITED STATES RAILROAD/.test(d.golden), /payer's name/],
    ['graham','Graham','Form 5329 line 1', d=>d.name==='Form 5329' && d.golden==='1825', /\$1,825/],
    ['graham','Graham','Form 5329 line 2', d=>d.name==='Form 5329' && d.golden==='825', /line 2|emergency personal expense/i],
    ['graham','Graham','the divorce year on Schedule 1', d=>d.name==='Schedule 1' && /1918/.test(d.student), /date of divorce/],
    ['graham','Graham','the divorce year on Schedule CA', d=>/^Schedule CA/.test(d.name) && /1918/.test(d.student), /date of divorce/],
    ['graham','Graham','the alimony last name', d=>/^Schedule CA/.test(d.name) && d.label==='Last Name', /last name/i],
    ['graham','Graham','Schedule A line 1 medical', d=>d.name==='Schedule A' && d.golden==='1517', /Note N15/],
    ['graham','Graham','the direct deposit routing number on Form 1040', d=>d.name==='Form 1040' && /Routing/.test(d.label), /direct deposit/],
    ['graham','Graham','the direct deposit numbers on the CA 540', d=>d.name==='CA Form 540' && /062005690/.test(d.golden), /direct deposit/],
  ];
  for(const [c,cn,what,pick,find,where] of abWant){
    const row=ab[c].rows.find(pick);
    expect(`AB ${cn}: the report has the row for ${what}`, !!row);
    if(!row) continue;
    const s=E.suggestionsFor(built,cn,row), list=where==='more' ? s.top.concat(s.more) : s.top;
    expect(`AB ${cn}: the instructors' comment for ${what} is ${where==='more'?'offered':'the one shown'}`, list.some(x=>find.test(x.comment)), s.top.map(x=>x.comment.slice(0,40)).join(' | '));
  }
  let abShown=0; ['baylor','graham'].forEach(c=>ab[c].rows.forEach(r=>{ abShown+=shown(c[0].toUpperCase()+c.slice(1),r).length; }));
  const abRows=ab.baylor.rows.length+ab.graham.rows.length;
  expect('AB: at most one comment is shown per row on average, never three', abShown<=abRows && ['baylor','graham'].every(c=>ab[c].rows.every(r=>shown(c[0].toUpperCase()+c.slice(1),r).length<=2)), `${abShown} comments on ${abRows} rows`);

  const p7=reports.parks.rows.find(d=>d.name==='Schedule A' && d.golden==='921');
  const n7=built.comments.find(x=>/Line 7 should be \$921/.test(x.comment));
  expect('JD Parks: the Schedule A comment shows the counselor\'s $970', p7 && n7 && /your return has \$970\./.test(E.fillValue(n7.comment,p7.student)));
  const addr=E.suggestionsFor(built,'Baylor',{name:'Return summary', label:'', golden:'ADDRESS : 516 FREMONT RD', student:'ADDRESS : 516 FREEMONT RD'}).top;
  expect('DH Baylor: the direct debit comment (the only Return summary comment) is not offered on an address row', !addr.some(c=>/routing number/.test(c.comment)), addr.map(c=>c.comment).join(' | '));
  const pn=E.suggestionsFor(built,'Baylor',{name:'Preparer Notes', label:'Whole page', golden:'', student:''}).top;
  expect('JD Baylor: the missing Preparer Notes page suggests the Note NP comment', pn.length && /Note NP/.test(pn[0].comment));
  const other=E.otherComments(built,'Baylor',['Form 1040','Form W-2']);
  expect('comments for forms not in the report are offered separately, in step order', other.length && other.every(c=>c.form!=='Form 1040' && c.form!=='Form W-2') && other.every((c,i)=>!i || E.stepOrder(other[i-1].step)<=E.stepOrder(c.step)));

  // ----- loading, with every fallback (no network: getText is a stand-in) -----
  const store=()=>{ const m={}; return { getItem:k=>k in m?m[k]:null, setItem:(k,v)=>{ m[k]=String(v); }, m }; };
  const fail=()=>Promise.reject(new Error('offline'));
  const SOURCE=Object.assign({},E.LIBRARY_SOURCE); let asked=0;
  E.LIBRARY_SOURCE.comments=''; E.LIBRARY_SOURCE.version=''; E.LIBRARY_SOURCE.added='';
  let s=store(), r=await E.loadLibrary(()=>{ asked++; return fail(); },s,global.LIBRARY_SNAPSHOT,NAMES);
  expect('no Sheet set: the built-in copy, no warning, no network call', r.from==='built-in' && !r.warning && !asked);
  E.LIBRARY_SOURCE.comments='https://example.invalid/comments.csv'; E.LIBRARY_SOURCE.version='https://example.invalid/version.csv'; E.LIBRARY_SOURCE.added='https://example.invalid/added.csv';
  r=await E.loadLibrary(fail,s,global.LIBRARY_SNAPSHOT,NAMES);
  expect('Sheet unreachable, nothing saved: the built-in copy with a yellow warning naming its version', r.from==='built-in' && new RegExp('could not be reached\\. Using version '+built.version+' \\(').test(r.warning||'') && /built into this version/.test(r.warning||''), r.warning);
  const sheet=global.LIBRARY_SNAPSHOT.comments+'Kent,A,Form 1040,First name,A new comment from the Sheet.,Active\n';
  const formTab='Timestamp,Case,Step,Form,Line or box,Comment\n12/9/2026 9:00:00,Kent,B,,,Added with the form.\n';
  r=await E.loadLibrary(u=>Promise.resolve(/version/.test(u)?'Version,Date\n8,2026-12-09\n':/added/.test(u)?formTab:sheet),s,global.LIBRARY_SNAPSHOT,NAMES,1000);
  expect('Sheet read: its comments and the form\'s are used, no warning, and a copy is saved in this browser', r.from==='sheet' && !r.warning && r.lib.version==='8' && r.lib.comments.length===built.comments.length+2 && !!s.m['auditpup.library.v1']);
  r=await E.loadLibrary(fail,s,global.LIBRARY_SNAPSHOT,NAMES);
  expect('Sheet unreachable later: the saved copy (version 8, with the form\'s comment) with a yellow warning', r.from==='saved' && r.lib.version==='8' && r.lib.comments.length===built.comments.length+2 && /Using version 8 \(December 9, 2026\), saved in this browser/.test(r.warning||''), r.warning);
  r=await E.loadLibrary(u=>/added/.test(u)?fail():Promise.resolve(/version/.test(u)?'Version,Date\n8,2026-12-09\n':sheet),store(),global.LIBRARY_SNAPSHOT,NAMES);
  expect('a Form Responses tab that cannot be reached means the Sheet is not used (never half a library): the built-in copy with a warning', r.from==='built-in' && !!r.warning);
  r=await E.loadLibrary(u=>Promise.resolve(/added/.test(u)?'':'Case,Step,Form,Line or box,Comment,Status\nKent,A,,,Only one.,Active\n'),store(),global.LIBRARY_SNAPSHOT,NAMES);
  expect('a Sheet that suddenly has far fewer comments is flagged', r.from==='sheet' && /far fewer comments than before \(1, was \d+\)/.test(r.warning||''), r.warning);
  r=await E.loadLibrary(()=>Promise.resolve('Case,Comment\nKent,x\n'),store(),global.LIBRARY_SNAPSHOT,NAMES);
  expect('a Sheet with a missing column is not used: the built-in copy with a warning', r.from==='built-in' && !!r.warning);
  const bad=store(); bad.setItem('auditpup.library.v1','not json');
  r=await E.loadLibrary(fail,bad,global.LIBRARY_SNAPSHOT,NAMES);
  expect('a damaged saved copy is ignored: the built-in copy', r.from==='built-in');
  Object.assign(E.LIBRARY_SOURCE, SOURCE);

  console.log(`comment library checked (${built.comments.length} built-in comments)`);
})().catch(e=>{ console.error(e); process.exit(1); });
// ----- the instructors' notepad comment (December 14): offered on an extra Supporting Notes for SCHEDULE A page in every case
// with a Schedule A except Graham, whose golden return has that page -----
{ const row={name:'Supporting Notes for SCHEDULE A', label:'Whole page', golden:'', student:''};
  for(const c of ['Baylor','Kent','Parks']) expect(`${c}: the notepad comment is offered on an extra Supporting Notes for SCHEDULE A page`, (E.suggestionsFor(built,c,row).top||[]).some(x=>/Itemized Amounts.{0,5} notepads/.test(x.comment)), JSON.stringify(E.suggestionsFor(built,c,row).top));
  expect('Graham: the notepad comment is not offered', !(E.suggestionsFor(built,'Graham',row).top||[]).some(x=>/notepads/.test(x.comment))); }
// ----- two kinds of row only a comment about them fits (an instructor's review of counselor EF, December 13) -----
{ const dep={name:'Form 1040', label:'(see instructions) (1) First name Last name', golden:'JOSHUA W JEREMY L GAIL M', student:'JOSHUA JEREMY GAIL'};
  expect('a middle initial left out gets the middle initial comment first', /Middle initials/.test(((E.suggestionsFor(built,'Graham',dep).top||[])[0]||{}).comment), JSON.stringify(E.suggestionsFor(built,'Graham',dep).top));
  expect('Kent: a dependent\'s middle initial left out gets the middle initial comment', /Middle initials/.test(((E.suggestionsFor(built,'Kent',{name:'Form 1040', label:'(see instructions) (1) First name', golden:'JANE B', student:'JANE'}).top||[])[0]||{}).comment));
  const occ={name:'Form 1040', label:'signature. If a joint return, both must sign.', golden:'10/03/26 TEACHER/TUTOR', student:'12/13/26 TEACHER'};
  const lib=E.readLibrary(global.LIBRARY_SNAPSHOT.comments, global.LIBRARY_SNAPSHOT.version, NAMES, global.LIBRARY_SNAPSHOT.added);
  const occTop=E.suggestionsFor(lib,'Graham',occ).top||[];
  expect('the occupation by the signature gets the occupation comment, never one that only shares an ordinary word (the QCD comment, "must")', occTop.length===1 && /occupation/.test(occTop[0].comment), JSON.stringify(occTop));
  const noOcc={comments:lib.comments.filter(c=>!/occupation/i.test(c.comment))};
  expect('with no occupation comment, nothing is offered for the occupation row', !(E.suggestionsFor(noOcc,'Graham',occ).top||[]).length, JSON.stringify(E.suggestionsFor(noOcc,'Graham',occ).top));
  for(const [c,name] of [['Graham','Simplified Method Worksheet'],['Baylor','FTB 8455'],['Kent','FTB 3853']])
    expect(`${c}: a missing or extra ${name} page is offered the instructors' comment filed under it (December 14)`, (E.suggestionsFor(built,c,{name, label:'Whole page', golden:'', student:''}).top||[]).length>0);
  expect('an occupation comment is offered on the occupation row', (E.suggestionsFor({comments:[{id:1, caseName:'Graham', step:'A', form:'Form 1040', line:'Occupation', comment:'Enter the occupation as the problem gives it.'}]},'Graham',occ).top||[]).length===1); }
// Add to library knows the form but not the step yet (the instructor picks it in the Google Form): any step of that form is
// a repeat, so the warning still asks (PR 35's page test)
{ const t='See answer sheet page 3, Note N7. Line 7 should be $921; your return has $970. This comes from entering $10,000 on the Taxes You Paid screen.';
  const m=E.similarComment(built.comments,'Parks',t,null,'Schedule A');
  expect('a step not known yet matches any step of the same form', !!m && m.step==='L', m && m.step);
  expect('a step not known yet still needs the same form', !E.similarComment(built.comments,'Parks',t,null,'Form 1040')); }
