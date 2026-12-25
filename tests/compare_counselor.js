// Instructor mode against a real graded student (JD, November 2026): every comment the instructor wrote that the PDF
// can show must be a row in the report (or a missing page). Quinn, which the instructor called perfect, must show no
// rows. The comments are summarized here as facts on the return; the student's PDFs are tests/fixtures/instructor/.
// One comment cannot be seen in any PDF and is listed as such: Kent Step N (the sales tax worksheet in TaxSlayer was
// left incomplete, but the printed worksheet page is the same as the golden one).
const { expect }=require('./expect');
const { loadCompare, goldenPages, goldenSets, studentFile, readPdf }=require('./instructor');
const E=loadCompare();
const row=(name,golden,student)=>r=>r.rows.some(d=>name.test(d.name) && golden.test(d.golden) && student.test(d.student));
const missing=name=>r=>r.missingPages.some(p=>name.test(p.name));
const COMMENTS={
  quinn:[],
  baylor:[
    ['Step A: Willie entered instead of William', r=>r.rows.some(d=>/^WILLIAM\b/.test(d.golden) && /^WILLIE\b/.test(d.student) && [d.page].concat(d.also).indexOf(6)>=0)],
    ['Step I: the Preparer Note for election worker pay is missing', missing(/^Preparer Notes$/)],
    ['Step N: the HSA interest was made taxable for California by a manual entry', row(/Schedule CA/,/./,/HSA INTEREST/)],
    ['Step O: the 1098-T prior year box was checked Yes', row(/Form 8863/,/^X Yes$/,/^X No$/)]],
  graham:[
    ['Step A: Stacey misspelled as Stacy', row(/./,/STACEY/,/STACY\b/)],
    ['Step B: the first-year-in-business box was not checked', row(/Schedule C/,/^X\b/,/^$/)],
    ['Step H: 1099-R box 5 left blank', row(/Form 1099-R/,/^283$/,/^$/)],
    ['Step K: 1099-R box 9b left blank', row(/Form 1099-R/,/^(60499|5864)$/,/^$/)],
    ['Step O: the railroad retirement payer name is not as on the form', row(/Form 1099-R/,/UNITED STATES RAILROAD/,/US RAILROAD/)],
    ['Step Q: the full name entered for alimony paid on the California return', row(/Schedule CA/,/^SMITH$/,/ELAIN SMITH/)]],
  kent:[
    ['Step J: the acquired date of the inherited home is not "Inherited"', row(/Form 8949/,/INHERIT/,/\d\/\d/)],
    ['Step K: the 450 HIJ shares were left out (Schedule D long-term totals)', row(/Schedule D/,/27403/,/16547/)],
    ['Step K: the carryforward worksheet line 13 is $848, not $3,992', row(/./,/^3992$/,/^848$/)],
    ['Step K: wash sale code W left out', row(/Form 8949/,/^MW$/,/^M$/)],
    ['Step L: K-1 tax-exempt interest added by hand on the California return', row(/Schedule CA/,/./,/TAXABLE INTEST/)]],
  parks:[
    ['Step L: Schedule A line 7 is $970, not $921', row(/Schedule A/,/^921$/,/^970$/)]],
};
(async()=>{
  let n=0;
  for(const [c,list] of Object.entries(COMMENTS)){
    const r=E.compareReturn(goldenPages(c,E), await readPdf(studentFile(c),E));
    if(c==='quinn') expect('quinn: the return the instructor called perfect shows no rows or page changes', !r.rows.length && !r.missingPages.length && !r.extraPages.length, r.rows.map(d=>d.golden+'/'+d.student).join(' | '));
    for(const [what,found] of list){ n++; expect(`${c} ${what}: shown in the report`, found(r)); }
    expect(`${c}: each distinct difference is one row`, new Set(r.rows.map(d=>E.rowKey(d))).size===r.rows.length);
    // two amounts wrong on two lines stay two rows: only differences in words merge
    if(c==='baylor') expect('baylor: an amount difference is keyed by its whole text, a word difference by the changed words',
      !/^words/.test(E.diffKey('75','')) && !/^words/.test(E.diffKey('LINE 23 75','LINE 23 125')) && E.diffKey('ADDRESS : 516 FREMONT RD','ADDRESS : 516 FREEMONT RD')===E.diffKey('FREMONT RD','FREEMONT RD'));
    if(c==='baylor') expect('baylor: the FREEMONT address, printed on 7 pages in 3 ways (with ADDRESS : in front, alone, without the house number), is one row naming the other pages',
      r.rows.filter(d=>/FREMONT/.test(d.golden)).length===1 && r.rows.find(d=>/FREMONT/.test(d.golden)).also.length>=6);
    if(c==='kent') expect('kent: the TaxSlayer Link number on Schedule E is unreported', !r.rows.some(d=>/^Link:/.test(d.golden)) && r.unreported.some(d=>d.rule==='link'));
    if(c==='parks'){
      expect('parks: JD\'s four 1040-ES vouchers match the golden file (its November 20 version has them)', !r.extraPages.length && !r.rows.some(d=>/1040-ES|803/.test(d.golden+d.student)));
      // pages of the same name are one row: the same comparison against the golden file without its voucher pages
      const g=goldenPages(c,E).filter(p=>!p.items.some(i=>i.s.trim()==='Estimated Tax Voucher Filing Instructions'));
      const x=E.compareReturn(g, await readPdf(studentFile(c),E)).extraPages;
      expect('parks: four extra voucher pages of the same name are one row naming its other pages', x.length===1 && x[0].name==='Form 1040-ES voucher' && x[0].also.length===3, JSON.stringify(x));
    }
    if(c==='graham') expect('graham: 56TH STREET for 56TH ST, a street type written out, is unreported', !r.rows.some(d=>/56TH ST/.test(d.golden)) && r.unreported.some(d=>d.rule==='street' && /56TH STREET/.test(d.golden)));
    if(c==='graham') expect('graham: the Supporting Notes for SCHEDULE A page is one row with both sets of notes', r.rows.filter(d=>d.name==='Supporting Notes for SCHEDULE A').length===1);
    // a Supporting Notes page the golden file does not have is extra, by its own title (an instructor, December 14)
    if(c==='graham') expect('graham: the counselor\'s Supporting Notes for SCHEDULE C is an extra page by its title', r.extraPages.some(x=>x.name==='Supporting Notes for SCHEDULE C'), JSON.stringify(r.extraPages));
    if(c==='baylor') expect('baylor: the Supporting Notes for WAGES page is extra and Preparer Notes missing', r.extraPages.some(x=>/^Supporting Notes for WAGES/.test(x.name)) && r.missingPages.some(x=>x.name==='Preparer Notes'), JSON.stringify([r.extraPages,r.missingPages]));
    if(c==='kent') expect('kent: a Supporting Statements page is never named after its form', r.extraPages.some(x=>x.name==='Supporting Statements for Schedule CA') && !r.extraPages.some(x=>x.name==='Schedule CA'), JSON.stringify(r.extraPages));
    if(c==='graham'){
      // Social Security and railroad retirement on one line (JD) or two (the golden file): accepted when the totals match
      // exactly (the instructors, December 2)
      expect('graham: benefits on one line instead of two, with the same totals, are unreported (both rows)', !r.rows.some(d=>/13700|12500|1200 120 345/.test(d.golden+' '+d.student)) &&
        r.unreported.filter(d=>d.rule==='benefits').length===2);
      // Schedule C: only lines 1, 7, 8, 9, 16b, 22, 28 and 31 must match; other expense lines are tagged, never left out
      const sc=re=>r.rows.find(d=>/Schedule C/.test(d.name) && re.test(d.label));
      expect('graham: Schedule C lines 10 and 23 are listed and tagged Placement may vary', sc(/^10 Commissions/).mayVary===true && sc(/^23 Taxes/).mayVary===true);
      expect('graham: Schedule C questions are listed and not tagged', !sc(/vehicle available/).mayVary && !sc(/acquired this business/).mayVary);
    }
    expect(`${c}: the report header knows when the PDF was printed`, r.printed==='11/19/2026', r.printed);
  }
  // the benefits rule leaves rows out only when the amounts add up exactly; any other amount is still a row
  const pair=E.UNREPORTED_PAIRS.find(x=>x.id==='benefits');
  for(const [a,b,want] of [[{golden:'T 12500 200 189',student:'S 13700 320 534'},{golden:'2. S U.S. 1200 120 345',student:''},true],
      [{golden:'T 12500 200 189',student:'S 13701 320 534'},{golden:'2. S U.S. 1200 120 345',student:''},false],
      [{golden:'T 12500 200 189',student:'S 13700 320 535'},{golden:'2. S U.S. 1200 120 345',student:''},false],
      [{golden:'S 13700 320 534',student:'T 12500 200 189'},{golden:'',student:'2. S U.S. 1200 120 345'},true],
      [{golden:'T 12500 200 189',student:'S 13700 320 534'},{golden:'2. S U.S. 1200 120',student:''},false]])
    expect(`the benefits rule ${want?'accepts':'reports'} ${a.student} against ${a.golden} plus ${b.golden||b.student}`, !!pair.test(a,b)===want);
  // Kent only (the instructors, December 9): FTB 3532 line 1a instead of 1b is unreported; every other change on line 1 is
  // reported, and Quinn's line 1 must match exactly
  {
    const { goldenPages: gp }=require('./instructor');
    const moveX=(c,to,also)=>{ const G=gp(c,E), S=G.map(p=>({page:p.page, form:p.form, items:p.items.map(i=>({x:i.x,y:i.y,s:i.s}))}));
      const pi=G.findIndex(p=>p.items.some(i=>/Head of Household Filing Status Schedule/.test(i.s)));
      const x=S[pi].items.find(i=>i.s==='X' && i.x>550 && i.y>600 && i.y<640);
      if(also) S[pi].items.push({x:x.x, y:to, s:'X'}); else x.y=to;
      return E.compareReturn(G,S,c); };
    const shown=r=>r.rows.filter(d=>d.name==='FTB 3532').length, hid=r=>r.unreported.filter(d=>d.rule==='kent3532').length;
    let r=moveX('kent',633);
    expect('kent: FTB 3532 line 1a instead of 1b is unreported (both rows)', shown(r)===0 && hid(r)===2, JSON.stringify(r.rows));
    r=moveX('kent',597);
    expect('kent: FTB 3532 line 1c instead of 1b is reported', shown(r)===2 && hid(r)===0);
    r=moveX('kent',633,true);
    expect('kent: FTB 3532 lines 1a and 1b both checked is reported', shown(r)===1 && hid(r)===0);
    r=moveX('quinn',615);
    expect('quinn: FTB 3532 line 1b instead of 1a is reported (the Kent rule is Kent only)', shown(r)===2 && hid(r)===0);
    const G=gp('kent',E), S=G.map(p=>({page:p.page, form:p.form, items:p.items.map(i=>({x:i.x,y:i.y,s:i.s}))}));
    const pi=G.findIndex(p=>p.items.some(i=>/Head of Household Filing Status Schedule/.test(i.s)));
    S[pi].items.find(i=>i.s==='X' && i.x>550 && i.y>600 && i.y<640).y=633;
    r=E.compareReturn(G,S);
    expect('kent: without the case named, line 1a instead of 1b is reported', shown(r)===2);
  }
  // FTB 3506 Part II care providers follow the first 6 characters rule like Form 2441 Part I (Carter, December 10): a typo after
  // the first 6 characters is unreported, a change in them, a digit, or the ID number is still reported
  {
    const { goldenPages: gp }=require('./instructor');
    const G=gp('baylor',E), pi=G.findIndex(p=>E.shownName(p)==='FTB 3506');
    const plant=(from,to)=>{ const S=G.map(p=>({page:p.page, form:p.form, items:p.items.map(i=>({x:i.x,y:i.y,s:i.s}))}));
      const it=S[pi].items.find(i=>i.s===from); it.s=to; const r=E.compareReturn(G,S,'baylor');
      return {shown:r.rows.filter(d=>d.name==='FTB 3506').length, six:r.unreported.filter(d=>d.name==='FTB 3506' && d.rule==='six').length}; };
    let r=plant('GRANNYS DAY CARE','GRANNYS DAYCARE');
    expect('FTB 3506: a care provider typo after the first 6 characters is unreported', r.shown===0 && r.six===1, JSON.stringify(r));
    r=plant('GRANNYS DAY CARE','GRANDYS DAY CARE');
    expect('FTB 3506: a change in the first 6 characters is reported', r.shown===1 && r.six===0, JSON.stringify(r));
    r=plant('124-11-1111','124-11-1112');
    expect('FTB 3506: a changed provider ID number is reported', r.shown===1 && r.six===0, JSON.stringify(r));
    r=plant('777 BERRY DR','778 BERRY DR');
    expect('FTB 3506: a changed number in the provider address is reported', r.shown>=1, JSON.stringify(r));
  }
  // the line number a row's label names (comment matching, Placement may vary, the Add to library link): never an amount at the
  // end of a list row and never a line the label only refers to (December 10: an instructor's comment was filed as "Line 0")
  for(const [label,want] of [['11. T 12-9111111 HOME DEPOT 4762 4762 0 0',''],['leave this line blank and go to line 8b',''],['12. S 36-3314600',''],
      ['exception number from the instructions: 23 2','2'],['You must attach Form 8283 if over $500 12','12'],['23 Taxes and licenses 23','23'],
      ['Form(s) W-2, box 16 \u25cf 12','12'],['a Not legally married/RDP during 2025 1a','1a'],['5a Pensions and annuities 5a','5a'],['7 Routing number','7']])
    expect(`the line number of "${label}" is ${want||'none'}`, E.lineNumberOf(label)===want, E.lineNumberOf(label));
  expect('the Add to library link fills in no line for a list row ending in amounts', !/entry\.551876375=/.test(E.libraryFormLink({caseName:'Graham', form:'Return summary, page 2', line:'11. T 12-9111111 HOME DEPOT 4762 4762 0 0', comment:'x'})||''));
  for(const [label,want] of [['10 Commissions and fees . 10',true],['23 Taxes and licenses 23',true],['b Other 16b',false],['22 Supplies (not included in Part III) 22',false],
      ['8 Advertising . . . 8',false],['9 Car and truck expenses 9',false],['28 Total expenses 28',false],['31 Net profit or (loss) 31',false],['1 Gross receipts or sales 1',false]])
    expect(`Schedule C "${label}" ${want?'is':'is not'} tagged Placement may vary`, E.placementMayVary('Schedule C (Form 1040)',label)===want);
  // Graham has two golden returns, with and without the Step R2 itemized list (Carter, December 8): each counselor's return
  // is compared with the one it matches best. The second takes only Schedule A, Schedule CA (540) and the Sales tax
  // worksheet from the instructors' "JA Graham with itemized.pdf".
  const gsets=goldenSets('graham',E), gv=gsets[1].pages;
  expect('graham: the itemized golden return is the golden file with Schedule A, two Schedule CA (540) pages and the Sales tax worksheet from the second file',
    gsets.length===2 && gv.length===gsets[0].pages.length+1 && [22,55,56].every(n=>gv[n-1].items!==gsets[0].pages[n-1].items) &&
    E.shownName(gv[21])==='Schedule A' && E.shownName(gv[54])==='Schedule CA (540)' && E.shownName(gv[55])==='Schedule CA (540)' && E.shownName(gv[gv.length-1])==='Sales tax worksheet');
  const vd=E.compareReturn(gsets[0].pages,gv);
  expect('graham: the itemized golden return has Schedule A line 17 of $10,912 and line 5a of $1,437 (the second file prints these)',
    vd.rows.some(d=>d.name==='Schedule A' && /\b17$/.test(d.label) && d.golden==='3475' && d.student==='10912') && vd.rows.some(d=>d.name==='Schedule A' && d.student==='X 1437'));
  expect('graham: the itemized golden return against itself shows nothing', !E.compareReturn(gv,JSON.parse(JSON.stringify(gv))).rows.length);
  for(const [who,want] of [['JD',''],['CD',''],['AB','itemized']]){
    const b=E.bestGolden(gsets, await readPdf(studentFile('graham',who),E));
    expect(`graham: counselor ${who} is compared with ${want?'the golden file with the itemized list':'the golden file'}`, b.set.id===want, b.set.id);
    if(who==='AB') expect('graham: AB\'s Sales tax worksheet is not an extra page against the itemized golden return, and AB\'s own Schedule A amounts are still rows',
      !b.result.extraPages.some(x=>x.name==='Sales tax worksheet') && b.result.rows.some(d=>d.name==='Schedule A' && d.golden==='1517' && d.student==='6034'));
  }
  // the street rule covers only a street type written out or abbreviated in an address (Carter, November 29)
  const street=E.UNREPORTED.find(x=>x.id==='street');
  for(const [g,st,want] of [['8899 E 56TH STREET','8899 E 56TH ST',true],['123 MAIN AVE.','123 MAIN AVENUE',true],['12 OAK COURT','12 OAK CT',true],
      ['516 FREMONT RD','516 FREEMONT RD',false],['12 OAK CT','12 OAK LN',false],['12 ELM ST','13 ELM STREET',false],['MARY COURT','MARY CT',false]])
    expect(`the street rule ${want?'covers':'does not cover'} "${g}" and "${st}"`, !!street.test(g,st,2025,{})===want);
  // a street type in an address whose house number prints apart from the street (Form 1099-NEC), or whose later words print
  // further right after a longer street word (Schedule E line 1a, with its Link number too): counselor MN's Graham and Kent,
  // an instructor, December 24. The whole printed address is compared, so both are unreported; MN's real misspelling of the
  // street name (RIVERMEADE DR as RIVERSIDE DRIVE) is still a row.
  { const mg=E.compareReturn(goldenPages('graham',E), await readPdf(studentFile('graham','MN'),E), 'graham');
    const mk=E.compareReturn(goldenPages('kent',E), await readPdf(studentFile('kent','MN'),E), 'kent');
    expect('graham MN: WASHINGTON STREET for WASHINGTON ST on the 1099-NEC is no row', !mg.rows.some(d=>/WASHINGTON/.test(d.golden+d.student)) && mg.unreported.some(d=>d.rule==='street' && d.name==='Form 1099-NEC'));
    expect('kent MN: DRIVE for DR on Schedule E line 1a, with another Link number, is no row', !mk.rows.some(d=>/FAIRBANKS/.test(d.golden+d.student)) && mk.unreported.some(d=>/FAIRBANKS/.test(d.golden)));
    expect('kent MN: RIVERSIDE DRIVE for RIVERMEADE DR is still a row', mk.rows.some(d=>/RIVERMEADE/.test(d.golden) && /RIVERSIDE/.test(d.student))); }
  // the instructors' December 5 answers: directions, middle initials only off the Form 1040, the Due Diligence line, and
  // the first 6 characters of a payer's or employer's name or address on a W-2 or 1099 (never digits, never the family)
  const rule=id=>E.UNREPORTED.find(x=>x.id===id), ctx=(form,person)=>({form, person:person||(()=>false)});
  for(const [g,st,want] of [['50 SOUTH LASALLE ST','50 S LASALLE ST',true],['NORTHWEST','NW',true],['8899 E 56TH ST','8899 EAST 56TH STREET',true],
      ['50 S LASALLE ST','50 N LASALLE ST',false],['50 SOUTH LASALLE ST','50 SOUTH LASALE ST',false],['JOHN N SMITH','JOHN NORTH SMITH',false]])
    expect(`the direction rule ${want?'covers':'does not cover'} "${g}" and "${st}"`, !!rule('direction').test(g,st,2025,{})===want);
  expect('a middle initial is reported on the Form 1040 and unreported on another form', !rule('initial').test('JANE B','JANE',2025,ctx('Form 1040')) &&
    !rule('initial').test('JANE B','JANE',2025,ctx('Form 1040-SR')) && rule('initial').test('JANE B KENT','JANE KENT',2025,ctx('Return summary')));
  expect('a letter in an address is never a middle initial', !rule('initial').test('772 N PACIFIC ST','772 PACIFIC ST',2025,ctx('Form W-2')));
  expect('the Due Diligence line on the Return summary is unreported, on either side, and nothing else on that line',
    rule('duediligence').test('','FORM 8867 (DUE DILIGENCE CHECKLIST)',2025,ctx('Return summary')) && rule('duediligence').test('FORM 8867 (DUE DILIGENCE CHECKLIST)','',2025,ctx('Return summary')) &&
    !rule('duediligence').test('','FORM 8867 (DUE DILIGENCE CHECKLIST)',2025,ctx('Form 1040')) && !rule('duediligence').test('','FORM 8812',2025,ctx('Return summary')));
  const six=rule('six');
  for(const [form,g,st,want] of [['Form 1099-MISC','EL DORADO ARTS COUNCIL','EL DORADO ARTS COUNCILE',true],['Form W-2','PLACER COUNTY SCHOOLS','PLACER CNTY SCHOOLS',true],
      ['Form 1099-R','772 PACIFIC ST','772 PACIFC ST',true],['Form 1099-R','PLACERVILLE CA 95667','PLACERVILLE CA 95666',false],['Form 1099-R','WELLS FARGO','WELLS FARGA',true],['Form 1099-R','WELLS','WELLZ',false],
      ['Form 1099-R','US BANK NA','WELLS FARGO NA',false],['Form 2441','FIRST LUTHERAN','FIRST LUTHERAN CHURC',false],['Form 1040','EL DORADO ARTS COUNCIL','EL DORADO ARTS COUNCILE',false],
      ['Form 1099-R','Distributions','Distributionz',false],['Form 1099-R','36-3314600 UNITED STATES','36-3314600 UNITED STATEZ',true]])
    expect(`the first 6 characters rule ${want?'covers':'does not cover'} "${g}" and "${st}" on ${form}`, !!six.test(g,st,2025,ctx(form))===want);
  expect('the first 6 characters rule never covers the taxpayer, spouse or a dependent',
    !six.test('STACEY A GRAHAM','STACEY A GRAHM',2025,ctx('Form W-2',E.personTest(goldenPages('graham',E)))) && six.test('UNITED STATES RAILROAD','UNITED STATES RAILROAX',2025,ctx('Form W-2',E.personTest(goldenPages('graham',E)))));
  expect('the first 6 characters rule covers a care provider\'s name only in Form 2441 Part I (with the area), never without it',
    six.test('FIRST LUTHERAN','FIRST LUTHERAN CHURC',2025,Object.assign(ctx('Form 2441'),{sourceArea:true})));
  { const jdKent=await readPdf(studentFile('kent'),E), kr=E.compareReturn(goldenPages('kent',E),jdKent);
    expect('JD kent: FIRST LUTHERAN CH for FIRST LUTHERAN (Form 2441 Part I provider) is unreported', kr.unreported.some(d=>d.rule==='six' && /Form 2441/.test(d.name) && /FIRST LUTHERAN/.test(d.golden)));
    expect('JD kent: FURNITURE AND CLOTHES for FURNITURE (Form 8283 property description) stays reported', kr.rows.some(d=>/Form 8283/.test(d.name) && /^FURNITURE$/.test(d.golden)));
    const g=goldenPages('kent',E), p=g.findIndex(x=>E.shownName(x)==='Form 2441'), copy=JSON.parse(JSON.stringify(g,(k,v)=>k==='cmpItems' ? undefined : v));
    copy[p].items.forEach(i=>{ if(i.s==='BRYANT') i.s='BRYANTT'; });
    const qp=E.compareReturn(g,copy);
    expect('a qualifying person\'s name on Form 2441 Part II stays reported (the rule covers Part I only)', qp.rows.some(d=>/BRYANT/.test(d.golden))); }
  expect('the student initials come from the file names', E.studentInitials(['JD Quinn.pdf','JD Kent.pdf'],['Quinn','Kent'])==='JD' &&
    E.studentInitials(['JD Quinn.pdf','AB Kent.pdf'],['Quinn','Kent'])==='Unknown' && E.studentInitials(['final.pdf'],['Quinn'])==='Unknown');
  // counselor CD (five Quality Review PDFs, December 5): real mistakes must stay rows, even among forms entered in a
  // different order (never hide a real difference)
  const cd={};
  for(const c of ['graham','kent','parks','quinn']) cd[c]=E.compareReturn(goldenPages(c,E), await readPdf(studentFile(c,'CD'),E));
  expect('CD quinn: no rows or page changes', !cd.quinn.rows.length && !cd.quinn.missingPages.length && !cd.quinn.extraPages.length);
  expect('CD graham: 1099-R box 5 of $550 for $650 is a row', row(/Form 1099-R/,/^650$/,/^550$/)(cd.graham));
  // numbers and names printed one character per box read as whole (Carter, December 8)
  { const jk=E.compareReturn(goldenPages('kent',E), await readPdf(studentFile('kent'),E)), jb=E.compareReturn(goldenPages('baylor',E), await readPdf(studentFile('baylor'),E));
    expect('JD kent: the Form 8949 totals printed in boxes read as whole numbers', jk.rows.some(d=>d.golden==='27403 33277 -5874' && d.student==='16547 19277 -2730' && (d.page===21 || d.also.indexOf(21)>=0)));
    expect('no row shows numbers or names as single boxed characters', ![jk,jb].some(r=>r.rows.some(d=>/(^| )(\S )(\S )(\S)( |$)/.test(d.golden+' | '+d.student) && /\b\S \S \S \S\b/.test(d.golden+d.student))));
    expect('JD baylor: the CA 540 name in boxes reads WILLIAM against WILLIE (one row with the Form 1040 name, naming page 30)', jb.rows.some(d=>/^WILLIAM\b/.test(d.golden) && /^WILLIE\b/.test(d.student) && (d.page===30 || d.also.indexOf(30)>=0))); }
  { const kg=goldenPages('kent',E), units=E.formUnits(kg);
    expect('a page is split in two only for W-2s and 1099s: Kent Schedule D (Parts I and II repeat their labels) stays one page',
      units.filter(u=>u.pageNo===17).length===1 && units.filter(u=>u.pageNo===3).length===2); }
  // forms and lists in any order (the D23 lead instructor, December 8): CD entered the 1099-Rs and the dependents in another order
  expect('CD graham: 1099-Rs printed two to a page in another order pair by payer (no payer name rows)', !cd.graham.rows.some(d=>/Form 1099-R/.test(d.name) && /BANK/.test(d.golden+d.student)));
  expect('CD graham: the return summary list in another order shows no row for its order', !cd.graham.rows.some(d=>/Return summary/.test(d.name) && /BANK/.test(d.golden+d.student)));
  expect('CD graham: dependents entered in another order show no row on Form 1040 or CA Form 540', !cd.graham.rows.some(d=>/^(Form 1040|CA Form 540)/.test(d.name) && !/QCD/.test(d.golden)));
  // a check mark left out is its own row, never folded into another page's check mark (December 10: CD's missing QCD box on
  // Form 1040 line 4c was shown only as "also p. 13" of a 1099-R box, since both read "X")
  expect('CD graham: the QCD box on Form 1040 line 4c is its own row', cd.graham.rows.some(d=>/^Form 1040/.test(d.name) && d.golden==='X QCD' && d.student===''));
  expect('CD graham: no check mark row names another page as the same difference', !cd.graham.rows.some(d=>/^X/.test(d.golden+d.student) && d.also.length));
  expect('CD graham: a row on the second 1099-R of a page is drawn on its own page and place', cd.graham.rows.some(d=>/Form 1099-R/.test(d.name) && d.golden==='650' && d.y<400));
  { const g=goldenPages('graham',E), copy=()=>JSON.parse(JSON.stringify(g,(k,v)=>k==='cmpItems' ? undefined : v)), swap=copy(), f=swap[12];
    // the two SSNs swapped but not the names: a real difference, reported
    f.items.forEach(i=>{ if(i.s==='014-00-2025') i.s='013-00-2025'; else if(i.s==='013-00-2025') i.s='014-00-2025'; });
    expect('a dependent\'s SSN swapped with another\'s stays reported', E.compareReturn(g,swap).rows.some(d=>/^Form 1040/.test(d.name) && /JOSHUA/.test(d.golden+d.student)));
    // taxpayer and spouse swapped on the 1040 stays reported
    const ts=copy(), p1=ts[12], tp=p1.items.filter(i=>/^STACEY/.test(i.s)), sp=p1.items.filter(i=>/^SEAN/.test(i.s));
    if(tp.length && sp.length){ const y=tp[0].y; tp.forEach(i=>i.y=sp[0].y); sp.forEach(i=>i.y=y); }
    expect('taxpayer and spouse swapped on Form 1040 stay reported', tp.length && sp.length && E.compareReturn(g,ts).rows.some(d=>/^Form 1040/.test(d.name)));
    // a return summary entry moved with a wrong amount is one row, the amount
    const rs=copy(), r2=rs[1], us=r2.items.filter(i=>/US BANK/.test(i.s))[0];
    const usRow=us && r2.items.filter(i=>Math.abs(i.y-us.y)<=3), wfI=r2.items.filter(i=>/WELLS FARGO/.test(i.s))[0], wfRow=wfI && r2.items.filter(i=>Math.abs(i.y-wfI.y)<=3);
    if(usRow && wfRow){ const a=usRow[0].y, b=wfRow[0].y; usRow.forEach(i=>{ if(!/^\d+\.$/.test(i.s)) i.y=b; }); wfRow.forEach(i=>{ if(!/^\d+\.$/.test(i.s)) i.y=a; });
      const amt=wfRow.filter(i=>/^\d{3,}$/.test(i.s)).pop(); if(amt) amt.s=String(+amt.s+1); }
    const rr=E.compareReturn(g,rs).rows.filter(d=>/Return summary/.test(d.name));
    expect('a return summary entry in another place with a wrong amount is one row, the amount', usRow && wfRow && rr.length===1 && /^\d+$/.test(rr[0].student)); }
  expect('CD graham: benefits under the spouse with a $345 total instead of $534 stay reported', row(/Return summary/,/^534$/,/^345$/)(cd.graham));
  expect('CD graham: the missing Simplified Method Worksheet is a missing page', cd.graham.missingPages.length===1);
  expect('CD parks: the apartment number left out is a row on the return summary', row(/Return summary/,/APT 101/,/WHAT WAY$/)(cd.parks));
  expect('CD graham: 50 SOUTH LASALLE ST for 50 S LASALLE ST on a 1099-R is unreported (a direction abbreviated)', cd.graham.unreported.some(u=>u.rule==='direction' && /50 SOUTH LASALLE ST/.test(u.golden)));
  const jdp=E.compareReturn(goldenPages('parks',E), await readPdf(studentFile('parks'),E)), jdParks=()=>jdp;
  expect('JD parks: ARTS COUNCILE on the 1099-MISC is unreported (first 6 characters), and still reported where it prints on Schedule CA',
    jdParks().unreported.some(u=>u.rule==='six' && u.name==='Form 1099-MISC') && jdParks().rows.some(r=>/ARTS COUNCILE/.test(r.student)));
  // middle initials (the instructors, December 5): reported on the Form 1040 and its dependents, unreported on other forms
  expect('CD kent: Jane\'s middle initial left out is reported on the Form 1040', cd.kent.rows.some(r=>r.name==='Form 1040' && r.golden==='JANE B' && r.student==='JANE'), JSON.stringify(cd.kent.rows.filter(r=>/JANE/.test(r.golden))));
  expect('CD kent: Jane\'s middle initial left out is unreported on the Return summary', cd.kent.unreported.some(u=>u.rule==='initial' && u.name==='Return summary' && /JANE B KENT/.test(u.golden)));
  // page names (Carter, December 5): every golden page has a name Audit Pup is sure of, or one given by hand in the case
  // file, never both; a counselor's extra page it cannot name for sure is listed for the instructor to check by hand
  for(const c of ['quinn','baylor','graham','parks','kent']){
    const g=goldenPages(c,E), unsure=g.filter(p=>!E.pageNaming(p).sure).map(p=>p.page), named=g.filter(p=>p.title).map(p=>p.page);
    expect(`${c}: every golden page Audit Pup cannot name for sure is named by hand, and only those`, JSON.stringify(unsure)===JSON.stringify(named), `unsure ${unsure} named ${named}`);
  }
  const kentG=goldenPages('kent',E), asRead=kentG.map(p=>Object.assign({},p,{title:undefined}));   // a counselor's pages carry no hand-given names
  expect('a hand-given name is the one the report shows (Kent Form 8962, page 28)', E.compareReturn(kentG.filter(p=>p.page!==28),asRead).extraPages.some(p=>p.name==='Page with no readable title') &&
    E.compareReturn(kentG,kentG.filter(p=>p.page!==28)).missingPages.some(p=>p.name==='Form 8962'));
  const ex=E.compareReturn(kentG.filter(p=>p.page!==28 && p.page!==3),asRead);
  expect('an extra page Audit Pup cannot name for sure is listed to check by hand; an extra page it can name is not', JSON.stringify(ex.unidentified)==='[28]', JSON.stringify(ex.unidentified));
  expect('CD graham: the missing page is named Simplified Method Worksheet', cd.graham.missingPages.length===1 && cd.graham.missingPages[0].name==='Simplified Method Worksheet', JSON.stringify(cd.graham.missingPages));
  const abG=E.compareReturn(goldenPages('graham',E), await readPdf(studentFile('graham','AB'),E));
  expect('AB graham: the blank Form 2106, in a font Audit Pup cannot read, is the one page to check by hand', JSON.stringify(abG.unidentified)==='[34]', JSON.stringify(abG.unidentified));
  // the Return summary is one report across its pages (an instructor, December 13: EF's Graham left out the direct deposit
  // lines, and every later summary line was paired with the wrong one across the page break). Each return's summary
  // shows only what really differs; the numbers were checked line by line against the PDFs (December 14).
  // From 1.2.1 the summary is compared section by section (Carter, December 16): a section only one return has is one row
  // (EF's direct deposit or debit block, AB's estimated payment vouchers), and the counts below were checked against the PDFs.
  const SUMMARY={ 'EF graham':[8,/DIRECT DEPOSIT|Direct Deposit|HOME DEPOT|RAILRO|U\.S\.|TOTALS|RTN|^10\. |12500 200 189/], 'EF quinn':[2,/DIRECT DEPOSIT|Direct Deposit|RTN/],
    'EF baylor':[3,/DIRECT DEBIT|Direct Debit|RTN|QUICK SUMMARY/], 'AB parks':[7,/APT 101|1040-ES|ARTS COUNC|CUPPA|TOTALS|VOUCHER|ENTITY|TYPE|FEDERAL/],
    'AB quinn':[4,/JAMES QUINN|RTN|BETTS|TOTALS/] };
  for(const [key,[want,about]] of Object.entries(SUMMARY)){ const [who,c]=key.split(' ');
    const r=E.bestGolden(goldenSets(c,E), await readPdf(studentFile(c,who),E), c).result, sum=r.rows.filter(d=>/^Return summary/.test(d.name));
    const off=sum.filter(d=>!about.test(d.label+' '+d.golden+' '+d.student));
    expect(`${key}: the Return summary shows only its ${want} real differences`, sum.length===want && !off.length, `${sum.length} rows; `+off.slice(0,3).map(d=>`p${d.page} ${d.golden} / ${d.student}`).join(' | '));
    expect(`${key}: a summary page is never missing or extra`, !r.missingPages.concat(r.extraPages).some(p=>/^Return summary/.test(p.name))); }
  // counselor GS (an instructor, December 16): mail instead of direct debit leaves out the Quick Summary block, so the W-2 list
  // prints lower; a W-2 entered with another EIN must still be one row, the EIN, and Show both pages must box that line on
  // each page, not the line printed at the same height on the other page. Made from EF's Baylor (also mail) with W-2 #3's EIN changed.
  { const g=goldenPages('baylor',E), s=await readPdf(studentFile('baylor','EF'),E);
    s.forEach(p=>p.items.forEach(i=>{ if(i.s==='94-2906316') i.s='03-1002025'; }));
    const r=E.compareReturn(g,s,'baylor'), ein=r.rows.filter(d=>/2906316|1002025/.test(d.golden+' '+d.student));
    const at=(pages,n,y)=>pages[n-1].items.filter(i=>Math.abs(i.y-y)<=3).map(i=>i.s).join(' ');
    expect('GS baylor: a W-2 entered with another EIN on a summary moved down is one row, the EIN', ein.length===1 && ein[0].golden==='94-2906316' && ein[0].student==='03-1002025', JSON.stringify(ein));
    expect('GS baylor: Show both pages boxes the ESKATON line on both pages', ein.length===1 && /ESKATON/.test(at(g,ein[0].goldenPage,ein[0].gy)) && /ESKATON/.test(at(s,ein[0].page,ein[0].y)),
      ein.length && at(g,ein[0].goldenPage,ein[0].gy)+' / '+at(s,ein[0].page,ein[0].y)); }
  // every row of every counselor return: each side's box is on a line that prints that side's value (a line only one side has
  // is placed where it would be, so only the side that has it is checked)
  { let bad=[], n2=0;
    for(const who of ['AB','CD','EF','JD']) for(const c of ['quinn','baylor','graham','parks','kent']){
      const sp=await readPdf(studentFile(c,who),E), b=E.bestGolden(goldenSets(c,E),sp,c), gp=b.set.pages;
      const near=(pages,n,y,v)=>{ const w=String(v).split(/\s+/).filter(x=>x.length>1 && !/^_+$/.test(x))[0]; if(!w || !pages[n-1]) return true;
        return pages[n-1].items.some(i=>Math.abs(i.y-y)<=4 && String(i.s).indexOf(w)>=0); };
      b.result.rows.forEach(d=>{ if(/^Supporting Notes for /.test(d.name)) return; n2++;
        if(d.golden && !near(gp,d.goldenPage,d.gy,d.golden)) bad.push(`${who} ${c} golden p${d.goldenPage} y${Math.round(d.gy)} ${d.golden}`);
        if(d.student && !near(sp,d.page,d.y,d.student)) bad.push(`${who} ${c} counselor p${d.page} y${Math.round(d.y)} ${d.student}`); }); }
    expect(`each of ${n2} report rows is boxed on its own line on both pages`, !bad.length, bad.slice(0,8).join(' | ')); }
  // TaxSlayer's consent pages run on from page to page ("... - 1 of 2"): a line moved from the top of page 2 to the bottom of
  // page 1 (the page break falling elsewhere) is no row, and the spouse PIN left out is one row (December 16)
  { const g=goldenPages('graham',E), copy=()=>JSON.parse(JSON.stringify(g,(k,v)=>k==='cmpItems' ? undefined : v));
    const p1=g.findIndex(p=>E.shownName(p)==='Consent to disclose'), p2=p1+1;
    const S=copy(), top=S[p2].items.filter(i=>i.y>600 && !/ of \d+$/.test(i.s)), high=Math.max(...top.map(i=>i.y)), first=top.filter(i=>Math.abs(i.y-high)<=3);
    first.forEach(i=>{ S[p2].items.splice(S[p2].items.indexOf(i),1); S[p1].items.push({x:i.x, y:40, s:i.s}); });
    let r=E.compareReturn(g,S,'graham');
    expect('a consent line carried to the other page by the page break is no row', !r.rows.some(d=>/^Consent/.test(d.name)) && !r.missingPages.length, JSON.stringify(r.rows.filter(d=>/^Consent/.test(d.name))));
    const T=copy(), sp=T[p2].items.find(i=>i.s==='Spouse'); T[p2].items=T[p2].items.filter(i=>Math.abs(i.y-sp.y)>3);
    r=E.compareReturn(g,T,'graham');
    expect('the spouse PIN left out of the consent is one row', r.rows.filter(d=>/^Consent/.test(d.name)).length===1 && /^Spouse PIN/.test(r.rows.find(d=>/^Consent/.test(d.name)).golden), JSON.stringify(r.rows.filter(d=>/^Consent/.test(d.name)))); }
  console.log(`${n} instructor comments checked; 1 (Kent Step N) cannot be seen in a PDF`);
})().catch(e=>{ console.error(e); process.exit(1); });
