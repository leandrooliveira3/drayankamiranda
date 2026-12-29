const by=id=>document.getElementById(id), fields=by('fields'),notice=t=>by('notice').textContent=t;
let session,model,revision,tab=0,dirty=false,expires=0;
const json=data=>({method:'POST',body:JSON.stringify(data)});
function setSession(s){session=s;expires=Date.now()+s.expires_in*1000}
async function token(){
 if(Date.now()>expires-60000)setSession(await request('/auth/v1/token?grant_type=refresh_token',json({refresh_token:session.refresh_token})));
 return session.access_token;
}
by('login').onsubmit=async e=>{
 e.preventDefault();notice('Verificando acesso…');
 try{
 setSession(await request('/auth/v1/token?grant_type=password',json({email:by('email').value.trim(),password:by('password').value})));
 if(!await request('/rest/v1/rpc/is_site_editor',json({}),await token()))throw Error();
 const data=await getSite();model=data.content;revision=data.revision;
 by('login').hidden=true;by('panel').hidden=false;render();notice('');
 }catch{session=null;notice('Acesso não autorizado. Confira o e-mail e a senha da conta administradora.')}
 by('password').value='';
};
by('out').onclick=async()=>{if(dirty&&!confirm('Sair sem publicar?'))return;dirty=false;try{await request('/auth/v1/logout?scope=local',{method:'POST'},await token())}finally{location.reload()}};
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=true}};
const nav=[...document.querySelectorAll('nav button')];
nav.forEach((btn,i)=>btn.onclick=()=>{tab=i;notice(dirty?'Alterações ainda não publicadas.':'');render()});
function add(p,t,s=''){const x=document.createElement(t);x.textContent=s;p.append(x);return x}
function btn(p,t,fn){const b=add(p,'button',t);b.onclick=fn;return b}
function changed(){dirty=true;notice('Alterações ainda não publicadas.')}
function field(p,title,obj,k,long=false){
 const x=add(add(p,'label',title),long?'textarea':'input');x.value=obj[k]||'';x.oninput=()=>{obj[k]=x.value;if(x.type!=="password")changed()};return x;
}
function photo(p,obj,key,patient){
 const img=add(p,'img');if(obj[key])img.src=imgSrc(obj[key]);
 const f=add(add(p,'label',patient?'Foto comparativa com antes e depois na mesma imagem · até 6 MB':'Retrato profissional · até 6 MB'),'input');
 f.type='file';f.accept='image/png,image/jpeg,image/webp';
 f.onchange=async()=>{
 const file=f.files[0];if(!file)return;
 if(!file.size||file.size>6291456||!['image/jpeg','image/png','image/webp'].includes(file.type)){f.value='';notice('Escolha JPG, PNG ou WebP de até 6 MB.');return}
 if(!confirm((patient?'Confirmo a autorização da pessoa para uso da imagem no site. ':'')+'Enviar a imagem para o armazenamento público agora?')){f.value='';return}
 try{const image=await createImageBitmap(file);image.close()}catch{f.value='';return notice('Não foi possível abrir essa imagem. Escolha outro arquivo.')}
 const path=crypto.randomUUID()+'.'+file.type.split('/')[1];
 try{notice('Enviando…');by('panel').inert=true;await request('/storage/v1/object/site/'+path,{method:'POST',headers:{'Content-Type':file.type},body:file},await token());
 obj[key]=path;img.src=imgSrc(path);changed()}catch(e){notice(e.message)}finally{by('panel').inert=false}
 };
}
function pairs(p,list,title,labels){
 const box=add(p,'div');
 function draw(){box.replaceChildren();list.forEach((row,i)=>{
 const block=add(box,'fieldset');add(block,'legend',title+' '+(i+1));
 labels.forEach((t,k)=>field(block,t,row,k,k===1&&title==='Dúvida'));
 btn(block,'Remover '+title.toLowerCase(),()=>{list.splice(i,1);changed();draw()});
 })}
 draw();btn(p,'+ '+title,()=>{list.push(['','']);changed();draw()})
}
function render(open=-1){
 fields.replaceChildren();nav.forEach((b,i)=>b.classList.toggle('active',i===tab));
 by('publish').hidden=tab===3;
 if(tab===0){
 const p=add(fields,'article');
 photo(p,model.profile,3,false);
 ['Nome profissional','Título','Registros profissionais',null,'Apresentação da capa','Biografia · primeiro parágrafo','Biografia · segundo parágrafo'].forEach((t,i)=>{if(t)field(p,t,model.profile,i,i>3)});
 }else if(tab===3){
 const p=add(fields,'article'),data={};
 for(const k of ['Nova senha','Repita a senha']){const x=field(p,k,data,k);x.type='password';x.autocomplete='new-password'}
 btn(p,'Atualizar senha',async()=>{const password=data['Nova senha'];if(!password||password.length<12||password!==data['Repita a senha'])return notice('Use pelo menos 12 caracteres e repita a mesma senha.');
 try{await request('/auth/v1/user',{...json({password}),method:'PUT'},await token());render();notice('Senha atualizada.')}catch(e){notice(e.message)}});
 }else{
 const services=tab===1,items=services?model.services:model.photos;
 btn(fields,services?'+ Novo procedimento':'+ Novo comparativo',()=>{
 items.unshift(services?{name:'',summary:'',q:'',intro:'',faq:[],refs:[]}:['','','','','']);changed();render(0)});
 items.forEach((row,i)=>{
 const p=add(add(fields,'article'),'details');p.open=i===open;
 const title=add(p,'summary',(i+1)+' · '+((services?row.name:row[1]+' '+row[2]).trim()||'Novo item'));
 if(services){
 for(const [key,label] of Object.entries({name:'Procedimento',summary:'Resumo na lista de serviços',q:'Pergunta de abertura do guia',intro:'Explicação para o paciente'}))field(p,label,row,key,key!=='name');
 pairs(p,row.faq,'Dúvida',['Pergunta','Resposta']);pairs(p,row.refs,'Referência',['Nome da fonte','Link https://']);
 }else{photo(p,row,0,true);['Título','Destaque em itálico (opcional)','Legenda','Código ou link do post no Instagram (opcional)'].forEach((t,k)=>field(p,t,row,k+1,k===2))}
 const bar=add(p,'div');bar.className='actions';
 for(const d of [-1,1])if(items[i+d])btn(bar,d===1?'↓ Descer':'↑ Subir',()=>{[items[i],items[i+d]]=[items[i+d],items[i]];changed();render(i+d)});
 btn(bar,'Remover do site',()=>{if(items.length===1)return notice('Mantenha ao menos um item.');if(confirm('Remover da página ao publicar? Os arquivos originais permanecem armazenados.')){items.splice(i,1);changed();render()}});
 if(p.open)title.scrollIntoView({block:'start'});
 });
 }
}
function instagramCode(value){
 const code=value.trim();
 if(/^(?:reel\/)?[\w-]+$/.test(code)||!code)return code;
 const match=code.match(/^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel)\/([\w-]+)\/?(?:[?#].*)?$/i);
 return match?(match[1]==='reel'?'reel/':'')+match[2]:null;
}
function validLink(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!!u.hostname&&!u.username&&!u.password&&!/\s/.test(value)}catch{return false}
}
by('publish').onclick=async()=>{
 if(!dirty)return notice('Nenhuma alteração pendente.');
 if(new Set(model.services.map(x=>x.name.trim().toLowerCase())).size!==model.services.length)return notice('Use nomes diferentes para cada procedimento.');
 if(model.profile.some(v=>!v.trim()))return notice('Preencha todos os campos do perfil.');
 for(const [i,x] of model.services.entries()){
 if([x.name,x.summary,x.q,x.intro,...x.faq.flat(),...x.refs.flat()].some(v=>!v.trim())||x.refs.some(r=>!validLink(r[1])))return notice('Confira os campos e links do procedimento '+(i+1)+'.');
 }
 for(const [i,x] of model.photos.entries()){
 const code=instagramCode(x[4]);
 if(!x[0]||!x[1].trim()||!x[3].trim()||code===null)return notice('Confira a foto, o título, a legenda e o link do caso '+(i+1)+'.');
 }
 const content=structuredClone(model);
 content.photos.forEach(row=>row[4]=instagramCode(row[4]));
 by('panel').inert=true;notice('Publicando…');
 try{
 const data=await request('/rest/v1/website?id=eq.1&revision=eq.'+revision+'&select=revision',{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({content,revision:revision+1})},await token());
 if(!data.length)throw Error('A página foi alterada em outra sessão. Copie suas mudanças e recarregue antes de editar.');
 revision=data[0].revision;model=content;dirty=false;render();notice('Publicado. Atualize o site para conferir.');
 }catch(e){notice(e.message)}finally{by('panel').inert=false}
};
