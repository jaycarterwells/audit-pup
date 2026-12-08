// The release notes (docs/release-notes.md) follow Carter's format (November 20, 2026). The file must read cleanly, and
// every bug fix from 0.19.1 on is a 3 to 5 word title, then Symptom, Cause, and Fix lines, each sentence capitalized.
// This proves the rule catches the mistakes it is for. Developer test: run by tests/dev_test.sh and tests/run_all.sh.
const path=require('path');
const { expect }=require('./expect');
const N=require(path.join(__dirname,'..','source','release_notes_md.js'));
const notes=N.read();
expect('docs/release-notes.md reads cleanly and lists versions', notes.list.length>0);
const good='Corrected PDF Read Again\nSymptom: A PDF was not checked.\nCause: The picker kept the file.\nFix: The picker is cleared.';
expect('a well-formed fix passes', N.bugFixProblem(good)==='', N.bugFixProblem(good));
const bad={
  'a lowercase start after Symptom': good.replace('Symptom: A','Symptom: a'),
  'a lowercase second sentence': good.replace('kept the file.','kept the file. it was old.'),
  'a title of 2 words': good.replace('Corrected PDF Read Again','PDF Fixed'),
  'a title of 6 words': good.replace('Corrected PDF Read Again','The Corrected PDF Is Read Again'),
  'a missing Cause line': good.replace(/\nCause:[^\n]*/,''),
  'a title word in lowercase': good.replace('Read Again','read Again'),
  'the lines out of order': 'Corrected PDF Read Again\nCause: The picker kept the file.\nSymptom: A PDF was not checked.\nFix: The picker is cleared.',
  'one paragraph, as before 0.19.1': 'Symptom: a PDF was not checked. Cause: the picker kept it. Fix: it is cleared.',
};
for(const [what,item] of Object.entries(bad)) expect('the rule refuses '+what, N.bugFixProblem(item)!=='', 'accepted');
const md=v=>`# T\n\n## ${v}, November 21, 2026\n\n### Fixed\n\n* Symptom: a PDF was not checked. Cause: the picker kept it. Fix: it is cleared.\n`;
let threw=false; try{ N.parse(md('0.19.2')); }catch(e){ threw=true; }
expect('the build refuses an old-style fix in a new version', threw);
threw=false; try{ N.parse(md('0.19.0')); }catch(e){ threw=true; }
expect('versions before 0.19.1 keep their old wording', !threw);
// From the release after 1.1.0 (Carter, December 8): each section split into the counselors' and the instructors' lists
const split=v=>`# T\n\n## ${v}, January 5, 2027\n\n### Added\n\n#### For Counselors\n\n* A counselor change.\n\n#### For Instructors\n\n* An instructor change.\n\n### Changed\n\n#### For Instructors\n\n* Another instructor change.\n`;
let sp=null; threw=false; try{ sp=N.parse(split('1.2.0')).list[0]; }catch(e){ threw=e.message; }
expect('a split version reads cleanly', !threw, threw);
expect('each item keeps its audience', sp && JSON.stringify(sp.aud)==='{"added":["counselors","instructors"],"changed":["instructors"]}', sp && JSON.stringify(sp.aud));
threw=false; try{ N.parse(`# T\n\n## 1.2.0, January 5, 2027\n\n### Added\n\n* No audience.\n`); }catch(e){ threw=true; }
expect('a version after 1.1.0 refuses an item with no audience', threw);
threw=false; try{ N.parse(`# T\n\n## 1.2.0, January 5, 2027\n\n### Added\n\n#### For Teachers\n\n* Wrong heading.\n`); }catch(e){ threw=true; }
expect('an unknown audience heading is refused', threw);
threw=false; try{ N.parse(`# T\n\n## 1.1.0, December 8, 2026\n\n### Added\n\n* Old style.\n`); }catch(e){ threw=true; }
expect('1.1.0 and earlier keep one list per section', !threw);
const cp=require('child_process');
const shown=cp.execFileSync(process.execPath,[require('path').join(__dirname,'..','source','release_notes.js'),'1.1.0']).toString();
expect('the GitHub notes for 1.1.0 have no audience labels', !/For counselors|For instructors/.test(shown));
console.log('release notes format checked');
