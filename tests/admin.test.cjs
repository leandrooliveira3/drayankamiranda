// Run with node --test tests/admin.test.cjs. No network or real identities.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
class Element{
 constructor(tag){this.tag=tag;this.value='';this.children=[];this.classList={toggle(){}}}
 append(...items){this.children.push(...items)}
 replaceChildren(...items){this.children=items}
 scrollIntoView(){}
 all(){return [this,...this.children.flatMap(x=>x.all())]}
}
async function setup(){
 const nodes={},get=id=>nodes[id]??=new Element(id);
 const nav=Array.from({length:4},()=>new Element('button'));
 const calls=[],db={revision:1,content:{profile:['Test','Title','Reg','portrait','Cover','Bio','Bio 2'],services:[{name:'Demo',summary:'Summary',q:'Question',intro:'Intro',faq:[],refs:[]}],photos:[['item','One','','Caption','']]}};
 const ctx=vm.createContext({structuredClone,URL,crypto:require('node:crypto').webcrypto,window:{},location:{reload(){ctx.loggedOut=true}},confirm:()=>true,createImageBitmap:async()=>({close(){}}),document:{getElementById:get,createElement:t=>new Element(t),querySelectorAll:()=>nav},imgSrc:x=>x,getSite:async()=>structuredClone(db),request:async(path,opts)=>{
 calls.push(path);
 if(path.startsWith('/auth/v1/token'))return {expires_in:3600,access_token:'mock'};
 if(path.includes('is_site_editor'))return true;
 if(path.includes('/website?')){
  if(!path.includes('revision=eq.'+db.revision+'&'))return [];
  Object.assign(db,JSON.parse(opts.body));return [{revision:db.revision}]
 }
 return {};
 }});
 vm.runInContext(fs.readFileSync('admin.js','utf8'),ctx);
 await get('login').onsubmit({preventDefault(){}});
 const all=()=>get('fields').all();
 const click=label=>{const btn=all().find(x=>x.tag==='button'&&x.textContent===label);assert.ok(btn,label);return btn.onclick()};
 const fill=(label,val)=>{const x=all().find(e=>e.tag==='label'&&e.textContent===label).children[0];x.value=val;x.oninput()};
 return {get,ctx,db,calls,click,fill,tab:n=>nav[n].onclick(),save:()=>get('publish').onclick(),file:async f=>{const x=all().find(e=>e.type==='file');x.files=[f];await x.onchange()}};
}
test('perfil, validação, atualização e conflito entre sessões',async()=>{
 const a=await setup();a.fill('Título',' ');await a.save();assert.equal(a.db.revision,1);
 a.fill('Título','Atualizado');await a.save();assert.equal(a.db.content.profile[1],'Atualizado');
 a.db.revision++;a.fill('Título','Conflito');await a.save();assert.equal(a.db.content.profile[1],'Atualizado');assert.match(a.get('notice').textContent,/outra sessão/);
});
test('procedimento, dúvidas, referências, ordem e remoção',async()=>{
 const a=await setup();a.tab(1);a.click('+ Novo procedimento');
 for(const k of ['Procedimento','Resumo na lista de serviços','Pergunta de abertura do guia','Explicação para o paciente'])a.fill(k,'Novo');
 a.click('+ Dúvida');a.fill('Pergunta','O que é?');a.fill('Resposta','Texto');a.click('+ Referência');a.fill('Nome da fonte','Fonte');a.fill('Link https://','https://');await a.save();assert.equal(a.db.revision,1);
 a.fill('Link https://','https://example.org/');a.click('↓ Descer');await a.save();assert.equal(a.db.content.services[1].faq[0][1],'Texto');assert.equal(a.db.content.services[1].refs.length,1);
 a.click('↑ Subir');a.click('Remover dúvida');a.click('Remover referência');await a.save();assert.equal(a.db.content.services[0].faq.length,0);
 a.click('Remover do site');await a.save();assert.equal(a.db.content.services.length,1);
});
test('upload simulado, tamanho, tipo, legenda, link, reordenação e exclusão',async()=>{
 const a=await setup();a.tab(2);a.click('+ Novo comparativo');
 for(const f of [{type:'image/png',size:6291457},{type:'text/plain',size:10}])await a.file(f);
 assert.ok(!a.calls.some(p=>p.includes('/storage/')));
 await a.file({type:'image/jpeg',size:200});a.fill('Título','Comparativo');a.fill('Legenda','Legenda editada');a.fill('Código ou link do post no Instagram (opcional)','https://www.instagram.com/reel/Test_01/?x=1');
 a.click('↓ Descer');await a.save();const photo=a.db.content.photos[1];assert.match(photo[0],/\.jpeg$/);assert.equal(photo[3],'Legenda editada');assert.equal(photo[4],'reel/Test_01');
 a.click('↑ Subir');a.click('Remover do site');await a.save();assert.equal(a.db.content.photos.length,1);
});
test('senha, renovação e saída simuladas sem publicar conteúdo',async()=>{
 const a=await setup();a.tab(3);a.fill('Nova senha','curta');await a.click('Atualizar senha');assert.ok(!a.calls.includes('/auth/v1/user'));
 vm.runInContext('expires=0',a.ctx);
 for(const k of ['Nova senha','Repita a senha'])a.fill(k,'teste-ficticio-123');
 await a.click('Atualizar senha');assert.ok(a.calls.includes('/auth/v1/user'));assert.ok(a.calls.some(p=>p.includes('refresh_token')));assert.equal(vm.runInContext('dirty',a.ctx),false);
 await a.get('out').onclick();assert.ok(a.ctx.loggedOut);
});

