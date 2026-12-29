const api='https://mvelmjeghzraxizfhfvn.supabase.co',apikey='sb_publishable_7ims8MC2zX2OtsFNp3mZOQ_H4Fx-ji3';
const imgSrc=f=>f.includes('.')?api+'/storage/v1/object/public/site/'+encodeURIComponent(f):'/assets/'+encodeURIComponent(f)+'.jpg';
async function request(path,opts={},token=''){
 const res=await fetch(api+path,{...opts,headers:{apikey,...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json',...opts.headers},cache:'no-store'});
 if(!res.ok)throw Error(res.status===401?'Sua sessão expirou. Entre novamente.':'Não foi possível concluir a operação. Confira a conexão e tente novamente.');
 const t=await res.text();return t?JSON.parse(t):null;
}
const getSite=async()=> (await request('/rest/v1/website?id=eq.1&select=content,revision'))[0];

