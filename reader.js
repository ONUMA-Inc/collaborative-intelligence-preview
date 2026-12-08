'use strict';
(() => {
 const el=id=>document.getElementById(id);
 el('print-paper')?.addEventListener('click',()=>window.print());
 const article=document.querySelector('article[data-document][data-version]');
 if(!article)return;
 const make=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x};
 const button=(text,cls='inline-action')=>{const b=make('button',cls,text);b.type='button';return b};
 const icon=()=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('width','17');s.setAttribute('height','17');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.7');s.setAttribute('aria-hidden','true');const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d','M20 11.5a8 8 0 0 1-8.5 8L5 22l1.5-5A8 8 0 1 1 20 11.5Z');s.append(p);return s};
 const compose=(d,p,original,kind,text,reason)=>{
 const edit=kind==='edit';
 if(d.inlineEmail.format==='cloudbim-synthetic'){
 // Preserve existing synthetic routing; a paragraph comment is explicitly a note, not replacement.
 return {subject:'[CI-TEST] [CLOUDBIM] [EDIT CB-001 '+d.version+'] '+p+' - Invited pilot',body:['SYNTHETIC TEST ONLY','Article: CB-001, '+d.version+', '+p,'','Current text:',original,'',edit?'Suggested replacement:':'Paragraph comment (manual interpretation; not replacement):',text,'','Reason:',reason].join('\n')};
 }
 return {subject:'['+d.id+' '+d.version+'] '+p+' — '+(edit?'Suggested edit':'Paragraph comment'),body:[edit?'Original paragraph '+p+':':'Comment on paragraph '+p+':',...(edit?[original,'','Suggested replacement:']:[]),text,...(reason?['','Reason or context:',reason]:[])].join('\n')};
 };
 async function start(){
 try{
 const response=await fetch('document-review.json',{cache:'no-cache'});if(!response.ok)return;const registry=await response.json();
 if(registry.schemaVersion!==1||!Array.isArray(registry.documents))return;
 const d=registry.documents.find(x=>x.id===article.dataset.document&&x.version===article.dataset.version&&x.reader===location.pathname.split('/').pop());
 if(!d||!['invited-pilot-preparation','synthetic-pilot'].includes(d.reviewStatus)||d.inlineEmail?.enabled!==true||!['document','cloudbim-synthetic'].includes(d.inlineEmail.format)||typeof d.inlineEmail.recipient!=='string'||!(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(d.inlineEmail.recipient))||!Array.isArray(d.paragraphIds)||new Set(d.paragraphIds).size!==d.paragraphIds.length)return;
 const paras=d.paragraphIds.map(id=>{if(!/^[A-Z][0-9]{3,}$/.test(id))throw Error('Invalid reference');const p=document.getElementById(id);if(!p||!article.contains(p)||!p.closest('.reading-body'))throw Error('Missing paragraph');return p});
 const toggle=el('review-toggle'),hint=el('review-hint'),bottom=el('review-bottom'),tools=el('reader-tools');let active=false;const controls=[];
 function mode(on){active=on;toggle.setAttribute('aria-pressed',String(on));toggle.textContent=on?'✓ Comment mode on — return to reading':'✎ Comment on individual sections';hint.textContent=on?(d.inlineEmail.format==='cloudbim-synthetic'?'Invited synthetic test only. Use fabricated feedback. Public v003 may require reconciliation.':'Choose a paragraph. Feedback is prepared as email; invited pilot only.') : '';for(const x of controls)x.row.hidden=!on;}
 for(const p of paras){
 const original=p.textContent.trim(),id=p.id;
 const row=make('div','inline-review screen-only');row.hidden=true;
 const meta=make('div','inline-review-meta');meta.append(make('span','inline-id',id));
 const open=button(' Comment or suggest edit');open.prepend(icon());open.setAttribute('aria-expanded','false');open.setAttribute('aria-controls','review-form-'+id);meta.append(open);row.append(meta);
 const panel=make('div','inline-review-panel');panel.id='review-form-'+id;panel.hidden=true;
 const form=make('form','inline-form'),kind=make('select');kind.id='review-kind-'+id;
 for(const [value,label] of [['comment','Comment'],['edit','Suggest replacement wording']]){const o=make('option','',label);o.value=value;kind.append(o)}
 if(d.inlineEmail.format==='cloudbim-synthetic'){kind.value='edit';kind.options[0].disabled=true;kind.options[0].textContent='Comment — use general feedback below';}
 const klabel=make('label','','Feedback type');klabel.htmlFor=kind.id;
 const input=make('textarea');input.id='review-text-'+id;input.required=true;input.maxLength=4000;input.rows=4;
 const label=make('label','',kind.value==='edit'?'Suggested replacement':'Your comment');label.htmlFor=input.id;
 const reason=make('textarea');reason.id='review-reason-'+id;reason.maxLength=2000;reason.rows=2;const rl=make('label','','Reason or context (optional)');rl.htmlFor=reason.id;
 const notice=make('p','inline-note',d.inlineEmail.format==='cloudbim-synthetic'?'Synthetic test only. Public v003 reference; no actual CloudBIM edits.':'Invited reviewers only. Email intake is not yet automated.');
 const prepare=button('Prepare email','cta');prepare.type='submit';const close=button('Close');
 const actions=make('div','inline-actions');actions.append(prepare,close);
 form.append(klabel,kind,label,input,rl,reason,notice,actions);
 const output=make('div','inline-output');output.hidden=true;const subject=make('input');subject.readOnly=true;subject.id='review-subject-'+id;const sl=make('label','','Subject');sl.htmlFor=subject.id;const body=make('textarea');body.readOnly=true;body.rows=6;body.id='review-body-'+id;const bl=make('label','','Message');bl.htmlFor=body.id;
 const copy=button('Copy email text');const mail=make('a','cta secondary','Open email app');const info=make('p','inline-note','The email is addressed to '+d.inlineEmail.recipient+'. Review it and click Send in your email app. Nothing is submitted or saved by this page.');const result=make('p','inline-note');result.setAttribute('role','status');
 output.append(sl,subject,bl,body,mail,copy,info,result);panel.append(form,output);row.append(panel);p.after(row);controls.push({row});
 const reveal=on=>{panel.hidden=!on;open.setAttribute('aria-expanded',String(on));if(on)input.focus();else open.focus()};
 open.onclick=()=>reveal(panel.hidden);close.onclick=()=>reveal(false);
 kind.onchange=()=>{label.textContent=kind.value==='edit'?'Suggested replacement':'Your comment';output.hidden=true};form.oninput=()=>{output.hidden=true};
 form.onsubmit=e=>{e.preventDefault();if(!active||!input.value.trim())return;const v=compose(d,id,original,kind.value,input.value.trim(),reason.value.trim());subject.value=v.subject;body.value=v.body;mail.href='mailto:'+d.inlineEmail.recipient+'?subject='+encodeURIComponent(v.subject)+'&body='+encodeURIComponent(v.body);output.hidden=false;result.textContent='';subject.focus()};
 copy.onclick=async()=>{try{await navigator.clipboard.writeText('Subject: '+subject.value+'\n\n'+body.value);result.textContent='Copied subject and message.'}catch(e){body.focus();body.select();result.textContent='Copy the subject and message manually.'}};
 }
 toggle.onclick=()=>mode(!active);bottom.onclick=()=>{mode(true);tools.scrollIntoView({block:'center'});toggle.focus()};tools.hidden=false;bottom.hidden=false;
 }catch(e){/* Fail closed; the clean reader and existing contribution link remain usable. */}
 }
 start();
})();
