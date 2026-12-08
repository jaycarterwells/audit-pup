// Reads docs/release-notes.md, the one list of release notes (Carter, November 20, 2026). The build puts it into the
// page's What's new list, and release_notes.js gives one version's section to the GitHub Release, so both say the same.
// Format: "## <version>, <Month> <day>, <year>", then "### Added", "### Fixed", "### Changed", or
// "### What this version includes", each followed by "* " items. A last "## Earlier test copies" section is one paragraph.
// From the release after 1.1.0 (Carter, December 8, 2026), the items of each section are split by audience under
// "#### For Counselors" and "#### For Instructors" (Instructor mode), so each audience finds its own changes.
// Anything else fails loudly, so a mistyped heading never drops notes without a word.
const fs=require('fs'), path=require('path');
const FILE=path.join(__dirname,'..','docs','release-notes.md');
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const SECTIONS={'Added':'added','Fixed':'fixed','Changed':'changed','What this version includes':'includes'};
const AUDIENCES={'For Counselors':'counselors','For Instructors':'instructors'};
const SPLIT_AFTER='1.1.0';   // versions newer than this must split every section by audience
function parse(md){
  const list=[]; let rel=null, sec=null, aud=null, earlier=null, inEarlier=false, n=0;
  const fail=(why,line)=>{ throw new Error(`docs/release-notes.md line ${n}: ${why}: ${line}`); };
  for(const raw of md.split('\n')){
    n++; const line=raw.trim(); if(!line) continue;
    if(line.startsWith('# ')){ if(n>1) fail('only the first line may be a "# " title',line); continue; }
    if(line==='## Earlier test copies'){ inEarlier=true; rel=null; sec=null; earlier=''; continue; }
    let m=line.match(/^## (\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?), ([A-Z][a-z]+) (\d{1,2}), (\d{4})$/);
    if(m){ if(inEarlier) fail('versions go above "Earlier test copies"',line);
      const mo=MONTHS.indexOf(m[2]); if(mo<0) fail('the month is not spelled out',line);
      if(list.some(r=>r.version===m[1])) fail('this version is listed twice',line);
      rel={version:m[1], date:`${m[4]}-${String(mo+1).padStart(2,'0')}-${m[3].padStart(2,'0')}`}; list.push(rel); sec=null; aud=null; continue; }
    m=line.match(/^#### (.+)$/);
    if(m){ if(!sec) fail('an audience heading must be under a ### heading',line);
      if(!AUDIENCES[m[1]]) fail('an audience heading must be one of #### '+Object.keys(AUDIENCES).join(', #### '),line);
      aud=AUDIENCES[m[1]]; if((rel.aud[sec]||[]).includes(aud)) fail('this audience is listed twice in one section',line); continue; }
    if(line.startsWith('##')){
      m=line.match(/^### (.+)$/);
      if(!m || !rel || !SECTIONS[m[1]]) fail('a heading must be "## <version>, <Month> <day>, <year>" or one of ### '+Object.keys(SECTIONS).join(', ### '),line);
      sec=SECTIONS[m[1]]; if(rel[sec]) fail('this section is listed twice in one version',line); rel[sec]=[]; aud=null;
      if(!rel.aud) rel.aud={}; rel.aud[sec]=[]; continue; }
    if(inEarlier){ earlier+=(earlier?' ':'')+line; continue; }
    if(!rel) continue;                                  // the introduction above the first version
    if(line.startsWith('* ')){ if(!sec) fail('an item must be under a ### heading',line);
      if(!aud && newer(rel.version,SPLIT_AFTER)) fail('an item must be under #### For Counselors or #### For Instructors',line);
      rel[sec].push(line.slice(2).trim()); rel.aud[sec].push(aud); continue; }
    if(sec && rel[sec].length){ const i=rel[sec].length-1;
      rel[sec][i]+=(/^(Symptom|Cause|Fix):/.test(line)?'\n':' ')+line; continue; }   // a bug fix's own line, or an item that wraps
    fail('text under a version must be a "* " item',line);
  }
  for(const r of list){
    if(r.aud && !Object.values(r.aud).some(a=>a.some(Boolean))) delete r.aud;   // an older version with no audience lists
    if(!Object.values(SECTIONS).some(k=>r[k]&&r[k].length)) throw new Error('docs/release-notes.md: version '+r.version+' has no items');
    if(newer(r.version,'0.19.0')) (r.fixed||[]).forEach(item=>{ const why=bugFixProblem(item);
      if(why) throw new Error(`docs/release-notes.md, ${r.version} Fixed: ${why}: ${item.split('\n')[0]}`); });
  }
  return { list, earlier: earlier||'' };
}
// Bug fix items (Carter, November 20, 2026): a title of 3 to 5 words, then Symptom, Cause, and Fix lines in that order,
// each sentence starting with a capital letter (or a number).
const LABELS=['Symptom','Cause','Fix'];
function bugFixProblem(item){
  const lines=item.split('\n');
  if(lines.length!==4) return 'a fix needs a title, then Symptom, Cause, and Fix lines';
  const words=lines[0].split(/\s+/).length;
  if(words<3||words>5) return 'the title must be 3 to 5 words';
  if(/[.:]$/.test(lines[0])) return 'the title ends without a period or colon';
  if(lines[0].split(/\s+/).some(w=>!/^[A-Z0-9]/.test(w))) return 'every word of the title starts with a capital letter';
  for(let i=0;i<3;i++){
    const m=lines[i+1].match(/^(\w+): (.+)$/);
    if(!m||m[1]!==LABELS[i]) return 'line '+(i+2)+' must start with "'+LABELS[i]+': "';
    for(const s of m[2].split(/(?<=[.!?]) +/)) if(!/^[A-Z0-9]/.test(s)) return 'every sentence starts with a capital letter: "'+s+'"';
  }
  return '';
}
function newer(a,b){ const x=a.split(/[.-]/).map(Number), y=b.split(/[.-]/).map(Number);
  for(let i=0;i<3;i++){ if(x[i]!==y[i]) return x[i]>y[i]; } return false; }
function read(){ return parse(fs.readFileSync(FILE,'utf8')); }
module.exports={ parse, read, FILE, bugFixProblem, AUDIENCES, SPLIT_AFTER };
