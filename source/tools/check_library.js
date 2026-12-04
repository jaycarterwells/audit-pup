// Checks the instructors' comment library before it is copied into Audit Pup (Carter, December 4: a comment entered the
// wrong way must never go silent). Run it on every copy of the Google Sheet "Audit Pup comment library":
//   1. Download the Comments tab as CSV (File, Download, Comma separated values), and the Version tab the same way.
//   2. node source/tools/check_library.js <comments.csv> <version.csv>
// It lists the rows that are new, changed or gone since the copy built into Audit Pup (source/library/comments.csv),
// then every row Audit Pup cannot use or uses the wrong way, with the reason (checkLibrary in source/library.js, the same
// check the Instructor screen shows). It ends with a failure exit code when a row must be fixed. With no arguments it
// checks the built-in copy.
const fs=require('fs'), path=require('path');
const ROOT=path.join(__dirname,'..','..');
const { loadCompare, goldenPages }=require(path.join(ROOT,'tests','instructor'));
const E=loadCompare();
/* global CASES, readLibrary, checkLibrary, libraryKnown, libraryName */
const BUILT=path.join(ROOT,'source','library');
const commentsFile=process.argv[2]||path.join(BUILT,'comments.csv'), versionFile=process.argv[3]||path.join(BUILT,'version.csv');
const names=CASES.map(c=>c.short);
const lib=readLibrary(fs.readFileSync(commentsFile,'utf8'), fs.existsSync(versionFile) ? fs.readFileSync(versionFile,'utf8') : '', names);
if(lib.error){ console.log('CANNOT READ: '+lib.error); process.exit(1); }
console.log(`Comment library ${libraryName(lib)}: ${lib.comments.length} comments, ${lib.retired} retired (${path.basename(commentsFile)})`);

// what changed since the built-in copy, so new rows are easy to find
if(process.argv[2]){
  const old=readLibrary(fs.readFileSync(path.join(BUILT,'comments.csv'),'utf8'), '', names);
  const key=c=>[c.caseName,c.step,c.form,c.line,c.comment,c.status].join('|');
  const had=new Set(old.comments.map(key)), has=new Set(lib.comments.map(key));
  const added=lib.comments.filter(c=>!had.has(key(c))), gone=old.comments.filter(c=>!has.has(key(c)));
  console.log(`\nSince the built-in copy (${old.comments.length} comments): ${added.length} new or changed, ${gone.length} gone or changed.`);
  added.forEach(c=>console.log(`  + row ${c.id} ${c.caseName} ${c.step||'(no step)'} ${c.form||'(no form)'} ${c.line}: ${c.comment.slice(0,70)}`));
  gone.forEach(c=>console.log(`  - ${c.caseName} ${c.step||'(no step)'} ${c.form||'(no form)'} ${c.line}: ${c.comment.slice(0,70)}`));
}

const issues=checkLibrary(lib, libraryKnown(CASES, c=>goldenPages(c.id,E)));
const fix=lib.bad.length+issues.filter(x=>x.level==='fix').length;
console.log(`\n${lib.bad.length} row(s) Audit Pup cannot use, ${issues.filter(x=>x.level==='fix').length} to fix, ${issues.filter(x=>x.level==='note').length} to check.`);
lib.bad.forEach(b=>console.log(`  CANNOT USE row ${b.row}: ${b.why}`));
issues.forEach(x=>console.log(`  ${x.level==='fix'?'FIX':'CHECK'} row ${x.row} (${x.caseName}): ${x.problem}`));
process.exit(fix ? 1 : 0);
