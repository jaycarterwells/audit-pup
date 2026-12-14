// TaxSlayer's supporting pages are named by their own printed title (an instructor, December 14, 2026): Supporting Notes for
// each screen, Supporting Statements, and other statements. The class behind the finding: a page name that drops the words
// telling pages apart, or borrows a form's name, makes pages pair with the wrong page and labels a page as something it is
// not. Over every golden return and every counselor return in fixtures/instructor: two different printed titles never share
// a name, a supporting page never takes a form's name, and a counselor's Supporting Notes page pairs only with the golden
// page of the same title (missing when only the golden return has it, extra when only the counselor's has it).
const fs=require('fs');
const { loadCompare, goldenSets, studentFile, readPdf, CASES }=require('./instructor');
const { expect }=require('./expect');
const E=loadCompare();
const TITLE=/SUPPORTING NOTES FOR|^Supporting Statements for|^STATEMENT OF/i;
const leadOf=p=>p.items.slice(0,8).map(i=>i.s).join(' ').replace(/\s+/g,' ').trim();
(async()=>{
  const byName={}, all=[];
  const look=(label,pages)=>pages.forEach(p=>{ const lead=leadOf(p); if(!TITLE.test(lead)) return;
    const n=E.pageNaming(p), title=(lead.match(/SUPPORTING NOTES FOR .+?(?= _{3,}| \d{3}-\d{2}-\d{4}|$)|^Supporting Statements for .+?(?= Client\b| _{3,}|$)|^STATEMENT OF [A-Z ]+/i)||[''])[0].toUpperCase();
    all.push(label+' p'+p.page);
    expect(`${label} p${p.page}: a supporting page is named for sure by its printed title, never a form's name`, n.sure && /^(Supporting Notes for|Supporting Statements for|Statement of) /.test(n.name), n.name);
    (byName[n.name]=byName[n.name]||new Set()).add(title); });
  for(const c of CASES) for(const s of goldenSets(c,E)) look(`golden ${c}${s.id?' '+s.id:''}`, s.pages);
  for(const who of ['JD','AB','CD','EF']) for(const c of CASES){ const f=studentFile(c,who); if(fs.existsSync(f)) look(`${who} ${c}`, await readPdf(f,E)); }
  expect('supporting pages were found in the returns', all.length>=25, all.length);
  for(const [name,titles] of Object.entries(byName)) expect(`"${name}" is the name of one printed title only`, titles.size===1, [...titles].join(' | '));
  // a counselor's Schedule C notes page never pairs with the golden return's Schedule A notes page (planted: the Schedule A
  // notes page taken out of a counselor's Graham return)
  const g=goldenSets('graham',E)[0].pages, s=(await readPdf(studentFile('graham','AB'),E)).filter(p=>!/SUPPORTING NOTES FOR SCHEDULE A/.test(leadOf(p)));
  s.forEach(p=>{ p.pageNo=p.page; p.back=0; });
  const r=E.compareReturn(g,s,'graham');
  expect('graham: with its Schedule A notes taken out, the Schedule A notes are missing and the Schedule C notes extra, never paired',
    r.missingPages.some(x=>x.name==='Supporting Notes for SCHEDULE A') && r.extraPages.some(x=>x.name==='Supporting Notes for SCHEDULE C') && !r.rows.some(x=>/^Supporting Notes/.test(x.name)), JSON.stringify([r.missingPages,r.extraPages]));
  console.log('supporting page titles checked ('+all.length+' pages)');
})().catch(e=>{ console.error(e); process.exit(1); });
