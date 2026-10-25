import {businesses,contact} from './schema.mjs';
const form=document.querySelector('#enquiry-form');
if(form){
 const business=form.dataset.business,b=businesses[business],fields=document.querySelector('#form-fields'),summary=document.querySelector('#brief-summary'),next=document.querySelector('#next'),back=document.querySelector('#back'),submit=document.querySelector('#submit'),error=document.querySelector('#form-error'),status=document.querySelector('#form-status'),receipt=document.querySelector('#receipt');
 let step=1,phase='editing',values={},requestId=crypto.randomUUID(),token=null;
 const $=(tag,props={})=>{const n=document.createElement(tag);Object.assign(n,props);return n};
 async function bootstrap(){const r=await fetch('/api/bootstrap',{cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(j.error||'The demo session is unavailable.');token=j.csrfToken;return token}
 const selections=()=>b.fields.map(f=>({label:f.label,value:f.options.find(o=>o[0]===values[f.key])?.[1]||'Not chosen yet'}));
 function event(ref){window.dispatchEvent(new CustomEvent('enquiry:state',{detail:{business,step,phase,values:{...values},summary:selections().filter(s=>s.value!=='Not chosen yet').map(s=>s.value),reference:ref||''}}))}
 function updateSummary(){document.querySelector("#mobile-progress").textContent=Object.values(values).filter(Boolean).length+" of 4 choices";summary.replaceChildren();for(const row of selections()){const li=$('li');li.append($('small',{textContent:row.label}),$('span',{textContent:row.value}));summary.append(li)}event()}
 function show(focus=false){
  fields.replaceChildren();const fieldset=$('fieldset'),legend=$('legend',{textContent:step===1?(business==='plumbing'?'What needs attention?':'What is the idea?'):step===2?'A little more context.':'Review & save the sample.'});legend.tabIndex=-1;fieldset.append(legend,$('p',{textContent:step===3?'Check the brief below. The fixed contact details are fictional.':'Choose the closest match. No technical detail is needed here.'}));
  for(const f of b.fields.filter(f=>f.step===step)){
   const wrapper=$('div',{className:'field'}),label=$('label',{textContent:f.label,htmlFor:f.key}),select=$('select',{id:f.key,name:f.key,required:true});select.append($('option',{value:'',textContent:'Choose an option'}));for(const [value,text] of f.options)select.append($('option',{value,textContent:text}));select.value=values[f.key]||'';
   select.addEventListener('change',()=>{values[f.key]=select.value;requestId=crypto.randomUUID();phase='editing';error.textContent='';select.removeAttribute('aria-invalid');updateSummary()});wrapper.append(label,select);fieldset.append(wrapper);
  }
  if(step===3){
   const review=$('dl',{className:'review-choices'});for(const row of selections())review.append($('dt',{textContent:row.label}),$('dd',{textContent:row.value}));fieldset.append(review);
   const grid=$('div',{className:'demo-contact'});for(const [key,labelText] of [['name','Sample name'],['email','Sample email'],['location','Sample location']]){const d=$('div',{className:'field'}),l=$('label',{htmlFor:'contact-'+key,textContent:labelText}),input=$('input',{id:'contact-'+key,name:'demo-'+key,type:'text',value:contact[key],readOnly:true});input.autocomplete='off';d.append(l,input);grid.append(d)}fieldset.append(grid);
   const consentLabel=$('label',{className:'consent'}),consent=$('input',{type:'checkbox',id:'consent',name:'consent',required:true});consentLabel.append(consent,$('span',{textContent:'I understand this saves a fictional test enquiry to the private demo inbox. It does not send an email or book a service.'}));fieldset.append(consentLabel);
  }
  fields.append(fieldset);back.hidden=step===1;next.hidden=step===3;submit.hidden=step!==3;for(const p of form.querySelectorAll('[data-progress]')){p.classList.toggle('active',Number(p.dataset.progress)<=step);if(Number(p.dataset.progress)===step)p.setAttribute('aria-current','step');else p.removeAttribute('aria-current')}
  event();if(focus)legend.focus({preventScroll:false});
 }
 next.addEventListener('click',()=>{const missing=b.fields.filter(f=>f.step===step).find(f=>!values[f.key]);if(missing){error.textContent='Choose an option for '+missing.label.toLowerCase();const input=document.getElementById(missing.key);input.setAttribute('aria-invalid','true');input.focus();return}error.textContent='';step++;show(true)});
 back.addEventListener('click',()=>{step=Math.max(1,step-1);error.textContent='';show(true)});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(phase==='saving')return;
  if(!document.querySelector('#consent')?.checked){error.textContent='Confirm that you understand this is a test enquiry.';document.querySelector('#consent')?.focus();return}
  phase='saving';error.textContent='';status.textContent='Saving your sample brief…';event();for(const n of form.querySelectorAll('input,select,button'))n.disabled=true;
  try{
   if(!token)await bootstrap();const payload={business,requestId,values:{...values},contact:{...contact},consent:true,website:''};
   const send=()=>fetch('/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':token},body:JSON.stringify(payload)});
   let r=await send();if(r.status===403){await bootstrap();r=await send()}const j=await r.json();if(!r.ok)throw Error(j.error||'The sample could not be saved.');
   if(!j.reference||j.delivery!=='private-demo-inbox'||!Array.isArray(j.summary))throw Error('The saved receipt could not be confirmed. Please retry.');
   document.querySelector('#receipt-reference').textContent=j.reference;const dl=document.querySelector('#receipt-details');dl.replaceChildren();for(const pair of j.summary)dl.append($('dt',{textContent:pair.label}),$('dd',{textContent:pair.value}));
   phase='saved';form.hidden=true;receipt.hidden=false;status.textContent='Saved to the private demo inbox.';event(j.reference);receipt.focus({preventScroll:true});receipt.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }catch(e){phase='error';error.textContent=e.message;status.textContent='';event();for(const n of form.querySelectorAll('input,select,button'))n.disabled=false;}
 });
 document.querySelector('#restart').addEventListener('click',()=>{values={};step=1;phase='editing';requestId=crypto.randomUUID();receipt.hidden=true;form.hidden=false;error.textContent='';status.textContent='';for(const n of form.querySelectorAll('button'))n.disabled=false;show(true);updateSummary()});
 show();updateSummary();bootstrap().catch(()=>{});
}
