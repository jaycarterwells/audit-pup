// Instructor mode's safety rule: never hide a real difference (the counterpart of the planted-mistake sweep).
//  * Each golden file compared with itself shows nothing: no rows, no unreported items, no missing or extra pages.
//  * The golden data the page uses (golden.json) reads exactly like the golden PDF.
//  * Planted differences, one at a time on every page of every golden file, must each be reported: a changed number,
//    a changed letter, a removed value, an added value, and a removed page. A line added near the top of a page, which
//    pushes the rows below it down, is the only row reported. Only a change the unreported list covers
//    (a date after the tax year, a preparer PTIN, a digit in a PIN or PTIN box, a letter after the first 6 characters
//    of a payer's or employer's name or address on a W-2 or 1099) may be left out of the rows.
//  * Planted changes of the unreported kinds only (dates after the tax year, the PTIN, a middle initial, capital
//    letters) produce no rows.
const { expect }=require('./expect');
const { loadCompare, goldenPages, goldenPdf, readPdf, CASES }=require('./instructor');
const E=loadCompare();
const copy=pages=>pages.map(p=>({page:p.page, form:p.form, items:p.items.map(i=>({x:i.x,y:i.y,s:i.s}))}));
(async()=>{
  let planted=0, missed=0, sixCovered=0;
  for(const c of CASES){
    const G=goldenPages(c,E), fromPdf=await readPdf(goldenPdf(c),E);
    const self=E.compareReturn(G,copy(G));
    expect(`${c}: the golden file against itself shows nothing`, !self.rows.length && !self.unreported.length && !self.missingPages.length && !self.extraPages.length, JSON.stringify(self).slice(0,200));
    const vsPdf=E.compareReturn(G,fromPdf);
    expect(`${c}: golden.json reads like the golden PDF`, !vsPdf.rows.length && !vsPdf.unreported.length && !vsPdf.missingPages.length && !vsPdf.extraPages.length, JSON.stringify(vsPdf.rows.slice(0,2)));
    const taxYear=E.taxYearOf(G), person=E.personTest(G);
    G.forEach((g,pi)=>{
      const info={form:E.shownName(g), person};   // as compareReturn compares each pair of pages
      const items=E.pageItems(g);
      const plainItems=g.items.filter(i=>E.readableText(i.s));   // plant only in text printed in a plain font
      // which planted changes the unreported list may cover
      const covered=it=>E.datesIn(it.s).some(y=>y>taxYear) || /^[PS]\d{8}$/.test(it.s) || /^Link:\d+$/.test(it.s) ||
        (/^\d$/.test(it.s) && /PTIN/.test(items.filter(o=>Math.abs(o.y-it.y)<=30).map(o=>o.s).join(' '))) ||
        (/^\d{1,5}$/.test(it.s) && E.isPinRow(items.filter(o=>Math.abs(o.y-it.y)<=14).map(o=>o.s).join(' ')));   // a self-select PIN, never the IP PIN
      // one page compared with its planted copy, as compareReturn compares each pair of pages
      const plant=(what,mutate,item)=>{ planted++;
        const sp={page:g.page, form:g.form, items:g.items.map(i=>({x:i.x,y:i.y,s:i.s}))}; mutate(sp);
        const rows=E.comparePage(g,sp,taxYear,info);
        // the first 6 characters rule (the instructors, December 5) may cover a changed letter, never a digit, and only
        // in a name or address on a W-2, 1099 or similar form, Form 2441 Part I or Form 8283 Section A
        // and never a name of the taxpayer's family (the row has no word of the taxpayer's last name)
        const last=E.CASES.find(x=>x.id===c).lastName, rowText=items.filter(o=>Math.abs(o.y-item.y)<=3).map(o=>o.s).join(' ');
        const six=what==='a changed letter' && (E.SOURCE_FORMS.test(info.form) || E.inSourceArea(info.form,items,{y:item.y,g:[item],s:[]})) && !new RegExp('\\b'+last+'\\b').test(rowText) && rows.some(d=>d.unreported==='six' && Math.abs(d.y-item.y)<=4);
        if(six) sixCovered++;
        const ok=rows.some(d=>!d.unreported && Math.abs(d.y-item.y)<=4) || covered(item) || six;
        if(!ok){ missed++; if(missed<=15) expect(`${c} page ${pi+1}: ${what} is reported`, false, `"${item.s}" at ${item.x.toFixed(0)},${item.y.toFixed(0)}`); } };
      const find=it=>sp=>sp.items.find(o=>o.s===it.s && Math.abs(o.x-it.x)<0.01 && Math.abs(o.y-it.y)<0.01);
      // every number on the page, and every word of three or more letters, one at a time
      plainItems.forEach(it=>{
        if(/\d/.test(it.s)) plant('a changed number',sp=>{ const o=find(it)(sp); o.s=o.s.replace(/\d(?=\D*$)/,d=>String((+d+1)%10)); },it);
        else if(/[A-Za-z]{3}/.test(it.s)) plant('a changed letter',sp=>{ const o=find(it)(sp); o.s=o.s.replace(/[A-Za-z](?=[^A-Za-z]*$)/,ch=>ch==='Q'||ch==='q'?'Z':String.fromCharCode(ch.charCodeAt(0)+1)); },it);
      });
      // a value removed, and a value added, every tenth value
      plainItems.filter(it=>/\d/.test(it.s)).forEach((it,k)=>{ if(k%10) return;
        plant('a removed value',sp=>{ sp.items.splice(sp.items.indexOf(find(it)(sp)),1); },it);
        plant('an added value',sp=>{ sp.items.push({x:it.x, y:it.y-9, s:'4321'}); },{x:it.x,y:it.y-9,s:'4321'}); });
    });
    // a line added near the top of each page pushes the rows below it down: only the added line is reported
    G.forEach((g,pi)=>{ const items=g.items, lines=E.rowsOf(items,3); if(lines.length<6) return; planted++;
      const k=Math.floor(lines.length/3), below=lines[k+1].y, cut=(lines[k].y+below)/2;   // between two printed rows
      const sp={page:g.page, form:g.form, items:items.map(i=>({x:i.x, y:i.y<cut?i.y-14:i.y, s:i.s}))};
      sp.items.push({x:items[0].x, y:below, s:'ADDED LINE 4321'});
      const rows=E.comparePage(g,sp,taxYear,{form:E.shownName(g), person:E.personTest(G)}).filter(d=>!d.unreported);
      if(!(rows.length===1 && rows[0].student==='ADDED LINE 4321')){ missed++; if(missed<=15) expect(`${c} page ${pi+1}: rows pushed down by an added line are not differences`, false, rows.slice(0,3).map(d=>d.golden+' / '+d.student).join(' | ')); } });
    // every page removed, one at a time, is a missing page
    G.forEach((g,pi)=>{ planted++; const S=copy(G); S.splice(pi,1); const r=E.compareReturn(G,S);
      if(!r.missingPages.some(m=>m.page===pi+1)){ missed++; if(missed<=15) expect(`${c}: removing page ${pi+1} shows it missing`, false, JSON.stringify(r.missingPages)); } });
    // unreported kinds only: dates after the tax year, the PTIN, capital letters and a middle initial
    const S=copy(G); S.forEach(p=>{ const on1040=/^Form 1040(-SR)?$/.test(E.shownName(p)); p.items.forEach(i=>{
      i.s=i.s.replace(/\b(\d{1,2})\/(\d{1,2})\/(20\d\d|\d\d)\b/g,(m,a,b,y)=>((+y<100?2000+ +y:+y)>taxYear?'12/31/'+y:m)).replace(/^[PS]\d{8}$/,'P99999999');
      // a middle initial added to a two-word name, on any page but the Form 1040, where names must match exactly
      if(!on1040 && /^[A-Z][A-Z]+ [A-Z][A-Z]+$/.test(i.s) && !/\d/.test(i.s)) i.s=i.s.replace(' ',' Q ');
    }); });
    const u=E.compareReturn(G,S);
    expect(`${c}: changes of the unreported kinds only produce no rows`, !u.rows.length, u.rows.slice(0,3).map(d=>`${d.name}: ${d.golden} / ${d.student}`).join(' | '));
  }
  // a check mark moved to the other box of its question (Yes to No, Person to Organization; RK's Form 8863, December 10): every
  // one is reported, names both boxes, and has a label, so it never reads as "X" and "X" with nothing beside it
  { let boxes=0, bad=[];
    for(const c of CASES){ const G=goldenPages(c,E), taxYear=E.taxYearOf(G);
      G.forEach(g=>{ const its=g.items;
        its.forEach(x=>{ if(!/^X$/.test(x.s)) return;
          const word=its.filter(o=>Math.abs(o.y-x.y)<=3 && o.x>x.x+2 && o.x<x.x+30 && /^[A-Za-z]/.test(o.s)).sort((a,b)=>a.x-b.x)[0];
          if(!word || !/^(Yes|No|Person|Organization)$/.test(word.s)) return;
          const other=its.find(o=>Math.abs(o.y-word.y)<=3 && o!==word && /^(Yes|No|Person|Organization)$/.test(o.s) && o.s!==word.s && Math.abs(o.x-word.x)<120);
          if(!other) return; boxes++;
          const sp={page:g.page, form:g.form, items:its.map(i=>({x:i===x?other.x-(word.x-x.x):i.x, y:i.y, s:i.s}))};
          const rows=E.comparePage(g,sp,taxYear,{form:E.shownName(g), person:E.personTest(G)}).filter(d=>!d.unreported);
          const ok=rows.length===1 && rows[0].golden==='X '+word.s && rows[0].student==='X '+other.s && rows[0].label;
          if(!ok) bad.push(`${c} p.${g.page} ${E.shownName(g)} y${Math.round(x.y)} ${word.s}: `+rows.map(d=>`[${d.label}] ${d.golden} / ${d.student}`).join(' | ')); }); }); }
    expect('a check mark moved to the other box is one labeled row naming both boxes', !bad.length, bad.slice(0,6).join(' || '));
    expect('the check mark sweep found boxes to move', boxes>0, String(boxes));
    console.log(`CHECK MARK SWEEP: ${boxes} check marks moved to the other box, ${bad.length} not shown clearly`); }
  expect('every planted difference is reported', !missed, `${missed} of ${planted} hidden`);
  expect('the first 6 characters rule covers some planted letters on the W-2s and 1099s, so the sweep runs it', sixCovered>0);
  console.log(`COMPARE SWEEP: ${planted} differences planted, ${missed} hidden (${sixCovered} letters in payer, provider and charity names left out by the first 6 characters rule)`);
})().catch(e=>{ console.error(e); process.exit(1); });
