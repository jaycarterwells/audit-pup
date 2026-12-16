/* ---------- Instructor mode: compare a counselor's final PDFs with the golden files ----------
   Turned on from the Instructor link at the bottom of the page with the passcode, and kept on in this browser until
   Leave instructor mode. The comparison itself is compare.js (pure functions, tested in Node); this file is only the
   screen: passcode, drop zone, the report, the spot pictures, and Copy report. build_html.js puts it into the page's
   script, so it uses the page's own helpers (esc, loadPages, ensurePdfjs, CASES, caseOfPages). */
var INSTR_KEY='auditpup.instructor', INSTR_PASSCODE='AARP', INSTR_MAX=5;
var instrCard=document.getElementById('instructor'), instrReport=document.getElementById('ireport'), instrInput=document.getElementById('ifile');
var instrFiles=[], instrGolden={};
function instructorOn(){ return !instrCard.classList.contains('hidden'); }
function showInstructor(on){
  instrCard.classList.toggle('hidden',!on);
  document.querySelectorAll('.student-only').forEach(function(el){ el.classList.toggle('hidden',on); });
  document.getElementById('instrlink').classList.toggle('hidden',on);
  try{ if(on) localStorage.setItem(INSTR_KEY,'1'); else localStorage.removeItem(INSTR_KEY); }catch(e){}
  if(on) setTimeout(goldInit,0);   /* the golden PDFs kept in this browser, for Show both pages (review.js) */
}
/* the golden return for a case, as pages the engine and compare.js read (built from cases/<case>/golden.json) */
function goldenPages(caseId){
  if(instrGolden[caseId]) return instrGolden[caseId];
  var g=GOLDEN_DATA[caseId]; if(!g) return null;
  var names=(caseOf(caseId)||{}).goldenPageNames||{};
  instrGolden[caseId]=dataPages(g,names);
  return instrGolden[caseId];
}
function dataPages(g,names){ return g.pages.map(function(p,i){ var items=p.map(function(a){ return {x:a[0], y:a[1], s:a[2]}; }); return {page:i+1, form:classifyPage(items), items:items, title:(names||{})[i+1]}; }); }
/* every golden return of a case: the golden file, then its variants (Graham with the Step R2 itemized list) */
function goldenSets(caseId){
  var base=goldenPages(caseId); if(!base) return [];
  return [{id:'', name:'the golden file', pages:base}].concat(((caseOf(caseId)||{}).goldenVariants||[]).map(function(v){
    var key=caseId+':'+v.id; if(!instrGolden[key]) instrGolden[key]=goldenVariant(base,dataPages(GOLDEN_DATA[key]),v);
    return {id:v.id, name:v.name, pages:instrGolden[key]}; }));
}

/* ----- passcode ----- */
var pcBack=document.getElementById('pcback'), pcLastFocus=null;
function openPasscode(){ pcLastFocus=document.activeElement; document.getElementById('pcerr').classList.add('hidden'); document.getElementById('pcinput').value='';
  pcBack.classList.remove('hidden'); document.getElementById('pcinput').focus(); }
function closePasscode(){ pcBack.classList.add('hidden'); if(pcLastFocus && pcLastFocus.focus) pcLastFocus.focus(); }
document.getElementById('instrlink').addEventListener('click',openPasscode);
document.getElementById('pcclose').addEventListener('click',closePasscode);
pcBack.addEventListener('click',function(e){ if(e.target===pcBack) closePasscode(); });
document.addEventListener('keydown',function(e){ if(e.key==='Escape' && !pcBack.classList.contains('hidden')) closePasscode(); });
document.getElementById('pcform').addEventListener('submit',function(e){
  e.preventDefault();
  if(document.getElementById('pcinput').value.trim().toUpperCase()!==INSTR_PASSCODE){ document.getElementById('pcerr').classList.remove('hidden'); document.getElementById('pcinput').focus(); return; }
  pcBack.classList.add('hidden'); showInstructor(true); document.getElementById('ihead').focus();
});
document.getElementById('ileave').addEventListener('click',function(){ showInstructor(false); instrFiles=[]; instrNotice=instrMixed=null; renderInstructor(); document.getElementById('instrlink').focus(); });

/* ----- choosing files: the Choose PDFs button, or dropping files anywhere on the page while Instructor mode is on ----- */
var idrop=document.getElementById('idrop');
function chooseInstructorPdfs(){ if(updateBlocks()){ blockedForUpdate(); return; } pickPdfs(instrInput,true,addInstructorFiles); }   /* opens in Downloads, like Choose PDF */

/* ----- a newer version (Carter, December 8): on the website, Instructor mode makes no new report until the instructor
   clicks Update, as counselors cannot check; the report on screen stays until then. A downloaded copy is told it is out
   of date and sent to the website, and still works. showUpdate (the page) calls this when the version check finds one. ----- */
var iupdate=document.getElementById('iupdate');
function showInstructorUpdate(){
  if(ON_LIVE){
    iupdate.innerHTML='<span class="ic">!</span><div><b>Please update Audit Pup before you make a report.</b> Version '+esc(NEWER)+' is out, and Instructor mode cannot read new PDFs'+
      ' until you update. Click Update: it takes a few seconds. Updating clears the report on screen, so copy it first if you still need it.<div class="btns"><button type="button" id="iupdatebtn">Update</button></div></div>';
    document.getElementById('iupdatebtn').addEventListener('click',function(){ location.replace(LIVE_URL+'?v='+encodeURIComponent(NEWER)); });
    document.getElementById('ichoose').disabled=true; idrop.classList.add('off');
  } else {
    iupdate.innerHTML='<span class="ic">!</span><div><b>This copy of Audit Pup is out of date.</b> It is version '+esc(APP_VERSION)+'; version '+esc(NEWER)+
      ' is on the Audit Pup website, with the newest golden files and rules.<div class="btns"><button type="button" id="iupdatebtn">Open the Audit Pup website</button></div></div>';
    document.getElementById('iupdatebtn').addEventListener('click',function(){ location.href=LIVE_URL; });
  }
  iupdate.classList.remove('hidden');
}
function blockedForUpdate(){ idrop.classList.remove('over'); var b=document.getElementById('iupdatebtn'); if(b) b.focus(); }
idrop.addEventListener('click',chooseInstructorPdfs);
document.getElementById('ichoose').addEventListener('click',function(e){ e.stopPropagation(); chooseInstructorPdfs(); });
instrInput.addEventListener('change',function(e){ var fs=Array.prototype.slice.call(e.target.files||[]); try{ e.target.value=''; }catch(x){} if(fs.length) addInstructorFiles(fs); });
window.addEventListener('dragover',function(e){ if(!instructorOn()) return; e.preventDefault(); e.stopImmediatePropagation(); idrop.classList.add('over'); },true);
window.addEventListener('dragleave',function(e){ if(instructorOn() && !e.relatedTarget) idrop.classList.remove('over'); },true);
window.addEventListener('drop',function(e){ if(!instructorOn()) return; e.preventDefault(); e.stopImmediatePropagation(); idrop.classList.remove('over');
  var fs=e.dataTransfer && e.dataTransfer.files ? Array.prototype.slice.call(e.dataTransfer.files) : []; if(fs.length) addInstructorFiles(fs); },true);

/* Read each PDF, pick its case from the 1040 name, and compare it with that case's golden file. A second file for the same
   case replaces the first. */
/* One report is one counselor (Carter, December 8): files dropped one at a time add to the report while their initials
   match it; a file with other initials starts a new report, and a yellow box says so and which cases the cleared report
   had. One drop holding files with different initials gets a yellow box naming them. */
var instrNotice=null, instrMixed=null;
function caseNames(){ return CASES.map(function(c){ return c.short; }); }
async function addInstructorFiles(files,confirmed){
  /* ask the website for its version first, as Check does: a newer version on the website makes no new report */
  instrReport.dataset.state='busy';
  if(!confirmed){ await checkForUpdate(3000); }
  if(updateBlocks()){ instrReport.dataset.state='ready'; blockedForUpdate(); return; }
  var names=files.map(function(f){ return f.name; }), newWho=studentInitials(names,caseNames());
  /* one drop with files named for different counselors reads nothing (Carter, December 16: an instructor dropped every
     counselor's PDFs at once, and each case showed whichever counselor's file was read last); the report on screen stays */
  var each={}; names.forEach(function(n){ var i=fileInitials(n,caseNames()); if(i) each[i]=1; });
  instrMixed=Object.keys(each).length>1 ? Object.keys(each).sort() : null;
  if(instrMixed){ renderInstructor(); if(instrFiles.length) await drawSpots(); instrReport.dataset.state='ready';
    var mx=instrReport.querySelector('.imixed'); if(mx && mx.scrollIntoView) mx.scrollIntoView({block:'nearest'}); return; }
  var oldWho=instrFiles.length ? studentInitials(instrFiles.map(function(f){ return f.name; }),caseNames()) : null;
  if(oldWho!==null && newWho!==oldWho){
    var had=instrFiles.filter(function(f){ return f.caseId; }).map(function(f){ return caseShort(f.caseId); }).sort();
    /* a report that does not have all five cases yet is not cleared without asking (Carter, December 8) */
    if(had.length<caseNames().length && !confirmed){ askNewReport(files,oldWho,newWho,had); return; }
    instrNotice={was:oldWho, now:newWho, had:had};
    instrFiles=[];
  } else instrNotice=null;
  instrReport.dataset.state='busy';
  instrReport.innerHTML='<p class="ibusy" id="ibusy" role="status"></p>';
  var busy=document.getElementById('ibusy');
  /* say which file and case is being worked on, so the instructor sees progress */
  function working(i,what){ busy.textContent='Reading and comparing '+(i+1)+' of '+files.length+': '+what+' ...'; }
  try{ ensurePdfjs(); }catch(e){}
  for(var i=0;i<files.length;i++){
    var f=files[i], entry={name:f.name, caseId:null, result:null, err:null};
    working(i,f.name);
    await new Promise(function(r){ setTimeout(r,0); });   // let the message show before the work starts
    try{
      if(!/\.pdf$/i.test(f.name) && f.type!=='application/pdf') throw new Error('This is not a PDF file.');
      var buf=await f.arrayBuffer(); entry.bytes=buf.slice(0);
      var pages=await loadPages(buf);
      entry.caseId=caseOfPages(CASES,pages);
      if(entry.caseId){ working(i,'the '+caseShort(entry.caseId)+' case'); await new Promise(function(r){ setTimeout(r,0); }); }
      if(!entry.caseId) throw new Error('Audit Pup could not tell which case this PDF is for from the name on its Form 1040.');
      var sets=goldenSets(entry.caseId);
      if(!sets.length) throw new Error('There is no golden file for this case.');
      var best=bestGolden(sets,pages,entry.caseId); entry.result=best.result; entry.golden=best.set; entry.goldenChoices=sets.length;
    }catch(err){ entry.err=err && err.message ? err.message : 'This PDF could not be read.'; }
    instrFiles=instrFiles.filter(function(x){ return !(entry.caseId && x.caseId===entry.caseId) && x.name!==entry.name; });
    instrFiles.push(entry);
  }
  instrFiles=instrFiles.slice(-INSTR_MAX);
  busy.textContent='Reading the comment library ...';
  await ensureLibrary();
  busy.textContent='Drawing the lines ...';
  renderInstructor();
  await drawSpots();
  instrReport.dataset.state='ready';
}

/* ----- the comment library (library.js): read once when the first report is made ----- */
var instrLib=null, instrLibLoading=null;
function fetchText(url){
  var ctl=window.AbortController ? new AbortController() : null, t=setTimeout(function(){ if(ctl) ctl.abort(); },5000);
  return fetch(url,{cache:'no-store', signal:ctl?ctl.signal:undefined}).then(function(r){ clearTimeout(t); if(!r.ok) throw new Error('HTTP '+r.status); return r.text(); },
    function(e){ clearTimeout(t); throw e; });
}
function libStore(){ try{ var s=window.localStorage; s.getItem(LIBRARY_KEY); return s; }catch(e){ return {getItem:function(){ return null; }, setItem:function(){}}; } }
function ensureLibrary(){
  if(!instrLibLoading) instrLibLoading=loadLibrary(fetchText, libStore(), LIBRARY_SNAPSHOT, CASES.map(function(c){ return c.short; }), undefined, location.protocol==='file:')
    .then(function(r){ instrLib=r; return r; });
  return instrLibLoading;
}
function libraryLine(){
  if(!instrLib) return '';
  var L=instrLib, when=L.from==='sheet' ? 'read just now' : (L.from==='saved' ? 'saved in this browser'+(L.readAt?' on '+new Date(L.readAt).toLocaleDateString('en-US',{month:'long', day:'numeric'}):'') : 'built into this version of Audit Pup');
  var h='<div class="ilib">Comment library '+esc(libraryName(L.lib))+', '+esc(when)+'. '+L.lib.comments.length+' comments.</div>';
  if(L.warning) h+='<div class="iwarn" role="status">'+esc(L.warning)+'</div>';
  if(L.lib.bad.length) h+='<details class="ibadrows"><summary>'+L.lib.bad.length+' library row'+(L.lib.bad.length===1?'':'s')+' Audit Pup could not use</summary><ul>'+
    L.lib.bad.map(function(b){ return '<li>'+esc(libRowName(b))+': '+esc(b.why)+'</li>'; }).join('')+'</ul></details>';
  /* the format check: rows Audit Pup uses, but the wrong way or never (Carter, December 4: nothing goes silent) */
  var chk=checkLibrary(L.lib, libraryKnown(CASES, function(c){ return goldenPages(c.id); })), fix=chk.filter(function(x){ return x.level==='fix'; });
  /* comments just sent with Add to library that need a look (a repeat, a misspelled form, a line with no word) come first, in
     yellow, so the instructor who sent one sees it (December 10) */
  var fresh=L.lib.bad.filter(function(b){ return b.tab===LIBRARY_ADDED_TAB; }).map(function(b){ return {row:b.row, tab:b.tab, problem:'Audit Pup cannot use it: '+b.why+'.'}; })
    .concat(chk.filter(function(x){ return x.tab===LIBRARY_ADDED_TAB; }));
  if(fresh.length) h='<div class="iwarn inewlib" role="status"><strong>'+(fresh.length===1?'A comment':fresh.length+' comments')+' added with Add to library '+(fresh.length===1?'needs':'need')+' a look.</strong> Fix '+(fresh.length===1?'it':'them')+' in the comment library Sheet, Form Responses tab:<ul>'+
    fresh.map(function(x){ return '<li>'+esc(libRowName(x))+(x.caseName?' ('+esc(x.caseName)+')':'')+': '+esc(x.problem)+'</li>'; }).join('')+'</ul></div>'+h;
  if(chk.length) h+='<details class="ibadrows ichk"><summary>'+(fix.length ? fix.length+' library row'+(fix.length===1?'':'s')+' to fix' : '')+
    (fix.length && chk.length>fix.length ? ', ' : '')+(chk.length>fix.length ? (chk.length-fix.length)+' to check' : '')+'</summary><ul>'+
    chk.map(function(x){ return '<li>'+esc(libRowName(x))+' ('+esc(x.caseName)+(x.level==='note'?', check':'')+'): '+esc(x.problem)+'</li>'; }).join('')+'</ul></details>';
  return h;
}
function caseOf(id){ return CASES.filter(function(c){ return c.id===id; })[0]; }
function stepName(caseId, step){ var c=caseOf(caseId), s=c && c.steps.filter(function(x){ return x.id===step; })[0]; return s ? s.name : (step ? 'Step '+step : 'Other comments'); }
/* one library comment the instructor can check and then edit; the text is plain text, never HTML */
function pickHtml(caseId, c, value){
  var t=fillValue(c.comment, value);
  return '<div class="ipick"><label><input type="checkbox" class="ipickbox" data-case="'+esc(caseId)+'" data-step="'+esc(c.steps?c.steps[0]:c.step)+'"> '+
    (c.steps ? '<select class="istepsel" aria-label="The step this comment goes under in the letter">'+c.steps.map(function(st){ return '<option value="'+esc(st)+'">Step '+esc(st)+'</option>'; }).join('')+'</select>'
      : '<span class="istep">'+esc(c.step?'Step '+c.step:'Any step')+'</span>')+(/^check before use$/i.test(c.status)?' <span class="itag">Check before use</span>':'')+' <span class="itext">'+esc(t)+'</span></label>'+
    '<textarea class="iedit hidden" rows="3" aria-label="Edit this comment for the letter">'+esc(t)+'</textarea></div>';
}
/* the comments under one report row (or a missing or extra page): the best match only, the rest folded */
function suggestionHtml(caseId, row, value){
  var cn=caseShort(caseId), s=instrLib ? suggestionsFor(instrLib.lib, cn, row) : {top:[], more:[]};
  var h='<div class="isug">';
  s.top.forEach(function(c){ h+=pickHtml(caseId,c,value); });
  if(s.more.length) h+='<details class="imore"><summary>More comments ('+s.more.length+')</summary>'+s.more.map(function(c){ return pickHtml(caseId,c,value); }).join('')+'</details>';
  h+='<div class="iacts">'+(s.top.length?'':'<span class="inone">'+(s.more.length?'No library comment matches this difference.':'No library comments for '+esc(row.name)+'.')+'</span> ')+'<button type="button" class="ilink iwrite" data-case="'+esc(caseId)+'">Write a comment</button>';
  var link=libraryFormLink({caseName:cn, form:row.name, line:row.label||''});
  if(link) h+=' <a class="ilink iaddlib" data-case="'+esc(caseId)+'" href="'+esc(link)+'" target="_blank" rel="noopener" data-form="'+esc(row.name)+'" data-line="'+esc(row.label||'')+'">Add to library</a>';
  return h+'</div></div>';
}
/* a comment the instructor writes, with the step it goes under in the letter */
function writeBox(caseId){
  var c=caseOf(caseId), d=document.createElement('div'); d.className='icustom';
  var opts=(c?c.steps:[]).map(function(s){ return '<option value="'+esc(s.id)+'">Step '+esc(s.id)+'</option>'; }).join('');
  d.innerHTML='<label>Step <select class="icstep" data-case="'+esc(caseId)+'"><option value="">Other</option>'+opts+'</select></label>'+
    '<textarea class="ictext" rows="3" aria-label="Your comment for the letter"></textarea>';
  return d;
}
/* the TS Notes the case expects: TaxSlayer does not print them, so the instructor checks them live in TaxSlayer */
function tsNotes(caseId){
  var c=caseOf(caseId), out=[]; if(!c) return out;
  var seen={};   /* a note listed at two steps (Quinn's one TS Note, at E and F) is one item, at its first step */
  c.steps.forEach(function(s){ (s.notes||[]).forEach(function(id){ var N=c.notes[id];
    if(N && N.kind==='confirm' && (N.chip||id)==='NN' && !seen[id]){ seen[id]=1; out.push({id:id, step:s.id, example:N.example||''}); } }); });
  return out;
}
function tsHtml(fi, caseId){
  var list=tsNotes(caseId); if(!list.length) return '';
  var h='<fieldset class="itsn"><legend>TS Notes checklist</legend><p class="ilead2">TaxSlayer does not print TS Notes. Open the return in TaxSlayer and mark each one.</p>';
  list.forEach(function(t,k){ var nm='its-'+fi+'-'+k;
    h+='<div class="itsrow" data-case="'+esc(caseId)+'" data-step="'+esc(t.step)+'" data-example="'+esc(t.example)+'"><span class="itsname">Step '+esc(t.step)+' TS Note</span>'+
      '<label><input type="radio" name="'+nm+'" value="found"> Found</label><label><input type="radio" name="'+nm+'" value="improve"> Needs improvement</label><label><input type="radio" name="'+nm+'" value="missing"> Missing</label></div>'; });
  return h+'</fieldset>';
}
/* everything the instructor chose, for the letter */
function letterPicks(){
  var out=[];
  Array.prototype.forEach.call(instrReport.querySelectorAll('input.ipickbox:checked'),function(b){
    var t=b.closest('.ipick').querySelector('textarea').value.trim(); if(t) out.push({caseName:caseShort(b.dataset.case), step:b.dataset.step, stepName:stepName(b.dataset.case,b.dataset.step), text:t}); });
  Array.prototype.forEach.call(instrReport.querySelectorAll('.icustom'),function(d){
    var t=d.querySelector('textarea').value.trim(), s=d.querySelector('select'); if(t) out.push({caseName:caseShort(s.dataset.case), step:s.value, stepName:stepName(s.dataset.case,s.value), text:t}); });
  Array.prototype.forEach.call(instrReport.querySelectorAll('.itsrow'),function(r){
    var m=r.querySelector('input[value="missing"]'), w=r.querySelector('input[value="improve"]'); if(!m.checked && !w.checked) return;
    /* the answer sheet's example note shows what the note should say */
    var ex=r.dataset.example ? ' The example on the answer sheet shows what is needed: '+r.dataset.example : ' See the example note on the answer sheet.';
    out.push({caseName:caseShort(r.dataset.case), step:r.dataset.step, stepName:stepName(r.dataset.case,r.dataset.step),
      text:(m.checked ? 'The TS Note for this step is missing.' : 'The TS Note for this step needs improvement: it should say why and how the entry was made, so next year\'s counselor understands it.')+ex}); });
  return out;
}
function copyLetter(){
  var txt=feedbackLetter(studentLine().who, letterPicks()), pre=document.getElementById('iletter');
  pre.textContent=txt; pre.classList.remove('hidden');
  var done=function(){ var c=document.getElementById('icopied'); c.textContent='Feedback letter copied.'; c.classList.remove('hidden'); };
  try{ navigator.clipboard.writeText(txt).then(done,function(){ copyFallback(txt); done(); }); }catch(e){ copyFallback(txt); done(); }
}

/* ----- the report ----- */
function caseShort(id){ var c=CASES.filter(function(x){ return x.id===id; })[0]; return c ? c.short : id; }
function ruleName(id){ if(id==='mixed') return 'More than one kind on the unreported list'; var r=UNREPORTED.concat(UNREPORTED_PAIRS).filter(function(x){ return x.id===id; })[0]; return r ? r.name : id; }
/* cases in alphabetical order by name; files Audit Pup could not read come last */
function reportOrder(){
  return instrFiles.slice().sort(function(a,b){ var na=a.caseId?caseShort(a.caseId):'~'+a.name, nb=b.caseId?caseShort(b.caseId):'~'+b.name; return na<nb?-1:na>nb?1:0; });
}
function studentLine(){
  var who=studentInitials(instrFiles.map(function(f){ return f.name; }), CASES.map(function(c){ return c.short; }));
  var printed={}; instrFiles.forEach(function(f){ if(f.result && f.result.printed) printed[f.result.printed]=true; });
  return {who:who, printed:Object.keys(printed)};
}
/* extra pages Audit Pup cannot name for sure: the instructor checks them by hand and tells Carter (December 5) */
function unknownTitle(r){ return r.unidentified.length===1 ? 'A page Audit Pup cannot identify' : r.unidentified.length+' pages Audit Pup cannot identify'; }
function unknownText(r){ var one=r.unidentified.length===1;
  return 'Page'+(one?' ':'s ')+r.unidentified.join(', ')+' of this PDF '+(one?'is':'are')+' not in the golden file, and Audit Pup cannot tell which form '+(one?'it is':'they are')+
    ', so '+(one?'it is':'they are')+' listed as extra and not compared line by line. Check '+(one?'it':'them')+' by hand, and send Carter Wells the case and page number so Audit Pup can name '+(one?'it':'them')+'.'; }
/* a case with two golden returns says which one this return is compared with, since it matches it best */
function goldenLine(f){ return 'Compared with '+f.golden.name+', which this return matches best.'; }
function caseHeadline(r){
  var pc=function(list){ return list.reduce(function(s,p){ return s+1+p.also.length; },0); }, nm=pc(r.missingPages), ne=pc(r.extraPages);
  var n=r.rows.length, parts=[n===0?'no differences':n+' difference'+(n===1?'':'s')];
  if(nm) parts.push(nm+' page'+(nm===1?'':'s')+' missing');
  if(ne) parts.push(ne+' extra page'+(ne===1?'':'s'));
  return parts.join(', ');
}
/* Ask before clearing a report that does not have all five cases: the report stays on screen under the question */
function askNewReport(files,oldWho,newWho,had){
  var old=document.getElementById('iask'); if(old) old.remove();
  var miss=caseNames().filter(function(c){ return had.indexOf(c)<0; }).sort(), box=document.createElement('div');
  box.className='ireview iask'; box.id='iask'; box.setAttribute('role','alertdialog'); box.setAttribute('aria-labelledby','iasktitle');
  var was=oldWho==='Unknown' ? 'the files already in this report' : oldWho, now=newWho==='Unknown' ? 'other initials' : newWho;
  box.innerHTML='<b id="iasktitle">Start a new report?</b> '+esc('The file'+(files.length===1?' you added is':'s you added are')+' named for '+now+
    ', but the report on screen is for '+was+' and has only '+listWords(had)+' ('+had.length+' of '+caseNames().length+' cases; '+listWords(miss)+
    (miss.length===1?' is':' are')+' not added). Starting a new report clears it.')+
    '<div class="iaskbtns"><button type="button" class="choose" id="iasknew">Start a new report for '+esc(now)+'</button> '+
    '<button type="button" class="choose" id="iaskkeep">Keep the report for '+esc(was)+'</button></div>';
  instrReport.insertBefore(box,instrReport.firstChild);
  document.getElementById('iasknew').addEventListener('click',function(){ box.remove(); addInstructorFiles(files,true); });
  document.getElementById('iaskkeep').addEventListener('click',function(){ box.remove(); instrReport.dataset.state='ready'; });
  document.getElementById('iasknew').focus();
  instrReport.dataset.state='ask';
}
/* the five cases, and which of them this report has so far */
function casesLine(){
  var have={}; instrFiles.forEach(function(f){ if(f.caseId) have[caseShort(f.caseId)]=1; });
  var all=caseNames().slice().sort(), inn=all.filter(function(c){ return have[c]; }), out=all.filter(function(c){ return !have[c]; });
  /* the review summary buttons go in #ichips (review.js, updateReviewSummary) */
  return '<div class="icases" id="icases"><span id="icasestext">Cases in this report: <b>'+(inn.length?esc(listWords(inn)):'none')+'</b> ('+inn.length+' of '+all.length+').'+
    (out.length?' Not added yet: '+esc(listWords(out))+'.':'')+'</span><div class="ichips" id="ichips" role="status"></div></div>';
}
function listWords(a){ return a.length<2 ? a.join('') : a.slice(0,-1).join(', ')+' and '+a[a.length-1]; }
function noticeHtml(){
  var h='';
  if(instrNotice){ var n=instrNotice, all=caseNames(), miss=all.filter(function(c){ return n.had.indexOf(c)<0; }).sort();
    h+='<div class="ireview inew" role="note"><b>A new report was started.</b> '+
      esc('These files are named for '+(n.now==='Unknown'?'other initials':n.now)+', so the report for '+(n.was==='Unknown'?'the earlier files':n.was)+' was cleared. ')+
      esc(n.had.length ? 'It had '+listWords(n.had)+(miss.length ? '; '+listWords(miss)+(miss.length===1?' was':' were')+' not added. ' : ' (all '+all.length+' cases). ') : '')+
      esc('To see it again, drop that counselor\'s files again.')+'</div>'; }
  if(instrMixed) h+=mixedHtml();
  return h;
}
function mixedHtml(){
  return '<div class="ireview imixed" role="alert"><b>These files are named for different counselors:</b> '+esc(listWords(instrMixed))+
    '. Nothing was read. Drop one counselor\'s files at a time, or rename a file that has the wrong initials.</div>'; }
function renderInstructor(){
  if(!instrFiles.length){ instrReport.innerHTML=instrMixed ? mixedHtml() : ''; instrReport.dataset.state='ready'; return; }
  var s=studentLine(), h='<div class="ihdr"><div><div class="iwho">Counselor: '+esc(s.who)+'</div>'+
    '<div class="isub">'+instrFiles.length+' PDF'+(instrFiles.length===1?'':'s')+(s.printed.length?', printed '+esc(s.printed.join(', ')):'')+'</div></div>'+
    '<div class="ibtns"><button type="button" class="choose" id="icopy">Copy report</button> <button type="button" class="choose" id="iletterbtn">Copy feedback letter</button></div></div>'+
    noticeHtml()+casesLine()+libraryLine()+'<div class="icopied hidden" id="icopied" role="status">Report copied.</div><pre class="iletter hidden" id="iletter" tabindex="0" aria-label="The feedback letter"></pre>';
  reportOrder().forEach(function(f,fi){
    h+='<section class="icase" data-f="'+fi+'">';
    if(f.err){ h+='<h3>'+esc(f.name)+'</h3><p class="ierr">'+esc(f.err)+'</p></section>'; return; }
    var r=f.result, forms={};
    h+='<div class="ihead3"><h3 tabindex="-1">'+esc(caseShort(f.caseId))+': '+esc(caseHeadline(r))+'</h3>'+handledCountHtml(fi)+'</div><div class="ifile">'+esc(f.name)+'</div>';
    if(f.goldenChoices>1) h+='<div class="ifile igolden">'+esc(goldenLine(f))+'</div>';
    if(r.unidentified.length) h+='<div class="ireview iunknown" role="note"><b>'+unknownTitle(r)+'</b> '+esc(unknownText(r))+'</div>';
    if(r.missingPages.length||r.extraPages.length||r.rows.length){
      h+=hideHandledHtml(fi)+'<div class="itable" tabindex="0"><table><thead><tr><th scope="col">Form and page</th><th scope="col">Line or box</th><th scope="col">Golden</th><th scope="col">Counselor</th></tr></thead>';
      /* each row is its own group (tbody): the difference, its picture, its comments, and No comment needed with Show both pages */
      var sug=function(row,value){ forms[row.name]=1; return '<tr class="isugrow"><td colspan="4">'+suggestionHtml(f.caseId,row,value)+'</td></tr>'; };
      var group=function(kind,i,key){ return '<tbody class="igroup" data-f="'+fi+'" data-kind="'+kind+'" data-i="'+i+'" data-key="'+esc(key)+'">'; };
      r.missingPages.forEach(function(p,pi){ h+=group('m',pi,handledKey('m',p))+'<tr class="idiff"><td>'+esc(p.name)+' (golden p. '+[p.page].concat(p.also).join(', ')+')</td><td>Whole page</td><td>printed</td><td class="ibad">missing</td></tr>'+sug({name:p.name, label:'Whole page', golden:'', student:''},'')+reviewActionsHtml()+'</tbody>'; });
      r.extraPages.forEach(function(p,pi){ h+=group('e',pi,handledKey('e',p))+'<tr class="idiff"><td>'+esc(p.name)+' (p. '+[p.page].concat(p.also).join(', ')+')</td><td>Whole page</td><td>not printed</td><td class="ibad">extra</td></tr>'+sug({name:p.name, label:'Whole page', golden:'', student:''},'')+reviewActionsHtml()+'</tbody>'; });
      r.rows.forEach(function(d,di){
        h+=group('r',di,handledKey('r',d))+'<tr class="idiff"><td>'+esc(d.name)+' (p. '+d.page+')'+(d.also.length?'<div class="ialso">Also on p. '+esc(d.also.join(', '))+'</div>':'')+'</td><td>'+esc(d.label||'')+(d.mayVary?'<div class="ivary">Placement may vary</div>':'')+'</td><td>'+(d.golden?esc(d.golden):'<i>blank</i>')+'</td><td class="ibad">'+(d.student?esc(d.student):'<i>blank</i>')+'</td></tr>'+
           /* the whole printed line across the page, the difference outlined (Carter, December 8) */
           '<tr class="ispotrow"><td colspan="4"><img class="ispot" alt="The whole line on page '+d.page+' of the counselor\'s PDF" data-f="'+fi+'" data-d="'+di+'"></td></tr>'+sug(d,d.student)+reviewActionsHtml()+'</tbody>'; });
      h+='</table></div>';
    }
    if(instrLib){
      var other=otherComments(instrLib.lib, caseShort(f.caseId), Object.keys(forms));
      if(other.length) h+='<details class="iother"><summary>Other '+esc(caseShort(f.caseId))+' comments ('+other.length+'): for mistakes the PDF does not show, or forms with no difference above</summary>'+
        other.map(function(c){ return pickHtml(f.caseId,c,''); }).join('')+'</details>';
    }
    h+=tsHtml(fi,f.caseId);
    h+='<div class="iacts"><button type="button" class="ilink iwrite" data-case="'+esc(f.caseId)+'">Write a comment for '+esc(caseShort(f.caseId))+'</button></div>';
    h+=clearHtml();   /* Clear this review (review.js) */
    if(r.unreported.length){
      h+='<details class="iunrep"><summary>'+r.unreported.length+' unreported difference'+(r.unreported.length===1?'':'s')+'</summary><ul>';
      r.unreported.forEach(function(d){ h+='<li>'+esc(d.name)+' (p. '+d.page+'): '+esc(d.golden||'blank')+' / '+esc(d.student||'blank')+' <span class="irule">('+esc(ruleName(d.rule))+')</span></li>'; });
      h+='</ul></details>';
    }
    h+='</section>';
  });
  instrReport.innerHTML=h;
  applyHandled();
  document.getElementById('icopy').addEventListener('click',copyReport);
  document.getElementById('iletterbtn').addEventListener('click',copyLetter);
}
/* checking a comment opens its words for editing; Write a comment adds a box under the button */
instrReport.addEventListener('change',function(e){
  if(e.target.classList && e.target.classList.contains('ipickbox')){ var pk=e.target.closest('.ipick'); pk.classList.toggle('on',e.target.checked); pk.querySelector('textarea').classList.toggle('hidden',!e.target.checked); }
  /* a comment written for several steps: the step chosen here is the one the letter uses */
  if(e.target.classList && e.target.classList.contains('istepsel')) e.target.closest('.ipick').querySelector('.ipickbox').dataset.step=e.target.value;
});
instrReport.addEventListener('click',function(e){
  var a=e.target.closest ? e.target.closest('.iaddlib') : null;
  if(a){ addLibLink(a);
    /* the comment written for this row is much like one the library has for the same step and form: say which, so it is not
       added twice (December 10 and 11) */
    var q=new URL(a.href).searchParams, text=q.get(LIBRARY_FORM.fields.comment)||'',
      like=text && instrLib ? similarComment(instrLib.lib.comments, caseShort(a.dataset.case), text, q.get(LIBRARY_FORM.fields.step), q.get(LIBRARY_FORM.fields.form)) : null;
    if(like && !window.confirm('The comment library already has a comment much like this one ('+(like.step?'Step '+like.step+', ':'')+(like.form||'no form')+'):\n\n"'+like.comment+'"\n\nTo use that one instead, click Cancel and check its box under the row, in More comments, or in Other comments. To add yours anyway, click OK.')) e.preventDefault();
    return; }
  var b=e.target.closest ? e.target.closest('.iwrite') : null; if(!b) return;
  var box=writeBox(b.dataset.case); b.parentNode.parentNode.insertBefore(box,b.parentNode.nextSibling); box.querySelector('textarea').focus();
});
/* Add to library takes the comment written for its row, and that comment's step, into the form (the last box with
   words). Kept current as the instructor types, so the link is right however it is opened. */
function addLibLink(a){
  var mine=Array.prototype.filter.call(a.closest('.isug').querySelectorAll('.icustom'),function(d){ return d.querySelector('textarea').value.trim(); }).pop();
  a.href=libraryFormLink({caseName:caseShort(a.dataset.case), form:a.dataset.form, line:a.dataset.line,
    step:mine ? mine.querySelector('select').value : '', comment:mine ? mine.querySelector('textarea').value.trim() : ''});
}
function refreshAddLib(e){
  var box=e.target.closest ? e.target.closest('.icustom') : null, sug=box && box.closest('.isug');
  if(sug) Array.prototype.forEach.call(sug.querySelectorAll('.iaddlib'),addLibLink);
}
instrReport.addEventListener('input',refreshAddLib);
instrReport.addEventListener('change',refreshAddLib);
/* the report as plain text, for notes or an email */
function reportText(){
  var s=studentLine(), out=['Audit Pup Instructor report','Counselor: '+s.who+(s.printed.length?' (printed '+s.printed.join(', ')+')':''),
    document.getElementById('icasestext') ? document.getElementById('icasestext').textContent : '',''];   /* not the review summary */
  reportOrder().forEach(function(f){
    if(f.err){ out.push(f.name+': '+f.err,''); return; }
    var r=f.result; out.push(caseShort(f.caseId)+': '+caseHeadline(r)); if(f.goldenChoices>1) out.push(goldenLine(f));
    r.missingPages.forEach(function(p){ out.push('  Missing page: '+p.name); });
    r.extraPages.forEach(function(p){ out.push('  Extra page: '+p.name+' (p. '+[p.page].concat(p.also).join(', ')+')'); });
    if(r.unidentified.length) out.push('  '+unknownTitle(r)+': '+unknownText(r));
    r.rows.forEach(function(d){ out.push('  '+d.name+' (p. '+d.page+(d.also.length?'; also p. '+d.also.join(', '):'')+')'+(d.label?', '+d.label:'')+': golden '+(d.golden||'blank')+'; counselor '+(d.student||'blank')+(d.mayVary?' (placement may vary)':'')); });
    if(r.unreported.length) out.push('  ('+r.unreported.length+' unreported differences not listed)');
    out.push('');
  });
  return out.join('\n');
}
function copyReport(){
  var txt=reportText(), done=function(){ var c=document.getElementById('icopied'); c.textContent='Report copied.'; c.classList.remove('hidden'); };
  try{ navigator.clipboard.writeText(txt).then(done,function(){ copyFallback(txt); done(); }); }catch(e){ copyFallback(txt); done(); }
}
function copyFallback(txt){ var t=document.createElement('textarea'); t.value=txt; document.body.appendChild(t); t.select(); try{ document.execCommand('copy'); }catch(e){} t.remove(); }

/* ----- the spot: a small picture of each difference's area on the counselor's page ----- */
async function drawSpots(){
  var imgs=Array.prototype.slice.call(instrReport.querySelectorAll('img.ispot')), order=reportOrder(), docs={}, pageCanvas={};
  for(var i=0;i<imgs.length;i++){
    var img=imgs[i], f=order[+img.dataset.f], d=f && f.result ? f.result.rows[+img.dataset.d] : null;
    if(!d || !f.bytes) continue;
    try{
      if(!docs[img.dataset.f]) docs[img.dataset.f]=await window.pdfjsLib.getDocument({data:new Uint8Array(f.bytes.slice(0)), isEvalSupported:false, verbosity:0}).promise;
      var key=img.dataset.f+'.'+d.page, pc=pageCanvas[key];
      if(!pc){ var pg=await docs[img.dataset.f].getPage(d.page), vp=pg.getViewport({scale:2}), cv=document.createElement('canvas');
        cv.width=vp.width; cv.height=vp.height; await pg.render({canvasContext:cv.getContext('2d'), viewport:vp}).promise; pc=pageCanvas[key]={cv:cv, vp:vp}; }
      /* the whole width of the page, from a little above the line to a little below it */
      var a=[0,pc.vp.convertToViewportPoint(0,d.y+24)[1]], b=[pc.cv.width,pc.vp.convertToViewportPoint(0,d.y-14)[1]];
      var w=Math.round(b[0]-a[0]), hgt=Math.round(b[1]-a[1]), out=document.createElement('canvas');
      out.width=Math.max(1,w); out.height=Math.max(1,hgt);
      var ctx=out.getContext('2d'); ctx.drawImage(pc.cv,a[0],a[1],w,hgt,0,0,w,hgt);
      var m=pc.vp.convertToViewportPoint(d.x-3,d.y+11), m2=pc.vp.convertToViewportPoint((d.xr||d.x+150)+3,d.y-4);
      ctx.strokeStyle='#b8892c'; ctx.lineWidth=3; ctx.strokeRect(m[0]-a[0],m[1]-a[1],Math.max(30,Math.min(w-(m[0]-a[0])-3,m2[0]-m[0])),30);
      /* the PDF page number in the corner, so the instructor can find the place in the PDF */
      var tag='PDF page '+d.page; ctx.font='bold 22px sans-serif'; var tw=ctx.measureText(tag).width+16;
      ctx.fillStyle='#2a2e35'; ctx.fillRect(w-tw,0,tw,30); ctx.fillStyle='#ffffff'; ctx.fillText(tag,w-tw+8,22);
      img.src=out.toDataURL('image/png');
    }catch(e){ img.alt='The line could not be drawn'; }
  }
  Object.keys(docs).forEach(function(k){ try{ docs[k].destroy(); }catch(e){} });
}

/* open in Instructor mode when it was left on in this browser */
(function(){ var on=false; try{ on=localStorage.getItem(INSTR_KEY)==='1'; }catch(e){} if(on) showInstructor(true); })();
