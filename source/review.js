/* ---------- Instructor review aids (architecture document, Appendix B; the lead instructor approved both, December 14) ----------
   No comment needed: a checkbox under each report row, so the instructor can mark a difference as looked at and fine. A row
   with that box checked, or with a comment picked or written for it, is handled: dimmed, counted in the case heading, and hidden
   by Hide handled rows. The whole review (No comment needed checkboxes, comments, TS Notes checklist) is kept in this browser by counselor and
   case, so it is all there when the instructor comes back to the same counselor's returns later (the lead instructor and
   Carter, December 14). The No comment needed checkboxes never go into the report text or the feedback letter.
   Show both pages: the real golden page and the counselor's page side by side, the row boxed on both, in a window over
   the report. The golden PDFs are picked once and kept in the browser's IndexedDB (Chrome, Edge and Safari all have it),
   checked against the golden data Audit Pup compares with (golden.json), and never sent anywhere.
   build_html.js puts this file into the page script after instructor.js, so it uses that file's names (instrReport,
   reportOrder, caseShort, caseOf, ...) and the page's (esc, ensurePdfjs, pickPdfs). */

/* ----- No comment needed ----- */
var REVIEW_KEY='auditpup.review.v1', REVIEW_DAYS=200;   /* a review not opened for longer than a tax season is dropped */
/* what names a report row from one visit to the next: its kind and what it shows, never its place in the list */
function handledKey(kind,x){ return kind==='r' ? JSON.stringify(['r',x.name,x.label||'',x.golden||'',x.student||'']) : JSON.stringify([kind,x.name]); }
/* the counselor and case a review belongs to: the initials in the file name, or the whole file name when it has none */
function handledWho(f){ return (fileInitials(f.name,caseNames()) || 'file '+f.name)+'|'+f.caseId; }
/* Everything the instructor marked for one counselor's case is kept in this browser (Carter, December 14: all of it, as
   counselor mode keeps all of a counselor's progress): the No comment needed checkboxes (the record's ticks field), the comments checked (with their words
   as edited and their step), the comments written, and the TS Notes checklist. One record per counselor and case:
   {at, ticks:[row key], picks:[{in, text, step, words}], written:[{in, step, words}], ts:{step: found|improve|missing}},
   where "in" is the row's key, or "case" for the case's own comments. A few kilobytes per counselor. */
function reviewAll(){ try{ var o=JSON.parse(localStorage.getItem(REVIEW_KEY)||'{}'); return o && typeof o==='object' ? o : {}; }catch(e){ return {}; } }
function reviewSave(all){
  var old=Date.now()-REVIEW_DAYS*864e5;
  Object.keys(all).forEach(function(w){ if(!(all[w] && all[w].at>old)) delete all[w]; });
  /* when the browser's storage is full, the reviews opened longest ago make room, never the one being saved */
  for(;;){
    try{ localStorage.setItem(REVIEW_KEY,JSON.stringify(all)); return; }catch(e){}
    var ws=Object.keys(all).sort(function(a,b){ return all[a].at-all[b].at; }); if(ws.length<2) return;
    delete all[ws[0]];
  }
}
function secFile(sec){ return reportOrder()[+sec.dataset.f]; }
function inOf(el){ var g=el.closest('tbody.igroup'); return g ? g.dataset.key : 'case'; }
/* the section's marks as a record (null when nothing is marked) */
function reviewOf(sec){
  var r={at:Date.now(), ticks:[], picks:[], written:[], ts:{}};
  Array.prototype.forEach.call(sec.querySelectorAll('tbody.igroup'),function(g){ if(g.querySelector('.inocombox:checked')) r.ticks.push(g.dataset.key); });
  Array.prototype.forEach.call(sec.querySelectorAll('input.ipickbox:checked'),function(b){ var pk=b.closest('.ipick');
    r.picks.push({in:inOf(pk), text:pk.querySelector('.itext').textContent, step:b.dataset.step, words:pk.querySelector('textarea').value}); });
  Array.prototype.forEach.call(sec.querySelectorAll('.icustom'),function(d){ var t=d.querySelector('textarea').value;
    if(t.trim()) r.written.push({in:inOf(d), step:d.querySelector('select').value, words:t}); });
  Array.prototype.forEach.call(sec.querySelectorAll('.itsrow'),function(row){ var c=row.querySelector('input:checked'); if(c) r.ts[row.dataset.step]=c.value; });
  return r.ticks.length||r.picks.length||r.written.length||Object.keys(r.ts).length ? r : null;
}
function reviewStore(sec){
  var f=secFile(sec); if(!f || !f.caseId) return;
  var all=reviewAll(), w=handledWho(f), r=reviewOf(sec);
  if(r) all[w]=r; else delete all[w];
  reviewSave(all);
}
/* a written comment box, put back where Write a comment puts it */
function addWritten(sec,where,w){
  var b=where==='case' ? sec.querySelector(':scope > .iacts > .iwrite') : (sec.querySelector('tbody.igroup[data-key="'+CSS.escape(where)+'"] .isug .iwrite'));
  if(!b) return false;
  var box=writeBox(b.dataset.case); b.parentNode.parentNode.insertBefore(box,b.parentNode.nextSibling);
  var sel=box.querySelector('select'); if(Array.prototype.some.call(sel.options,function(o){ return o.value===w.step; })) sel.value=w.step;
  box.querySelector('textarea').value=w.words;
  var sug=box.closest('.isug'); if(sug) Array.prototype.forEach.call(sug.querySelectorAll('.iaddlib'),addLibLink);
  return true;
}
/* put a kept review back on the report drawn for that counselor's case */
function reviewRestore(sec,r){
  (r.ticks||[]).forEach(function(k){ var g=sec.querySelector('tbody.igroup[data-key="'+CSS.escape(k)+'"]'); if(g) g.querySelector('.inocombox').checked=true; });
  (r.picks||[]).forEach(function(p){
    var box=p.in==='case' ? sec.querySelector('.iother') : sec.querySelector('tbody.igroup[data-key="'+CSS.escape(p.in)+'"]'); if(!box) return;
    var pk=Array.prototype.filter.call(box.querySelectorAll('.ipick'),function(x){ return x.querySelector('.itext').textContent===p.text && !x.querySelector('.ipickbox').checked; })[0];
    /* a comment the library no longer has stays as a written comment, so nothing the instructor wrote is lost */
    if(!pk){ addWritten(sec,p.in,{step:p.step, words:p.words}); return; }
    var b=pk.querySelector('.ipickbox'), sel=pk.querySelector('.istepsel');
    b.checked=true; pk.classList.add('on'); pk.querySelector('textarea').classList.remove('hidden'); pk.querySelector('textarea').value=p.words;
    if(sel && Array.prototype.some.call(sel.options,function(o){ return o.value===p.step; })){ sel.value=p.step; b.dataset.step=p.step; }
    var more=pk.closest('details'); if(more) more.open=true; });
  (r.written||[]).forEach(function(w){ addWritten(sec,w.in,w); });
  Object.keys(r.ts||{}).forEach(function(st){ var row=sec.querySelector('.itsrow[data-step="'+CSS.escape(st)+'"]'), c=row && row.querySelector('input[value="'+CSS.escape(r.ts[st])+'"]'); if(c) c.checked=true; });
}
function handledCountHtml(fi){ return '<span class="icount" data-f="'+fi+'" role="status"></span>'; }
function hideHandledHtml(fi){ return '<div class="ihiderow"><label class="ihide"><input type="checkbox" class="ihidebox" data-f="'+fi+'"> Hide reviewed rows</label></div>'; }
var CLEAR_BTN='<button type="button" class="ilink iclearbtn">Clear this review</button>';
function clearHtml(){ return '<div class="iclear hidden">'+CLEAR_BTN+'</div>'; }
/* Clear this review (Carter, December 14): everything marked for this counselor's case, after a yes or no question */
function clearAsk(sec){
  var span=sec.querySelector('.iclear'), name=caseShort(secFile(sec).caseId);
  span.innerHTML='<span class="iclearask" role="alert">Clear everything you marked for '+esc(name)+': No comment needed, the comments checked or written, and the TS Notes checklist?</span> '+
    '<button type="button" class="ilink iclearyes">Clear it</button> <button type="button" class="ilink iclearno">Keep it</button>';
  span.querySelector('.iclearno').focus();
}
function clearReset(sec){ sec.querySelector('.iclear').innerHTML=CLEAR_BTN; }
function clearReview(sec){
  var all=reviewAll(); delete all[handledWho(secFile(sec))]; reviewSave(all);
  Array.prototype.forEach.call(sec.querySelectorAll('.inocombox, input.ipickbox, .itsrow input'),function(b){ b.checked=false; });
  Array.prototype.forEach.call(sec.querySelectorAll('.ipick'),function(pk){ pk.classList.remove('on'); var t=pk.querySelector('textarea'); t.classList.add('hidden'); t.value=pk.querySelector('.itext').textContent; });
  Array.prototype.forEach.call(sec.querySelectorAll('.icustom'),function(d){ var sug=d.closest('.isug'); d.remove(); if(sug) Array.prototype.forEach.call(sug.querySelectorAll('.iaddlib'),addLibLink); });
  clearReset(sec); updateHandled(sec);
  var h=sec.querySelector('.ihidebox')||sec.querySelector('h3'); if(h && h.focus) h.focus();
}
instrReport.addEventListener('click',function(e){
  var t=e.target, sec=t.closest ? t.closest('.icase') : null; if(!sec || !t.classList) return;
  if(t.classList.contains('iclearbtn')) clearAsk(sec);
  else if(t.classList.contains('iclearyes')) clearReview(sec);
  else if(t.classList.contains('iclearno')){ clearReset(sec); sec.querySelector('.iclearbtn').focus(); }
});
function reviewActionsHtml(){
  return '<tr class="iactrow"><td colspan="4"><label class="inocom"><input type="checkbox" class="inocombox"> No comment needed</label>'+
    ' <button type="button" class="choose ishow hidden">Show both pages</button></td></tr>';
}
/* a row is handled when No comment needed is checked, or a comment is picked or written for it */
function groupHandled(g){
  if(g.querySelector('.inocombox:checked') || g.querySelector('.ipickbox:checked')) return true;
  return Array.prototype.some.call(g.querySelectorAll('.ictext'),function(t){ return t.value.trim(); });
}
/* a case's count: every row reviewed and every TS Note marked (Found, Needs improvement or Missing) is one item, so a case
   is done (green) only when its TS Notes are too (Carter, December 14: count each TS Note as an item) */
function caseCounts(sec){
  var gs=sec.querySelectorAll('tbody.igroup'), ts=sec.querySelectorAll('.itsrow');
  var c={n:sec.querySelectorAll('tbody.igroup.handled').length, rows:gs.length, tn:0, ts:ts.length};
  Array.prototype.forEach.call(ts,function(r){ if(r.querySelector('input:checked')) c.tn++; });
  c.done=c.n===c.rows && c.tn===c.ts;
  return c;
}
function countWords(c){ return (c.n+c.tn)+' of '+(c.rows+c.ts)+' reviewed'; }
function updateHandled(sec){
  Array.prototype.forEach.call(sec.querySelectorAll('tbody.igroup'),function(g){ g.classList.toggle('handled',groupHandled(g)); });
  var c=sec.querySelector('.icount'), k=caseCounts(sec);
  if(c){ c.textContent=countWords(k); c.classList.toggle('all',k.done); }
  /* Clear this review shows while the case has anything marked */
  var cl=sec.querySelector('.iclear'); if(cl && !cl.querySelector('.iclearask')) cl.classList.toggle('hidden',!reviewOf(sec));
  updateReviewSummary();
}
/* the live summary at the top (Carter, December 14): each case's count, a button that goes to the case, and the total */
function updateReviewSummary(){
  var box=document.getElementById('ichips'); if(!box) return;
  var h='', t={n:0, rows:0, tn:0, ts:0};
  Array.prototype.forEach.call(instrReport.querySelectorAll('.icase'),function(sec){
    var f=secFile(sec); if(!f || !f.caseId) return;
    var k=caseCounts(sec); t.n+=k.n; t.rows+=k.rows; t.tn+=k.tn; t.ts+=k.ts;
    h+='<button type="button" class="ichip'+(k.done?' all':'')+'" data-f="'+sec.dataset.f+'">'+(k.done?'&#10003; ':'')+esc(caseShort(f.caseId))+': '+
      (k.rows||k.ts ? esc(countWords(k)) : 'nothing to review')+'</button> ';
  });
  box.innerHTML=h+'<span class="itotal">In all: '+esc(countWords(t))+'.</span>';
}
instrReport.addEventListener('click',function(e){
  var b=e.target.closest ? e.target.closest('.ichip') : null; if(!b) return;
  var sec=instrReport.querySelector('.icase[data-f="'+b.dataset.f+'"]'), hd=sec && sec.querySelector('h3'); if(!hd) return;
  sec.scrollIntoView({block:'start'}); hd.focus({preventScroll:true});
});
/* after the report is drawn: put back each case's kept review, then count */
function applyHandled(){
  var all=reviewAll();
  Array.prototype.forEach.call(instrReport.querySelectorAll('.icase'),function(sec){
    var f=secFile(sec); if(!f || !f.caseId) return;
    if(all[handledWho(f)]) reviewRestore(sec,all[handledWho(f)]);
    updateHandled(sec);
  });
  showBothButtons();
}
function onReviewChange(e){
  var t=e.target, sec=t.closest ? t.closest('.icase') : null; if(!sec || !t.classList) return;
  if(t.classList.contains('ihidebox')){ sec.classList.toggle('hidehandled',t.checked); return; }
  reviewStore(sec); updateHandled(sec);
}
instrReport.addEventListener('change',onReviewChange);
instrReport.addEventListener('input',onReviewChange);

/* ----- the golden PDFs kept in this browser (IndexedDB): 'pdfs' holds each file's bytes, 'meta' its name and the golden
   data it matched, keyed like GOLDEN_DATA ('graham', 'graham:itemized') ----- */
var GOLD_DB='auditpup-golden', goldMeta=null, goldNote=null, goldBusy=false;
function goldOpen(){
  return new Promise(function(res,rej){
    if(!window.indexedDB){ rej(new Error('none')); return; }
    var r; try{ r=indexedDB.open(GOLD_DB,1); }catch(e){ rej(e); return; }
    r.onupgradeneeded=function(){ r.result.createObjectStore('pdfs'); r.result.createObjectStore('meta'); };
    r.onsuccess=function(){ res(r.result); }; r.onerror=function(){ rej(r.error); }; r.onblocked=function(){ rej(new Error('blocked')); };
  });
}
function goldRun(mode,fn){
  return goldOpen().then(function(db){ return new Promise(function(res,rej){
    var tx=db.transaction(['pdfs','meta'],mode), out=fn(tx.objectStore('pdfs'),tx.objectStore('meta'));
    tx.oncomplete=function(){ db.close(); res(out && 'result' in out ? out.result : out); };
    tx.onerror=tx.onabort=function(){ db.close(); rej(tx.error||new Error('storage')); };
  }); });
}
function goldReadMeta(){
  return goldRun('readonly',function(pdfs,meta){ var out={}, c=meta.openCursor();
    c.onsuccess=function(){ var cur=c.result; if(cur){ out[cur.key]=cur.value; cur.continue(); } }; return {get result(){ return out; }}; });
}
function goldBytes(key){ return goldRun('readonly',function(pdfs){ return pdfs.get(key); }); }
function goldInit(){
  if(goldMeta) { goldBox(); return; }
  goldReadMeta().then(function(m){ goldMeta=m; goldBox(); showBothButtons(); }, function(){ goldMeta=false; goldBox(); });
}
/* each golden return Audit Pup compares with, by name: "Graham", "Graham itemized" */
function goldKeys(){ return Object.keys(GOLDEN_DATA).sort(); }
function goldName(key){ var p=key.split(':'); return caseShort(p[0])+(p[1]?' '+p[1]:''); }
/* kept, and the same golden return Audit Pup compares with now */
function goldOk(key){ return !!(goldMeta && goldMeta[key] && GOLDEN_DATA[key] && goldMeta[key].sha===GOLDEN_DATA[key].sha256); }
/* the setup box above the drop zone */
function goldBox(){
  var box=document.getElementById('igset'); if(!box) return;
  if(goldMeta===false){ box.innerHTML='<h3>Golden files on this computer</h3><p>This browser cannot keep files for Audit Pup (a private window, or storage turned off), so <b>Show both pages</b> is not available here.</p>'; return; }
  if(!goldMeta) return;
  var keys=goldKeys(), ok=keys.filter(goldOk), stale=keys.filter(function(k){ return goldMeta[k] && !goldOk(k); }), none=keys.filter(function(k){ return !goldMeta[k]; });
  var note=goldNote ? '<div class="'+(goldNote.bad?'iwarn':'igok')+'" role="status">'+goldNote.html+'</div>' : '';
  var input='<input type="file" id="igfile" accept="application/pdf,.pdf" multiple class="hidden">';
  /* Carter, December 14: the PDFs are "remembered in this browser" (a copy in the browser's own storage; the instructor's
     files are never moved or changed), one line with one Pick golden PDFs button at the right */
  var btn='<button type="button" class="choose" id="igchoose">Pick golden PDFs</button>', h;
  if(!ok.length && !stale.length){
    h='<p><b>Golden PDFs (optional):</b> pick them once and every row gets a <b>Show both pages</b> button. <span class="igsafe">They are remembered in this browser only and never sent anywhere.</span></p>';
  } else {
    h='<p><span class="igkept">&#10003; Golden PDFs: '+(ok.length===keys.length ? 'all '+keys.length : ok.length+' of '+keys.length)+' remembered in this browser.</span>'+
      (none.length ? ' Still to pick: '+esc(listWords(none.map(goldName)))+'.' : '')+'</p>';
  }
  if(stale.length) h+='<div class="iwarn" role="status">Pick again: '+esc(listWords(stale.map(goldName)))+'. The golden file Audit Pup compares with has changed in this version.</div>';
  box.innerHTML='<div class="igrow">'+h+btn+'</div>'+note+input;
  var inp=document.getElementById('igfile');
  document.getElementById('igchoose').addEventListener('click',function(){ pickPdfs(inp,true,goldAdd); });
  inp.addEventListener('change',function(e){ var fs=Array.prototype.slice.call(e.target.files||[]); try{ e.target.value=''; }catch(x){} if(fs.length) goldAdd(fs); });
}
/* the text items of a PDF as tools/golden_data.js writes them, for a golden PDF saved again (other bytes, same pages) */
async function goldText(bytes){
  ensurePdfjs();
  var doc=await window.pdfjsLib.getDocument({data:new Uint8Array(bytes), isEvalSupported:false, verbosity:0}).promise, pages=[];
  try{ for(var p=1;p<=doc.numPages;p++){ var tc=await (await doc.getPage(p)).getTextContent();
    pages.push(tc.items.filter(function(i){ return i.str && i.str.trim() && readableText(shiftedText(i.str.trim())); })
      .map(function(i){ return [Math.round(i.transform[4]*10)/10, Math.round(i.transform[5]*10)/10, i.str.trim()]; })); } }
  finally{ try{ doc.destroy(); }catch(e){} }
  return pages;
}
async function goldSha(bytes){
  if(!(window.crypto && crypto.subtle)) return '';
  try{ var h=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)); return Array.prototype.map.call(h,function(b){ return (b<16?'0':'')+b.toString(16); }).join(''); }catch(e){ return ''; }
}
/* which golden return a PDF is: the same file (SHA-256), else the same printed pages, else the same return printed on another day; null when it is none */
async function goldWhich(bytes){
  var sha=await goldSha(bytes), keys=goldKeys();
  for(var i=0;i<keys.length;i++) if(sha && GOLDEN_DATA[keys[i]].sha256===sha) return {key:keys[i]};
  var pages=await goldText(bytes), txt=JSON.stringify(pages);
  for(var j=0;j<keys.length;j++) if(JSON.stringify(GOLDEN_DATA[keys[j]].pages)===txt) return {key:keys[j]};
  /* the golden return printed again on another day: only the print, prepare and sign dates differ */
  for(var k=0;k<keys.length;k++) if(sameReturnReprinted(GOLDEN_DATA[keys[k]].pages,pages)) return {key:keys[k]};
  var asPages=pages.map(function(p,k){ var items=p.map(function(a){ return {x:a[0], y:a[1], s:a[2]}; }); return {page:k+1, form:classifyPage(items), items:items}; });
  return {key:null, caseId:caseOfPages(CASES,asPages)};
}
async function goldAdd(files){
  if(goldBusy || goldMeta===false) return;
  goldBusy=true; goldNote={html:'Reading '+files.length+' PDF'+(files.length===1?'':'s')+' ...'}; goldBox();
  var kept=[], wrong=[];
  for(var i=0;i<files.length;i++){
    var f=files[i];
    try{
      var bytes=await readFile(f), w=await goldWhich(bytes.slice(0));
      if(!w.key){ wrong.push(esc(f.name)+(w.caseId ? ' is a '+esc(caseShort(w.caseId))+' return, but not the golden file Audit Pup compares with' : ' is not a golden file Audit Pup knows')); continue; }
      var rec={name:f.name, sha:GOLDEN_DATA[w.key].sha256, savedAt:Date.now()};
      await goldRun('readwrite',function(pdfs,meta){ pdfs.put(bytes,w.key); meta.put(rec,w.key); });
      goldMeta[w.key]=rec; kept.push(goldName(w.key));
    }catch(e){ wrong.push(esc(f.name)+' could not be '+(e && e.name==='QuotaExceededError' ? 'kept: this computer has no room for it' : 'read')); }
  }
  goldBusy=false;
  goldNote=wrong.length ? {bad:true, html:(kept.length?'Kept '+esc(listWords(kept))+'. ':'')+wrong.join('. ')+'.'} : null;
  goldBox(); showBothButtons();
}

/* ----- Show both pages ----- */
/* where a golden page of a comparison is in the golden PDFs: a case's other golden return (goldenVariants) is the golden
   file with some pages from its own PDF (replace) and some added at the end (add), as compare.js goldenVariant builds it */
function goldSource(caseId,setId,page){
  var v=setId && ((caseOf(caseId)||{}).goldenVariants||[]).filter(function(x){ return x.id===setId; })[0];
  if(!v) return {key:caseId, page:page};
  var n=GOLDEN_DATA[caseId].pages.length;
  if(page>n) return {key:caseId+':'+setId, page:v.add[page-n-1]};
  if(v.replace && v.replace[page]) return {key:caseId+':'+setId, page:v.replace[page]};
  return {key:caseId, page:page};
}
/* the golden PDFs one case's report needs, all kept and current */
function goldReady(f){
  if(!f || !f.result || !f.bytes) return false;
  var need=[f.caseId].concat(f.golden && f.golden.id ? [f.caseId+':'+f.golden.id] : []);
  return need.every(goldOk);
}
function showBothButtons(){
  var order=reportOrder();
  Array.prototype.forEach.call(instrReport.querySelectorAll('tbody.igroup'),function(g){ g.querySelector('.ishow').classList.toggle('hidden',!goldReady(order[+g.dataset.f])); });
}
/* one row as the viewer shows it: its title, and each side's page and box (no box for a whole page) */
function viewRow(g){
  var f=reportOrder()[+g.dataset.f], r=f.result, i=+g.dataset.i, setId=f.golden ? f.golden.id : '', v={f:f};
  if(g.dataset.kind==='m'){ var m=r.missingPages[i]; v.title=m.name+', whole page'; v.gold=goldSource(f.caseId,setId,m.page); v.goldPage=m.page; v.none='This page is not in the counselor\'s return.'; }
  else if(g.dataset.kind==='e'){ var x=r.extraPages[i]; v.title=x.name+', whole page'; v.mine={page:x.page}; v.noneGold='This page is not in the golden file.'; }
  else { var d=r.rows[i]; v.title=d.name+(d.label?', '+d.label:''); v.gold=goldSource(f.caseId,setId,d.goldenPage); v.goldPage=d.goldenPage;
    v.gold.box={x:d.x, xr:d.gxr||d.xr, y:d.gy!=null?d.gy:d.y}; v.mine={page:d.page, box:{x:d.x, xr:d.xr, y:d.y}}; }
  return v;
}
var bp={back:document.getElementById('bpback'), groups:[], at:0, docs:{}, zoom:{g:1, s:1}, token:0, from:null};
function bothOpen(g){
  var sec=g.closest('.icase');
  bp.groups=Array.prototype.slice.call(sec.querySelectorAll('tbody.igroup')); bp.at=bp.groups.indexOf(g); bp.from=g.querySelector('.ishow');
  bp.zoom={g:1, s:1};
  bp.back.classList.remove('hidden'); document.body.classList.add('bp-on');
  document.getElementById('bp').focus();
  bothShow();
}
function bothClose(){
  bp.back.classList.add('hidden'); document.body.classList.remove('bp-on'); bp.token++;
  Object.keys(bp.docs).forEach(function(k){ Promise.resolve(bp.docs[k]).then(function(d){ try{ d.destroy(); }catch(e){} },function(){}); }); bp.docs={};
  var b=bp.groups[bp.at] && bp.groups[bp.at].querySelector('.ishow');
  if(b && !b.classList.contains('hidden')){ b.focus(); } else if(bp.from && bp.from.focus) bp.from.focus();
}
function bpDoc(key,bytesFn){
  if(!bp.docs[key]) bp.docs[key]=Promise.resolve(bytesFn()).then(function(bytes){ ensurePdfjs();
    return window.pdfjsLib.getDocument({data:new Uint8Array(bytes.slice(0)), isEvalSupported:false, verbosity:0}).promise; });
  return bp.docs[key];
}
async function bothShow(){
  var g=bp.groups[bp.at], v=viewRow(g), tok=++bp.token, f=v.f;
  bp.back.dataset.state='busy';   /* ready once both pages are drawn (the tests wait on it) */
  document.getElementById('bptitle').textContent=v.title;
  document.getElementById('bpcount').textContent='Row '+(bp.at+1)+' of '+bp.groups.length;
  document.getElementById('bpprev').disabled=bp.at===0; document.getElementById('bpnext').disabled=bp.at===bp.groups.length-1;
  document.getElementById('bpgcap').innerHTML='<b>Golden file'+(v.gold?', page '+v.goldPage:'')+'</b>'+(v.gold && goldMeta[v.gold.key] ? ' ('+esc(goldMeta[v.gold.key].name)+')' : '');
  var who=studentLine().who;
  document.getElementById('bpscap').innerHTML='<b>Counselor'+(who!=='Unknown'?' '+esc(who):'')+(v.mine?', page '+v.mine.page:'')+'</b> ('+esc(f.name)+')';
  await Promise.all([
    bpPane('g', v.gold ? function(){ return bpDoc('g:'+v.gold.key,function(){ return goldBytes(v.gold.key); }); } : null, v.gold ? v.gold.page : 0, v.gold ? v.gold.box : null, 'gold', v.noneGold, tok),
    bpPane('s', v.mine ? function(){ return bpDoc('s:'+f.caseId,function(){ return f.bytes; }); } : null, v.mine ? v.mine.page : 0, v.mine ? v.mine.box : null, 'red', v.none, tok)]);
  if(tok===bp.token) bp.back.dataset.state='ready';
}
/* one side: the page drawn to the pane's width times its zoom, the row boxed, and the box scrolled into the middle */
async function bpPane(side,docFn,pageNo,box,color,none,tok){
  var scroll=document.getElementById('bp'+side+'s'), cv=document.getElementById('bp'+side+'c'), msg=document.getElementById('bp'+side+'m');
  msg.classList.add('hidden'); cv.classList.remove('hidden');
  if(!docFn){ cv.classList.add('hidden'); msg.textContent=none||''; msg.classList.remove('hidden'); return; }
  try{
    var doc=await docFn(); if(tok!==bp.token) return;
    var pg=await doc.getPage(pageNo); if(tok!==bp.token) return;
    var base=pg.getViewport({scale:1}), cssW=Math.max(200,scroll.clientWidth-4)*bp.zoom[side], scale=cssW/base.width;
    /* sharp on high-density screens, but never a canvas bigger than Safari draws (about 16 million pixels) */
    var px=Math.min(window.devicePixelRatio||1, Math.sqrt(16e6/(cssW*cssW*base.height/base.width)));
    var vp=pg.getViewport({scale:scale*px}), off=document.createElement('canvas');
    off.width=Math.floor(vp.width); off.height=Math.floor(vp.height);
    await pg.render({canvasContext:off.getContext('2d'), viewport:vp}).promise; if(tok!==bp.token) return;
    var ctx=off.getContext('2d'), mid=null;
    if(box){ var a=vp.convertToViewportPoint(box.x-3,box.y+11), b=vp.convertToViewportPoint((box.xr||box.x+150)+3,box.y-4);
      ctx.strokeStyle=color==='gold' ? '#b8892c' : '#c0392b'; ctx.lineWidth=Math.max(2,3*scale*px/2);
      ctx.strokeRect(a[0],a[1],Math.max(30*scale*px/2,b[0]-a[0]),b[1]-a[1]); mid=[(a[0]+b[0])/2/px,(a[1]+b[1])/2/px]; }
    cv.width=off.width; cv.height=off.height; cv.style.width=Math.round(vp.width/px)+'px'; cv.style.height=Math.round(vp.height/px)+'px';
    cv.getContext('2d').drawImage(off,0,0);
    cv.setAttribute('aria-label',(side==='g'?'Golden file':'Counselor\'s return')+', page '+pageNo+(box?', the row boxed':''));
    if(mid){ scroll.scrollTop=Math.max(0,mid[1]-scroll.clientHeight/2); scroll.scrollLeft=Math.max(0,mid[0]-scroll.clientWidth/2); } else { scroll.scrollTop=0; scroll.scrollLeft=0; }
  }catch(e){ if(tok!==bp.token) return; cv.classList.add('hidden'); msg.textContent='This page could not be drawn.'; msg.classList.remove('hidden'); }
}
var BP_ZOOMS=[1,1.5,2,3];
function bothZoom(side,dir){
  var k=BP_ZOOMS.indexOf(bp.zoom[side]); k=Math.max(0,Math.min(BP_ZOOMS.length-1,k+dir)); if(BP_ZOOMS[k]===bp.zoom[side]) return;
  bp.zoom[side]=BP_ZOOMS[k]; bothShow();
}
function bothStep(dir){ var k=bp.at+dir; if(k<0 || k>=bp.groups.length) return; bp.at=k; bothShow(); }
instrReport.addEventListener('click',function(e){ var b=e.target.closest ? e.target.closest('.ishow') : null; if(b) bothOpen(b.closest('tbody.igroup')); });
document.getElementById('bpclose').addEventListener('click',bothClose);
document.getElementById('bpprev').addEventListener('click',function(){ bothStep(-1); });
document.getElementById('bpnext').addEventListener('click',function(){ bothStep(1); });
Array.prototype.forEach.call(document.querySelectorAll('.bpzoom'),function(b){ b.addEventListener('click',function(){ bothZoom(b.dataset.side,+b.dataset.dir); }); });
bp.back.addEventListener('click',function(e){ if(e.target===bp.back) bothClose(); });
document.addEventListener('keydown',function(e){ if(e.key==='Escape' && !bp.back.classList.contains('hidden')) bothClose(); });
