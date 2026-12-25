// The E-File section, in both modes (the D23 lead instructor, December 23, 2026: counselors chose mail instead of direct
// debit and declined the Global Carry Forward consent, and counselor mode did not say so).
//  * Counselor mode: on every real counselor return in tests/fixtures/instructor/, notes NE (refund or payment method) and
//    NC (Global Carry Forward consent) of the case's last step agree with the golden return: they pass where the return
//    prints the golden return's choices and fail where it does not. GH's Baylor (mail, consent declined) fails both, and
//    EF's Baylor, Graham and Quinn (Electronic Mail where the golden return has direct debit or direct deposit) fail NE.
//    On a joint return (Graham) the spouse PIN is required too (Carter, December 24): AB, EF and JD left it out and fail NC.
//  * Instructor mode: the same returns show a report row for each of those differences, and on every golden return the
//    payment method changed to each other choice, the consent declined, its PIN (or the spouse PIN) left out, or the consent pages left out,
//    is reported, never left out as unreported.
const fs=require('fs'), path=require('path');
const { expect }=require('./expect');
const { loadCompare, goldenSets, readPdf, CASES }=require('./instructor');
const E=loadCompare();
const FIX=path.join(__dirname,'fixtures','instructor'), NAMES={quinn:'Quinn',baylor:'Baylor',graham:'Graham',parks:'Parks',kent:'Kent'};
const CHOICES=['Direct Debit','Direct Deposit','Electronic Mail','Regular Tax'];
const copy=pages=>pages.map(p=>({page:p.page, form:p.form, title:p.title, items:p.items.map(i=>({x:i.x,y:i.y,s:i.s}))}));
const lastStep=K=>K.steps[K.steps.length-1];
const reported=r=>r.rows.filter(d=>!d.unreported).length+r.missingPages.length+r.extraPages.length;
(async()=>{
  let planted=0, missed=0, counselors=0;
  for(const c of CASES){
    const K=E.useCase(c), step=lastStep(K), NE=K.notes.NE, NC=K.notes.NC;
    if(!expect(`${c}: the last step (${step.id}) checks the E-File section (NE and NC)`, step.notes.includes('NE') && step.notes.includes('NC') && NE && NC)) continue;
    const sets=goldenSets(c,E), G=sets[0].pages;
    expect(`${c}: NE expects what the golden return prints (${NE.fed} and ${NE.st})`, E.noteOk(NE,G)===true, JSON.stringify(E.efileTypes(G)));
    expect(`${c}: the golden return passes NC`, E.noteOk(NC,G)===true);
    // every PIN the golden return gives is required (Carter, December 24): NC asks for the spouse PIN exactly when it is printed
    const gc=E.carryForwardConsent(G);
    expect(`${c}: NC ${gc.spousePin?'asks':'does not ask'} for the spouse PIN, as the golden return prints it`, !!NC.spouse===!!gc.spousePin);
    // every real counselor return of this case
    for(const f of fs.readdirSync(FIX).filter(x=>x.endsWith(` ${NAMES[c]}.pdf`))){
      counselors++; const pages=await readPdf(path.join(FIX,f),E), t=E.efileTypes(pages), cf=E.carryForwardConsent(pages);
      const sameType=!!t && t.fed===NE.fed && t.st===NE.st, sameConsent=!!cf && cf.agree===true && /^\d{5}$/.test(cf.pin) && (!gc.spousePin || /^\d{5}$/.test(cf.spousePin));
      expect(`${f}: NE ${sameType?'passes':'fails'} as the return prints ${t?t.fed+' and '+t.st:'no summary'}`, E.noteOk(NE,pages)===sameType);
      expect(`${f}: NC ${sameConsent?'passes':'fails'}`, E.noteOk(NC,pages)===sameConsent);
      const r=E.compareReturn(G,pages,c), rowText=d=>(d.golden+' | '+d.student);
      if(!sameType) expect(`${f}: Instructor mode reports the payment method (${NE.fed} vs ${t&&t.fed})`, r.rows.some(d=>!d.unreported && d.golden.indexOf(NE.fed)>=0 && d.student.indexOf(t.fed)>=0), r.rows.slice(0,4).map(rowText).join(' / '));
      if(cf && cf.agree===false) expect(`${f}: Instructor mode reports the declined consent`, r.rows.some(d=>!d.unreported && /\bauthorize\b/.test(d.golden) && /do not authorize/.test(d.student)));
      if(cf && gc.spousePin && !cf.spousePin) expect(`${f}: Instructor mode reports the missing spouse PIN`, r.rows.some(d=>!d.unreported && /Spouse PIN/.test(rowText(d)+' '+d.label)), r.rows.filter(d=>/PIN/.test(rowText(d)+' '+d.label)).map(rowText).join(' / '));
    }
    // planted on every golden return of the case: each must be reported
    for(const set of sets){
      const plant=(what,mutate)=>{ planted++; const sp=copy(set.pages); if(!mutate(sp)){ expect(`${c} ${set.name}: found where to plant ${what}`, false); return; }
        const r=E.compareReturn(set.pages,sp,c); if(!reported(r)){ missed++; expect(`${c} ${set.name}: ${what} is reported`, false); } };
      const t=E.efileTypes(set.pages);
      for(const v of CHOICES){
        if(v!==t.fed) plant(`the federal method ${v} for ${t.fed}`, sp=>{ for(const p of sp){ const it=p.items.find(i=>i.s===t.fed && p.items.some(j=>j.s==='FED TYPE:' && Math.abs(j.y-i.y)<2)); if(it){ it.s=v; return true; } } });
        if(v!==t.st) plant(`the California method ${v} for ${t.st}`, sp=>{ for(const p of sp){ const it=p.items.find(i=>i.s==='ST TYPE : '+t.st); if(it){ it.s='ST TYPE : '+v; return true; } } });
      }
      const consentPage=sp=>sp.find(p=>p.items.some(i=>/^Consent to Disclose Tax Return Information to VITA\/TCE Tax Prep Sites - 1 of/.test(i.s)));
      plant('the consent declined', sp=>{ const p=consentPage(sp), w=p&&p.items.find(i=>i.s==='authorize' && p.items.some(j=>j.s==='PRACTICE' && Math.abs(j.y-i.y)<2)); if(w){ w.s='do not authorize'; return true; } });
      plant('the consent PIN left out', sp=>{ const p=consentPage(sp), lab=p&&p.items.find(i=>i.s==='PIN:'), pin=lab&&p.items.find(i=>/^\d{5}$/.test(i.s) && Math.abs(i.y-lab.y)<2); if(pin){ p.items.splice(p.items.indexOf(pin),1); return true; } });
      if(E.carryForwardConsent(set.pages).spousePin) plant('the spouse PIN left out', sp=>{ const p=sp.find(q=>q.items.some(i=>/Sites - 2 of/.test(i.s))), lab=p&&p.items.find(i=>i.s==='Spouse'&&p.items.some(j=>j.s==='PIN:'&&Math.abs(j.y-i.y)<2)), pin=lab&&p.items.find(i=>/^\d{5}$/.test(i.s)&&Math.abs(i.y-lab.y)<2); if(pin){ p.items.splice(p.items.indexOf(pin),1); return true; } });
      plant('the consent pages left out', sp=>{ const n=sp.length; for(let i=sp.length-1;i>=0;i--) if(sp[i].items.some(x=>/^Consent to Disclose Tax Return Information to VITA\/TCE Tax Prep Sites - \d+ of/.test(x.s))) sp.splice(i,1); return sp.length<n; });
    }
  }
  expect('the real counselor returns were checked', counselors>=20, String(counselors));
  expect('every planted E-File difference is reported', !missed, `${missed} of ${planted} hidden`);
  console.log(`E-FILE: ${counselors} counselor returns checked in both modes; ${planted} E-File differences planted in the golden returns, ${missed} hidden`);
})().catch(e=>{ console.error(e); process.exit(1); });
