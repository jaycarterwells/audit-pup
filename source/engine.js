/* Audit Pup reading engine. Pure functions with no page or browser use: they read amounts from the text of TaxSlayer PDF pages
   and match them to an answer key. build_html.js puts this file into the page; tests/engine.js loads it in Node without a browser. */
function parseNum(str){
  if(str==null) return null;
  var s=String(str).replace(/\s+/g,'');
  if(s==='.'||s==='') return null;
  var neg=/^\(.*\)$/.test(s)||/^-/.test(s);
  s=s.replace(/[()$,-]/g,'');
  var m=s.match(/^(\d+)(?:\.(\d{2}))?$/);
  if(!m) return null;
  var v=parseInt(m[1],10);
  return neg?-v:v;
}

function isMoney(s){ return parseNum(s)!==null && s!=='00' && s!=='.'; }


function rowsOf(items,tol){
  tol=tol||4;
  var sorted=items.slice().sort(function(a,b){return b.y-a.y||a.x-b.x;});
  var out=[];
  sorted.forEach(function(it){
    var r=null;
    for(var i=0;i<out.length;i++){ if(Math.abs(out[i].y-it.y)<=tol){r=out[i];break;} }
    if(!r){ r={y:it.y,items:[]}; out.push(r); }
    r.items.push(it); r.y=(r.y*(r.items.length-1)+it.y)/r.items.length;
  });
  out.forEach(function(r){ r.items.sort(function(a,b){return a.x-b.x;}); r.text=r.items.map(function(i){return i.s;}).join(' '); });
  return out;
}

function caValue(pages,form,token,valueMin,tokXMin,tokXMax,tol){
  tokXMin=tokXMin||0; tokXMax=tokXMax||470; tol=tol||9;
  var sawLine=false;
  for(var p=0;p<pages.length;p++){ if(pages[p].form!==form) continue;
    var toks=pages[p].items.filter(function(it){return it.s===token && it.x>=tokXMin && it.x<=tokXMax;});
    if(toks.length) sawLine=true;
    var vals=pages[p].items.filter(function(it){return it.x>=valueMin && isMoney(it.s);});
    var best=null;
    toks.forEach(function(t){ vals.forEach(function(v){
      var dy=Math.abs(v.y-t.y);
      if(dy<=tol && (!best||dy<best.dy||(dy===best.dy && v.x>best.v.x))) best={dy:dy,v:v};
    });});
    if(best) return parseNum(best.v.s);
  }
  return sawLine?null:undefined;   /* line printed but empty = blank; line not found = undefined */
}

/* N1 helpers: filing status box checked on the 1040, and the dependent row in TaxSlayer's client summary */
function filingStatus(pages){
  var re=/^(Single|Married filing jointly|Married filing separately|Head of household|Qualifying surviving spouse)/;
  for(var p=0;p<pages.length;p++){ if(pages[p].form!=='fed') continue;
    var its=pages[p].items, labels=its.filter(function(i){return re.test(i.s);}), xs=its.filter(function(i){return i.s==='X'||i.s==='x';});
    for(var a=0;a<labels.length;a++) for(var b=0;b<xs.length;b++){
      var gap=labels[a].x-xs[b].x;
      if(Math.abs(xs[b].y-labels[a].y)<=4 && gap>0 && gap<30) return labels[a].s.match(re)[1];
    }
  }
  for(var q=0;q<pages.length;q++){ var rs=rowsOf(pages[q].items,4);
    for(var i=0;i<rs.length;i++){ var m=rs[i].text.match(/^STATUS\s*:\s*([A-Z ]+)$/);
      if(m){ var t=m[1].trim().toLowerCase(); return t.charAt(0).toUpperCase()+t.slice(1); } } }
  return null;
}

function dependentInfo(pages,first){
  var re=/^(.+?)\s+\d{2}\/\d{2}\/\d{4}\s+\d+\s+\S+\s+([A-Z][A-Z ]*?)\s+(\d{1,2})$/;
  for(var p=0;p<pages.length;p++){ var rs=rowsOf(pages[p].items,4);
    for(var i=0;i<rs.length;i++){ var m=rs[i].text.match(re);
      if(m && m[1].toUpperCase().indexOf(first)===0) return {name:m[1], rel:m[2], months:parseInt(m[3],10)}; } }
  for(var q=0;q<pages.length;q++){ if(pages[q].form!=='fed') continue;
    if(pages[q].items.some(function(i){return i.s.toUpperCase()===first;})) return {name:first, rel:null, months:null}; }
  return null;
}

/* Identify the form on a page from its printed header. Any page we do not
   recognize is marked 'other' and ignored, so extra or new forms are harmless. */
function classifyPage(items){
  var lead=items.slice(0,14).map(function(i){return i.s;}).join(' ').replace(/\s+/g,' ');
  if(/^\d{7} (Side \d+ )?Form 540 \d{4}/.test(lead)) return 'ca540';
  if(/^\d{7} (Side \d+ )?FTB 3514 \d{4}/.test(lead)) return 'ca3514';
  if(/^Form 1040(-SR)?\b.{0,24}U\.S\. (Individual )?Income Tax Return/.test(lead)) return 'fed';
  if(/^Form 1040(-SR)? \(\d{4}\) Page \d/.test(lead)) return 'fed';
  var sch=lead.match(/^SCHEDULE ([123A]) \(Form 1040\)/)||lead.match(/^Schedule ([123A]) \(Form 1040\) \d{4} Page \d/);
  if(sch) return 'sch'+sch[1];
  if(/^Form 8880 Department of the Treasury/.test(lead)) return 'f8880';
  /* Schedule CA (540): every side starts with its 7-digit code, side number, and title, in either order */
  if(/^\d{7} Side \d+ Schedule CA \(540\) \d{4}/.test(lead) || /^Schedule CA \(540\) \d{4} Side \d+ \d{7}/.test(lead)) return 'schCA';
  return 'other';
}

/* Generic reader for IRS forms whose amount sits just right of a line-number box (Form 1040 boxes,
   Schedules 1, 2, 3, A, Form 8880). The box label is found by its exact text inside the box column
   (x from xMin to xMax). If the same box appears more than once with different amounts, the line is
   reported as unread rather than guessed. Returns a number, null (box printed but empty), or
   undefined (box not found). */
/* vMin, vMax (optional): the amount must be in that column (Schedule CA prints columns A, B, and C on one row) */
function boxValue(pages,form,token,xMin,xMax,vMin,vMax){
  xMin=xMin||370; xMax=xMax||500;
  var saw=false, vals=[];
  for(var p=0;p<pages.length;p++){ if(pages[p].form!==form) continue;
    var its=pages[p].items;
    its.forEach(function(t){
      if(t.s!==token || t.x<xMin || t.x>xMax) return;
      saw=true;
      var row=its.filter(function(i){ return Math.abs(i.y-t.y)<=4 && (vMin!=null ? (i.x>=vMin && i.x<=vMax) : (i.x>t.x+3 && i.x<t.x+140)) && isMoney(i.s); });
      row.sort(function(a,b){return a.x-b.x;});
      vals.push(row.length?parseNum(row[row.length-1].s):null);
    });
  }
  if(!saw) return undefined;
  var nums=vals.filter(function(v){return v!==null;});
  if(!nums.length) return null;
  return nums.every(function(v){return v===nums[0];}) ? nums[0] : undefined;
}

/* The taxpayer's Identity Protection PIN, printed one digit per box beside the 1040 signature line */
function ipPin(pages){
  for(var p=0;p<pages.length;p++){ if(pages[p].form!=='fed') continue;
    var its=pages[p].items, lab=its.filter(function(i){return i.s==='Protection PIN, enter it here';})[0];
    if(!lab) continue;
    var d=its.filter(function(i){ return /^\d$/.test(i.s) && i.x>lab.x+30 && i.x<lab.x+120 && i.y<lab.y && i.y>lab.y-18; });
    d.sort(function(a,b){return a.x-b.x;});
    return d.map(function(i){return i.s;}).join('');
  }
  return null;
}

/* The child tax credit box of the dependent whose first name starts with first, read from that dependent's own column
   (never the first column: dependents can be entered in any order). null when the dependents section is not found,
   false when that dependent is not listed. */
function dependentCTC(pages,first){
  var d=dependentCredits(pages); if(!d) return null;
  var f=d.filter(function(x){ return x.name.toUpperCase().indexOf(first)===0; })[0];
  return f ? f.ctc : false;
}

/* The dependents on Form 1040 (or 1040-SR) page 1, with their credit boxes: one column per dependent, the first name
   (with middle initial) on the "First name" row, and on the credits row an X just left of "Child" (child tax credit)
   or "Credit for" (credit for other dependents). null when the dependents section is not found. */
function dependentCredits(pages){
  for(var p=0;p<pages.length;p++){ if(pages[p].form!=='fed') continue;
    var its=pages[p].items, lab=its.filter(function(i){ return i.s==='First name'; })[0];
    if(!lab) continue;
    var names=its.filter(function(i){ return Math.abs(i.y-lab.y)<=3 && i.x>lab.x+20 && /^[A-Z][A-Z' -]*$/.test(i.s); }).sort(function(a,b){return a.x-b.x;});
    /* "Child" and "tax" print as one item or two, depending on how the PDF was made */
    var child=its.filter(function(i){ return (i.s==='Child' || i.s==='Child tax') && i.y<lab.y; }).sort(function(a,b){return a.x-b.x;});
    var other=its.filter(function(i){ return i.s==='Credit for' && i.y<lab.y; }).sort(function(a,b){return a.x-b.x;});
    var xed=function(l){ return !!l && its.some(function(i){ return /^[xX]$/.test(i.s) && Math.abs(i.y-l.y)<=8 && i.x<l.x && i.x>=l.x-16; }); };
    return names.map(function(n,k){ return {name:n.s, ctc:xed(child[k]), odc:xed(other[k])}; });
  }
  return null;
}
/* The taxpayer's first name and middle initial, as printed under "Your first name and middle initial" */
function taxpayerName(pages){
  for(var p=0;p<pages.length;p++){ if(pages[p].form!=='fed') continue;
    var its=pages[p].items, lab=its.filter(function(i){ return /^Your first name/.test(i.s); })[0];
    if(!lab) continue;
    var v=its.filter(function(i){ return i.y<lab.y && i.y>lab.y-20 && i.x>=lab.x-10 && i.x<lab.x+180; }).sort(function(a,b){return a.x-b.x;});
    return v.length ? v.map(function(i){return i.s;}).join(' ') : null;
  }
  return null;
}

/* The taxpayer's last name, as printed under the first "Last name" label of the Form 1040 (the spouse's comes below it) */
function taxpayerLastName(pages){
  for(var p=0;p<pages.length;p++){ if(pages[p].form!=='fed') continue;
    var its=pages[p].items, labs=its.filter(function(i){ return /^Last name/.test(i.s); }).sort(function(a,b){return b.y-a.y;}), lab=labs[0];
    if(!lab) continue;
    var v=its.filter(function(i){ return i.y<lab.y && i.y>lab.y-20 && i.x>=lab.x-10 && i.x<lab.x+200; }).sort(function(a,b){return a.x-b.x;});
    return v.length ? v.map(function(i){return i.s;}).join(' ') : null;
  }
  return null;
}
/* Which case a printout is for: the one case whose lastName is the 1040's last name, else null (the page keeps the
   case the counselor picked). The tests prove every case printout names its own case. */
function caseOfPages(cases,pages){
  var ln=taxpayerLastName(pages); if(!ln) return null; ln=ln.toUpperCase().replace(/\s+/g,' ').trim();
  var m=cases.filter(function(c){ return c.lastName===ln; });
  return m.length===1 ? m[0].id : null;
}

/* TaxSlayer prints some worksheets (the Capital Loss Carryover Worksheet among them) in a font whose characters are
   coded out of order: capitals from code 4, small letters from 183, digits from 695, and a few marks of their own.
   This puts them right; any other character is kept as it is. (Not the font that prints text 29 characters early.) */
var WS_MARKS={3:' ',401:',',402:';',404:'.',406:'-',442:'(',443:')'};
function worksheetText(s){
  var o='';
  for(var i=0;i<s.length;i++){ var c=s.charCodeAt(i);
    if(WS_MARKS[c]) o+=WS_MARKS[c];
    else if(c>=4 && c<=29) o+=String.fromCharCode(c+61);
    else if(c>=183 && c<=208) o+=String.fromCharCode(c-86);
    else if(c>=695 && c<=704) o+=String.fromCharCode(c-647);
    else o+=s.charAt(i); }
  return o;
}
/* The Capital Loss Carryover Worksheet (Worksheet 4-1), which TaxSlayer prints after Schedule D: each line number in
   its amount column with the amount beside it, as {'8':786, '13':3992}. A line with no amount is 0. null when the
   worksheet is not in the PDF. */
function carryoverWorksheet(pages){
  for(var p=0;p<pages.length;p++){ var its=pages[p].items;
    if(!its.some(function(i){ return worksheetText(i.s).trim()==='Capital Loss Carryover Worksheet'; })) continue;
    var out={};
    its.forEach(function(l){ var m=/^(\d{1,2})\.$/.exec(worksheetText(l.s)); if(!m || l.x<400) return;
      var v=its.filter(function(i){ return Math.abs(i.y-l.y)<=4 && i.x>l.x && /^-?\d[\d,]*$/.test(i.s); })[0];
      out[m[1]]=v ? +v.s.replace(/,/g,'') : 0; });
    return out;
  }
  return null;
}
/* Does the worksheet show every amount the note lists? */
function worksheetOk(pages,want){
  var w=carryoverWorksheet(pages);
  return !!w && Object.keys(want).every(function(k){ return w[k]===want[k]; });
}

/* Next year's federal estimated tax vouchers (Form 1040-ES), one page each, as [{due:'04/15/2026', amount:803}, ...]:
   the amount TaxSlayer prints beside "Payment", just below "Date to file by:". An unreadable amount is null. */
function estimateVouchers(pages){
  var out=[];
  pages.forEach(function(pg){ var its=pg.items;
    if(!its.some(function(i){ return i.s.trim()==='Estimated Tax Voucher Filing Instructions'; })) return;
    var lab=its.filter(function(i){ return i.s.trim()==='Date to file by:'; })[0]; if(!lab) return;
    var due=its.filter(function(i){ return Math.abs(i.y-lab.y)<=3 && i.x>lab.x && /^\d{2}\/\d{2}\/\d{4}$/.test(i.s.trim()); })[0];
    var amt=its.filter(function(i){ return i.y<lab.y-12 && i.y>lab.y-36 && i.x>lab.x+100 && i.x<lab.x+350 && /^\$?[\d,]+(\.\d\d)?$/.test(i.s.trim()); })[0];
    out.push({due:due?due.s.trim():null, amount:amt?+amt.s.trim().replace(/[$,]/g,''):null});
  });
  return out;
}
/* Are there exactly the vouchers the note asks for, each for its amount? */
function vouchersOk(pages,N){
  var v=estimateVouchers(pages);
  return v.length===N.count && v.every(function(x){ return x.amount===N.amount; });
}

/* Text of TaxSlayer's Preparer Notes page, if one was printed */
function preparerNotes(pages){
  for(var p=0;p<pages.length;p++){ var its=pages[p].items;
    if(!its.length || its[0].s!=='Preparer Notes') continue;
    var rule=its.filter(function(i){return /^_{20,}$/.test(i.s);})[0]; if(!rule) continue;
    var lines=its.filter(function(i){ return i.y<rule.y && i.y>rule.y-200; }).map(function(i){return i.s;});
    return lines.join(' ').replace(/\s+/g,' ').trim();
  }
  return null;
}

/* The E-File section's refund or payment method, from TaxSlayer's return summary (page 1): "FED TYPE: Direct Debit" and
   "ST TYPE : Direct Debit". Before the E-File section is done TaxSlayer prints its defaults, Electronic Mail and Regular Tax.
   {fed, st}, or null when no summary page is printed. */
function efileTypes(pages){
  for(var p=0;p<pages.length;p++){
    var rows=rowsOf(pages[p].items,3), fed=null, st=null;
    rows.forEach(function(r){ var t=r.text.replace(/\s+/g,' ').trim(), m;
      if(fed===null && (m=/^FED TYPE\s*:\s*(.*)$/.exec(t))) fed=m[1].trim();
      if(st===null && (m=/^ST TYPE\s*:\s*(.*?)\s*(EFFECTIVE RATE\b.*)?$/.exec(t))) st=m[1].trim(); });
    if(fed!==null || st!==null) return {fed:fed||'', st:st||''};
  }
  return null;
}
/* The Global Carry Forward consent, from TaxSlayer's "Consent to Disclose Tax Return Information to VITA/TCE Tax Prep
   Sites" pages: "I authorize <site>:" (accepted) or "I do not authorize <site>:" (declined) just above "Global Carry
   Forward of data", the taxpayer PIN that signs it (page 1), and the spouse PIN (page 2 of a joint return; TaxSlayer
   leaves the whole "Spouse PIN:" line out when it is blank). {agree, pin, spousePin}, or null when the consent page is
   not printed. */
function carryForwardConsent(pages){
  var found=null;
  for(var p=0;p<pages.length;p++){ var its=pages[p].items, head=null;
    its.some(function(i){ var m=/^Consent to Disclose Tax Return Information to VITA\/TCE Tax Prep Sites - (\d+) of \d+$/.exec(i.s.trim()); if(m) head=+m[1]; return !!m; });
    if(head===null) continue;
    if(!found) found={agree:null, pin:'', spousePin:''};
    var rows=rowsOf(its,3).map(function(r){ return r.text.replace(/\s+/g,' ').trim(); });
    rows.forEach(function(t,k){ var m;
      if(/^Global Carry Forward of data\b/.test(t) && k>0 && (m=/^I (do not )?authorize\b.*:$/.exec(rows[k-1]))) found.agree=!m[1];
      if((m=/^Taxpayer PIN:\s*(\d*)/.exec(t)) && !found.pin) found.pin=m[1];
      if((m=/^Spouse PIN:\s*(\d*)/.exec(t)) && !found.spousePin) found.spousePin=m[1]; });
  }
  return found;
}
function efileOk(pages,N){ var t=efileTypes(pages); return !!t && t.fed===N.fed && t.st===N.st; }
/* Every PIN the problem gives is required (Carter, December 24): the taxpayer PIN always, the spouse PIN on a joint
   return (the note's spouse:true). */
function consentOk(pages,N){ var c=carryForwardConsent(pages);
  return !!c && c.agree===true && /^\d{5}$/.test(c.pin) && (!(N&&N.spouse) || /^\d{5}$/.test(c.spousePin)); }

/* Is an answer key note that Audit Pup reads from the PDF met by this printout? true or false; null for a note the
   student enters or ticks (a worksheet, a TS Note box), which a printout cannot show. The page's note rows and the
   "Notes from earlier steps" row both use this, and so do the tests. */
/* Months a dependent lived in the home, from TaxSlayer's dependent summary: an exact match to the problem, never a
   range. A summary that cannot be read fails (the instructors' hint review, November 2026: "7 or more" passed 12). */
function monthsOk(pages,d){ if(d.months==null) return true; var i=dependentInfo(pages,d.first); return !!i && i.months===d.months; }
function noteOk(N,pages){
  if(N.kind==='filing' && N.deps){
    var fs=filingStatus(pages), tp=taxpayerName(pages), have=dependentCredits(pages)||[];
    var deps=N.deps.every(function(d){ var f=have.filter(function(x){ return x.name.toUpperCase().indexOf(d.first)===0; })[0];
      return !!f && f.ctc===(d.box==='ctc') && f.odc===(d.box==='odc') && monthsOk(pages,d); });
    var extra=have.some(function(x){ return !N.deps.some(function(d){ return x.name.toUpperCase().indexOf(d.first)===0; }); });
    return !!(fs && N.status.test(fs) && tp && tp.toUpperCase().indexOf(N.taxpayer)===0 && deps && !extra);
  }
  if(N.kind==='filing'){
    var st=filingStatus(pages), dep=dependentInfo(pages,N.dependent), ctc=N.ctc?dependentCTC(pages,N.dependent):null;
    return !!(st && N.status.test(st) && dep && dep.months===N.months && (!N.ctc || ctc===true));
  }
  if(N.kind==='ippin') return ipPin(pages)===N.pin;
  if(N.kind==='w2text') return onW2(pages,N.employer,N.text)===true;
  if(N.kind==='prepnote') return !!preparerNotes(pages);
  if(N.kind==='carryws') return worksheetOk(pages,N.lines);
  if(N.kind==='esvouchers') return vouchersOk(pages,N);
  if(N.kind==='efile') return efileOk(pages,N);
  if(N.kind==='consent') return consentOk(pages,N);
  return null;
}
/* The notes checked again at a step: every note marked carry:true that an EARLIER step lists, and this step does not.
   Each one is listed once, with the step it first belongs to. */
function carriedNotes(steps,notes,step){
  var at=steps.indexOf(step), out=[], seen={};
  (step.notes||[]).forEach(function(id){ seen[id]=1; });
  for(var i=0;i<at;i++) (steps[i].notes||[]).forEach(function(id){
    if(!seen[id] && notes[id] && notes[id].carry===true){ seen[id]=1; out.push({id:id, from:steps[i].id}); } });
  return out;
}

/* Is this text printed on the same page as an employer's W-2 (for example the employee address)? */
function onW2(pages,employer,text){
  var found=null;
  for(var p=0;p<pages.length;p++){ var its=pages[p].items;
    var lead=its.slice(0,6).map(function(i){return i.s;}).join(' ').replace(/\s+/g,' ');
    if(!/^a Employee.s social security number/.test(lead)) continue;
    if(!its.some(function(i){return i.s.toUpperCase().indexOf(employer)>=0;})) continue;
    found=its.some(function(i){return i.s.toUpperCase().indexOf(text)>=0;});
    if(found) return true;
  }
  return found;
}

/* Schedules and forms TaxSlayer leaves out when nothing goes on them. A blank answer on one of these
   is correct when the form is not printed at all. The 1040 and 540 are always required. The FTB 3514 is
   printed only when a California EITC is claimed (not at Quinn's Step A). */
var OPTIONAL_FORMS = {sch1:1, sch2:1, sch3:1, schA:1, f8880:1, ca3514:1, schCA:1};

function matches(got,exp,present,form){
  if(!present) return (exp===0 && OPTIONAL_FORMS[form]) ? 'pass' : 'missing';
  if(got===undefined) return 'warn';
  if(got===null) return exp===0?'pass':'fail';
  return got===exp?'pass':'fail';   /* exact: TaxSlayer and the key are whole dollars, so any difference is a real mistake */
}


/* Wrong-step guard: if the chosen column passes, see whether a column with MORE checks also passes
   completely. That means the PDF holds a later step's work. Only ever warns, never changes the score. */
function linesPass(s,got,present){
  return Object.keys(s.expected).every(function(k){ return matches(got[k], s.expected[k], present[LINES[k].form], LINES[k].form)==='pass'; });
}

function laterMatches(step,got,present){
  if(!linesPass(step,got,present)) return [];
  var n=Object.keys(step.expected).length, hits=[], top=0;
  STEPS.forEach(function(s){ var m=Object.keys(s.expected).length;
    if(m>n && linesPass(s,got,present)){ if(m>top){ top=m; hits=[]; } if(m===top) hits.push(s); } });
  return hits;
}

/* Wrong-PDF guard for a check that fails: the steps whose every line this PDF matches (for example the previous
   step's PDF checked again, or a later step's PDF checked too early). Steps with identical expected values
   (a no-change step and the step it repeats) are named once, by the earlier one. Only ever warns. */
function otherMatches(step,got,present){
  if(linesPass(step,got,present)) return laterMatches(step,got,present);
  var hits=[], seen={}; seen[JSON.stringify(step.expected)]=1;
  STEPS.forEach(function(s){ var key=JSON.stringify(s.expected); if(seen[key]) return; seen[key]=1;
    if(linesPass(s,got,present)) hits.push(s); });
  return hits;
}

/* A checkbox, such as Form 1040 line 4c box 1 (Rollover): the label printed between line boxes fromToken and toToken
   (the 4a and 5a amount boxes, at x 200 to 260). Checked when an "X" is printed just left of the label. undefined when the
   label is not found, or two copies of the form disagree. */
function markValue(pages,form,fromToken,toToken,label){
  var vals=[];
  pages.forEach(function(pg){ if(pg.form!==form) return; var its=pg.items;
    var box=function(tok){ return its.filter(function(i){ return i.s===tok && i.x>=200 && i.x<=260; })[0]; };
    var a=box(fromToken), b=box(toToken); if(!a || !b) return;
    its.forEach(function(l){ if(l.s!==label || l.y>a.y || l.y<b.y) return;
      vals.push(its.some(function(i){ return /^[xX]$/.test(i.s) && Math.abs(i.y-l.y)<=4 && i.x<l.x && i.x>=l.x-20; })); });
  });
  if(!vals.length) return undefined;
  return vals.every(function(v){ return v===vals[0]; }) ? vals[0] : undefined;
}

/* Read every line with the reader named in its definition:
   ['box', form, token, xMin, xMax, vMin, vMax]   the amount box beside a line token (federal forms and schedules); vMin/vMax pick a column
   ['mark', form, fromToken, toToken, label]   a checkbox: true when an X is printed just left of the label, on the rows between two line boxes
   ['ca', token, valueMin, form, tokXMin, tokXMax]   a California line (form is ca540 unless named, e.g. ca3514) */
function extractByLines(lines,pages){
  var got={};
  Object.keys(lines).forEach(function(k){ var r=lines[k].read;
    got[k]= r[0]==='box' ? boxValue(pages,r[1],r[2],r[3],r[4],r[5],r[6]) : r[0]==='mark' ? markValue(pages,r[1],r[2],r[3],r[4]) : caValue(pages,r[3]||'ca540',r[1],r[2],r[4],r[5]); });
  return got;
}

/* Each step's expected values from a case's answer_key.json (see tools/import_answer_sheet.js).
   A row checks a line at the steps of its answer sheet table; a blank cell means "blank or $0". */
function expectedFromKey(key){
  var exp={};
  key.steps.forEach(function(s){ exp[s]={}; });
  key.rows.forEach(function(r){ Object.keys(r.values).forEach(function(s){
    if(Object.prototype.hasOwnProperty.call(exp[s],r.line) && exp[s][r.line]!==(r.values[s]||(r.kind==='mark'?false:0))) throw new Error('Answer key has two values for '+r.line+' at Step '+s);
    exp[s][r.line]=r.values[s]===null?(r.kind==='mark'?false:0):r.values[s]; }); });
  return exp;
}
