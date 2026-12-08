'use strict';
(async()=>{
 const el=id=>document.getElementById(id),status=el('status');
 try{
  const id=new URLSearchParams(location.search).get('document');
  const res=await fetch('document-review.json',{cache:'no-cache'});if(!res.ok)throw Error('Registry unavailable');
  const registry=await res.json();
  if(registry.schemaVersion!==1||!Array.isArray(registry.documents))throw Error('Registry invalid');
  const d=registry.documents.find(x=>x.id===id);
  if(!d||d.reviewStatus!=='invited-pilot-preparation'||!/^v[0-9]{3,}$/.test(d.version)||!(/^[a-z0-9-]+\.html$/.test(d.reader))||!Array.isArray(d.paragraphIds))throw Error('Review not available');
  const reader=await fetch(d.reader);if(!reader.ok)throw Error('Reader unavailable');
  const doc=new DOMParser().parseFromString(await reader.text(),'text/html');
  if(!doc.querySelector('.reading-paper .eyebrow')?.textContent.includes(d.id+' · '+d.version))throw Error('Baseline mismatch');
  const texts=new Map();
  for(const pid of d.paragraphIds){
   if(!/^[A-Z][0-9]{3,}$/.test(pid)||texts.has(pid))throw Error('Invalid paragraph reference');
   const p=doc.getElementById(pid);if(!p||!p.closest('.reading-body'))throw Error('Paragraph missing');
   texts.set(pid,p.textContent.trim());
   const o=document.createElement('option');o.value=pid;o.textContent=pid+' — '+texts.get(pid).slice(0,85)+'…';el('target').append(o);
  }
  el('document-title').textContent=d.title+' · '+d.version;el('back').href=d.reader;status.textContent='Prepare feedback for this exact document version.';el('form-area').hidden=false;
  const reset=()=>{const p=el('target').value;el('original').hidden=p==='GENERAL';el('original').textContent=texts.get(p)||'';el('suggestion-label').textContent=p==='GENERAL'?'Your comment':'Suggested replacement';el('output').hidden=true};
  el('target').onchange=reset;
  el('contribution').oninput=()=>{el('output').hidden=true};
  el('contribution').onsubmit=e=>{e.preventDefault();const p=el('target').value,comment=el('suggestion').value.trim(),reason=el('reason').value.trim();if(!comment||!(p==='GENERAL'||texts.has(p)))return;
   el('subject').value='['+d.id+' '+d.version+'] '+p+' — '+(p==='GENERAL'?'General comment':'Suggested edit');
   el('body').value=p==='GENERAL'?comment:'Original paragraph '+p+':\n'+texts.get(p)+'\n\nSuggested replacement:\n'+comment;
   if(reason)el('body').value+='\n\nReason or context:\n'+reason;
   el('output').hidden=false;el('copy-status').textContent='';el('output').scrollIntoView({block:'nearest'});
  };
  for(const btn of document.querySelectorAll('[data-copy]'))btn.onclick=async()=>{const field=el(btn.dataset.copy);try{await navigator.clipboard.writeText(field.value);el('copy-status').textContent='Copied.'}catch(e){field.select();el('copy-status').textContent='Select and copy the text manually.'}};
 }catch(e){status.textContent='Contribution preparation is unavailable for this document. Please return to the publication or contact your coordinator.'}
})();
