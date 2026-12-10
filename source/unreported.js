/* ---------- The unreported list: the differences Instructor mode leaves out of a counselor's report ----------
   The instructors own this list (a control file: see docs/architecture.md). Each rule names one kind of
   difference instructors never comment on. A report row is left out only when every difference in it is covered by a
   rule; it is then counted and listed, closed, under its case, so nothing is lost. To add or change a rule, change it
   here and in the architecture document's Unreported differences table, then run tests/compare_golden.js (the compare
   sweep must still print 0 hidden).
   g is the golden file's text, s the counselor's, taxYear the return's tax year, ctx what Audit Pup knows about the row:
   form (the page's name), the label words (pinRow, preparerRow), field (the whole printed field the difference is in,
   {g, s}) and person(text) (the text names the taxpayer, spouse or a dependent, or is printed on the golden Form 1040).
   A rule marked oneSide may cover a value printed on one side only; one marked field is tested once, on ctx.field. */
var FORM_1040=/^Form 1040(-SR)?$/;
/* the tax forms the counselor copies from (W-2s, 1099s, 1098s): the first 6 characters rule covers their names and addresses */
var SOURCE_FORMS=/^Form (W-2G?|1099-[A-Z]+|1098(-[A-Z]+)?|SSA-1099|RRB-1099)$/;
/* the parts of other forms where a name or address is copied from the provider's or charity's own papers (the instructors,
   December 8: every form but the filer, spouse and dependents): Form 2441 Part I (care providers), its California copy FTB 3506
   Part II (Carter, December 10: one typo is graded the same on both), and Form 8283 Section A
   left of the property description (the charity's name and address). Each is the rows between two labels. */
var SOURCE_AREAS={'Form 2441':{from:/^Part I$/, to:/^Part II$/}, 'FTB 3506':{from:/^Part II$/, to:/^Part III$/}, 'Form 8283':{from:/^Section A\./, to:/^Section B\./, xMax:400}};
var UNREPORTED=[
  { id:'date', name:'Dates after the tax year (when the return was printed, prepared or signed)',
    test:function(g,s,taxYear){ var dg=datesIn(g), ds=datesIn(s);
      return (dg.length||ds.length) && withoutDates(g)===withoutDates(s) && dg.concat(ds).every(function(y){ return y>taxYear; }); } },
  { id:'ptin', name:'The paid preparer\'s PTIN',
    test:function(g,s,taxYear,ctx){ return (/^[PS]\d{8}$/.test(g) && /^[PS]\d{8}$/.test(s)) || (ctx.preparerRow && /^\d$/.test(g) && /^\d$/.test(s)); } },
  { id:'pin', name:'Self-select e-file signature PINs (never the IP PIN)',
    test:function(g,s,taxYear,ctx){ return ctx.pinRow && /^\d{1,5}$/.test(g) && /^\d{1,5}$/.test(s) && g.length===s.length; } },
  { id:'link', name:'TaxSlayer\'s own Link numbers (Link:5004), which TaxSlayer prints and the counselor never types',
    test:function(g,s){ return /^Link:\d+$/.test(g) && /^Link:\d+$/.test(s); } },
  { id:'initial', name:'A middle initial added or left out, on any form but Form 1040 (on the Form 1040, its dependents included, names must match exactly, middle initial too; the instructors, December 5)',
    test:function(g,s,taxYear,ctx){
      if(ctx && FORM_1040.test(ctx.form||'')) return false;
      if(/\d/.test(g) || /\d/.test(s)) return false;                  // an address: a letter there is a direction or a unit
      var ig=initialsOf(g), is=initialsOf(s);
      if(!ig.length===!is.length) return false;                       // an initial on one side only
      var dg=letters(dropInitials(g)), ds=letters(dropInitials(s));
      return /[A-Za-z]{2}/.test(g) && /[A-Za-z]{2}/.test(s) && g.replace(/\s+/g,' ')!==s.replace(/\s+/g,' ') && dg.length>=2 && dg===ds; } },
  { id:'street', name:'A street type written out or abbreviated (Court or CT, Avenue or AVE) in an address',
    test:function(g,s){
      var ng=streetForm(g), ns=streetForm(s);
      if(ng!==ns || g.replace(/\s+/g,' ').toUpperCase()===s.replace(/\s+/g,' ').toUpperCase()) return false;
      /* only in an address (a house or street number on both sides), or a street word on its own */
      return (/\d/.test(g) && /\d/.test(s)) || (STREET_TYPES[ng] && ng.indexOf(' ')<0); } },
  { id:'direction', name:'A direction written out or abbreviated (North or N, Southwest or SW) in an address (the instructors, December 5)',
    test:function(g,s){
      var ng=addressForm(g), ns=addressForm(s);
      if(ng!==ns || streetForm(g)===streetForm(s)) return false;
      return (/\d/.test(g) && /\d/.test(s)) || (DIRECTIONS[ng] && ng.indexOf(' ')<0); } },
  { id:'duediligence', oneSide:true, name:'FORM 8867 (DUE DILIGENCE CHECKLIST) in the list of forms on the Return summary (the instructors, November)',
    test:function(g,s,taxYear,ctx){
      return !!ctx && /^Return summary/.test(ctx.form||'') && (g==='' ? s : s==='' ? g : '').replace(/\s+/g,' ').trim().toUpperCase()==='FORM 8867 (DUE DILIGENCE CHECKLIST)'; } },
  { id:'six', field:true, name:'A payer\'s, employer\'s, care provider\'s or charity\'s name or address on a W-2, 1099 or other tax form, Form 2441 or Form 8283 whose first 6 characters and every digit match the golden file (never the taxpayer, spouse or a dependent; the instructors, December 5)',
    test:function(g,s,taxYear,ctx){
      if(!ctx || !(SOURCE_FORMS.test(ctx.form||'') || ctx.sourceArea)) return false;
      /* an ID number printed just before the name (an EIN) is not part of it */
      if(/[a-z]/.test(g) || /[a-z]/.test(s)) return false;
      var tidy=function(t){ return t.replace(/\s+/g,' ').trim().replace(/^\d[\d-]*-\d+ /,''); }, G=tidy(g), S=tidy(s);
      /* what the counselor entered prints in capital letters; the form's own words do not */
      if(G===S || /[a-z]/.test(G) || /[a-z]/.test(S) || !/[A-Z]{2}/.test(G) || G.length<7 || S.length<7) return false;
      if(G.slice(0,6)!==S.slice(0,6) || G.replace(/\D/g,'')!==S.replace(/\D/g,'')) return false;
      return !(ctx.person && (ctx.person(G) || ctx.person(S))); } }
];

/* helpers for the rules */
var DATE_RE=/\b(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\b/g;
function datesIn(s){ var out=[], m; DATE_RE.lastIndex=0; while((m=DATE_RE.exec(s))){ var y=+m[3]; if(y<100) y+=2000; out.push(y); } return out; }
function withoutDates(s){ return s.replace(DATE_RE,'#DATE#'); }
function letters(s){ return s.toUpperCase().replace(/[^A-Z0-9]/g,''); }
function initialsOf(s){ return (s.toUpperCase().match(/(^|\s)[A-Z]\.?(?=\s|$)/g)||[]); }
function dropInitials(s){ return s.toUpperCase().replace(/(^|\s)[A-Z]\.?(?=\s|$)/g,' '); }
/* Street types and their standard abbreviations (as the Postal Service writes them). An address is compared with each
   street type in its short form, so "56TH STREET" and "56TH ST" are the same; every other difference is still reported. */
var STREET_TYPES={AVE:'AVENUE', BLVD:'BOULEVARD', CIR:'CIRCLE', CT:'COURT', DR:'DRIVE', HWY:'HIGHWAY', LN:'LANE', LOOP:'LOOP',
  PKWY:'PARKWAY', PL:'PLACE', RD:'ROAD', SQ:'SQUARE', ST:'STREET', TER:'TERRACE', TRL:'TRAIL', WAY:'WAY'};
var STREET_SHORT={}; Object.keys(STREET_TYPES).forEach(function(k){ STREET_SHORT[STREET_TYPES[k]]=k; STREET_SHORT[k]=k; });
function streetForm(s){ return s.toUpperCase().replace(/\./g,'').split(/\s+/).filter(Boolean).map(function(w){ return STREET_SHORT[w]||w; }).join(' '); }
/* Directions and their abbreviations; an address is compared with each direction and street type in its short form */
var DIRECTIONS={N:'NORTH', S:'SOUTH', E:'EAST', W:'WEST', NE:'NORTHEAST', NW:'NORTHWEST', SE:'SOUTHEAST', SW:'SOUTHWEST'};
var DIRECTION_SHORT={}; Object.keys(DIRECTIONS).forEach(function(k){ DIRECTION_SHORT[DIRECTIONS[k]]=k; DIRECTION_SHORT[k]=k; });
function addressForm(s){ return streetForm(s).split(' ').map(function(w){ return DIRECTION_SHORT[w]||w; }).join(' '); }
/* the row's label words say it holds a self-select signature PIN (not the IP PIN, which is always reported) */
function isPinRow(rowText){ return /\bPIN\b/i.test(rowText) && !/Identity Protection/i.test(rowText); }

/* ---------- Rules that read two printed rows together ----------
   Some entries are right either way but print as two rows in one return and one row in another. A pair of rows is left
   out only when the amounts add up exactly, so a wrong amount is still reported. Counted and listed, closed, like the
   rules above. */
var UNREPORTED_PAIRS=[
  { id:'benefits', page:/^Return summary, page 2$/,
    name:'Social Security and railroad retirement benefits entered on one line or on two, with exactly the same totals (the instructors accept either, December 2)',
    /* a: a row printed on both sides; b: a row printed on one side only. The one-line side's amounts must equal the two
       lines added together, amount by amount. */
    test:function(a,b){
      var ga=lastAmounts(a.golden), sa=lastAmounts(a.student);
      if(!ga || !sa) return false;
      if(!b.student){ var gb=lastAmounts(b.golden); return !!gb && sa.every(function(v,i){ return v===ga[i]+gb[i]; }); }
      if(!b.golden){ var sb=lastAmounts(b.student); return !!sb && ga.every(function(v,i){ return v===sa[i]+sb[i]; }); }
      return false; } },
  /* Kent only (the instructors, December 9): the golden file checks FTB 3532 Part I line 1b (surviving spouse), and line
     1a (not legally married) is also acceptable. The X printed on one line in one return and on the other line in the
     other return is left out; any other box, or an X on both lines, is still reported. Never another case: in Quinn only
     1a is right. */
  { id:'kent3532', page:/^FTB 3532$/, cases:['kent'], oneSided:true,
    name:'Kent only: FTB 3532 Part I marital status checked on line 1a (not legally married) instead of line 1b (surviving spouse), or the other way round (the instructors accept either, December 9)',
    /* a and b: rows each printed with an X on one side only, one on line 1a and one on line 1b, on opposite sides */
    test:function(a,b){
      var line=function(d){ var m=String(d.label||'').match(/\b(1[ab])$/); return m ? m[1] : ''; };
      var x=function(v){ return /^X( [A-Za-z].*)?$/.test(v); }, xOnly=function(d){ return (x(d.golden) && d.student==='') || (d.golden==='' && x(d.student)); };
      return xOnly(a) && xOnly(b) && !a.golden!==!b.golden && [line(a),line(b)].sort().join()==='1a,1b'; } }
];
/* the last three whole amounts printed in a row ("T 12500 200 189" gives 12500, 200, 189), or null */
function lastAmounts(s){ var m=String(s||'').match(/(?:^|\s)(\d+)\s+(\d+)\s+(\d+)$/); return m ? [+m[1],+m[2],+m[3]] : null; }

/* ---------- Lines where the right place can vary ----------
   Never left out: these rows stay in the report, tagged "Placement may vary", so the instructor decides whether the
   counselor's choice is acceptable. Schedule C (the instructors, December 2): lines 1, 7, 8, 9, 16b, 22, 28 and 31 must
   match exactly; any other expense line (10 to 27) can hold a cost another counselor reasonably put on a different line. */
var MAY_VARY=[{ form:/^Schedule C\b/, lines:/^(1\d|2[0-7])[a-z]?$/, exact:['16b','22'] }];
/* the line number a row's label names: the number printed at the end of the label (the line's box), else at its start */
function lineNumberOf(label){
  var s=String(label||'').trim(), w=s.split(/\s+/), end=w.length-1, m=null;
  /* the number at the end, unless it is an amount (after two other numbers: "4762 4762 0 0" on a list of payers) or a reference
     to another line ("go to line 8b"; December 10: the Add to library link filled in "Line 0") */
  if(/^\d{1,2}[a-z]?$/.test(w[end]) && !(end>1 && /^lines?$/i.test(w[end-1])) && !(/^-?\d[\d,.]*$/.test(w[end-1]||'') && /^-?\d[\d,.]*$/.test(w[end-2]||''))) m=w[end];
  else if(/^\d{1,2}[a-z]?$/.test(w[0])) m=w[0];
  return m && !/^0/.test(m) ? m : ''; }
function placementMayVary(form,label){ var n=lineNumberOf(label);
  return !!n && MAY_VARY.some(function(r){ return r.form.test(form) && r.lines.test(n) && r.exact.indexOf(n)<0; }); }
