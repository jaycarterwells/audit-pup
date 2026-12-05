// Instructor mode against a real graded student (JD, November 2026): every comment the instructor wrote that the PDF
// can show must be a row in the report (or a missing page). Quinn, which the instructor called perfect, must show no
// rows. The comments are summarized here as facts on the return; the student's PDFs are tests/fixtures/instructor/.
// One comment cannot be seen in any PDF and is listed as such: Kent Step N (the sales tax worksheet in TaxSlayer was
// left incomplete, but the printed worksheet page is the same as the golden one).
const { expect }=require('./expect');
const { loadCompare, goldenPages, studentFile, readPdf }=require('./instructor');
const E=loadCompare();
const GRAHAM=E.CASES ? E.CASES.find(c=>c.id==='graham') : global.CASES.find(c=>c.id==='graham');
const row=(name,golden,student)=>r=>r.rows.some(d=>name.test(d.name) && golden.test(d.golden) && student.test(d.student));
const missing=name=>r=>r.missingPages.some(p=>name.test(p.name));
const COMMENTS={
  quinn:[],
  baylor:[
    ['Step A: Willie entered instead of William', row(/Form 1040/,/^WILLIAM$/,/^WILLIE$/)],
    ['Step I: the Preparer Note for election worker pay is missing', missing(/^Preparer Notes$/)],
    ['Step N: the HSA interest was made taxable for California by a manual entry', row(/Schedule CA/,/./,/HSA INTEREST/)],
    ['Step O: the 1098-T prior year box was checked Yes', row(/Form 8863/,/^X$/,/^X$/)]],
  graham:[
    ['Step A: Stacey misspelled as Stacy', row(/./,/STACEY/,/STACY\b/)],
    ['Step B: the first-year-in-business box was not checked', row(/Schedule C/,/^X$/,/^$/)],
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
    expect(`${c}: each distinct difference is one row`, new Set(r.rows.map(d=>d.golden+'|'+d.student)).size===r.rows.length);
    if(c==='baylor') expect('baylor: the FREEMONT address, printed on 6 pages, is one row naming the other pages', r.rows.filter(d=>d.golden==='516 FREMONT RD').length===1 && r.rows.find(d=>d.golden==='516 FREMONT RD').also.length>=4);
    if(c==='kent') expect('kent: the TaxSlayer Link number on Schedule E is unreported', !r.rows.some(d=>/^Link:/.test(d.golden)) && r.unreported.some(d=>d.rule==='link'));
    if(c==='parks'){
      expect('parks: JD\'s four 1040-ES vouchers match the golden file (its November 20 version has them)', !r.extraPages.length && !r.rows.some(d=>/1040-ES|803/.test(d.golden+d.student)));
      // pages of the same name are one row: the same comparison against the golden file without its voucher pages
      const g=goldenPages(c,E).filter(p=>!p.items.some(i=>i.s.trim()==='Estimated Tax Voucher Filing Instructions'));
      const x=E.compareReturn(g, await readPdf(studentFile(c),E)).extraPages;
      expect('parks: four extra voucher pages of the same name are one row naming its other pages', x.length===1 && x[0].name==='Form 1040-ES voucher' && x[0].also.length===3, JSON.stringify(x));
    }
    if(c==='graham') expect('graham: 56TH STREET for 56TH ST, a street type written out, is unreported', !r.rows.some(d=>/56TH ST/.test(d.golden)) && r.unreported.some(d=>d.rule==='street' && /56TH STREET/.test(d.golden)));
    if(c==='graham') expect('graham: the TaxSlayer notes page is one row with both sets of notes', r.rows.filter(d=>d.name==='TaxSlayer notes (file copy)').length===1);
    if(c==='graham'){
      // Social Security and railroad retirement on one line (JD) or two (the golden file): accepted when the totals match
      // exactly (the instructors, December 2)
      expect('graham: benefits on one line instead of two, with the same totals, are unreported (both rows)', !r.rows.some(d=>/13700|12500|1200 120 345/.test(d.golden+' '+d.student)) &&
        r.unreported.filter(d=>d.rule==='benefits').length===2);
      // Schedule C: only lines 1, 7, 8, 9, 16b, 22, 28 and 31 must match; other expense lines are tagged, never left out
      const sc=re=>r.rows.find(d=>/Schedule C/.test(d.name) && re.test(d.label));
      expect('graham: Schedule C lines 10 and 23 are listed and tagged Placement may vary', sc(/^10 Commissions/).mayVary===true && sc(/^23 Taxes/).mayVary===true);
      expect('graham: Schedule C questions are listed and not tagged', !sc(/vehicle available/).mayVary && !sc(/acquired this business/).mayVary);
      expect('graham: JD did not enter the Step R2 itemized list, so there is no review box', !E.reviewFlags(r,GRAHAM.review).length);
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
  for(const [label,want] of [['10 Commissions and fees . 10',true],['23 Taxes and licenses 23',true],['b Other 16b',false],['22 Supplies (not included in Part III) 22',false],
      ['8 Advertising . . . 8',false],['9 Car and truck expenses 9',false],['28 Total expenses 28',false],['31 Net profit or (loss) 31',false],['1 Gross receipts or sales 1',false]])
    expect(`Schedule C "${label}" ${want?'is':'is not'} tagged Placement may vary`, E.placementMayVary('Schedule C (Form 1040)',label)===want);
  // Graham: a return with the Step R2 itemized list (Schedule A line 17 changed on a copy of the golden file) gets the review box
  const gg=goldenPages('graham',E), it=JSON.parse(JSON.stringify(gg)); let n17=0;
  it.forEach(p=>{ if(/^Schedule A/.test(E.pageName(p))) p.items.forEach(i=>{ if(i.s==='3475'){ i.s='9525'; n17++; } }); });
  const rv=E.reviewFlags(E.compareReturn(gg,it),GRAHAM.review);
  expect('graham: Schedule A line 17 of $9,525 shows the Step R2 review box naming both amounts, and the row is still listed', n17===1 && rv.length===1 &&
    /line 17 is \$9,525 on this return; the golden file has \$3,475/.test(rv[0].text) && E.compareReturn(gg,it).rows.length===1, JSON.stringify(rv));
  // the street rule covers only a street type written out or abbreviated in an address (Carter, November 29)
  const street=E.UNREPORTED.find(x=>x.id==='street');
  for(const [g,st,want] of [['8899 E 56TH STREET','8899 E 56TH ST',true],['123 MAIN AVE.','123 MAIN AVENUE',true],['12 OAK COURT','12 OAK CT',true],
      ['516 FREMONT RD','516 FREEMONT RD',false],['12 OAK CT','12 OAK LN',false],['12 ELM ST','13 ELM STREET',false],['MARY COURT','MARY CT',false]])
    expect(`the street rule ${want?'covers':'does not cover'} "${g}" and "${st}"`, !!street.test(g,st,2025,{})===want);
  expect('the student initials come from the file names', E.studentInitials(['JD Quinn.pdf','JD Kent.pdf'],['Quinn','Kent'])==='JD' &&
    E.studentInitials(['JD Quinn.pdf','AB Kent.pdf'],['Quinn','Kent'])==='Unknown' && E.studentInitials(['final.pdf'],['Quinn'])==='Unknown');
  // counselor CD (five Quality Review PDFs, December 5): real mistakes must stay rows, even among forms entered in a
  // different order (never hide a real difference)
  const cd={};
  for(const c of ['graham','kent','parks','quinn']) cd[c]=E.compareReturn(goldenPages(c,E), await readPdf(studentFile(c,'CD'),E));
  expect('CD quinn: no rows or page changes', !cd.quinn.rows.length && !cd.quinn.missingPages.length && !cd.quinn.extraPages.length);
  expect('CD graham: 1099-R box 5 of $550 for $650 is a row', row(/Form 1099-R/,/^650$/,/^550$/)(cd.graham));
  expect('CD graham: benefits under the spouse with a $345 total instead of $534 stay reported', row(/Return summary/,/534$/,/^$/)(cd.graham) && row(/Return summary/,/^$/,/345$/)(cd.graham));
  expect('CD graham: the missing Simplified Method Worksheet is a missing page', cd.graham.missingPages.length===1);
  expect('CD parks: the apartment number left out is a row on the return summary', row(/Return summary/,/APT 101/,/WHAT WAY$/)(cd.parks));
  expect('CD kent: Jane\'s middle initial left out is unreported today (the instructors are asked about names, December 5)', cd.kent.unreported.filter(u=>u.rule==='initial').length===2);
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
  console.log(`${n} instructor comments checked; 1 (Kent Step N) cannot be seen in a PDF`);
})().catch(e=>{ console.error(e); process.exit(1); });
