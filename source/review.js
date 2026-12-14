/* ---------- Instructor review aids (architecture document, Appendix B; the lead instructor approved both, December 14) ----------
   No comment needed: a tick under each report row, so the instructor can mark a difference as looked at and fine. A row
   with the tick, or with a comment picked or written for it, is handled: dimmed, counted in the case heading, and hidden
   by Hide handled rows. The ticks are kept in this browser by counselor and case, so they are still there when the
   instructor comes back to the same counselor's returns later (the lead instructor, December 14). They never go into the
   report text or the feedback letter.
   Show both pages: the real golden page and the counselor's page side by side, the row boxed on both, in a window over
   the report. The golden PDFs are picked once and kept in the browser's IndexedDB (Chrome, Edge and Safari all have it),
   checked against the golden data Audit Pup compares with (golden.json), and never sent anywhere.
   build_html.js puts this file into the page script after instructor.js, so it uses that file's names (instrReport,
   reportOrder, caseShort, caseOf, ...) and the page's (esc, ensurePdfjs, pickPdfs). */

/* ----- No comment needed ----- */
var HANDLED_KEY='auditpup.handled.v1', HANDLED_DAYS=200;   /* a tick older than a tax season is dropped */
/* what names a report row from one visit to the next: its kind and what it shows, never its place in the list */
function handledKey(kind,x){ return kind==='r' ? JSON.stringify(['r',x.name,x.label||'',x.golden||'',x.student||'']) : JSON.stringify([kind,x.name]); }
/* the counselor and case a tick belongs to: the initials in the file name, or the whole file name when it has none */
function handledWho(f){ return (fileInitials(f.name,caseNames()) || 'file '+f.name)+'|'+f.caseId; }
function handledAll(){ try{ var o=JSON.parse(localStorage.getItem(HANDLED_KEY)||'{}'); return o && typeof o==='object' ? o : {}; }catch(e){ return {}; } }
function handledSave(all){
  var old=Date.now()-HANDLED_DAYS*864e5;
  Object.keys(all).forEach(function(w){ Object.keys(all[w]).forEach(function(k){ if(!(all[w][k]>old)) delete all[w][k]; }); if(!Object.keys(all[w]).length) delete all[w]; });
  try{ localStorage.setItem(HANDLED_KEY,JSON.stringify(all)); }catch(e){}
}
function handledSet(f,key,on){
  var all=handledAll(), w=handledWho(f), m=all[w]||{};
  if(on) m[key]=Date.now(); else delete m[key];
  all[w]=m; handledSave(all);
}
function handledCountHtml(fi){ return '<span class="icount" data-f="'+fi+'" role="status"></span>'; }
function hideHandledHtml(fi){ return '<div class="ihiderow"><label class="ihide"><input type="checkbox" class="ihidebox" data-f="'+fi+'"> Hide handled rows</label>'+
  ' <span class="iclear hidden"><button type="button" class="ilink iclearbtn">Clear the ticks</button></span></div>'; }
/* Clear the ticks (Carter, December 14): every No comment needed tick of this counselor's case, after a yes or no question.
   Comments ticked or written stay. */
function clearAsk(sec){
  var span=sec.querySelector('.iclear'), name=caseShort(reportOrder()[+sec.querySelector('tbody.igroup').dataset.f].caseId);
  span.innerHTML='<span class="iclearask" role="alert">Clear every <b>No comment needed</b> tick for '+esc(name)+'?</span> '+
    '<button type="button" class="ilink iclearyes">Clear the ticks</button> <button type="button" class="ilink iclearno">Keep them</button>';
  span.querySelector('.iclearno').focus();
}
function clearReset(sec){ sec.querySelector('.iclear').innerHTML='<button type="button" class="ilink iclearbtn">Clear the ticks</button>'; }
function clearTicks(sec){
  var f=reportOrder()[+sec.querySelector('tbody.igroup').dataset.f], all=handledAll();
  delete all[handledWho(f)]; handledSave(all);
  Array.prototype.forEach.call(sec.querySelectorAll('.inocombox'),function(b){ b.checked=false; });
  clearReset(sec); updateHandled(sec);
  var h=sec.querySelector('.ihidebox'); if(h) h.focus();
}
instrReport.addEventListener('click',function(e){
  var t=e.target, sec=t.closest ? t.closest('.icase') : null; if(!sec || !t.classList) return;
  if(t.classList.contains('iclearbtn')) clearAsk(sec);
  else if(t.classList.contains('iclearyes')) clearTicks(sec);
  else if(t.classList.contains('iclearno')){ clearReset(sec); sec.querySelector('.iclearbtn').focus(); }
});
function reviewActionsHtml(){
  return '<tr class="iactrow"><td colspan="4"><label class="inocom"><input type="checkbox" class="inocombox"> No comment needed</label>'+
    ' <button type="button" class="choose ishow hidden">Show both pages</button></td></tr>';
}
/* a row is handled when No comment needed is ticked, or a comment is picked or written for it */
function groupHandled(g){
  if(g.querySelector('.inocombox:checked') || g.querySelector('.ipickbox:checked')) return true;
  return Array.prototype.some.call(g.querySelectorAll('.ictext'),function(t){ return t.value.trim(); });
}
function updateHandled(sec){
  var gs=sec.querySelectorAll('tbody.igroup'), n=0;
  Array.prototype.forEach.call(gs,function(g){ var on=groupHandled(g); g.classList.toggle('handled',on); if(on) n++; });
  var c=sec.querySelector('.icount'); if(!c) return;
  c.textContent=n+' of '+gs.length+' row'+(gs.length===1?'':'s')+' handled';
  c.classList.toggle('all',n===gs.length);
  /* Clear the ticks shows while the case has a No comment needed tick */
  var cl=sec.querySelector('.iclear'); if(cl && !cl.querySelector('.iclearask')) cl.classList.toggle('hidden',!sec.querySelector('.inocombox:checked'));
}
/* after the report is drawn: put back the ticks kept for this counselor, then count */
function applyHandled(){
  var order=reportOrder(), all=handledAll();
  Array.prototype.forEach.call(instrReport.querySelectorAll('.icase'),function(sec){
    var g0=sec.querySelector('tbody.igroup'); if(!g0) return;
    var f=order[+g0.dataset.f], kept=f ? all[handledWho(f)]||{} : {};
    Array.prototype.forEach.call(sec.querySelectorAll('tbody.igroup'),function(g){ if(kept[g.dataset.key]) g.querySelector('.inocombox').checked=true; });
    updateHandled(sec);
  });
  showBothButtons();
}
function onHandledChange(e){
  var t=e.target, sec=t.closest ? t.closest('.icase') : null; if(!sec) return;
  if(t.classList.contains('ihidebox')){ sec.classList.toggle('hidehandled',t.checked); return; }
  if(t.classList.contains('inocombox')){ var g=t.closest('tbody.igroup'), f=reportOrder()[+g.dataset.f]; if(f) handledSet(f,g.dataset.key,t.checked); }
  if(t.classList.contains('inocombox') || t.classList.contains('ipickbox') || t.classList.contains('ictext')) updateHandled(sec);
}
instrReport.addEventListener('change',onHandledChange);
instrReport.addEventListener('input',function(e){ if(e.target.classList && e.target.classList.contains('ictext')) onHandledChange(e); });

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
  if(!ok.length && !stale.length){
    box.innerHTML='<h3>Golden files on this computer (optional)</h3><p>Pick the golden PDFs once, and each row gets a <b>Show both pages</b> button that opens the real golden page next to the counselor\'s page.</p>'+
      '<div class="igbtns"><button type="button" class="choose" id="igchoose">Choose golden PDFs</button> <span class="igsafe">Audit Pup keeps a copy on this computer only. It never sends them anywhere.</span></div>'+note+input;
  } else {
    var h='<h3>Golden files on this computer</h3>';
    if(ok.length) h+='<p><span class="igkept">&#10003; '+ok.length+' golden PDF'+(ok.length===1?'':'s')+' kept</span>: '+esc(listWords(ok.map(goldName)))+', '+(ok.length===1?'the version':'each the version')+' Audit Pup compares with.</p>';
    if(stale.length) h+='<div class="iwarn" role="status">'+esc(listWords(stale.map(goldName)))+': the golden file Audit Pup compares with has changed since '+(stale.length===1?'this copy was':'these copies were')+' kept. Choose the new golden PDF'+(stale.length===1?'':'s')+' to use Show both pages for '+(stale.length===1?'it':'them')+'.</div>';
    if(none.length) h+='<p class="igsafe">Not kept: '+esc(listWords(none.map(goldName)))+'.</p>';
    box.innerHTML=h+note+'<div class="igbtns"><button type="button" class="ilink" id="igchoose">'+(none.length||stale.length?'Choose golden PDFs':'Choose them again')+'</button> <button type="button" class="ilink" id="igremove">Remove the copies</button></div>'+input;
    document.getElementById('igremove').addEventListener('click',goldRemove);
  }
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
/* which golden return a PDF is: the same file (SHA-256), else the same printed pages; null when it is neither */
async function goldWhich(bytes){
  var sha=await goldSha(bytes), keys=goldKeys();
  for(var i=0;i<keys.length;i++) if(sha && GOLDEN_DATA[keys[i]].sha256===sha) return {key:keys[i]};
  var pages=await goldText(bytes), txt=JSON.stringify(pages);
  for(var j=0;j<keys.length;j++) if(JSON.stringify(GOLDEN_DATA[keys[j]].pages)===txt) return {key:keys[j]};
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
function goldRemove(){
  goldRun('readwrite',function(pdfs,meta){ pdfs.clear(); meta.clear(); }).then(function(){ goldMeta={}; goldNote={html:'The golden PDFs were removed from this computer.'}; goldBox(); showBothButtons(); },
    function(){ goldNote={bad:true, html:'The golden PDFs could not be removed.'}; goldBox(); });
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
