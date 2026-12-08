// Checks the instructors' comment library (Carter, December 4: a comment entered the wrong way must never go silent).
// Run it before each release, to copy the Google Sheet "Audit Pup comment library" into Audit Pup:
//   node source/tools/check_library.js --sheet      reads the published Sheet (its Comments, Version and Form Responses
//                                                   tabs, the links in source/library.js), and with --save writes them to
//                                                   source/library/comments.csv, version.csv and added.csv
//   node source/tools/check_library.js <comments.csv> <version.csv> [<form responses.csv>]   checks downloaded copies
// It lists the rows that are new, changed or gone since the copy built into Audit Pup (source/library/), then every row
// Audit Pup cannot use or uses the wrong way, with the reason (checkLibrary in source/library.js, the same check the
// Instructor screen shows). It ends with a failure exit code when a row must be fixed. With no arguments it checks the
// built-in copy.
const fs=require('fs'), path=require('path');
const ROOT=path.join(__dirname,'..','..');
const { loadCompare, goldenPages }=require(path.join(ROOT,'tests','instructor'));
const E=loadCompare();
/* global CASES, readLibrary, checkLibrary, libraryKnown, libraryName, libRowName, LIBRARY_SOURCE */
const BUILT=path.join(ROOT,'source','library');
const names=CASES.map(c=>c.short), args=process.argv.slice(2).filter(a=>!/^--/.test(a)), SHEET=process.argv.includes('--sheet');
const readFile=f=>f && fs.existsSync(f) ? fs.readFileSync(f,'utf8') : '';
const builtIn=()=>['comments','version','added'].map(k=>readFile(path.join(BUILT,k+'.csv')));

(async()=>{
let tabs;
if(SHEET){
  const get=async u=>{ const r=await fetch(u,{redirect:'follow'}); if(!r.ok) throw new Error(`HTTP ${r.status} for ${u}`); return (await r.text()).replace(/\r\n/g,'\n').replace(/\n?$/,'\n'); };
  tabs=await Promise.all(['comments','version','added'].map(k=>get(LIBRARY_SOURCE[k])));
} else tabs=args.length ? [readFile(args[0]), readFile(args[1]), readFile(args[2])] : builtIn();
const lib=readLibrary(tabs[0], tabs[1], names, tabs[2]);
if(lib.error){ console.log('CANNOT READ: '+lib.error); process.exit(1); }
console.log(`Comment library ${libraryName(lib)}: ${lib.comments.length} comments, ${lib.retired} retired (${SHEET ? 'the published Sheet' : args.length ? path.basename(args[0]) : 'the built-in copy'})`);

// what changed since the built-in copy, so new rows are easy to find
if(SHEET || args.length){
  const b=builtIn(), old=readLibrary(b[0], '', names, b[2]);
  const key=c=>[c.caseName,c.step,c.form,c.line,c.comment,c.status].join('|');
  const had=new Set(old.comments.map(key)), has=new Set(lib.comments.map(key));
  const added=lib.comments.filter(c=>!had.has(key(c))), gone=old.comments.filter(c=>!has.has(key(c)));
  console.log(`\nSince the built-in copy (${old.comments.length} comments): ${added.length} new or changed, ${gone.length} gone or changed.`);
  added.forEach(c=>console.log(`  + ${libRowName(c)} ${c.caseName} ${c.step||'(no step)'} ${c.form||'(no form)'} ${c.line}: ${c.comment.slice(0,70)}`));
  gone.forEach(c=>console.log(`  - ${c.caseName} ${c.step||'(no step)'} ${c.form||'(no form)'} ${c.line}: ${c.comment.slice(0,70)}`));
}

const issues=checkLibrary(lib, libraryKnown(CASES, c=>goldenPages(c.id,E)));
const fix=lib.bad.length+issues.filter(x=>x.level==='fix').length;
console.log(`\n${lib.bad.length} row(s) Audit Pup cannot use, ${issues.filter(x=>x.level==='fix').length} to fix, ${issues.filter(x=>x.level==='note').length} to check.`);
lib.bad.forEach(b=>console.log(`  CANNOT USE ${libRowName(b)}: ${b.why}`));
issues.forEach(x=>console.log(`  ${x.level==='fix'?'FIX':'CHECK'} ${libRowName(x)} (${x.caseName}): ${x.problem}`));
if(SHEET && process.argv.includes('--save')){
  ['comments','version','added'].forEach((k,i)=>fs.writeFileSync(path.join(BUILT,k+'.csv'),tabs[i]));
  console.log('\nSaved to source/library/: comments.csv, version.csv, added.csv. Build and test: tests/library.js fails on any row to fix that is not in its known list.');
}
process.exit(fix ? 1 : 0);
})().catch(e=>{ console.error(e.message); process.exit(1); });
