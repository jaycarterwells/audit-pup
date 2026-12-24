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
    // every page removed, one at a time, is a missing page; a page of a report that runs on from page to page (the Return
    // summary) is joined with the rest of its report, so its lines are reported as rows on that page instead
    G.forEach((g,pi)=>{ planted++; const S=copy(G); S.splice(pi,1); const r=E.compareReturn(G,S);
      const flowing=E.isFlowing(g), lines=E.rowsOf(g.items,3).length;
      if(!r.missingPages.some(m=>m.page===pi+1) && !(flowing && r.rows.filter(d=>d.goldenPage===pi+1).length>=(/^Return summary/.test(E.shownName(g)) ? 1 : Math.min(5,lines)))){ missed++; if(missed<=15) expect(`${c}: removing page ${pi+1} shows it missing`, false, JSON.stringify(r.missingPages)); } });
    // the Return summary runs on from page to page: a line left out near the top (no direct deposit lines, a form left
    // out; KM's Graham, December 13) moves every later line up, across the page breaks. Only that line is reported.
    // And every number and word of the joined report, changed one at a time, is reported.
    { const sum=G.filter(g=>E.FLOWING.test(E.shownName(g)));
      if(sum.length>1){
        const headCut=(g,k)=>{ if(!k) return Infinity; const d=g.items.filter(i=>i.y>600 && /^(DATE|PREPARER) :/.test(i.s)).map(i=>i.y); if(!d.length) return Infinity;
          const low=Math.min(...d), rule=g.items.filter(i=>/^_{10,}$/.test(i.s) && i.y<low).sort((a,b)=>b.y-a.y)[0]; return rule?rule.y:low; };
        const slots=[]; sum.forEach((g,k)=>{ const cut=headCut(g,k); E.rowsOf(g.items.filter(i=>i.y<cut),3).forEach(r=>slots.push({k, y:r.y, items:r.items})); });
        const reflow=(drop,order)=>{ const S=sum.map((g,k)=>({page:g.page, form:g.form, items:g.items.filter(i=>i.y>=headCut(g,k)).map(i=>({x:i.x,y:i.y,s:i.s}))}));
          const gone=[].concat(drop); let to=0; (order||slots.map((_,j)=>j)).forEach(j=>{ const r=slots[j]; if(gone.indexOf(j)>=0) return; const at=slots[to++]; r.items.forEach(i=>S[at.k].items.push({x:i.x, y:at.y+(i.y-r.y), s:i.s})); }); return S; };
        // section by section (Carter, December 16): each section of the summary left out, with every later line moved up, is
        // exactly one row naming the section; two entries of a list swapped are no row
        const titled=slots.map(r=>E.sectionTitle(r));
        titled.forEach((t,j)=>{ if(!t) return; const part=[j]; for(let n=j+1;n<slots.length && !titled[n];n++) part.push(n);
          if(part.length<2) return; planted++;
          const rr=E.compareReturn(sum,reflow(part)).rows.filter(d=>!d.unreported);
          if(!(rr.length===1 && / \(whole section\)$/.test(rr[0].label) && rr[0].label.startsWith(t.text))){ missed++;
            expect(`${c}: the summary section "${t.text}" left out is one row`, false, rr.slice(0,4).map(d=>`[${d.label}] ${d.golden.slice(0,40)} / ${d.student.slice(0,40)}`).join(' | ')); } });
        slots.forEach((r,j)=>{ const n=slots[j+1]; if(!n || !/^\d+\.$/.test(r.items[0].s) || !/^\d+\.$/.test((n.items[0]||{}).s) || n.k!==r.k) return; planted++;
          const order=slots.map((_,x)=>x); order[j]=j+1; order[j+1]=j;
          const rr=E.compareReturn(sum,reflow([],order)).rows.filter(d=>!d.unreported);
          if(rr.length){ missed++; expect(`${c}: summary entries ${r.items[0].s} and ${n.items[0].s} swapped show no row`, false, rr.slice(0,3).map(d=>`${d.golden} / ${d.student}`).join(' | ')); } });
        const drop=Math.floor(slots.length/6), gone=slots[drop].items.map(i=>i.s).join(' '); planted++;
        const r=E.compareReturn(sum,reflow(drop)), shown=r.rows.filter(d=>!d.unreported);
        if(!(shown.length===1 && !shown[0].student && r.missingPages.length+r.extraPages.length===0)){ missed++;
          expect(`${c}: a summary line left out ("${gone.slice(0,40)}") is the only row`, false, shown.slice(0,4).map(d=>`p${d.page} ${d.golden} / ${d.student}`).join(' | ')); }
        const flat=copy(sum); flat.forEach((p,k)=>p.items.forEach(it=>{ if(it.y>=headCut(sum[k],k)) return;
          const old=it.s, nu=/\d/.test(old)? old.replace(/\d(?=\D*$)/,d=>String((+d+1)%10)) : /[A-Za-z]{3}/.test(old)? old.replace(/[A-Za-z](?=[^A-Za-z]*$)/,ch=>ch==='Q'||ch==='q'?'Z':String.fromCharCode(ch.charCodeAt(0)+1)) : null;
          if(nu===null || E.datesIn(old).some(y=>y>taxYear) || /^[PS]\d{8}$/.test(old)) return; planted++;
          const one=copy(sum); one[k].items.find(o=>o.s===old && o.x===it.x && o.y===it.y).s=nu;   // a fresh copy: compareReturn keeps what it reads on each page
          const rr=E.compareReturn(sum,one);
          if(!rr.rows.some(d=>d.page===p.page && Math.abs(d.y-(it.y))<=4)){ missed++; if(missed<=15) expect(`${c} joined summary p.${p.page}: "${old}" changed is reported`, false, nu); } })); } }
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
  // a check mark alone on its line moved to another question's line (an instructor's sales tax worksheets, December 16: an X
  // for another question had been paired with the golden X and left out): every lone mark moved 20 to 40 points down, to a
  // place where nothing prints, is reported
  { let marks=0, bad=[];
    for(const c of CASES){ const G=goldenPages(c,E), taxYear=E.taxYearOf(G);
      G.forEach(g=>{ const its=g.items;
        E.rowsOf(its,3).forEach(r=>{ if(r.items.length!==1 || !/^X$/.test(r.items[0].s)) return; const x=r.items[0];
          const to=[20,26,31,36,40].map(d=>x.y-d).find(y=>!its.some(o=>Math.abs(o.y-y)<=6)); if(to===undefined) return; marks++;
          const sp={page:g.page, form:g.form, items:its.map(i=>({x:i.x, y:i===x?to:i.y, s:i.s}))};
          const rows=E.comparePage(g,sp,taxYear,{form:E.shownName(g), person:E.personTest(G)}).filter(d=>!d.unreported);
          if(!rows.some(d=>/^X\b/.test(d.golden)) || !rows.some(d=>/^X\b/.test(d.student))) bad.push(`${c} p.${g.page} ${E.shownName(g)} y${Math.round(x.y)}`); }); }); }
    expect('a lone check mark moved to another question\'s line is reported', !bad.length, bad.slice(0,6).join(' | '));
    expect('the lone check mark sweep found marks to move', marks>0, String(marks));
    console.log(`LONE MARK SWEEP: ${marks} lone check marks moved to another line, ${bad.length} not reported`); }
  // a street type written out or abbreviated in an address (an instructor, December 24: RP's Graham 1099-NEC, where the house
  // number prints apart from the street, and Kent Schedule E, where the words after DRIVE print further right): every street
  // word in a golden address swapped for its other form, with the words after it on the line moved over as TaxSlayer prints
  // them, is no row; the same swap with another word of the address changed, or the house number changed, is reported
  { let swaps=0, shown=[], hidden=[];
    for(const c of CASES){ const G=goldenPages(c,E), taxYear=E.taxYearOf(G);
      G.forEach(g=>{ const its=g.items, info={form:E.shownName(g), person:E.personTest(G)};
        its.forEach(it=>{ const words=it.s.split(' ');
          const k=words.findIndex((w,n)=>n>0 && (!!E.STREET_TYPES[w] || Object.values(E.STREET_TYPES).includes(w)));
          const line=its.filter(o=>Math.abs(o.y-it.y)<=3);
          if(k<0 || !line.some(o=>/^\d+$/.test(o.s.split(' ')[0]) && o.x<=it.x)) return;
          const w=words[k], to=E.STREET_TYPES[w]||Object.keys(E.STREET_TYPES).find(a=>E.STREET_TYPES[a]===w); if(to===w) return;
          const grow=(to.length-w.length)*6, after=line.filter(o=>o.x>it.x && o.x<it.x+it.s.length*6+60).sort((a,b)=>a.x-b.x);
          const make=change=>{ const sp={page:g.page, form:g.form, items:its.map(i=>({x:after.includes(i)?i.x+grow:i.x, y:i.y, s:i.s}))};
            const o=sp.items[its.indexOf(it)]; const ws=words.slice(); ws[k]=to; o.s=ws.join(' '); if(change) change(sp,o); return sp; };
          swaps++;
          const rows=E.comparePage(g,make(),taxYear,info).filter(d=>!d.unreported);
          if(rows.length) shown.push(`${c} p.${g.page} ${info.form}: "${it.s}" / ${rows.map(d=>d.student).join(' | ')}`);
          // the same swap with a real change: a letter of another word of the address, or a digit of the house number
          const other=after.find(o=>/[A-Z]{3}/.test(o.s)), num=line.filter(o=>/^\d+/.test(o.s) && o.x<=it.x).sort((a,b)=>b.x-a.x)[0];
          [[other,o=>{ o.s=o.s.replace(/[A-Z](?=[^A-Z]*$)/,ch=>ch==='Z'?'A':String.fromCharCode(ch.charCodeAt(0)+1)); }],
           [num,o=>{ o.s=o.s.replace(/\d/,d=>String((+d+1)%10)); }]].forEach(([at,change])=>{ if(!at) return; planted++;
            const rr=E.comparePage(g,make(sp=>change(sp.items[its.indexOf(at)])),taxYear,info).filter(d=>!d.unreported);
            if(!rr.length){ missed++; hidden.push(`${c} p.${g.page} ${info.form}: "${at.s}" with "${it.s}"`); } }); }); }); }
    expect('a street type written out or abbreviated, in any golden address, is no row', !shown.length, shown.slice(0,6).join(' || '));
    expect('a street type swapped together with a real change to the address is reported', !hidden.length, hidden.slice(0,6).join(' || '));
    expect('the street type sweep found street words to swap', swaps>0, String(swaps));
    console.log(`STREET TYPE SWEEP: ${swaps} street words swapped, ${shown.length} shown as a row, ${hidden.length} real changes beside them hidden`); }
  expect('every planted difference is reported', !missed, `${missed} of ${planted} hidden`);
  expect('the first 6 characters rule covers some planted letters on the W-2s and 1099s, so the sweep runs it', sixCovered>0);
  console.log(`COMPARE SWEEP: ${planted} differences planted, ${missed} hidden (${sixCovered} letters in payer, provider and charity names left out by the first 6 characters rule)`);
})().catch(e=>{ console.error(e); process.exit(1); });
