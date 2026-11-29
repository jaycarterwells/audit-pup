// Makes the PDF copies of the two guides, for emails (Carter, November 29): the Users Guide (docs/users-guide.md) and the
// Instructor Guide (docs/instructor-guide.md), with their pictures, in Audit Pup's fonts. The release workflow runs it
// when a release is published: it attaches both PDFs to the GitHub Release and puts them on the live site at
// https://jaycarterwells.github.io/audit-pup/users-guide.pdf and .../instructor-guide.pdf, which always hold the
// guides for the version on the website.
// Usage: node source/tools/guide_pdf.js <output folder>     (writes users-guide.pdf and instructor-guide.pdf)
/* global document */   // used inside the page, in p.evaluate
const fs=require('fs'), path=require('path');
const { guideHtml }=require('../guide_html.js');
const ROOT=path.join(__dirname,'..','..'), DOCS=path.join(ROOT,'docs'), ASSETS=path.join(ROOT,'source','assets');
const OUT=process.argv[2]; if(!OUT){ console.error('usage: node source/tools/guide_pdf.js <output folder>'); process.exit(2); }
const VERSION=fs.readFileSync(path.join(ROOT,'source','VERSION'),'utf8').trim();
const font=(name,file,weight)=>`@font-face{font-family:"${name}";font-weight:${weight};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(ASSETS,file)).toString('base64')}) format("woff2")}`;
const CSS=font('Atkinson Hyperlegible','atkinson-400.woff2',400)+font('Atkinson Hyperlegible','atkinson-700.woff2',700)+font('Bitter','bitter-800.woff2',800)+`
  body{font-family:"Atkinson Hyperlegible",Arial,sans-serif; font-size:12.5pt; line-height:1.45; color:#2a2e35; margin:0}
  h1{font-family:Bitter,Georgia,serif; font-weight:800; font-size:24pt; margin:0 0 4pt; color:#2a2e35}
  .ver{color:#525966; margin:0 0 14pt; font-size:11pt}
  h3{font-family:Bitter,Georgia,serif; font-weight:800; font-size:16pt; margin:18pt 0 6pt; color:#86610f; break-after:avoid}
  h4{font-size:13pt; margin:12pt 0 4pt; break-after:avoid}
  p,li{margin:4pt 0} ul,ol{padding-left:20pt}
  table{border-collapse:collapse; margin:6pt 0; width:100%; break-inside:avoid}
  th,td{border:1px solid #e2d6ba; padding:4pt 6pt; text-align:left; vertical-align:top}
  th{background:#faf5ea}
  code{font-family:inherit; background:#faf5ea; padding:0 3pt; border-radius:3pt}
  a{color:#86610f}
  .gpic{margin:6pt 0 10pt; break-inside:avoid}
  .gpic img{max-width:100%; border:1px solid #e2d6ba; border-radius:6pt}`;
(async()=>{
  const { chromium }=require('playwright');
  fs.mkdirSync(OUT,{recursive:true});
  const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});   // CHROMIUM_PATH: a browser already installed (local use)
  for(const [file,title,out] of [['users-guide.md','Audit Pup Users Guide','users-guide.pdf'],['instructor-guide.md','Audit Pup Instructor Guide','instructor-guide.pdf']]){
    const md=fs.readFileSync(path.join(DOCS,file),'utf8');
    const body=guideHtml(md,p=>fs.readFileSync(path.join(DOCS,p)));
    const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head><body>`+
      `<h1>${title}</h1><p class="ver">For Audit Pup ${VERSION}. The newest guide is always at https://jaycarterwells.github.io/audit-pup/${out}</p>${body}</body></html>`;
    const p=await b.newPage(); await p.setContent(html,{waitUntil:'load'}); await p.evaluate(()=>document.fonts.ready);
    await p.pdf({path:path.join(OUT,out), format:'Letter', printBackground:true, margin:{top:'0.7in',bottom:'0.7in',left:'0.75in',right:'0.75in'},
      displayHeaderFooter:true, headerTemplate:'<span></span>',
      footerTemplate:`<div style="font-size:8pt;color:#525966;width:100%;text-align:center">${title}, Audit Pup ${VERSION}, page <span class="pageNumber"></span> of <span class="totalPages"></span></div>`});
    await p.close();
    console.log(`wrote ${out} (${(fs.statSync(path.join(OUT,out)).size/1024).toFixed(0)} KB)`);
  }
  await b.close();
})().catch(e=>{ console.error(e); process.exit(1); });
