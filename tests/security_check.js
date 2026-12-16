// The security check (1.0 security review, Carter, November 29: part of every change to main). It runs in the developer
// test and in the full suite GitHub runs on every pull request, so a change that weakens any of these cannot reach main:
//   1. The page's Content Security Policy is there and strict: nothing loads or connects except the reward photo, the
//      version check, and the instructors' comment library (their published Google Sheet: docs.google.com, which sends
//      the browser on to a sheets.googleusercontent.com address; Carter, December 6, after a security review), and code
//      may not be built from text (no 'unsafe-eval').
//   2. In a real browser, a script inside the page cannot use eval or new Function, and cannot send data to another site.
//   3. Every PDF is opened with pdf.js's isEvalSupported off.
//   4. The page code has no eval, new Function, document.write, insertAdjacentHTML or outerHTML, and fetches only the
//      reward photo service, the version check and the comment library, whose addresses are all the instructors' Google
//      Sheet and Google Form on docs.google.com.
//   5. No secrets (keys, tokens, passwords) and no email address except the owner's contact, in any file in the repository.
//   6. No real person's name except the owner's: names that must not come back are kept here only as fingerprints.
//   7. The GitHub workflows run with read-only permissions by default, never run on pull_request_target, and never put a
//      person's input straight into a shell command.
//   8. npm audit finds no high or critical advisory for the code built into the page, except a known one whose
//      mitigation this check proves (pdf.js 3.11, GHSA-wgrm-67xf-hhpq: needs eval, which items 1 to 3 rule out).
//      Optional packages (pdf.js's Node-only canvas and what it installs) are left out, after proving the page cannot
//      contain them.
// Build first: cd source && node build_html.js
const fs=require('fs'), path=require('path'), crypto=require('crypto'), { execSync }=require('child_process');
const { expect }=require('./expect');
const ROOT=path.join(__dirname,'..'), SRC=path.join(ROOT,'source');
// --files: only the scan of every file (5 and 6), for documentation-only check-ins on a dev branch (Carter, November 30)
const FILES_ONLY=process.argv.includes('--files');
const PAGE=path.join(SRC,'tax-aide-quinn-checker.html'), page=FILES_ONLY?'':fs.readFileSync(PAGE,'utf8');

if(!FILES_ONLY){
// 1. the policy
const POLICY="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: https://images.dog.ceo; font-src data:; connect-src https://dog.ceo https://jaycarterwells.github.io https://docs.google.com https://*.googleusercontent.com; base-uri 'none'; form-action 'none'; object-src 'none'";
const csp=(page.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)||[])[1];
expect('the page has its Content Security Policy, unchanged (a change here needs a security review)', csp===POLICY, csp||'none');
expect('the policy comes before any script', page.indexOf('Content-Security-Policy') < page.indexOf('<script'));

// 3 and 4. the page code
const PAGE_FILES=['audit-pup-template.html','engine.js','compare.js','unreported.js','instructor.js','review.js','guide_html.js','build_html.js']
  .concat(fs.readdirSync(path.join(SRC,'cases')).map(f=>'cases/'+f)).concat(fs.existsSync(path.join(SRC,'library.js'))?['library.js']:[]);
const code=PAGE_FILES.map(f=>[f,fs.readFileSync(path.join(SRC,f),'utf8').replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'')]);
for(const [f,c] of code){
  for(const [what,re] of [['eval',/\beval\s*\(/],['new Function',/new\s+Function\s*\(/],['document.write',/document\.write/],['insertAdjacentHTML',/insertAdjacentHTML/],['outerHTML',/outerHTML\s*=/]])
    expect(`${f} has no ${what}`, !re.test(c));
  for(const m of c.matchAll(/getDocument\(\{([^}]*)\}/g)) expect(`${f} opens every PDF with isEvalSupported off`, /isEvalSupported:false/.test(m[1]), m[0].slice(0,80));
  for(const m of c.matchAll(/\bfetch\(\s*([^,)]+)/g)) expect(`${f} fetches only the reward photo service, the version check or the comment library`, /^(DOG_API\b|LIVE_URL\s*\+|url\b)/.test(m[1].trim()), m[1]);
}
// the comment library's addresses: only the instructors' published Sheet (read) and their Google Form (a link the
// instructor opens), both on docs.google.com; the Sheet's own text is only ever shown escaped
const libCode=fs.readFileSync(path.join(SRC,'library.js'),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
const libUrls=libCode.match(/'https?:\/\/[^']*'/g)||[];
expect('the comment library reads only the instructors\' Google Sheet and links only to their Google Form, on docs.google.com',
  libUrls.length===2 && libUrls.every(u=>/^'https:\/\/docs\.google\.com\/(spreadsheets\/d\/e\/[\w-]+\/pub|forms\/d\/e\/[\w-]+\/viewform)'$/.test(u)), libUrls.join(' '));
for(const f of ['tools/golden_data.js']) for(const m of fs.readFileSync(path.join(SRC,f),'utf8').matchAll(/getDocument\(\{([^}]*)\}/g))
  expect(`${f} opens every PDF with isEvalSupported off`, /isEvalSupported:false/.test(m[1]));

}
// 5 and 6. every text file in the repository
const files=execSync('git ls-files',{cwd:ROOT,encoding:'utf8'}).split('\n').filter(f=>f && !/\.(pdf|png|jpe?g|gif|ico|doc|docx|woff2?|ttf|otf)$/i.test(f) && !/(^|\/)package-lock\.json$/.test(f));
const OWNER_EMAIL='jcwells74@yahoo.com';
const SECRET=[/-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bAKIA[0-9A-Z]{16}\b/, /\bgh[pousr]_[A-Za-z0-9]{30,}/, /\bxox[abpr]-[A-Za-z0-9-]{10,}/, /\bsk-[A-Za-z0-9]{20,}/, /AIza[0-9A-Za-z_-]{35}/,
  /\b(password|passwd|secret|api[_-]?key|access[_-]?token)\s*[:=]\s*["'][^"'\s]{6,}["']/i];
// names that must never come back (real people other than the owner), as SHA-256 fingerprints of one or two lowercase words
const NAMES=new Set(['6c6a16223c9c682f2305e87a36f4f01b521fc0ead23c689cd19188dfa6b4c298','56363e580521c95f28b87d0fd1da302f0d5f93abaf0f8f4e60c16640df6205e8',
  '07f23ffb2911de60ea341a48ca8e680076974dbe0ef0d881d8c24d6e96ed193b','47612b3175fece07f6c3e91992412c5b16ca88a9068cb72fecbcf653eb5ffcd7']);
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
let scanned=0;
for(const f of files){
  const p=path.join(ROOT,f); if(!fs.existsSync(p)) continue;
  const t=fs.readFileSync(p,'utf8'); scanned++;
  for(const re of SECRET) expect(`${f} has no secret (${re.source.slice(0,24)})`, !re.test(t));
  const mails=(t.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[a-z]{2,}/g)||[]).filter(m=>m!==OWNER_EMAIL && !/^noreply@/.test(m) && !/\.gov$/.test(m));   // addresses printed on government forms are not people
  expect(`${f} has no email address but the owner's`, !mails.length, mails.slice(0,3).join(', '));
  if(/golden(_[a-z]+)?\.json$/.test(f)) continue;   // the golden returns hold only made-up practice taxpayers
  const words=t.toLowerCase().match(/[a-z]+/g)||[];
  const hit=words.some((w,i)=>NAMES.has(sha(w)) || (i+1<words.length && NAMES.has(sha(w+' '+words[i+1]))));
  expect(`${f} names no real person but the owner`, !hit, 'a name on the list came back: use the role instead');
}

if(FILES_ONLY){ console.log(`security checked: ${scanned} files for secrets, email addresses and names (documentation check)`); process.exit(process.exitCode||0); }
// 7. the workflows
for(const f of fs.readdirSync(path.join(ROOT,'.github','workflows'))){
  const w=fs.readFileSync(path.join(ROOT,'.github','workflows',f),'utf8');
  expect(`${f} never runs on pull_request_target`, !/pull_request_target/.test(w));
  expect(`${f} sets read-only permissions by default`, /^permissions:\s*\n\s+contents:\s*read/m.test(w));
  /* an input may only be the value of a key (env: NAME: ${{ inputs.x }}); anywhere else it would be shell text */
  const runs=w.split('\n').filter(l=>/\$\{\{\s*(inputs\.|github\.event\.(inputs|issue|comment|pull_request|head_commit|release\.(name|body)))/.test(l) && !/^\s*[A-Za-z_][\w-]*:\s*\$\{\{[^}]*\}\}\s*$/.test(l));
  expect(`${f} passes inputs to shell commands through env, never straight in`, !runs.length, runs.join(' | '));
}

(async()=>{
  // 2. in a real browser: a script inside a copy of the page cannot build code from text or send data elsewhere
  const { chromium }=require('playwright'), OUT=path.join(__dirname,'output'); fs.mkdirSync(OUT,{recursive:true});
  const probe='<script>try{ window.__f="ran"+new Function("return 1")(); }catch(e){ window.__f="blocked"; }'+
    'try{ window.__e="ran"+eval("1"); }catch(e){ window.__e="blocked"; }'+
    'fetch("https://example.com/x").then(function(){ window.__n="sent"; },function(){ window.__n="blocked"; });</script>';
  const copy=path.join(OUT,'security-probe.html'), i=page.lastIndexOf('</body>');
  fs.writeFileSync(copy,page.slice(0,i)+probe+page.slice(i));
  const b=await chromium.launch(), p=await b.newPage();
  await p.route('https://example.com/**',r=>r.fulfill({body:'x'}));   // were it allowed, the request would succeed
  await p.route(/^https:\/\/(dog\.ceo|jaycarterwells\.github\.io)\//,r=>r.abort());
  await p.goto('file://'+copy); await p.waitForFunction(()=>window.__n);
  const r=await p.evaluate(()=>[window.__f,window.__e,window.__n]); await b.close();
  expect('a script inside the page cannot use new Function', r[0]==='blocked', r[0]);
  expect('a script inside the page cannot use eval', r[1]==='blocked', r[1]);
  expect('a script inside the page cannot send data to another site', r[2]==='blocked', r[2]);

  // 8. advisories for the code built into the page (pdf.js); dev tools never reach counselors
  const KNOWN={'GHSA-wgrm-67xf-hhpq':'pdf.js runs code from a crafted PDF only with eval, which is off (isEvalSupported) and blocked by the policy (checked above)'};
  // Optional packages are left out of the audit (Carter, December 9): pdf.js lists canvas and path2d-polyfill as
  // optional, for drawing pages in Node, and they bring tar and other install tools. The page never contains them:
  // the build copies only pdf.js's two legacy build files, and a browser draws with its own canvas. Proved here, so a
  // change to the build or a new optional package fails this check instead of hiding.
  const buildSrc=fs.readFileSync(path.join(SRC,'build_html.js'),'utf8');
  const fromModules=[...buildSrc.matchAll(/node_modules\/[^'"`\s)]+/g)].map(m=>m[0]);
  const PAGE_MODULES=['node_modules/pdfjs-dist/legacy/build/pdf.min.js','node_modules/pdfjs-dist/legacy/build/pdf.worker.min.js'];
  expect('the build copies only pdf.js\'s legacy build files into the page', fromModules.length && fromModules.every(f=>PAGE_MODULES.includes(f)), fromModules.join(', '));
  const lock=JSON.parse(fs.readFileSync(path.join(SRC,'package-lock.json'),'utf8')).packages;
  const optTop=Object.keys(lock['node_modules/pdfjs-dist'].optionalDependencies||{}).sort().join(', ');
  expect('pdf.js\'s optional packages are only the ones known to be Node-only (canvas, path2d-polyfill)', !optTop || optTop==='canvas, path2d-polyfill', optTop);
  const pageDeps=Object.keys(lock[''].dependencies||{});
  const droppedPageDeps=pageDeps.filter(n=>(lock['node_modules/'+n]||{}).optional);
  expect('no package the page is built from is left out of the audit', pageDeps.length && !droppedPageDeps.length, droppedPageDeps.join(', '));
  let report;
  try{ report=JSON.parse(execSync('npm audit --omit=dev --omit=optional --json',{cwd:SRC,encoding:'utf8',stdio:['ignore','pipe','ignore'],timeout:90000})); }
  catch(e){ try{ report=JSON.parse(e.stdout); }catch(x){ report=null; } }
  if(!report || !report.vulnerabilities){
    expect('npm audit could be run (needed on GitHub)', !process.env.CI);
    console.log('npm audit could not reach the registry here; GitHub runs it');
  } else for(const [name,v] of Object.entries(report.vulnerabilities)){
    if(!/^(high|critical)$/.test(v.severity)) continue;
    const ids=(v.via||[]).filter(x=>typeof x==='object').map(x=>(x.url||'').split('/').pop());
    const unknown=ids.filter(id=>!KNOWN[id]);
    expect(`${name}: no high or critical advisory without a proven mitigation`, ids.length && !unknown.length, unknown.join(', ')||v.severity);
  }
  console.log(`security checked: the policy, the page code, ${scanned} files, the workflows, and the page's dependencies`);
})().catch(e=>{ console.error(e); process.exit(1); });
