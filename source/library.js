/* Instructor mode's comment library: the one part that knows where comments come from. It reads the library (a Google
   Sheet published as CSV, or the copy built into this release), finds the comments for a report row, fills in the
   counselor's value, makes the Add to library link, and writes the feedback letter. Moving the library somewhere else
   later changes only this file. Pure functions, except loadLibrary(), which is given its network and storage. */

/* Where the library lives: the instructors' Google Sheet "Audit Pup comment library", published to the web as CSV
   (Carter, December 6). comments: the Comments tab; version: the Version tab (columns Version, Date); added: the Form
   Responses tab, where the Add to library form puts new comments (columns Timestamp, then the Comments tab's columns
   without Status: a new comment is Active). Set a link to '' and Audit Pup uses only the copy built into this release
   (LIBRARY_SNAPSHOT) and makes no network call. Google answers these links from docs.google.com and sends the browser on
   to a sheets.googleusercontent.com address, so the page's policy allows both (connect-src). */
var LIBRARY_SHEET='https://docs.google.com/spreadsheets/d/e/2PACX-1vShmV9cHum5kIJARsSQMw1cFxcHzkoDCTFi86Z94ndTyi0WyQz84P41Jxc288PzvDaX9uI8HgHWmVE8/pub';
var LIBRARY_SOURCE={ comments:LIBRARY_SHEET+'?gid=225978384&single=true&output=csv', version:LIBRARY_SHEET+'?gid=289661037&single=true&output=csv',
  added:LIBRARY_SHEET+'?gid=1584333285&single=true&output=csv' };
/* The Google Form "Add to library" that adds a comment (to the Form Responses tab). Set url to '' and Add to library is
   not shown. fields: the form's entry ids for the answers Audit Pup fills in, from the form's pre-filled link. */
var LIBRARY_FORM={ url:'https://docs.google.com/forms/d/e/1FAIpQLSdqwl0hc71BeBxXIcpGFGduwUnL6k_nwxBfpW81ws_qratAEQ/viewform',
  fields:{ caseName:'entry.229447433', step:'entry.406680667', form:'entry.979135167', line:'entry.551876375', comment:'entry.2071637180' } };
var LIBRARY_KEY='auditpup.library.v1';   /* the last copy read from the Sheet, kept in this browser */
var LIBRARY_COLUMNS=['Case','Step','Form','Line or box','Comment','Status'];

/* CSV as Google Sheets writes it: commas, double quotes around a cell that has a comma, quote or line break, "" for a quote */
function parseCsv(text){
  var rows=[], row=[], cell='', q=false, i=0, s=String(text||'').replace(/^\uFEFF/,'');
  for(;i<s.length;i++){ var ch=s.charAt(i);
    if(q){ if(ch==='"'){ if(s.charAt(i+1)==='"'){ cell+='"'; i++; } else q=false; } else cell+=ch; continue; }
    if(ch==='"') q=true;
    else if(ch===','){ row.push(cell); cell=''; }
    else if(ch==='\n' || ch==='\r'){ if(ch==='\r' && s.charAt(i+1)==='\n') i++; row.push(cell); rows.push(row); row=[]; cell=''; }
    else cell+=ch; }
  if(cell!=='' || row.length){ row.push(cell); rows.push(row); }
  return rows.filter(function(r){ return r.some(function(c){ return c.trim()!==''; }); });
}

/* The library from its CSV tabs: the Comments tab, the Version tab, and the Form Responses tab (comments added with the
   Add to library form, used as they are: no approval step). Columns are found by their header names, in any order; a row
   it cannot use is listed with the reason, never guessed at. Retired comments are left out. caseNames: the case names
   Audit Pup knows. Each comment has row (its row in its tab), tab ('' for the Comments tab, else 'Form Responses') and
   id (unique, in the order of the tabs). */
var LIBRARY_ADDED_TAB='Form Responses';
function readLibrary(commentsCsv, versionCsv, caseNames, addedCsv){
  var out={version:null, date:null, comments:[], bad:[], retired:0, error:null};
  var v=parseCsv(versionCsv||'');
  if(v.length>1){ var vh=v[0].map(function(h){ return h.trim().toLowerCase(); });
    out.version=(v[1][vh.indexOf('version')]||'').trim()||null; out.date=(v[1][vh.indexOf('date')]||'').trim()||null; }
  var names={}; (caseNames||[]).forEach(function(n){ names[n.toLowerCase()]=n; });
  var readTab=function(rows, tab, idFrom){
    var head=rows[0].map(function(h){ return h.trim().toLowerCase(); }), col={};
    LIBRARY_COLUMNS.forEach(function(c){ col[c]=head.indexOf(c.toLowerCase()); });
    var lost=LIBRARY_COLUMNS.filter(function(c){ return col[c]<0 && c!=='Status'; });
    if(lost.length) return 'The comment library'+(tab ? '\'s '+tab+' tab' : '')+' has no column named '+lost.join(', ')+'.';
    rows.slice(1).forEach(function(r,i){
      var get=function(c){ return col[c]<0 ? '' : String(r[col[c]]||'').replace(/\s+/g,' ').trim(); };
      var c={id:idFrom+i+2, row:i+2, tab:tab, caseName:names[get('Case').toLowerCase()]||null, step:get('Step').toUpperCase(), form:get('Form'), line:get('Line or box'),
        comment:get('Comment'), status:get('Status')||'Active'};
      if(/^retired$/i.test(c.status)){ out.retired++; return; }
      if(!c.caseName){ out.bad.push({row:c.row, tab:tab, why:get('Case') ? 'unknown case "'+get('Case')+'"' : 'no case'}); return; }
      if(!c.comment){ out.bad.push({row:c.row, tab:tab, why:'no comment'}); return; }
      out.comments.push(c);
    });
    return null;
  };
  var rows=parseCsv(commentsCsv||'');
  if(!rows.length){ out.error='The comment library is empty.'; return out; }
  out.error=readTab(rows, '', 0);
  var added=parseCsv(addedCsv||'');   /* a Form Responses tab with only its header (no comment added yet) is normal */
  if(!out.error && added.length) out.error=readTab(added, LIBRARY_ADDED_TAB, 100000);
  if(out.error) out.comments=[];
  return out;
}
/* "Row 12", or "Form Responses row 3" for a comment added with the form */
function libRowName(x){ return x.tab ? x.tab+' row '+x.row : 'Row '+x.row; }

/* How a comment is matched to a report row (December 2, from MP's and JD's reviews). Words are numbers and words of
   4 or more letters; dates become one word (09-08-1951 and 9/8/1951 are the same), and so do SSNs. A comment's word that is in the
   difference itself (in one value and not the other) counts 3; a topic word counts 2 (ROUTING, ACCOUNT and DIRECT for a
   bank number, SSN, BIRTH, DATE, ADDRESS, STATE for a CA that differs, CHECKED for a box that is ticked on one side,
   MIDDLE and INITIAL for a middle initial, OCCUPATION for the occupation by the signature); a
   word elsewhere in the row counts 1. Same form: 1 more, 3 more when the comment's line or box is the row's line, 2 more
   for a comment with no line, or a Whole page comment on a missing or extra page (on a line of the page it does not
   outrank a comment about that line). A comment on another form counts only when it names the difference or its topic. */
var LIB_SKIP={FORM:1,LINE:1,LINES:1,BOXES:1,ENTER:1,ENTERED:1,SHOULD:1,THIS:1,THAT:1,WITH:1,FROM:1,WAS:1,NOT:1,THE:1,TAXSLAYER:1,
  RETURN:1,PAPER:1,AMOUNT:1,FORGOT:1,BECAUSE:1,SINCE:1,THERE:1,WHICH:1,THEY:1,THEIR:1,HAVE:1,WHOLE:1,PAGE:1,WERE:1,BEEN:1,
  INTO:1,ALSO:1,ONLY:1,WHEN:1,WHAT:1,EVEN:1,SAYS:1,NOTE:1,NOTES:1,ANSWER:1,SHEET:1,STEP:1,PROBLEM:1,INTERVIEW:1,CORRECT:1,
  INCORRECT:1,WRONG:1,TYPO:1,BOX:1,NUMBER:1};
function libWords(s){
  s=String(s||'').toUpperCase().replace(/(\d),(\d)/g,'$1$2')
    .replace(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/g,function(m,a,b,y){ return 'D'+(+a)+'X'+(+b)+'X'+y; })
    .replace(/\b(\d{3})-(\d{2})-(\d{4})\b/g,'$1$2$3');
  return s.split(/[^A-Z0-9]+/).filter(Boolean);
}
function libTopics(words){
  var s=' '+words.join(' ')+' ', out=[];
  if(/ RTN | ROUTING | ACCOUNT /.test(s) || / \d{9} \d{5,} /.test(s)) out.push('ROUTING','ACCOUNT','DIRECT');
  else if(/ \d{9} /.test(s)) out.push('SSN');
  if(/BIRTH/.test(s)) out.push('BIRTH');
  if(/ D\d+X\d+X\d{4} /.test(s)) out.push('DATE');
  if(/ADDRESS| CITY /.test(s)) out.push('ADDRESS');
  return out;
}
function libScore(c, row, form){
  var g=libWords(row.golden), st=libWords(row.student), label=libWords(row.label), inG={}, inS={}, diff={}, topic={}, near={};
  g.forEach(function(w){ inG[w]=1; }); st.forEach(function(w){ inS[w]=1; });
  g.forEach(function(w){ if(!inS[w]) diff[w]=1; }); st.forEach(function(w){ if(!inG[w]) diff[w]=1; });
  [label,g,st].forEach(function(ws){ libTopics(ws).forEach(function(t){ topic[t]=1; }); ws.forEach(function(w){ near[w]=1; }); });
  if(diff.CA) topic.STATE=1;
  /* two kinds of row that only a comment about them fits (an instructor's review, December 13): a middle initial added or
     left out (every word that differs is one letter), and the occupation printed by the signature (Form 1040 or 540:
     the label is the signature line). A comment that shares only an ordinary word with the row is not offered for them. */
  var dw=Object.keys(diff), kind=false;
  var named=function(ws){ return ws.some(function(w){ return /^[A-Z]{2,}$/.test(w); }); };
  if(dw.length && named(g) && named(st) && dw.every(function(w){ return /^[A-Z]$/.test(w); })){ topic.MIDDLE=topic.INITIAL=topic.INITIALS=1; kind=true; }
  if(/ (SIGNATURE|SIGN|OCCUPATION) /.test(' '+label.join(' ')+' ') && dw.some(function(w){ return /^[A-Z]{4,}$/.test(w); })){ topic.OCCUPATION=1; kind=true; }
  var gv=String(row.golden||'').trim(), sv=String(row.student||'').trim();
  if((gv==='X' && !sv) || (sv==='X' && !gv)){ topic.CHECKED=1; topic.CHECK=1; }
  var same=!!c.form && c.form.toLowerCase()===form, score=0, hit=false, nearHit=false, seen={};
  libWords(c.line+' '+c.comment).forEach(function(w){
    if(seen[w] || LIB_SKIP[w]) return; seen[w]=1;
    var num=/^\d+$/.test(w); if(num ? w.length<3 : (w.length<4 && w!=='SSN')) return;
    if(diff[w]){ score+=3; hit=true; } else if(topic[w]){ score+=2; hit=true; } else if(near[w]){ score+=1; nearHit=true; }
  });
  var n=lineNumberOf(row.label), cl=(/^(?:Lines?|Box(?:es)?)\s+(\d{1,2}[a-z]?)/i.exec(c.line)||[])[1];
  var lineHit=false;
  if(same){ score+=1; if(n && cl && cl.toLowerCase()===n.toLowerCase()){ score+=3; lineHit=true; } if(!c.line || (/^whole page$/i.test(c.line) && /^whole page$/i.test(String(row.label||'')))) score+=2; }
  else if(c.form && (' '+gv+' '+sv+' ').toUpperCase().indexOf(c.form.toUpperCase())>=0){ score+=3; hit=true; }
  /* a comment is offered only when one of its words is in the row, or it names this line of this form, or it is about the
     whole page or a whole part of it (Section A, Part II). Being on the same form is not enough when the comment names
     another line or topic (Carter, December 8: the direct debit comment on an address row). */
  var general=!c.line || /^(whole page|(section|part) [a-z0-9]+)$/i.test(String(c.line).trim());
  return {c:c, score:(hit || lineHit || (!kind && same && (nearHit || general))) ? score : 0, same:same};
}
/* The library's comments for one report row. row: {name, label, golden, student} as compare.js makes it.
   top: the best match (two when they tie), only when a comment really matches: 2 or more on the row's form (1 when the
   form has only one comment), 4 or more on another form. more: the other matches, then the form's other comments. */
/* The same comment written for several steps (the 1099-R state boxes, once per 1099-R step) is offered once, with all its
   steps: each copy keeps its step so the letter can say where the mistake was (Carter, December 5: coaching needs the
   step). Returns the list with later copies left out and, on the first, the steps of every copy in all (default list). */
function sameOnce(list, all){
  var key=function(c){ return String(c.comment).trim().toLowerCase(); }, steps={}, seen={};
  (all||list).forEach(function(c){ var k=key(c); (steps[k]=steps[k]||[]).indexOf(c.step)<0 && steps[k].push(c.step); });
  return list.filter(function(c){ var k=key(c); if(seen[k]) return false; seen[k]=1; return true; }).map(function(c){
    var st=steps[key(c)].slice().sort(function(a,b){ return stepOrder(a)-stepOrder(b); });
    if(st.length<2) return c;
    var o={}; for(var p in c) o[p]=c[p]; o.steps=st; return o; });
}
function suggestionsFor(lib, caseName, row){
  var form=String(row.name||'').toLowerCase();
  var mine=lib.comments.filter(function(c){ return c.caseName===caseName; });
  var onForm=mine.filter(function(c){ return c.form && c.form.toLowerCase()===form; });
  var order=function(a,b){ return b.score-a.score || stepOrder(a.c.step)-stepOrder(b.c.step) || a.c.id-b.c.id; };
  var scored=mine.map(function(c){ return libScore(c,row,form); }).sort(order);
  var once={}, firsts=scored.filter(function(x){ var k=String(x.c.comment).trim().toLowerCase(); if(once[k]) return false; once[k]=1; return true; });
  var good=firsts.filter(function(x){ return x.score>=(x.same ? (onForm.length<=1 ? 1 : 2) : 4); });
  var top=good.filter(function(x){ return x.score===good[0].score; }).slice(0,2);
  var used={}; top.forEach(function(x){ used[x.c.id]=1; });
  var more=good.filter(function(x){ return !used[x.c.id]; }).concat(firsts.filter(function(x){ return x.same && x.score<(onForm.length<=1 ? 1 : 2); }));
  var topList=sameOnce(top.map(function(x){ return x.c; }),mine), shown={};
  topList.forEach(function(c){ shown[String(c.comment).trim().toLowerCase()]=1; });
  return {top:topList, more:sameOnce(more.map(function(x){ return x.c; }),mine).filter(function(c){ return !shown[String(c.comment).trim().toLowerCase()]; })};
}
/* The format check (Carter, December 4: a comment entered the wrong way must never go silent). Every library row that
   Audit Pup could use, checked against what the reports can show. known: per case name, {steps:[step ids],
   forms:{report form name: {line or box number: true}}}, made by libraryKnown() from the golden files.
   Returns [{row, tab, caseName, level, problem}] in row order; a row can have several. level 'fix': the comment is used the
   wrong way or never matches. A line number the golden form does not show as text is not flagged: some forms print
   their numbers in a font Audit Pup cannot read, and the comment still matches by its words (Carter, December 5). */
var LIB_STATUSES={active:1,'check before use':1,retired:1};
function checkLibrary(lib, known){
  var out=[], seen={};
  var add=function(c,why,level){ out.push({row:c.row, tab:c.tab, caseName:c.caseName, level:level||'fix', problem:why}); };
  lib.comments.forEach(function(c){
    var k=known[c.caseName]||{steps:[], forms:{}};
    if(c.status && !LIB_STATUSES[c.status.toLowerCase()]) add(c,'Status "'+c.status+'" is not Active, Check before use or Retired, so it is used as Active.');
    if(c.step && k.steps.indexOf(c.step)<0) add(c,'Step "'+c.step+'" is not one of the steps Audit Pup knows for '+c.caseName+' ('+k.steps.join(', ')+'), so the letter shows it as "Step '+c.step+'" with no step name, after the known steps.');
    if(c.form){
      var names=Object.keys(k.forms), hit=names.filter(function(n){ return n.toLowerCase()===c.form.toLowerCase(); })[0];
      if(!hit){
        /* a form the golden file does not print is normal (an extra form, or a mistake the PDF cannot show): the comment
           is listed under Other comments. Only a name that is probably a misspelled golden form is a problem. */
        var near=names.filter(function(n){ return libNearName(n,c.form); });
        if(near.length) add(c,'Form "'+c.form+'" is not a form in the '+c.caseName+' golden file, so it is never suggested on a report row, only listed under Other comments. Did you mean '+
          near.map(function(n){ return '"'+n+'"'; }).join(' or ')+'?');
      }
    }
    var lb=String(c.line||'');
    if(/^\d{1,2}[a-z]?$/i.test(lb)) add(c,'Line or box "'+lb+'" has no word in front: write "Line '+lb+'" or "Box '+lb+'", so it can match the report line.');
    if(/\$\s*x{1,2}(?!x)|(^|[^$])\bx{3,}\b/i.test(c.comment)) add(c,'The counselor\'s value is written as $xxxx (a dollar sign and at least three x\'s); this comment has a different spelling, so it is not filled in.');
    var key=[c.caseName,c.step,c.form,lb,c.comment].join('|').toLowerCase();
    var twice=!!seen[key];
    if(twice) add(c,'Same as '+seen[key]+': the comment would be suggested twice.'); else seen[key]=libRowName(c).replace(/^Row/,'row');
    /* a comment sent with the Add to library form that says much the same as one the library has (December 10: three of six
       did): checked only for new comments, so the instructors decide which one to keep */
    if(!twice && c.tab===LIBRARY_ADDED_TAB){ var like=similarComment(lib.comments.filter(function(o){ return o!==c; }), c.caseName, c.comment, c.step, c.form);
      if(like) add(c,'Much like '+libRowName(like).replace(/^Row/,'row')+' ('+(like.step?'Step '+like.step+', ':'')+(like.form||'no form')+'): "'+like.comment.slice(0,70)+(like.comment.length>70?'...':'')+'" If it says the same thing, delete one of them, so the comment is not offered twice.','note'); }
  });
  return out;
}
/* The library comment for a case most like a comment's words, or null: share of the words the two have in common (numbers and
   words of three letters or more, without the most common words, dollar amounts and $xxxx, since the library fills $xxxx in
   with the counselor's value) at least 0.7. Used for new comments only. Only a comment for the same step and the same form
   is a repeat (an instructor, December 11: the same words for another step, or on the Return summary as well as the 1099-R
   where the mistake can be caught too, are meant): step and form compared without case, blank the same as blank. */
var LIB_COMMON=libSet('the and for was were are this that with you your from not but have has had its it be on in of to a an is as at by or if so no do did does should would could will can been than then there their they them which what when where who why how into out only also any all each per');
function libSet(t){ var o={}; String(t).split(' ').forEach(function(w){ o[w]=1; }); return o; }
function libWordSet(t){ var o={}; String(t||'').toLowerCase().replace(/[^a-z0-9$ ]+/g,' ').split(/\s+/).forEach(function(w){ if((w.length>=3 || /\d/.test(w)) && w.charAt(0)!=='$' && !/^x{3,}$/.test(w) && !(LIB_COMMON && LIB_COMMON[w])) o[w]=1; }); return o; }
function libSimilarity(a,b){ var A=libWordSet(a), B=libWordSet(b), na=Object.keys(A).length, nb=Object.keys(B).length, n=0;
  if(!na || !nb) return 0; Object.keys(A).forEach(function(w){ if(B[w]) n++; }); return n/(na+nb-n); }
/* step or form null (not known yet: Add to library fills in the form and line, and the instructor picks the step in the
   Google Form) matches any; a blank step or form ('') matches only a blank one. */
function similarComment(comments, caseName, text, step, form){
  var best=null, score=0.7, same=function(a,b){ return String(a||'').trim().toLowerCase()===String(b||'').trim().toLowerCase(); };
  comments.forEach(function(o){ if(o.caseName!==caseName || (step!=null && !same(o.step,step)) || (form!=null && !same(o.form,form))) return;
    var x=libSimilarity(text,o.comment); if(x>=score){ score=x; best=o; } });
  return best;
}
/* A form name that is probably what was meant. Both names are compared without "Form", "(Form 1040)" and "(540)", with Sch
   and Sched read as Schedule and hyphens dropped ("Sch E" and "Schedule E (Form 1040)", "CA 540" and "CA Form 540", "W2"
   and "Form W-2"); then word by word, where a word of letters only may be an abbreviation of three letters or more
   ("Sched A") or, from four letters, at most two letters off ("Shedule A"). A word with a digit, and a short word such as
   the A in Schedule A, must be the same: never another form ("1040" is not "Schedule 8812 (Form 1040)" or "Form 1040-V"). */
function libFormWords(n){
  return String(n).toLowerCase().replace(/\((form 1040|540)\)/g,' ').replace(/-/g,'').split(/[^a-z0-9%]+/).filter(function(w){ return w && w!=='form'; })
    .map(function(w){ return w==='sch'||w==='sched' ? 'schedule' : w; });
}
function libWordNear(k, w){
  if(k===w) return true;
  if(/\d/.test(k) || /\d/.test(w) || Math.min(k.length,w.length)<3) return false;
  if(k.indexOf(w)===0 || w.indexOf(k)===0) return true;
  if(Math.min(k.length,w.length)<4 || Math.abs(k.length-w.length)>2) return false;
  var d=[]; for(var i=0;i<=k.length;i++){ d[i]=[i]; for(var j=1;j<=w.length;j++) d[i][j]=i ? Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(k[i-1]===w[j-1]?0:1)) : j; }
  return d[k.length][w.length]<=2;
}
function libNearName(known, typed){
  var wa=libFormWords(known), wb=libFormWords(typed);
  return wa.length>0 && wa.length===wb.length && wb.every(function(w,i){ return libWordNear(wa[i],w); });
}
/* What the format check knows about each case: its steps, and each form the golden file prints with the line and box
   numbers on it. cases: [{short, steps:[{id}]}]; pagesOf(case): the golden file's pages ({form, items}), or null. */
function libraryKnown(cases, pagesOf){
  var known={};
  cases.forEach(function(c){
    var k={steps:(c.steps||[]).map(function(s){ return s.id; }), forms:{}};
    (pagesOf(c)||[]).forEach(function(p){ var n=shownName(p), f=k.forms[n]||(k.forms[n]={});
      p.items.forEach(function(i){ String(i.s).split(/\s+/).forEach(function(w){ w=w.replace(/[.:)]+$/,''); if(/^\d{1,2}[a-z]?$/i.test(w)) f[w.toLowerCase()]=true; }); }); });
    known[c.short]=k;
  });
  return known;
}

/* The case's comments that are not tied to any form in this report: the PDF cannot show them, or nothing on that form differs */
function otherComments(lib, caseName, formsInReport){
  var on={}; formsInReport.forEach(function(f){ on[String(f).toLowerCase()]=1; });
  var mine=lib.comments.filter(function(c){ return c.caseName===caseName; });
  return sameOnce(mine.filter(function(c){ return !(c.form && on[c.form.toLowerCase()]); })
    .sort(function(a,b){ return stepOrder(a.step)-stepOrder(b.step) || a.id-b.id; }), mine);
}
/* Step letters in order: A, B, ..., R, R2, S */
function stepOrder(s){ var m=/^([A-Z])(\d*)$/.exec(s||''); return m ? (m[1].charCodeAt(0)-64)*10+(+m[2]||0) : 999; }

/* A comment's $xxxx filled in with the counselor's value (a number gets commas: 970 becomes $970, 1520 becomes $1,520) */
function fillValue(text, value){
  if(!/\$x{3,}/i.test(text)) return text;
  var v=String(value==null?'':value).trim(), n=v.replace(/[$,]/g,'');
  var shown=v==='' ? 'blank' : (/^-?\d+(\.\d+)?$/.test(n) ? '$'+(+n).toLocaleString('en-US') : v);
  return text.replace(/\$x{3,}/ig, shown);
}

/* The Add to library link: the Google Form with the case, form and line already filled in, and the step and comment
   when the instructor wrote one for that row (Carter, December 6); null when the form is not set */
function libraryFormLink(what){
  if(!LIBRARY_FORM.url) return null;
  var f=LIBRARY_FORM.fields, q=[];
  /* the row's printed label becomes "Line 19" (its line number), the form the line matching reads; else left for the instructor */
  var n=lineNumberOf(what.line), line=n ? 'Line '+n : '';
  [['caseName',what.caseName],['step',what.step],['form',what.form],['line',line],['comment',what.comment]].forEach(function(p){
    if(f[p[0]] && p[1]) q.push(encodeURIComponent(f[p[0]])+'='+encodeURIComponent(p[1])); });
  return LIBRARY_FORM.url+(LIBRARY_FORM.url.indexOf('?')<0?'?':'&')+'usp=pp_url'+(q.length?'&'+q.join('&'):'');
}

/* The library to use, and what the report header says about it. Tries the Sheet (when LIBRARY_SOURCE is set), then the
   last copy saved in this browser, then the copy built into the release. getText(url) returns a Promise of the text;
   store is localStorage or a stand-in; snapshot is LIBRARY_SNAPSHOT. Never fails: the built-in copy is always there.
   fromFile: the page was opened from a file (a downloaded copy). Google answers the Sheet's links for a website, never
   for a file, so a downloaded copy does not ask and says why (Carter, December 6). */
function loadLibrary(getText, store, snapshot, caseNames, now, fromFile){
  var built=readLibrary(snapshot.comments, snapshot.version, caseNames, snapshot.added);
  var saved=null; try{ saved=JSON.parse(store.getItem(LIBRARY_KEY)||'null'); }catch(e){ saved=null; }
  var savedLib=saved && saved.comments ? readLibrary(saved.comments, saved.version, caseNames, saved.added) : null;
  var fallback=function(why){
    var use=savedLib && !savedLib.error ? {lib:savedLib, from:'saved', readAt:saved.readAt} : {lib:built, from:'built-in', readAt:null};
    var copy=libraryName(use.lib)+(use.from==='saved' ? ', saved in this browser,' : ', built into this version of Audit Pup,')+' which may be out of date.';
    use.warning=why==='file' ? 'This copy of Audit Pup was opened from a file on this computer, and Google lets only the Audit Pup website read the comment library. Using '+copy+' Open Instructor mode on the website for the latest comments.' :
      why ? 'The comment library could not be reached. Using '+copy : null;
    return use; };
  if(!LIBRARY_SOURCE.comments) return Promise.resolve(fallback(null));
  if(fromFile) return Promise.resolve(fallback('file'));
  var opt=function(u){ return u ? getText(u) : Promise.resolve(''); };
  return Promise.all([getText(LIBRARY_SOURCE.comments), opt(LIBRARY_SOURCE.version), opt(LIBRARY_SOURCE.added)])
    .then(function(t){
      var lib=readLibrary(t[0], t[1], caseNames, t[2]);
      if(lib.error) return fallback(lib.error);
      var before=(savedLib && !savedLib.error ? savedLib : built).comments.length, res={lib:lib, from:'sheet', readAt:now||Date.now(), warning:null};
      if(lib.comments.length < before*0.7) res.warning='The comment library has far fewer comments than before ('+lib.comments.length+', was '+before+'). Check the Sheet before using it.';
      try{ store.setItem(LIBRARY_KEY, JSON.stringify({comments:t[0], version:t[1], added:t[2], readAt:res.readAt})); }catch(e){}
      return res; },
      function(){ return fallback('unreachable'); });
}
/* "version 7 (December 2, 2026)" */
function libraryName(lib){
  var d=lib.date && /^\d{4}-\d{2}-\d{2}$/.test(lib.date) ? new Date(lib.date+'T12:00:00').toLocaleDateString('en-US',{month:'long', day:'numeric', year:'numeric'}) : lib.date;
  return 'version '+(lib.version||'unknown')+(d?' ('+d+')':'');
}

/* The feedback letter: the chosen comments grouped by case (alphabetical) and step (in order), in the style of the
   instructors' comments document. picks: [{caseName, step, stepName, text}] */
function feedbackLetter(who, picks){
  var out=['Homework Problem Review','Counselor: '+who,''], byCase={};
  picks.forEach(function(p){ (byCase[p.caseName]=byCase[p.caseName]||[]).push(p); });
  Object.keys(byCase).sort().forEach(function(cn){
    out.push(cn+':');
    var steps={}, list=[];
    byCase[cn].forEach(function(p){ if(!steps[p.step]){ steps[p.step]={step:p.step, name:p.stepName, items:[]}; list.push(steps[p.step]); } if(steps[p.step].items.indexOf(p.text)<0) steps[p.step].items.push(p.text); });   // the same comment chosen for two rows of a step (one mistake shown on two forms) is written once
    list.sort(function(a,b){ return stepOrder(a.step)-stepOrder(b.step); });
    list.forEach(function(s){ out.push(s.name || (s.step ? 'Step '+s.step : 'Other comments')); s.items.forEach(function(t){ out.push('\t'+t); }); out.push(''); });
  });
  if(!picks.length) out.push('No comments chosen.');
  return out.join('\n').replace(/\n+$/,'\n');
}
