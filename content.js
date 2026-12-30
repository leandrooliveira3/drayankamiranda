function mountSite({profile,services,photos}){
 const current=document.querySelector('.topics [aria-pressed=true]')?.textContent;
 const expanded=[...document.querySelectorAll('#reading details')].map(d=>d.open);
 const opened=[...document.querySelectorAll('.list details')].map(d=>d.open);
 const one=s=>document.querySelector(s);
 function node(tag,value){const n=document.createElement(tag);n.textContent=value;return n}
 document.querySelectorAll('.brand span').forEach(span=>span.replaceChildren(profile[0],node('small',profile[1])));
 document.querySelectorAll('.brand').forEach(a=>a.setAttribute('aria-label',profile[0]+' — início'));
 one('#rodape .end span').textContent='© '+profile[0];
 document.title=profile[0]+' | Harmonização facial em Belo Horizonte e Ponte Nova';
 one('.bio h2').textContent=profile[0];one('.bio .tag').textContent=profile[1];
 one('.register').textContent=one('.signature p').textContent=profile[2];
 one('.hero img').src=imgSrc(profile[3]);one('.hero img').alt=profile[0];
 one('.hero p').textContent=profile[4];
 document.querySelectorAll('.bio-copy p').forEach((p,i)=>p.textContent=profile[i+5]);
 el("resultados").hidden=!photos.length;
 cases.splice(0,cases.length,...photos);index=Math.min(index,cases.length-1);slide(0);
 document.querySelectorAll('.arrow').forEach(b=>b.hidden=photos.length<2);
 updateServices(services.map(s=>s.name));
 const list=one('.list'),buttons=one('.topics');list.replaceChildren();buttons.replaceChildren();
 function show(i){
  const item=services[i],box=el('reading');
  [...buttons.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  const folio=node('div',pad(i+1)+' / '+pad(services.length)+' · '+item.name);folio.className='folio';
  box.replaceChildren(folio,node('h3',item.q),node('p',item.intro));
  for(let j=0;j<item.faq.length;j++){
   const [q,a]=item.faq[j],d=document.createElement('details');
   if(q==='Antes da sessão' && item.faq[j+1]?.[0]==='Depois da sessão'){
    d.append(node('summary','Cuidados com o procedimento'));
    for(const [label,text] of item.faq.slice(j,j+2)){
     const p=document.createElement('p');
     p.append(node('strong',label),document.createElement('br'),text);
     d.append(p);
    }
    j++;
   }else d.append(node('summary',q),node('p',a));
   box.append(d);
  }
  if(item.refs.length){
   const refs=document.createElement('details');refs.className='bibliography';refs.append(node('summary','Referências'));
   for(const [title,url] of item.refs){if(!/^https:\/\//.test(url))continue;const a=node('a',title+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';refs.append(a)}
   box.append(refs);
  }
 }
 services.forEach((item,i)=>{
  const d=document.createElement('details'),s=document.createElement('summary'),a=node('a','Entender o procedimento ↓');
  a.href='#guia';a.className='line';a.onclick=()=>show(i);
  s.append(node('small',pad(i+1)),item.name);d.append(s,node('p',item.summary),a);d.open=!!opened[i];list.append(d);
  const button=node('button',item.name);button.onclick=()=>show(i);buttons.append(button);
 });
 const active=services.findIndex(x=>x.name===current);
 show(Math.max(0,active));
 if(active>=0)document.querySelectorAll("#reading details").forEach((d,i)=>d.open=!!expanded[i]);
}
getSite().then(data=>{if(data.content)mountSite(data.content)}).catch(()=>console.warn('Exibindo versão local do site.'));
