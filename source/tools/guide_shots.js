// Takes the Audit Pup pictures in the Users Guide (docs/guide/*.png) from the built page, with practice-case PDFs.
// Run it after a change to anything those pictures show, then look at each picture before committing.
// Usage (after node build_html.js): node source/tools/guide_shots.js <output folder>
// The committed copies are then reduced to 128 colors, to keep the page small:
//   python3 -c "from PIL import Image; import sys; [Image.open(f).convert('RGB').quantize(colors=128).save(f,optimize=True) for f in sys.argv[1:]]" docs/guide/*.png
// Saved files: open, chosen, needs-fixing, hint, done, progress (named as the guide uses them).
/* global document, scrollY */   // used inside the page, in p.evaluate and p.$eval
const {chromium}=require('playwright'), path=require('path');
const ROOT=path.join(__dirname,'..','..'), OUT=process.argv[2]||path.join(ROOT,'docs','guide');
(async()=>{ const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}), ctx=await b.newContext({viewport:{width:960,height:900}, deviceScaleFactor:1});
  await ctx.route('https://dog.ceo/**',r=>r.abort());   // no dog photo here: the green check mark counselors see offline
  await ctx.route('https://jaycarterwells.github.io/**',r=>r.abort());
  const p=await ctx.newPage();
  await p.goto('file://'+ROOT+'/source/tax-aide-quinn-checker.html');
  await p.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} }); await p.reload();
  const ready=()=>p.waitForFunction(()=>document.getElementById('grade').dataset.state==='ready');
  const clipOf=async (topSel,botSel,pad=10)=>{ const a=await p.$eval(topSel,e=>{const r=e.getBoundingClientRect(); return {y:r.top+scrollY};});
    const z=await p.$eval(botSel,e=>{const r=e.getBoundingClientRect(); return {y:r.bottom+scrollY};});
    return {x:0, y:Math.max(0,a.y-pad), width:960, height:z.y-a.y+2*pad}; };
  // 1. Audit Pup as it opens: Zeke, the drop box, the case and step, and the gray Check button
  await p.screenshot({path:OUT+'/open.png', clip:await clipOf('#guide','#grade'), fullPage:true});
  // 2. a PDF chosen: the gray file bar and the gold Check button
  await p.setInputFiles('#file',ROOT+'/cases/kent/Kent_Sec_A.pdf'); await ready();
  await p.screenshot({path:OUT+'/chosen.png', clip:await clipOf('#guide','#grade'), fullPage:true});
  // 3. a step that needs fixing: Graham Step G's printout, which has one known wrong line (Schedule A line 1), with the first hint open
  await p.setInputFiles('#file',ROOT+'/cases/graham/Graham_Sec_G.pdf'); await ready();
  await p.selectOption('#step','G'); await p.click('#grade');
  await p.waitForSelector('#results:not(.hidden)'); await p.waitForTimeout(500);
  const hint=await p.$('#groups button:has-text("Show a hint")'); if(hint){ await hint.click(); await p.waitForTimeout(300); }
  const row=await p.$('#groups li.check.fail');
  await p.screenshot({path:OUT+'/needs-fixing.png', clip:await clipOf('#summary','#summary',10), fullPage:true});
  if(row){ await p.screenshot({path:OUT+'/hint.png', clip:await (async()=>{ const r=await row.boundingBox(); const sy=await p.evaluate(()=>scrollY); return {x:0,y:r.y+sy-10,width:960,height:r.height+20}; })(), fullPage:true}); }
  else console.log('no failing row found');
  // 4. a step that passes
  await p.setInputFiles('#file',ROOT+'/cases/kent/Kent_Sec_A.pdf'); await ready();
  await p.selectOption('#step','A'); await p.click('#grade');
  await p.waitForTimeout(2500);
  await p.screenshot({path:OUT+'/done.png', clip:await clipOf('#summary','#reward',10), fullPage:true});
  // 5. the paw-print trail
  await p.screenshot({path:OUT+'/progress.png', clip:await clipOf('#progress','#progress',10), fullPage:true});
  await b.close(); })();
