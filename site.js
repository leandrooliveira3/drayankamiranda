
const el=id=>document.getElementById(id);
const hour={value:''},days=el('days'),statusBox=el('status');
function now(){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 return {date:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute};
}
let selected='',cursor=new Date(now().date.slice(0,7)+'-01T00:00:00Z');
const fmt=(date,options)=>date.toLocaleDateString('pt-BR',{...options,timeZone:'UTC'});
const shortDate=()=>selected.split('-').reverse().join('/');
function summary(error=''){
 statusBox.className=error?'error':'';
 statusBox.textContent=error||(selected?'Preferência: '+shortDate()+(hour.value?' às '+hour.value:''):hour.value?'Horário: '+hour.value+' · Selecione o dia':'Selecione o dia e o horário.');
}
function render(){
 const today=now().date;
 el('month').textContent=fmt(cursor,{month:'long',year:'numeric'});
 el('prev').disabled=cursor.toISOString().slice(0,7)<=today.slice(0,7);
 days.replaceChildren();
 const d=new Date(cursor);
 while(d.getUTCMonth()===cursor.getUTCMonth()){
  const iso=d.toISOString().slice(0,10),b=document.createElement('button');
  b.type='button';b.textContent=d.getUTCDate();b.disabled=iso<today;
  b.setAttribute('aria-label',fmt(d,{dateStyle:'full'}));
  b.setAttribute('aria-pressed',String(iso===selected));
  if(iso===today)b.setAttribute('aria-current','date');
  if(d.getUTCDate()===1)b.style.gridColumnStart=d.getUTCDay()+1;
  b.onclick=()=>{
   selected=iso;syncTime();
   for(const item of days.children)item.setAttribute('aria-pressed',String(item===b));
   summary();
  };
  days.append(b);d.setUTCDate(d.getUTCDate()+1);
 }
}
for(const [id,delta] of [['prev',-1],['next',1]])el(id).onclick=()=>{
 cursor.setUTCMonth(cursor.getUTCMonth()+delta);selected='';syncTime();summary();render();
};
const pad=n=>String(n).padStart(2,'0');
const periods=[[8,12],[12,18],[18,21]];
let period=0;
const custom=el('custom');
for(const [id,n] of [['hh',24],['mm',60]]){
 const select=el(id);
 select.add(new Option('—',''));
 for(let i=0;i<n;i++)select.add(new Option(pad(i),pad(i)));
 select.onchange=()=>{
  hour.value=el('hh').value&&el('mm').value?el('hh').value+':'+el('mm').value:'';
  summary(hour.value&&expired(hour.value)?'Selecione um horário futuro.':'');
 };
}
function expired(t){const c=now();return selected===c.date&&t<=c.time}
function showCustom(visible){
 custom.hidden=!visible;
 el('other').setAttribute('aria-expanded',String(visible));
 el('other').textContent=visible?'Voltar às sugestões':'Sugerir outro horário';
 el('slots').hidden=visible;
 el('hh').value=el('mm').value='';
}
function slots(){
 [...el('period').children].forEach((btn,i)=>{
  btn.setAttribute('aria-pressed',String(i===period&&custom.hidden));
  btn.onclick=()=>{period=i;hour.value='';showCustom(false);slots();summary()};
 });
 const box=el('slots');box.replaceChildren();
 const [start,end]=periods[period];
 for(let i=start*2;i<end*2;i++){
  const t=pad(Math.floor(i/2))+':'+(i%2?'30':'00');
  const b=document.createElement('button');b.type='button';b.textContent=t;
  b.disabled=expired(t);b.setAttribute('aria-pressed',String(hour.value===t));
  b.onclick=()=>{
   hour.value=t;
   for(const btn of box.children)btn.setAttribute('aria-pressed',String(btn===b));
   summary();
  };
  box.append(b);
 }
}
function syncTime(){
 if(hour.value&&expired(hour.value))hour.value='';
 if(!hour.value){
  if(!custom.hidden)showCustom(false);
  if(expired(pad(periods[period][1]-1)+':30'))period=periods.findIndex(p=>!expired(pad(p[1]-1)+':30'));
  if(period<0){period=2;showCustom(true)}
 }
 slots();
}
el('other').onclick=()=>{hour.value='';showCustom(custom.hidden);slots();summary();if(!custom.hidden)el('hh').focus()};
slots();summary();
const zoom=el('zoom');
el('case').onclick=()=>zoom.showModal();
zoom.onclick=e=>{if(e.target.tagName!=='IMG')zoom.close()};
function updateServices(names){
 const input=el('service'),previous=input.value;
 input.replaceChildren(new Option('Selecione um procedimento','',true,true),...names.map(n=>new Option(n,n)),new Option('Ainda não sei, quero uma avaliação','__avaliacao__'));
 if([...input.options].some(o=>o.value===previous))input.value=previous;
}
function contact(date,time){
 const choice=el('service').value;
 const reason=choice==='__avaliacao__'?'Ainda não sei qual procedimento escolher e gostaria de orientação.':'Tenho interesse em '+choice+'.';
 const msg='Olá, Dra. Yanka! Vim pelo site e gostaria de agendar uma avaliação'+(el('city').value?' em '+el('city').value:'')+'. '+reason+' Minha preferência é '+date+' às '+time+' (horário de Brasília). Poderia confirmar a disponibilidade?';
 return 'https://wa.me/5531987403121?text='+encodeURIComponent(msg);
}
el('agenda').onsubmit=e=>{
 e.preventDefault();
 const current=now();
 if(!selected||selected<current.date){summary('Selecione uma data a partir de hoje.');render();days.querySelector(':enabled')?.focus();return}
 if(!hour.value||(selected===current.date&&hour.value<=current.time)){summary('Escolha um horário futuro.');if(custom.hidden)el('slots').querySelector(':enabled')?.focus();else el('hh').focus();return}
 window.location.assign(contact(shortDate(),hour.value));
};
render();

const toggle=document.querySelector('.toggle');
function menu(open){
 toggle.setAttribute('aria-expanded',String(open));
 toggle.textContent=open?'×':'☰';
 el('nav').classList.toggle('open',open);
}
toggle.onclick=()=>menu(!el('nav').classList.contains('open'));
document.querySelectorAll('header a').forEach(a=>a.onclick=()=>menu(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&el('nav').classList.contains('open')){menu(false);toggle.focus()}});

const cases=[
 ['labios','Preenchimento','labial','O objetivo foi definir o desenho dos lábios, respeitando a proporção entre o lábio superior e o inferior.','DdmuE2wx9Uf'],
 ['testa','Toxina','botulínica','Neste caso, a paciente queria suavizar as marcas de expressão da testa antes do casamento.','DXfE7GekbSS'],
 ['mento','Contorno','do perfil','O planejamento considerou a projeção do queixo em relação aos lábios e à ponta do nariz.','DY0KdrykSsY'],
 ['sulco','Sulco','nasogeniano','Preenchimento com ácido hialurônico para suavizar o sulco que vai da lateral do nariz ao canto da boca.','DZny4zMETz-'],
 ['masculino','Linhas de','expressão','Aplicação de toxina botulínica para suavizar as linhas de expressão em um rosto masculino.','DVzKEioES7u'],
 ['marionete','Linhas de','marionete','Preenchimento com ácido hialurônico na região abaixo dos cantos da boca.','DU_hkOUkZz8']
];
let index=0;
function slide(step){
 index=(index+step+cases.length)%cases.length;
 const [file,title,sub,desc,post]=cases[index];
 const name=title+' '+sub;
 el('caseName').replaceChildren(title,document.createElement('br'),Object.assign(document.createElement('i'),{textContent:sub}));
 el('counter').textContent=pad(index+1)+' / '+pad(cases.length);
 el('caseText').textContent=desc;
 el('source').hidden=!post;el('source').href='https://www.instagram.com/drayankamiranda/p/'+post+'/';
 el('case').setAttribute('aria-label','Ampliar: '+name);
 zoom.setAttribute('aria-label',name);
 document.querySelectorAll('#case img,#zoom img').forEach(img=>{
  img.classList.add('busy');img.onload=img.onerror=()=>img.classList.remove('busy');img.src=imgSrc(file);img.alt='Antes e depois — '+name;if(img.complete)img.classList.remove('busy');
 });
}
slide(0);
document.querySelector('.back').onclick=()=>slide(-1);
document.querySelector('.forward').onclick=()=>slide(1);
let start;
el('case').ontouchstart=e=>{start=e.touches[0].clientX};
el('case').ontouchend=e=>{
 const dx=e.changedTouches[0].clientX-start;
 if(Math.abs(dx)>55){if(e.cancelable)e.preventDefault();slide(dx>0?-1:1)}
};
document.addEventListener('keydown',e=>{
 if(zoom.open||e.target.closest('.gallery')){
  if(e.key==='ArrowLeft')slide(-1);
  if(e.key==='ArrowRight')slide(1);
 }
});
const refs=[
 ['UpToDate','https://www.uptodate.com/contents/13643'],
 ['American Academy of Dermatology','https://www.aad.org/public/cosmetic/wrinkles/botulinum-toxin-faqs'],
 ['UpToDate','https://www.uptodate.com/contents/injectable-soft-tissue-fillers-overview-of-clinical-use'],
 ['American Academy of Dermatology','https://www.aad.org/public/cosmetic/wrinkles/fillers-faqs'],
 ['FDA','https://www.fda.gov/consumers/consumer-updates/dermal-filler-dos-and-donts-wrinkles-lips-and-more'],
 ['Cleveland Clinic','https://my.clevelandclinic.org/health/treatments/24676-sculptra'],
 ['UpToDate','https://www.uptodate.com/contents/management-of-acne-scars'],
 ['American Academy of Dermatology','https://www.aad.org/public/cosmetic/scars-stretch-marks/microneedling-fade-scars'],
 ['FDA','https://www.fda.gov/medical-devices/aesthetic-cosmetic-devices/microneedling-devices']
];
const topics=[
  [
    "Toxina botulínica",
    "As linhas aparecem quando você sorri ou levanta as sobrancelhas?",
    "A toxina botulínica reduz por um tempo a força de contração de músculos escolhidos na avaliação. Isso pode suavizar linhas da testa, entre as sobrancelhas e ao redor dos olhos. Botox® é uma das marcas.",
    "Vou continuar me expressando?",
    "O grau de movimento depende dos pontos tratados e da dose. Na avaliação, mostre quais expressões quer preservar. Linhas que já aparecem com o rosto em repouso podem continuar visíveis.",
    "O efeito aparece aos poucos nos primeiros dias e costuma durar cerca de três a quatro meses. A duração varia de pessoa para pessoa.",
    "Se já fez aplicações, anote a data e, se souber, o produto usado. Mostre quais linhas aparecem quando você sorri, franze a testa ou levanta as sobrancelhas.",
    "Ao lavar o rosto ou aplicar maquiagem, faça movimentos leves, sem pressionar ou esfregar os pontos tratados. Aguarde pelo menos duas horas antes de fazer exercícios intensos.",
    [
      0,
      1
    ]
  ],
  [
    "Preenchimento facial",
    "Quer entender o que muda o contorno do seu rosto?",
    "O ácido hialurônico é um gel que pode repor volume, dar projeção ao queixo ou suavizar alguns sulcos. A avaliação considera o rosto de frente, de perfil e em movimento.",
    "Qual é a diferença para a toxina?",
    "O preenchimento muda o volume ou o contorno da região. A toxina atua no movimento dos músculos. Por isso, duas linhas parecidas podem pedir cuidados diferentes.",
    "Com ácido hialurônico, a mudança costuma ser visível logo após a aplicação. O inchaço pode alterar o contorno inicial. A revisão ajuda a avaliar o resultado depois que a região se acomoda.",
    "Informe quais regiões já receberam preenchimento, quando e com qual produto. Se tiver o registro da aplicação anterior, leve-o à avaliação.",
    "Evite apertar ou massagear a área, a menos que a profissional recomende. Deixe os exercícios intensos para o dia seguinte e siga as orientações sobre a limpeza da pele.",
    [
      2,
      3,
      4
    ]
  ],
  [
    "Preenchimento labial",
    "Você quer mais definição, mais volume ou um pouco de cada?",
    "Nos lábios, o ácido hialurônico pode destacar o contorno ou ajustar o volume. O planejamento considera o formato da boca e como os lábios se movimentam quando você fala e sorri.",
    "Posso priorizar o desenho dos lábios?",
    "Sim. Você pode pedir que o foco seja o contorno. Como o gel também ocupa espaço, converse sobre quanto volume gostaria de acrescentar e o que faz questão de preservar.",
    "A mudança é visível logo após a aplicação, mas o inchaço dos primeiros dias pode deixar os lábios maiores do que ficarão depois. A revisão é o momento de comparar o resultado com o plano inicial.",
    "Se costuma ter herpes labial, avise com antecedência. Caso apareça uma ferida nos lábios, fale com a profissional antes de ir à sessão.",
    "Faça a higiene dos lábios com delicadeza. Evite apertar, massagear ou tentar ajustar o contorno em casa. Aguarde a revisão para avaliar o formato.",
    [
      2,
      3,
      4
    ]
  ],
  [
    "Bioestimuladores",
    "Percebeu uma mudança gradual na firmeza da pele?",
    "O colágeno é uma proteína que dá sustentação à pele. Alguns produtos injetáveis, como o ácido poli-L-láctico, estimulam o próprio organismo a produzir mais colágeno ao longo do tempo.",
    "É a mesma coisa que preencher?",
    "O gel de ácido hialurônico acrescenta volume diretamente. Com o ácido poli-L-láctico, parte importante da mudança vem da formação de colágeno. Também pode haver ganho de volume.",
    "As primeiras mudanças podem levar várias semanas. O número de sessões depende do produto, da área e da resposta da pele. Fotografias em condições semelhantes ajudam a acompanhar a evolução.",
    "Conte quais procedimentos já realizou na região e quando. Pergunte qual produto será usado e se você precisará massagear a área em casa.",
    "A massagem depende do produto. Se for indicada, peça uma demonstração e anote quantas vezes por dia e por quantos dias deve fazê-la. Confirme quando retomar exercícios intensos.",
    [
      2,
      5,
      4
    ]
  ],
  [
    "Microagulhamento",
    "O que mais incomoda você na textura da pele?",
    "Agulhas finas fazem pequenas perfurações controladas. Durante a recuperação, a pele produz colágeno. O procedimento pode suavizar algumas cicatrizes de acne, irregularidades de textura e linhas finas.",
    "Serve para qualquer marca de acne?",
    "Uma mancha plana e uma cicatriz com depressão são alterações diferentes. A avaliação identifica o tipo de marca e se há acne inflamada que precisa ser tratada antes da sessão.",
    "As primeiras mudanças podem aparecer em algumas semanas. A pele continua se remodelando por meses e pode ser necessária mais de uma sessão.",
    "Proteja a pele do sol e informe quais ácidos ou retinoides usa. Confirme com antecedência se deve pausar algum produto e por quanto tempo.",
    "Use os produtos de limpeza e hidratação indicados para a sua pele. Evite sol direto, aguarde pelo menos 24 horas para usar maquiagem e confirme quando retomar ácidos e esfoliantes.",
    [
      6,
      7,
      8
    ]
  ]
];
updateServices(topics.map(t=>t[0]));
const tabs=[...document.querySelectorAll('.topics button')];
function guide(i){
 tabs.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
 const [name,question,intro,faq,answer,time,before,after,sources]=topics[i];
 const row=(q,a)=>'<details><summary>'+q+'</summary><p>'+a+'</p></details>';
 el('reading').innerHTML='<div class="folio">'+pad(i+1)+' / 05 &nbsp; · &nbsp; '+name+'</div><h3>'+question+'</h3><p>'+intro+'</p>'+
 row(faq,answer)+row('Quando vou perceber a diferença?',time)+row('Cuidados com o procedimento','<strong>Antes da sessão</strong><br>'+before+'</p><p><strong>Depois da sessão</strong><br>'+after)+
 '<details class="bibliography"><summary>Referências</summary>'+sources.map(k=>'<a target="_blank" rel="noopener noreferrer" href="'+refs[k][1]+'">'+refs[k][0]+' ↗</a>').join('')+'</details>';
}
tabs.forEach((b,i)=>{b.textContent=topics[i][0];b.onclick=()=>guide(i)});
document.querySelectorAll('[data-guide]').forEach(a=>a.onclick=()=>guide(Number(a.dataset.guide)));
guide(0);

