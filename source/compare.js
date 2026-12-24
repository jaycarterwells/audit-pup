/* Audit Pup comparison engine (Instructor mode). Pure functions with no page or browser use: they compare a student's
   Quality Review PDF with the case's golden file, page by page and value by value. It calls the reading engine
   (engine.js: rowsOf, classifyPage) and copies none of it. build_html.js puts this file into the page after engine.js;
   tests load it in Node the same way.
   Safety rule: never hide a real difference. A difference is left out of the report only when it is on the
   UNREPORTED list below, and then it is still counted and listed under its case. */

/* Text the PDF prints in a font that cannot be read as letters (form labels on some pages) is left out of the
   comparison: the amounts, names and dates on those pages print in a readable font and are compared. */
function readableText(s){ return !/[\u0000-\u001F\u00A1-\u00A6\u00A8-\u00BC\u00BE-\u02FF]/.test(s); }   // eslint-disable-line no-control-regex
/* One TaxSlayer font prints every letter 29 places early (a space prints as character 3): such text is shifted back
   so it can be read and compared. */
function shiftedText(s){
  if(!/[\u0000-\u001F]/.test(s)) return s;   // eslint-disable-line no-control-regex
  var out='';
  for(var i=0;i<s.length;i++){ var c=s.charCodeAt(i)+29; if(c<32||c>126) return s; out+=String.fromCharCode(c); }
  return out;
}
/* A page's items as the comparison reads them: shifted text put right, unreadable text left out */
function pageItems(pg){
  if(!pg.cmpItems) pg.cmpItems=pg.items.map(function(i){ return {x:i.x, y:i.y, s:shiftedText(i.s)}; }).filter(function(i){ return readableText(i.s); });
  return pg.cmpItems;
}

/* A short, stable name for a page: its form when the reading engine knows it, else its first readable words
   without numbers (so a page's name does not change with the values printed on it). */
function pageTitle(pg){
  if(pg.pairTitle) return pg.pairTitle;
  if(pg.form && pg.form!=='other') return pg.form;
  var words=[], its=pageItems(pg);
  for(var i=0;i<its.length && words.length<10;i++){ var s=its[i].s;
    s=s.replace(/[0-9]/g,'').replace(/[^A-Za-z ]+/g,' ').replace(/\s+/g,' ').trim();
    if(s.length>=2) words.push(s.toUpperCase()); }
  return words.join(' ').slice(0,80);
}

/* A page's name for the report: its form header, in plain words */
var FORM_NAMES={fed:'Form 1040', sch1:'Schedule 1', sch2:'Schedule 2', sch3:'Schedule 3', schA:'Schedule A', f8880:'Form 8880',
  ca540:'CA Form 540', ca3514:'FTB 3514', schCA:'Schedule CA (540)'};
/* TaxSlayer's own Quality Review pages, named by how they start */
var LEAD_NAMES=[[/^TAX YEAR/,'Return summary'],[/^CLIENT\b/,'Return summary, page 2'],[/^a Employee.s social security number/,'Form W-2'],
  [/^THREE YEAR TAX COMPARISON/,'Three year tax comparison'],[/^Consent to Disclose/,'Consent to disclose'],[/^PIN Date/,'Consent signature page'],
  [/^Preparer Notes/,'Preparer Notes'],[/^Estimated Tax/,'Form 1040-ES voucher'],
  [/refund is taxable/,'State and local income tax refund worksheet'],[/^TIP QNA/,'Sales tax worksheet'],
  /* California's payment voucher for an e-filed return: its form number prints after its instructions (December 14) */
  [/\bPayment Voucher for Individual e-filed Returns FTB 3582\b/,'FTB 3582']];
/* TaxSlayer's supporting pages, named by their own printed title, the words after "for" exactly as printed (an instructor,
   December 14): Supporting Notes (the notepad on an entry screen: "SUPPORTING NOTES FOR SCHEDULE A", one page for each
   screen), Supporting Statements ("Supporting Statements for Schedule CA") and other statements ("STATEMENT OF PUBLICLY
   TRADED PARTNERSHIPS FOR:"). Neither kind is e-filed: both are for the taxpayer's records and quality review. Each title is
   its own name, so a Schedule C notes page never pairs with a Schedule A one and a statement never takes its form's name. */
function printedTitle(lead){
  var m=lead.match(/SUPPORTING NOTES FOR\s+(.+?)(?=\s+_{3,}|\s+\d{3}-\d{2}-\d{4}|$)/);
  if(m) return 'Supporting Notes for '+m[1].trim();
  m=lead.match(/^Supporting Statements for\s+(.+?)(?=\s+Client\b|\s+_{3,}|\s+\d{3}-\d{2}-\d{4}|$)/i);
  if(m) return 'Supporting Statements for '+m[1].trim();
  m=lead.match(/^STATEMENT OF\s+([A-Z][A-Z ]*?[A-Z])(?=\s+FOR\b|\s*:|\s+\d|$)/);
  if(m) return 'Statement of '+m[1].toLowerCase().replace(/\b[a-z]/g,function(c){ return c.toUpperCase(); });
  return null;
}
/* A page's name and whether Audit Pup is sure of it: sure when it comes from the form header or a known first line;
   otherwise it is a guess (a Worksheet line, the first words, or "Page with no readable title") */
function pageNaming(pg){
  if(pg.naming) return pg.naming;
  if(FORM_NAMES[pg.form]) return {name:FORM_NAMES[pg.form], sure:true};
  var lead=pageItems(pg).slice(0,8).map(function(i){ return i.s; }).join(' ').replace(/\s+/g,' ').trim();
  var titled=printedTitle(lead); if(titled) return {name:titled, sure:true};
  var m=lead.match(/\b(Form|FORM|Schedule|SCHEDULE|FTB)\s+(?!\(|Department|DEPARTMENT)[0-9A-Z][\w-]*(\s*\(Form 1040\)|\s*\(540\))?/);
  if(m && lead.indexOf(m[0])<48) return {name:m[0].replace(/^FORM/,'Form').replace(/^SCHEDULE/,'Schedule'), sure:true};
  for(var k=0;k<LEAD_NAMES.length;k++){ if(LEAD_NAMES[k][0].test(lead)) return {name:LEAD_NAMES[k][1], sure:true}; }
  var ws=pageItems(pg).filter(function(i){ return /Worksheet/i.test(i.s) && i.s.length<70; })[0];
  if(ws) return {name:ws.s.replace(/[*_=]+/g,' ').replace(/\s+/g,' ').trim(), sure:false};
  if(!/\b[a-z]{3,}\b/.test(lead) && !/\b(FORM|SCHEDULE|WORKSHEET|STATEMENT)\b/.test(lead)) return {name:'Page with no readable title', sure:false};
  return {name:lead.replace(/\d[\d/-]*/g,' ').replace(/[*_:]+/g,' ').replace(/\s+/g,' ').trim().slice(0,48) || 'Page', sure:false};
}
/* The name pages pair by (the same on both PDFs, as read) */
function pageName(pg){ return pageNaming(pg).name; }
/* The name the report shows: a golden page's hand-given name (the case's goldenPageNames) when it has one */
function shownName(pg){ return pg.title || pageName(pg); }

function itemsOf(pg){ return pageItems(pg); }
function sameSpot(a,b,tol){ return Math.abs(a.x-b.x)<=tol && Math.abs(a.y-b.y)<=tol; }

/* How alike two pages are: the share of readable text that prints in the same place on both */
function pageLikeness(g,s){
  var gi=itemsOf(g), si=itemsOf(s); if(!gi.length||!si.length) return 0;
  var used=[], same=0;
  var byText={}; si.forEach(function(b,j){ (byText[b.s]=byText[b.s]||[]).push(j); });
  gi.forEach(function(a){ var c=byText[a.s]||[]; for(var k=0;k<c.length;k++){ var j=c[k]; if(!used[j] && sameSpot(a,si[j],3)){ used[j]=true; same++; return; } } });
  return same/Math.max(gi.length,si.length);
}

/* Pair the student's pages with the golden pages. Pages pair only when they carry the same form; among pages of the
   same form (several W-2s or 1099-Rs) the most alike pair first. A golden page left over is missing from the student's
   PDF; a student page left over is extra. Page order does not matter. */
/* The numbers that say whose form a page is: employer and payer EINs and SSNs (the D23 lead instructor's "any order", December 8: W-2s
   and 1099s pair by payer first; Box 1 and the rest of the page only break a tie) */
var ID_NUMBER=/^(\d{2}-\d{7}|\d{3}-\d{2}-\d{4}|X{3}-X{2}-\d{4})$/;
function idNumbers(pg){ var out={}; itemsOf(pg).forEach(function(i){ String(i.s).split(/\s+/).forEach(function(w){ if(ID_NUMBER.test(w)) out[w]=true; }); }); return out; }
function sharedIds(a,b){ return Object.keys(a).filter(function(k){ return b[k]; }).length; }
function pairPages(golden,student){
  var cand=[], gIds=golden.map(idNumbers), sIds=student.map(idNumbers);
  golden.forEach(function(g,gi){ var tg=pageTitle(g);
    student.forEach(function(s,si){ if(pageTitle(s)!==tg) return; cand.push({g:gi, s:si, ids:sharedIds(gIds[gi],sIds[si]), score:pageLikeness(g,s)}); }); });
  cand.sort(function(a,b){ return b.ids-a.ids || b.score-a.score || Math.abs(a.g-a.s)-Math.abs(b.g-b.s); });
  var gUsed={}, sUsed={}, pairs=[];
  cand.forEach(function(c){ if(gUsed[c.g]||sUsed[c.s]) return; gUsed[c.g]=sUsed[c.s]=true; pairs.push({g:c.g, s:c.s}); });
  // second pass: pages left over that carry the same report name and much of the same text (a supporting statement
  // whose first words are the student's own entries)
  var cand2=[];
  golden.forEach(function(g,gi){ if(gUsed[gi]) return; var ng=pageName(g);
    student.forEach(function(s,si){ if(sUsed[si] || pageName(s)!==ng) return; var sc=pageLikeness(g,s); if(sc>=0.1) cand2.push({g:gi, s:si, score:sc}); }); });
  // the only page of a name left on each side pairs whatever its text (a signature page with a line added)
  golden.forEach(function(g,gi){ if(gUsed[gi]) return; var ng=pageName(g);
    var gl=golden.filter(function(x,k){ return !gUsed[k] && pageName(x)===ng; }), sl=[];
    student.forEach(function(s,si){ if(!sUsed[si] && pageName(s)===ng) sl.push(si); });
    if(gl.length===1 && sl.length===1 && !cand2.some(function(c){ return c.g===gi; })) cand2.push({g:gi, s:sl[0], score:0}); });
  cand2.sort(function(a,b){ return b.score-a.score; });
  cand2.forEach(function(c){ if(gUsed[c.g]||sUsed[c.s]) return; gUsed[c.g]=sUsed[c.s]=true; pairs.push({g:c.g, s:c.s}); });
  pairs.sort(function(a,b){ return a.g-b.g; });
  return { pairs:pairs,
    missing: golden.map(function(_,i){ return i; }).filter(function(i){ return !gUsed[i]; }),
    extra: student.map(function(_,i){ return i; }).filter(function(i){ return !sUsed[i]; }) };
}

/* The unreported list (what Instructor mode leaves out of the rows) is in unreported.js, the product owner's file. */

/* Compare one golden page with its student page. Returns the differences, one per printed row:
   {y, label, golden, student, unreported (rule id or null)} */
/* a check mark TaxSlayer prints in a box */
var CHECK_MARK=/^[X\u2713\u2714]$/;
/* a value that is only a check mark, with or without its box's word ("X", "X Yes") */
function isMarkOnly(v){ return /^[X\u2713\u2714]( [A-Za-z][^ ]*)?$/.test(String(v||'')); }
function comparePage(g,s,taxYear,info){
  info=info||{};
  var gi=joinBoxes(itemsOf(g)), si=joinBoxes(itemsOf(s));
  // each student item keeps where it prints (oy): a list entry is moved to the golden row's place to be compared, but its
  // row is still shown where it prints on the counselor's page
  si.forEach(function(i){ i.oy=i.y; });
  var sUsed=[], anchors=[];
  // 0. lists printed in columns (dependents) are put in the golden's order, by SSN
  COLUMN_LISTS.forEach(function(list){ if(list.page.test(info.form||'')) orderColumns(list,gi,si); });
  // 1. whole printed rows first. A row is its words in order, each in its column.
  var gRows=rowsOf(gi,3), sRows=rowsOf(si.map(function(i,j){ return {x:i.x,y:i.y,s:i.s,j:j}; }),3), sRowUsed=[];
  function sameRow(gr,sr){ return sr.items.length===gr.items.length && gr.items.every(function(a,n){ return a.s===sr.items[n].s && Math.abs(a.x-sr.items[n].x)<=3; }); }
  function markRow(r){ return r.items.every(function(i){ return CHECK_MARK.test(i.s); }); }
  function takeRow(gr,k){ anchors.push({g:gr.y, s:sRows[k].y}); sRowUsed[k]=true; gr.done=true; gr.items.forEach(function(a){ a.matched=true; }); sRows[k].items.forEach(function(b){ sUsed[b.j]=true; }); }
  //   a. the same row in the same place
  gRows.forEach(function(gr){ for(var k=0;k<sRows.length;k++){ if(!sRowUsed[k] && Math.abs(sRows[k].y-gr.y)<=3 && sameRow(gr,sRows[k])){ takeRow(gr,k); return; } } });
  //   b. the same row moved up or down (a line added above it), the nearest one. A single value moved to another line
  //      changes both rows, so it is never matched here and is reported.
  //      A row that is only a check mark moves only with what printed around it: an X in another question's box is a
  //      difference.
  gRows.forEach(function(gr){ if(gr.done || markRow(gr)) return; var best=-1;
    for(var k=0;k<sRows.length;k++){ if(!sRowUsed[k] && sameRow(gr,sRows[k]) && (best<0 || Math.abs(sRows[k].y-gr.y)<Math.abs(sRows[best].y-gr.y))) best=k; }
    if(best>=0) takeRow(gr,best); });
  // what printed near it (200 points above and below) must have moved the same way: a word, amount or mark found moved by as much
  function movedWith(gr,dy){
    var near=gi.filter(function(a){ var d=Math.abs(a.y-gr.y); return d>3 && d<=200; }), n=0;
    near.forEach(function(a){ if(si.some(function(b){ return b.s===a.s && Math.abs(b.x-a.x)<=1 && Math.abs(b.oy-(a.y+dy))<=1.5; })) n++; });
    return n>=1; }
  gRows.forEach(function(gr){ if(gr.done || !markRow(gr)) return; var best=-1;
    for(var k=0;k<sRows.length;k++){ if(!sRowUsed[k] && sameRow(gr,sRows[k]) && movedWith(gr,sRows[k].y-gr.y) && (best<0 || Math.abs(sRows[k].y-gr.y)<Math.abs(sRows[best].y-gr.y))) best=k; }
    if(best>=0) takeRow(gr,best); });
  //   c. an entry of a list in another place (payers, sales, providers in any order; the D23 lead instructor, December 8): a row left
  //      over pairs with the student's row of the same payer (an EIN, else its first name or words), which is moved to
  //      the golden row's place, so only what differs inside it is reported. Never a person: a taxpayer and spouse
  //      swapped is reported.
  listRows(gRows,sRows,sRowUsed,si,info.person,anchors);
  // 2. in the rows left, the same words in the same place: no difference
  var byText={}; si.forEach(function(b,j){ if(!sUsed[j]) (byText[b.s]=byText[b.s]||[]).push(j); });
  gi.forEach(function(a){ if(a.matched) return; var c=byText[a.s]||[]; for(var k=0;k<c.length;k++){ var j=c[k]; if(!sUsed[j] && sameSpot(a,si[j],3)){ sUsed[j]=true; a.matched=true; return; } } });
  var gLeft=gi.filter(function(a){ return !a.matched; });
  var sLeft=si.filter(function(_,j){ return !sUsed[j]; });
  // 3. group what is left into printed rows; each row is one difference
  var rows=[];
  function rowFor(y){ for(var i=0;i<rows.length;i++){ if(Math.abs(rows[i].y-y)<=3) return rows[i]; } var r={y:y,g:[],s:[]}; rows.push(r); return r; }
  gLeft.forEach(function(a){ rowFor(a.y).g.push(a); });
  sLeft.forEach(function(b){ rowFor(b.y).s.push(b); });
  var lines=rowsOf(gi,3);
  /* where a row prints on the other side: a row on one side only (a block the counselor left out, a line only the counselor
     has, or two lines that differ and print at different heights) is placed by the matched row printed just above it
     (else just below), so Show both pages boxes where it would be, never an unrelated line at the same height */
  function across(y,from,to){
    var up=anchors.filter(function(a){ return a[from]>=y-3; }).sort(function(a,b){ return a[from]-b[from]; })[0],
      down=anchors.filter(function(a){ return a[from]<y-3; }).sort(function(a,b){ return b[from]-a[from]; })[0], a=up||down;
    return a ? y+a[to]-a[from] : y; }
  return rows.map(function(r){
    r.g.sort(function(a,b){ return a.x-b.x; }); r.s.sort(function(a,b){ return a.x-b.x; });
    var x0=Math.min.apply(null,r.g.concat(r.s).map(function(i){ return i.x; }));
    var line=lines.filter(function(l){ return Math.abs(l.y-r.y)<=3; })[0];
    var labelWords=line ? line.items.filter(function(i){ return i.matched && i.x<x0; }).map(function(i){ return i.s; }) : [];
    /* a box printed on a line of its own, between two lines of its question ("(2) Did the student receive Form 1098-T" /
       "from this institution for 2025?" on Form 8863): the question beside it, above then below, is the label */
    if(!labelWords.length) labelWords=gi.filter(function(i){ var dy=Math.abs(i.y-r.y); return dy>3 && dy<=12 && i.x<x0 && /[A-Za-z]{2}/.test(i.s); })
      .sort(function(a,b){ return b.y-a.y || a.x-b.x; }).map(function(i){ return i.s; });
    var label=labelWords.join(' ').replace(/(\s*\.){2,}/g,' ').replace(/_{2,}/g,' ').replace(/\s+/g,' ').trim();
    if(label.length>48){ label=label.slice(-48); label=label.slice(label.indexOf(' ')+1); }
    var near=gi.filter(function(i){ return Math.abs(i.y-r.y)<=14; }).map(function(i){ return i.s; }).join(' ');
    /* a check mark is shown with its box's word, the word printed just right of it ("X Yes", "X No"), so a mark moved from
       one box to the other reads as what changed instead of "X" and "X" */
    var boxWord=function(i,items){ if(!CHECK_MARK.test(i.s)) return '';
      var w=items.filter(function(o){ return Math.abs(o.y-i.y)<=3 && o.x>i.x+2 && o.x<i.x+30 && /^[A-Za-z]/.test(o.s); }).sort(function(a,b){ return a.x-b.x; })[0];
      return w ? ' '+w.s : ''; };
    var shown=function(list,items){ return list.map(function(i){ return i.s+boxWord(i,items); }).join(' ').replace(/_{4,}/g,'___'); };
    /* where the difference ends on the counselor's page (about 6 points a letter), for the outline on the spot */
    var ends=(r.s.length?r.s:r.g).map(function(i){ return i.x+String(i.s).length*6; });
    var gEnds=r.g.map(function(i){ return i.x+String(i.s).length*6; });
    var moved=r.s.some(function(i){ return i.oy!==i.y; });
    var sy=r.s.length ? r.s[0].oy : across(r.y,'g','s'), gy=r.g.length || moved ? r.y : across(r.y,'s','g');
    var d={y:sy, gy:gy, x:x0, xr:Math.max.apply(null,ends), gxr:gEnds.length?Math.max.apply(null,gEnds):Math.max.apply(null,ends), label:label, golden:shown(r.g,gi), student:shown(r.s,si), unreported:null};
    d.unreported=unreportedRule(r,taxYear,{pinRow:isPinRow(near), preparerRow:/PTIN/.test(gi.filter(function(i){ return Math.abs(i.y-r.y)<=30; }).map(function(i){ return i.s; }).join(' ')) && / S$/.test(label),
      form:info.form||'', person:info.person, field:fieldOf(r,gi,si), wide:wideFields(r,gi,si), sourceArea:inSourceArea(info.form,gi,r)});
    return d;
  }).sort(function(a,b){ return b.gy-a.gy; });
}
/* Numbers and names printed one character per box (Form 8949 totals, CA 540 SSNs and names, bank numbers) read as one
   word each, so a difference shows the whole number and not the digits left after the matching ones (Carter, December 8).
   A run is 3 or more single characters on one line, evenly spaced about one box apart. Returns copies of the items. */
function joinBoxes(items){
  var out=[], one=[];
  items.forEach(function(i){ var c={x:i.x,y:i.y,s:i.s}; (String(i.s).length===1 && /\S/.test(i.s) ? one : out).push(c); });
  one.sort(function(a,b){ return b.y-a.y || a.x-b.x; });
  var k=0;
  while(k<one.length){
    var run=[one[k]], gap=null;
    for(var j=k+1;j<one.length;j++){ var a=run[run.length-1], b=one[j], d=b.x-a.x;
      if(Math.abs(b.y-a.y)>1 || d<3.5 || d>9.5 || (gap!==null && Math.abs(d-gap)>1.5)) break;
      if(gap===null) gap=d; run.push(b); }
    if(run.length>=3) out.push({x:run[0].x, y:run[0].y, s:run.map(function(r){ return r.s; }).join('')});
    else run.forEach(function(r){ out.push(r); });
    k+=run.length;
  }
  return out;
}
/* Lists printed in columns, one entry a column: Form 1040 dependents (four columns) and CA 540 dependents (three).
   top and bottom are the labels that start and end the list; key is the label of the row that names the entry (SSN). */
var COLUMN_LISTS=[
  {page:/^Form 1040(-SR)?$/, top:/^\(1\)$/, above:4, bottom:/^\(7\)$/, below:12, x0:140, pitch:108, n:4, key:/^SSN$/},
  {page:/^CA Form 540$/, top:/^Dependent 1$/, above:-4, bottom:/^to you$/, below:2, x0:128, pitch:151, n:3, key:/^SSN\.$/}
];
function orderColumns(list,gi,si){
  function block(items){ var top=items.filter(function(i){ return list.top.test(i.s); })[0], bot=items.filter(function(i){ return list.bottom.test(i.s); })[0],
      key=items.filter(function(i){ return list.key.test(i.s); })[0];
    if(!top||!bot||!key) return null;
    var y1=top.y+list.above, y0=bot.y-list.below, keys=[];
    var inside=function(i){ return i.y>=y0 && i.y<=y1 && i.x>=list.x0 && i.x<list.x0+list.pitch*list.n; };
    var slot=function(i){ return Math.floor((i.x-list.x0)/list.pitch); };
    items.forEach(function(i){ if(inside(i) && i.y<key.y+2 && i.y>key.y-10){ var k=slot(i); keys[k]=(keys[k]||'')+i.s; } });
    return {inside:inside, slot:slot, keys:keys}; }
  var g=block(gi), s=block(si); if(!g||!s) return;
  var to=[], taken={};
  s.keys.forEach(function(k,j){ if(!k || !/\d{4}/.test(k)) return; var i=g.keys.indexOf(k);
    if(i>=0 && g.keys.lastIndexOf(k)===i && s.keys.indexOf(k)===j && !taken[i]){ to[j]=i; taken[i]=true; } });
  // a column whose SSN is not in the golden stays where it is, unless its place went to another
  for(var j=0;j<list.n;j++){ if(to[j]===undefined && taken[j]) return; }
  si.forEach(function(i){ if(!s.inside(i)) return; var j=s.slot(i); if(to[j]!==undefined) i.x+=(to[j]-j)*list.pitch; });
}
var LIST_NUMBER=/^\d{1,3}\.$/;
/* an entry's first name or words, at its place in the row (never an id number) */
function nameKey(r){
  var first=r.items.filter(function(i){ return !LIST_NUMBER.test(i.s) && !ID_NUMBER.test(i.s) && /[A-Za-z].*[A-Za-z].*[A-Za-z]/.test(i.s); })[0];
  return first ? first.s+'@'+Math.round(first.x) : null;
}
function listKey(r){
  var words=r.items.map(function(i){ return i.s; }), id=words.join(' ').split(/\s+/).filter(function(w){ return ID_NUMBER.test(w); })[0];
  if(id) return id;
  var first=r.items.filter(function(i){ return !LIST_NUMBER.test(i.s) && /[A-Za-z].*[A-Za-z].*[A-Za-z]/.test(i.s); })[0];
  return first ? first.s+'@'+Math.round(first.x) : null;
}
function listRows(gRows,sRows,sRowUsed,si,person,anchors){
  var gPaired=[], sPaired=[];
  function keyed(rows,left,keyOf){ var m={}; rows.forEach(function(r,k){ if(!left(r,k)) return; var key=keyOf(r); if(!key) return; m[key]=m[key]===undefined ? k : -1; }); return m; }
  // first by the entry's id number (EIN or SSN), then, for an entry whose id number is itself wrong (a W-2 entered with
  // another EIN), by its first name or words: the id number is then the difference reported in its row
  [listKey, nameKey].forEach(function(keyOf){
    var gk=keyed(gRows,function(r,k){ return !r.done && !gPaired[k]; },keyOf), sk=keyed(sRows,function(r,k){ return !sRowUsed[k] && !sPaired[k]; },keyOf);
    Object.keys(gk).forEach(function(key){ var a=gk[key], b=sk[key]; if(a<0 || b===undefined || b<0) return;
      if(person && person(key.replace(/@\d+$/,''))) return;
      var gr=gRows[a], sr=sRows[b], dy=gr.y-sr.y; gPaired[a]=sPaired[b]=true; if(Math.abs(dy)<=3) return;
      if(anchors) anchors.push({g:gr.y, s:sr.y});
      // the student's row takes the golden row's place; any entry number in front is the order, not a difference
      sr.items.forEach(function(i){ si[i.j].y+=dy; i.y+=dy; });
      var gn=gr.items[0], sn=sr.items[0];
      if(gn && sn && LIST_NUMBER.test(gn.s) && LIST_NUMBER.test(sn.s) && Math.abs(gn.x-sn.x)<=3) si[sn.j].s=gn.s; }); });
}
/* The row is in a part of the form where a provider's or charity's name and address is copied (SOURCE_AREAS in
   unreported.js), found by the golden page's own labels */
function inSourceArea(form,gi,r){
  var a=SOURCE_AREAS[form||'']; if(!a) return false;
  var from=gi.filter(function(i){ return a.from.test(i.s); })[0], to=gi.filter(function(i){ return a.to.test(i.s); })[0];
  if(!from || !to) return false;
  return r.y<from.y && r.y>to.y && r.g.concat(r.s).every(function(i){ return !a.xMax || i.x<a.xMax; });
}
/* The whole printed field a row's difference is in, on each side: the words of the row that print together (a gap of
   about two letters or less between them), so "EL DORADO ARTS COUNCIL" is one field and the $ in the next box is not.
   null when the difference spans more than one field on either side. */
function fieldOf(r,gi,si){
  var runs=function(items,y){
    var row=items.filter(function(i){ return Math.abs(i.y-y)<=3; }).sort(function(a,b){ return a.x-b.x; }), out=[], cur=null;
    row.forEach(function(i){ if(cur && i.x-(cur.end)<=12){ cur.items.push(i); cur.end=i.x+i.s.length*5.5; } else { cur={items:[i], end:i.x+i.s.length*5.5}; out.push(cur); } });
    return out; };
  var pick=function(list,diff){
    if(!diff.length) return null;
    var hit=list.filter(function(run){ return diff.some(function(d){ return run.items.some(function(i){ return i.x===d.x && i.s===d.s; }); }); });
    return hit.length===1 ? hit[0].items.map(function(i){ return i.s; }).join(' ') : null; };
  var g=pick(runs(gi,r.y),r.g), s=pick(runs(si,r.y),r.s);
  return g!==null && s!==null ? {g:g, s:s} : null;
}
/* The printed pieces of a row's line that hold its difference, on each side, as pairs [golden, counselor]: the words that
   print together with a gap of about four letters or less, so a house number printed apart from its street ("2621" and
   "WASHINGTON ST" on Form 1099-NEC) is one piece, and words that only moved because a word before them grew ("DR
   FAIRBANKS" and "DRIVE FAIRBANKS" on Schedule E) are seen in place. A rule then sees the whole address and not only the
   words that changed (RP's Graham and Kent, December 24). null when the two sides hold different numbers of pieces. */
function wideFields(r,gi,si){
  var runs=function(items,y){
    var row=items.filter(function(i){ return Math.abs(i.y-y)<=3; }).sort(function(a,b){ return a.x-b.x; }), out=[], cur=null;
    row.forEach(function(i){ if(cur && i.x-(cur.end)<=24){ cur.items.push(i); cur.end=i.x+i.s.length*5.5; } else { cur={items:[i], end:i.x+i.s.length*5.5}; out.push(cur); } });
    return out; };
  var pick=function(list,diff){ return list.filter(function(run){ return diff.some(function(d){ return run.items.some(function(i){ return i.x===d.x && i.s===d.s; }); }); })
    .map(function(run){ return run.items.map(function(i){ return i.s; }).join(' '); }); };
  if(!r.g.length || !r.s.length) return null;
  var g=pick(runs(gi,r.y),r.g), s=pick(runs(si,r.y),r.s);
  return g.length && g.length===s.length ? g.map(function(t,k){ return [t,s[k]]; }) : null;
}
/* the rule that covers every item in a row, or null (reported). Items are paired left to right; a row whose two sides
   have different numbers of items is compared as one piece of text. */
function unreportedRule(r,taxYear,ctx){
  var pairs=[];
  if(r.g.length===r.s.length && r.g.length) r.g.forEach(function(a,i){ pairs.push([a.s,r.s[i].s]); });
  else pairs.push([r.g.map(function(i){ return i.s; }).join(' '), r.s.map(function(i){ return i.s; }).join(' ')]);
  var covers=function(rule,p){ return !rule.field && (rule.oneSide || (p[0]!=='' && p[1]!=='')) && rule.test(p[0],p[1],taxYear,ctx); };
  for(var k=0;k<UNREPORTED.length;k++){ var rule=UNREPORTED[k];
    if(rule.field ? !!(ctx && ctx.field) && rule.test(ctx.field.g,ctx.field.s,taxYear,ctx) : pairs.every(function(p){ return covers(rule,p); })) return rule.id; }
  // a row can mix kinds (a date and a PTIN in the preparer box): unreported when each pair has a rule
  if(pairs.length>1 && pairs.every(function(p){ return UNREPORTED.some(function(rule){ return covers(rule,p); }); })) return 'mixed';
  /* else the whole printed pieces the difference is in (wideFields): each piece the same, or covered by one rule */
  var wide=ctx && ctx.wide ? ctx.wide.filter(function(p){ return p[0].replace(/\s+/g,' ')!==p[1].replace(/\s+/g,' '); }) : [];
  var ids=wide.map(function(p){ var hit=UNREPORTED.filter(function(rule){ return covers(rule,p); })[0]; return hit ? hit.id : null; });
  if(ids.length && ids.every(Boolean)) return ids.every(function(id){ return id===ids[0]; }) ? ids[0] : 'mixed';
  return null;
}

/* The tax year the golden return is for ("TAX YEAR: 2025" on its first page), else the year before the latest date */
function taxYearOf(pages){
  var t=pages.length ? pages[0].items.map(function(i){ return i.s; }).join(' ') : '';
  var m=t.match(/TAX YEAR:\s*(\d{4})/); return m ? +m[1] : null;
}
/* Whether a PDF's text items (pages of [x, y, text], as tools/golden_data.js writes them) are a golden return printed
   again on another day: the same pages and the same items in the same places, and every text that differs differs only
   in dates after the tax year (the unreported date rule: when the return was printed, prepared or signed). The instructors'
   shared "JA Graham.pdf" is the golden file printed on December 4 instead of October 3 (Carter, December 17). Any other
   difference, even one character, and the PDF is not that golden return. */
function sameReturnReprinted(goldPages,pages){
  if(!goldPages || !pages || goldPages.length!==pages.length || !goldPages.length) return false;
  var year=taxYearOf([{items:goldPages[0].map(function(a){ return {s:a[2]}; })}]), dateRule=UNREPORTED.filter(function(r){ return r.id==='date'; })[0];
  if(!year || !dateRule) return false;
  for(var p=0;p<goldPages.length;p++){
    var g=goldPages[p], s=pages[p]; if(g.length!==s.length) return false;
    for(var i=0;i<g.length;i++){
      if(g[i][0]!==s[i][0] || g[i][1]!==s[i][1]) return false;
      if(g[i][2]!==s[i][2] && !dateRule.test(g[i][2],s[i][2],year)) return false;
    }
  }
  return true;
}
/* When the student's PDF was printed ("PROCESS DATE" on its first page) */
function printDateOf(pages){
  var t=pages.length ? pages[0].items.map(function(i){ return i.s; }).join(' ') : '';
  var m=t.match(/PROCESS DATE:\s*(\d{1,2}\/\d{1,2}\/\d{4})/); return m ? m[1] : null;
}

/* Whether a printed text names the taxpayer, spouse or a dependent (the first 6 characters rule never covers them): it
   has the taxpayer's last name as a word, or it is printed on the golden Form 1040 (names, dependents, the home address). */
function personTest(golden){
  var f1040=golden.filter(function(p){ return FORM_1040.test(shownName(p)); }).map(function(p){ return p.items.map(function(i){ return i.s; }).join(' '); }).join(' ').toUpperCase().replace(/\s+/g,' ');
  var last=(taxpayerLastName(golden)||'').toUpperCase().trim();
  return function(t){ var T=String(t).toUpperCase().replace(/\s+/g,' ').trim();
    return (T.length>=3 && f1040.indexOf(T)>=0) || (!!last && (' '+T.replace(/[^A-Z0-9]+/g,' ')+' ').indexOf(' '+last+' ')>=0); };
}
/* The forms on each page, one unit each. TaxSlayer prints two 1099-Rs on a page, in the order they were entered, so a
   page that holds the same form twice (the same labels again lower down) is two units, the lower one moved up to the
   upper one's place. Each unit: {pageNo, back (what to add to a y to put it back on its page), items as compared}. */
function formUnits(pages){
  var out=[];
  pages.forEach(function(pg,i){
    var its=pageItems(pg), title=pageTitle(pg), naming=pageNaming(pg);
    // only the forms TaxSlayer packs two to a page (W-2s, 1099s): a form whose parts repeat their labels (Schedule D
    // Parts I and II) is one form
    var split=SOURCE_FORMS.test(naming.name) && twoForms(its), shared=function(a){ return split && (a.y>split.top+20 || a.y<split.bottom-20); };
    var unit=function(list,dy){ return {page:pg.page, pageNo:i+1, back:-dy, form:pg.form, title:pg.title, pairTitle:title, naming:naming,
      items:list, cmpItems:list.map(function(a){ return {x:a.x, y:shared(a) ? a.y : a.y+dy, s:a.s}; })}; };
    if(!split){ out.push(unit(its,0)); return; }
    // what prints outside both forms (the page's own header and footer) belongs to both
    out.push(unit(its.filter(function(a){ return a.y>=split.at || shared(a); }),0));
    out.push(unit(its.filter(function(a){ return a.y<split.at || shared(a); }),split.dy)); });
  return out;
}
/* TaxSlayer reports that run on from page to page (the Return summary and its continuation pages): one entry more or
   less (no direct deposit lines, a form left out) moves every later line, across the page breaks, so comparing them
   page by page paired the wrong lines (an instructor, December 13: KM's Graham). Each side's report is joined into one
   long page, with the header repeated at the top of each later continuation page (CLIENT, SPOUSE, PREPARER, DATE, down
   to the rule under it) left out when it is exactly the first continuation page's header; rows are mapped back to the page they print on. A different number of report pages is then not
   a difference of its own: what moved shows as the rows that differ. */
/* The same goes for TaxSlayer's other reports that run on from page to page, known by the footer they print on every page
   ("Consent to Disclose Tax Return Information to VITA/TCE Tax Prep Sites - 1 of 2"): the consent text and its signature
   block (a spouse PIN more or less) move across the page break (December 16). */
var FLOWING=/^Return summary/, FLOW_GAP=1000, REPORT_FOOTER=/^(.*\S)\s+-\s+\d+\s+of\s+\d+$/;
/* the report a page belongs to ('Return summary', or the title in its "n of m" footer), or null for a form */
function flowKey(u){
  if(FLOWING.test(u.naming.name)) return 'Return summary';
  var f=pageItems(u).filter(function(i){ return i.y<20 && REPORT_FOOTER.test(i.s); })[0];
  return f ? f.s.match(REPORT_FOOTER)[1] : null;
}
function isFlowing(pg){ return !!flowKey({naming:pageNaming(pg), cmpItems:pg.cmpItems, items:pg.items}); }
function flowUnits(units){
  var out=[], cur=null;
  units.forEach(function(u){
    var key=u.back ? null : flowKey(u);
    if(!key){ cur=null; out.push(u); return; }
    if(!cur || cur.key!==key){ var nm=key==='Return summary' ? key : u.naming.name;
      cur={key:key, page:u.page, pageNo:u.pageNo, back:0, form:u.form, title:u.title, pairTitle:nm, naming:{name:nm, sure:true},
      items:[], cmpItems:[], parts:[]}; out.push(cur); }
    var k=cur.parts.length, its=u.cmpItems, cut=Infinity, headAt;
    if(k && key==='Return summary'){ var date=its.filter(function(i){ return i.y>600 && /^(DATE|PREPARER) :/.test(i.s); }).map(function(i){ return i.y; });
      if(date.length){ var low=Math.min.apply(null,date), rule=its.filter(function(i){ return /^_{10,}$/.test(i.s) && i.y<low; }).sort(function(a,b){ return b.y-a.y; })[0];
        cut=rule ? rule.y : low; }
      // only a header printed exactly as on the first continuation page is left out: that one stays, so a header that
      // differs is still compared and never hidden
      var head=its.filter(function(i){ return i.y>=cut; }).map(function(i){ return Math.round(i.x)+','+Math.round(i.y)+','+i.s; }).sort().join('|');
      // a header that stays is marked, so the section by section comparison keeps it apart from the section it interrupts
      headAt=cut;
      if(k===1){ cur.head=head; cut=Infinity; } else if(head!==cur.head) cut=Infinity; }
    cur.parts.push({pageNo:u.pageNo, name:u.naming.name, title:u.title});
    its.forEach(function(i){ if(i.y>=cut) return; var c={x:i.x, y:i.y-k*FLOW_GAP, s:i.s}; if(k && headAt!==undefined && i.y>=headAt) c.head=k; cur.cmpItems.push(c); cur.items.push(c); }); });
  return out;
}
/* The Return summary compared section by section (Carter, December 16, after GS's Baylor: mail instead of direct debit left
   out a block, and every later line was out of step). TaxSlayer builds the summary from what was entered: sections come and
   go (direct debit or deposit information, estimated payment vouchers, a W-2G list) and lists change length. So the joined
   summary is cut into its sections, each starting at a title between stars ("* W-2 INCOME FORMS SUMMARY *") or a title
   row of capitals over a rule ("DIRECT DEBIT INFORMATION ____", "LISTING OF FORMS FOR THIS RETURN ____"). Sections pair by
   title (the second of a title with the second), and each pair is compared as its own page, lined up at its title, so
   nothing above it can move its lines. A section only one return has is one row for the whole section. Any title Audit
   Pup has not seen before works the same way: no list of titles is kept. */
function sectionTitle(r){
  var words=r.items.filter(function(i){ return !/^_{3,}$/.test(i.s); });
  if(!words.length) return null;
  if(/^\*/.test(words[0].s) && /\*$/.test(words[words.length-1].s))
    return {star:true, text:words.map(function(i){ return i.s; }).join(' ').replace(/^\*\s*|\s*\*$/g,'').replace(/\s+/g,' ').trim()};
  if(words.length===1 && words.length<r.items.length && /^[A-Z][A-Z &/-]{7,}$/.test(words[0].s.trim())) return {star:false, text:words[0].s.trim().replace(/\s+/g,' ')};
  return null;
}
function summarySections(items){
  var out=[], cur={key:'', title:'', rows:[]}, seen={}, before=null;
  out.push(cur);
  rowsOf(items,3).forEach(function(r){ var t=sectionTitle(r), h=r.items[0].head;
    // the header at the top of a continuation page (CLIENT, PREPARER, DATE) is a block of its own, and the section it
    // interrupts goes on after it
    if(h){ if(!before){ before=cur; cur={key:'page header#'+h, title:'Page header', rows:[], header:true}; out.push(cur); } cur.rows.push(r); return; }
    if(before){ cur=before; before=null; }
    // a title of capitals (DIRECT DEPOSIT INFORMATION) is known by itself, not by the starred section above it, so a
    // section left out above it does not change it
    if(t){ var key=t.text;
      cur={name:key, title:t.text, rows:[r], titled:true}; out.push(cur); }
    else cur.rows.push(r); });
  out.forEach(function(b){ b.top=b.rows.length ? b.rows[0].y : 0; b.bottom=b.rows.length ? b.rows[b.rows.length-1].y : 0;
    b.items=[]; b.rows.forEach(function(r){ b.items=b.items.concat(r.items); });
    // what the section says besides its title: a title with nothing under it (a title printed again over a continued
    // section) is no difference by itself
    b.content=b.rows.slice(b.titled ? 1 : 0).filter(function(r){ return r.items.some(function(i){ return !/^_{3,}$/.test(i.s); }); });
    // the second section of a title pairs with the second; a title with nothing under it pairs only with such a title, in
    // order, so a section left out never moves the ones after it
    if(b.titled){ var k=b.content.length ? b.name : '(title only)'; seen[k]=(seen[k]||0)+1; b.key=k+'#'+seen[k]; } });
  return out;
}
function compareSummary(g,s,taxYear,info){
  var G=summarySections(pageItems(g)), S=summarySections(pageItems(s)), out=[], sUsed={};
  var sByKey={}; S.forEach(function(b,k){ sByKey[b.key]=k; });
  var text=function(b){ return b.content.map(function(r){ return r.items.filter(function(i){ return !/^_{3,}$/.test(i.s); }).map(function(i){ return i.s; }).join(' '); }).join(' / '); };
  var shift=function(b){ return {items:b.items.map(function(i){ return {x:i.x, y:i.y-b.top, s:i.s}; })}; };
  var pairs=[];
  var gUsed={};
  G.forEach(function(gb,gk){ var k=sByKey[gb.key]; if(k!==undefined){ sUsed[k]=gUsed[gk]=true; pairs.push({g:gk, s:k}); } });
  // a section whose title reads differently (a title changed, or a font read another way) pairs with the section left over
  // that prints most of the same lines, so its lines are compared and the title is a row of its own
  var lines=function(b){ return b.content.map(function(r){ return r.items.map(function(i){ return i.s; }).join(' '); }); };
  var cand=[];
  G.forEach(function(gb,gk){ if(gUsed[gk] || gb.header) return; var gl=lines(gb);
    S.forEach(function(sb,sk){ if(sUsed[sk] || sb.header) return; var sl=lines(sb), n=gl.filter(function(l){ return sl.indexOf(l)>=0; }).length;
      var sc=n/Math.max(gl.length,sl.length,1); if(sc>=0.5) cand.push({g:gk, s:sk, sc:sc}); }); });
  cand.sort(function(a,b){ return b.sc-a.sc; }).forEach(function(c){ if(gUsed[c.g] || sUsed[c.s]) return; gUsed[c.g]=sUsed[c.s]=true; pairs.push({g:c.g, s:c.s}); });
  sByKey={}; pairs.forEach(function(p){ sByKey[G[p.g].key+'\u0000'+p.g]=p.s; });
  // where a section only one return has would print on the other: under the last paired section above it
  var place=function(list,k,side){ for(var j=k-1;j>=0;j--){ var p=pairs.filter(function(x){ return x[side]===j; })[0];
      if(p){ var o=side==='g' ? S[p.s] : G[p.g]; return o.bottom-12; } }
    return 600; };
  pairs.forEach(function(p){ var gb=G[p.g], sb=S[p.s];
    comparePage(shift(gb),shift(sb),taxYear,info).forEach(function(d){ d.y+=sb.top; d.gy+=gb.top; out.push(d); }); });
  var whole=function(b,golden,y,gy){ var x=Math.min.apply(null,b.items.map(function(i){ return i.x; })), t=text(b);
    return {y:y, gy:gy, x:x, xr:x+Math.min(80,t.length)*6, gxr:x+Math.min(80,t.length)*6, label:b.title+' (whole section)',
      golden:golden ? t : '', student:golden ? '' : t, unreported:null, section:true}; };
  // a page header only one side has is a summary one page longer or shorter: not a difference of its own
  G.forEach(function(gb,gk){ if(!gUsed[gk] && gb.content.length && !gb.header) out.push(whole(gb,true,place(G,gk,'g'),gb.content[0].y)); });
  S.forEach(function(sb,sk){ if(!sUsed[sk] && sb.content.length && !sb.header) out.push(whole(sb,false,sb.content[0].y,place(S,sk,'s'))); });
  return out.sort(function(a,b){ return b.gy-a.gy; });
}
/* the part of a joined report a row prints on, from its place on the joined page */
function flowPart(unit,y){ var k=Math.max(0,Math.min(unit.parts.length-1,Math.round((400-y)/FLOW_GAP))); return {k:k, part:unit.parts[k], y:y+k*FLOW_GAP}; }
function twoForms(its){
  var byText={}, count={};
  its.forEach(function(a){ (byText[a.s]=byText[a.s]||[]).push(a); });
  Object.keys(byText).forEach(function(t){ var l=byText[t]; if(l.length!==2 || Math.abs(l[0].x-l[1].x)>1) return;
    var dy=Math.round(Math.abs(l[0].y-l[1].y)); if(dy>150) (count[dy]=count[dy]||[]).push(l); });
  var dy=Object.keys(count).sort(function(a,b){ return count[b].length-count[a].length; })[0];
  if(!dy || count[dy].length<15) return null;
  var tops=count[dy].map(function(l){ return Math.max(l[0].y,l[1].y); }), bots=count[dy].map(function(l){ return Math.min(l[0].y,l[1].y); });
  var lowTop=Math.min.apply(null,tops), highBot=Math.max.apply(null,bots);
  return lowTop>highBot ? {dy:+dy, at:(lowTop+highBot)/2, top:Math.max.apply(null,tops), bottom:Math.min.apply(null,bots)} : null;
}
/* The whole comparison of one student PDF with its golden file:
   {missingPages:[{page,name}], extraPages:[{page,name}], rows:[{page, name, label, golden, student, x, y, goldenPage, gy, gxr}], unreported:[...same, rule],
    (page, x, xr, y: where the row prints on the counselor's page; goldenPage, gy, gxr: where it prints on the golden page, for
    Show both pages)
    unidentified:[page numbers of extra pages Audit Pup cannot name for sure: the instructor checks them by hand]}.
   caseId (quinn, kent, ...) turns on the unreported rules made for one case only. */
function compareReturn(goldenPages,studentPages,caseId){
  var golden=flowUnits(formUnits(goldenPages)), student=flowUnits(formUnits(studentPages));
  var taxYear=taxYearOf(goldenPages)||taxYearOf(studentPages)||0, p=pairPages(golden,student), out={missingPages:[], extraPages:[], rows:[], unreported:[], unidentified:[], printed:printDateOf(studentPages)};
  // pages of the same name (four estimate vouchers) are one row that names each page
  function addPage(list,i,pages){ var name=shownName(pages[i]), n=pages[i].pageNo, same=list.filter(function(x){ return x.name===name; })[0];
    if(same){ if(same.page!==n && same.also.indexOf(n)<0) same.also.push(n); } else list.push({page:n, name:name, also:[]}); }
  p.missing.forEach(function(i){ addPage(out.missingPages,i,golden); });
  p.extra.forEach(function(i){ addPage(out.extraPages,i,student); if(!pageNaming(student[i]).sure && out.unidentified.indexOf(student[i].pageNo)<0) out.unidentified.push(student[i].pageNo); });
  var seen={}, person=personTest(goldenPages);
  p.pairs.forEach(function(pr){ var name=shownName(golden[pr.g]), info={form:name, person:person};
    var diffs=golden[pr.g].key==='Return summary' && student[pr.s].key==='Return summary' ? compareSummary(golden[pr.g],student[pr.s],taxYear,info) : comparePage(golden[pr.g],student[pr.s],taxYear,info);
    // a Supporting Notes page holds each counselor's own wording: it is one row, the two sets of notes side by side
    if(isNotesPage(name)){ var rep=diffs.filter(function(d){ return !d.unreported; });
      if(rep.length) diffs=[{y:rep[0].y, gy:rep[0].gy, x:rep[0].x, label:'', unreported:null,
        golden:rep.map(function(d){ return d.golden; }).filter(Boolean).join(' / '), student:rep.map(function(d){ return d.student; }).filter(Boolean).join(' / ')}]
        .concat(diffs.filter(function(d){ return d.unreported; })); }
    // rules that read two rows together (benefits entered on one line or on two, with the same totals)
    UNREPORTED_PAIRS.forEach(function(rule){ if(!rule.page.test(name) || (rule.cases && rule.cases.indexOf(caseId)<0)) return;
      diffs.forEach(function(a){ if(a.unreported || (rule.oneSided ? !a.golden===!a.student : !a.golden || !a.student)) return;
        for(var k=0;k<diffs.length;k++){ var b=diffs[k];
          if(b===a || b.unreported || !b.golden===!b.student) continue;
          if(rule.test(a,b)){ a.unreported=b.unreported=rule.id; return; } } }); });
    diffs.forEach(function(d){
      var row={page:student[pr.s].pageNo, goldenPage:golden[pr.g].pageNo, name:name, label:d.label, golden:d.golden, student:d.student, x:d.x, xr:d.xr, y:d.y+student[pr.s].back, gxr:d.gxr, gy:d.gy+golden[pr.g].back, also:[]};
      // a joined report: the row's own page, and that page's name (Return summary, page 2), as it was before the join
      if(student[pr.s].parts){ var at=flowPart(student[pr.s],d.y); row.page=at.part.pageNo; row.y=at.y; row.name=at.part.name; }
      if(golden[pr.g].parts){ var gat=flowPart(golden[pr.g],d.gy); row.goldenPage=gat.part.pageNo; row.gy=gat.y; }
      if(placementMayVary(name,d.label)) row.mayVary=true;
      if(d.unreported){ row.rule=d.unreported; out.unreported.push(row); return; }
      // the same difference printed again on another page (an address on every form, an amount carried forward) is
      // one row that names every page it is on
      var key=rowKey(d);
      if(seen[key]){ if(seen[key].page!==row.page && seen[key].also.indexOf(row.page)<0) seen[key].also.push(row.page); seen[key].count++; return; }
      row.count=1; seen[key]=row; out.rows.push(row); }); });
  return out;
}
/* a Supporting Notes page (the notepad of one TaxSlayer screen) */
function isNotesPage(name){ return /^Supporting Notes for /.test(name); }
/* What makes two rows the same difference: the words that differ, when they are words (FREMONT for FREEMONT, wherever the
   address prints and whatever is printed beside it; Carter, December 8), else the whole text, so two amounts that are
   wrong on two lines stay two rows */
/* What makes two report rows one difference: the words that differ (diffKey); check marks are never the same difference by
   their value alone ("X" is every box), only with the same label (December 10) */
function rowKey(d){ return diffKey(d.golden,d.student)+(isMarkOnly(d.golden) || isMarkOnly(d.student) ? '\u0000'+d.label : ''); }
function diffKey(g,s){
  var gw=String(g).split(/\s+/).filter(Boolean), sw=String(s).split(/\s+/).filter(Boolean), gl=gw.slice(), sl=sw.slice();
  gw.forEach(function(w){ var k=sl.indexOf(w); if(k>=0){ sl.splice(k,1); gl.splice(gl.indexOf(w),1); } });
  if(!gl.length || !sl.length || !gl.concat(sl).every(function(w){ return /[A-Za-z]{2}/.test(w); })) return g+'\u0000'+s;
  return 'words\u0000'+gl.join(' ')+'\u0000'+sl.join(' ');
}
/* A case's other golden return (a case file's goldenVariants entry): the golden pages, with some pages taken from the
   other golden file instead (replace: {golden page number: other file's page number}) and some of its pages added
   (add: [page numbers]). Only the pages that differ are taken, so the rest of the comparison is the same. */
function goldenVariant(golden,other,spec){
  var out=golden.map(function(p){ var k=spec.replace && spec.replace[p.page]; return k ? other[k-1] : p; });
  (spec.add||[]).forEach(function(k){ out.push(other[k-1]); });
  return out.map(function(p,i){ return {page:i+1, form:p.form, items:p.items, title:p.title}; });
}
/* The golden return a counselor's return matches best, when a case has more than one (Graham with or without the Step
   R2 itemized list; Carter, December 8): the one with the fewest missing and extra pages, then the fewest reported rows. A tie
   keeps the first (the golden file). sets: [{id, name, pages}]. Returns {set, result}. */
function bestGolden(sets,student,caseId){
  var best=null;
  // pages first: a page the golden return has and the counselor's does not (or the other way) is the path the return took
  // (itemized or not); rows only decide between returns with as many page changes
  sets.forEach(function(set){ var r=compareReturn(set.pages,student,caseId), n=(r.missingPages.length+r.extraPages.length)*1000+r.rows.length;
    if(!best || n<best.n) best={set:set, result:r, n:n}; });
  return best ? {set:best.set, result:best.result} : null;
}
/* The student's initials from the file names ("JD Quinn.pdf": initials, a space, the case name). Every file must give
   the same initials, else 'Unknown'. */
function studentInitials(names,caseNames){
  var seen={};
  names.forEach(function(n){ seen[fileInitials(n,caseNames)||'?']=true; });
  var k=Object.keys(seen); return k.length===1 && k[0]!=='?' ? k[0] : 'Unknown';
}
/* One file's initials ("JD Quinn.pdf" gives JD), or null when the name does not follow the pattern */
function fileInitials(name,caseNames){
  var m=String(name||'').match(new RegExp('^\\s*([A-Za-z]{1,4})[\\s_-]+('+caseNames.join('|')+')\\b','i'));
  return m ? m[1].toUpperCase() : null;
}
