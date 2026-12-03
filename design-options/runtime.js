class DCLogic{constructor(p){this.props=p||{};this.state={}}setState(s){this.state={...this.state,...s};window.__r()}}
window.addEventListener('DOMContentLoaded',()=>{
 const x=document.querySelector('x-dc'),h=x.querySelector('helmet');[...h.children].forEach(e=>document.head.append(e));h.remove();
 const tpl=x.cloneNode(true);const C=new Function('DCLogic',document.querySelector('[data-dc-script]').textContent+';return Component')(DCLogic);const c=new C({});
 const get=(v,p)=>p==='true'?true:p==='false'?false:p.split('.').reduce((a,k)=>a==null?a:a[k],v);
 const sub=(s,v)=>s.replace(/\{\{\s*([\w.]+)\s*\}\}/g,(_,p)=>{const r=get(v,p);if(r===undefined)console.error('missing',p);return r});
 const walk=(n,v)=>{if(n.nodeType===3){n.data=sub(n.data,v);return}
  if(n.nodeType!==1)return;
  if(n.tagName==='SC-IF'){const ok=get(v,n.getAttribute('value').replace(/[{}\s]/g,''));if(!ok){n.remove();return}[...n.childNodes].forEach(k=>walk(k,v));n.replaceWith(...n.childNodes);return}
  for(const a of[...n.attributes]){if(a.name==='onclick'){const p=a.value.replace(/[{}\s]/g,'');n.removeAttribute('onclick');n.onclick=get(v,p);if(!n.onclick)console.error('no handler',p);continue}
   if(a.value.includes('{{'))n.setAttribute(a.name,sub(a.value,v))}
  [...n.childNodes].forEach(k=>walk(k,v))};
 window.__r=()=>{const t=tpl.cloneNode(true);[...t.childNodes].forEach(k=>walk(k,c.renderVals()));x.replaceChildren(...t.childNodes);x.dataset.ready=''};window.__r()});
