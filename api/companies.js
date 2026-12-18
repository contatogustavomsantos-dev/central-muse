const crypto=require("crypto");
const {json,readBody,requireAdmin,readCompanies,updateCompanies,processPendingCleanups,sha256,publicCompany,installPrompt}=require("../lib/core");
function slug(name){return name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)||"empresa";}
function origin(req){return "https://"+req.headers.host;}
function freshSecrets(){return{key:"cm_"+crypto.randomBytes(32).toString("base64url"),signal:crypto.randomBytes(32).toString("base64url")};}
module.exports=async(req,res)=>{
 if(!(await requireAdmin(req,res)))return;
 try{
  if(req.method==="POST"){
   const b=await readBody(req);
   // Disparo da limpeza em segundo plano (a interface chama sem esperar
   // e também ao abrir, se houver marca pendente). Exige login igual.
   if(b.action==="process-cleanups"){
     const r=await processPendingCleanups(req);
     return json(res,200,{cleanup:r});
   }
   const name=String(b.name||"").trim();
   if(!name)return json(res,400,{error:"informe o nome da empresa"});
   const {key,signal}=freshSecrets();let created=null;
   await updateCompanies(companies=>{
     let id=slug(name);let n=2;const base=id;
     while(companies.some(c=>c.id===id)){id=base+"-"+n++;}
     created={id,name,active:true,keyHash:sha256(key),signalHash:sha256(signal),createdAt:new Date().toISOString(),lastContactAt:null};
     companies.push(created);
   });
   const signalUrl=`${origin(req)}/api/signal?c=${created.id}&t=${signal}`;
   const {ownerName}=await readCompanies();
   return json(res,201,{company:publicCompany(created),apiKey:key,signalUrl,installPrompt:installPrompt(origin(req),created,key,signalUrl,ownerName)});
  }
  if(req.method==="PATCH"){
   const b=await readBody(req);
   if(b.action==="owner-name"){
     const ownerName=String(b.ownerName||"").trim().slice(0,60);
     await updateCompanies((companies,root)=>{root.ownerName=ownerName;});
     return json(res,200,{ownerName});
   }
   let found=null;
   await updateCompanies(companies=>{const c=companies.find(x=>x.id===b.id);if(!c)return;
     if(typeof b.name==="string"&&b.name.trim())c.name=b.name.trim();
     if(typeof b.active==="boolean")c.active=b.active;
     found=c;});
   if(!found)return json(res,404,{error:"empresa não encontrada"});
   return json(res,200,{company:publicCompany(found)});
  }
  if(req.method==="PUT"){
   const b=await readBody(req);const {key,signal}=freshSecrets();let found=null;
   await updateCompanies(companies=>{const c=companies.find(x=>x.id===b.id);if(!c)return;
     c.keyHash=sha256(key);c.signalHash=sha256(signal);c.active=true;found=c;});
   if(!found)return json(res,404,{error:"empresa não encontrada"});
   const signalUrl=`${origin(req)}/api/signal?c=${found.id}&t=${signal}`;
   const {ownerName}=await readCompanies();
   return json(res,200,{company:publicCompany(found),apiKey:key,signalUrl,installPrompt:installPrompt(origin(req),found,key,signalUrl,ownerName)});
  }
  if(req.method==="DELETE"){
   const b=await readBody(req);
   const {companies}=await readCompanies();
   const target=companies.find(x=>x.id===b.id);
   if(!target)return json(res,404,{error:"empresa não encontrada"});
   // Confirmação forte: o cliente precisa devolver o nome exato da
   // empresa. Clique acidental ou chamada sem confirmação não exclui.
   if(String(b.confirmName||"")!==target.name){
     return json(res,400,{error:"confirmação não confere: digite o nome exato da empresa para excluir"});
   }
   // Passo síncrono único: tirar da lista invalida chave e sinal, e a
   // marca de limpeza pendente entra na mesma escrita. A resposta volta
   // logo depois; comandos, resumos e contato são apagados em segundo
   // plano, com retomada pela marca se algo encerrar antes.
   let removed=null;
   await updateCompanies((list,root)=>{
     const i=list.findIndex(x=>x.id===target.id);
     if(i>=0)removed=list.splice(i,1)[0];
     if(removed){
       root.pendingCleanups=Array.isArray(root.pendingCleanups)?root.pendingCleanups:[];
       if(!root.pendingCleanups.some(p=>p.companyId===removed.id)){
         root.pendingCleanups.push({companyId:removed.id,name:removed.name,queuedAt:new Date().toISOString(),attempts:0});
       }
     }
   });
   if(!removed)return json(res,404,{error:"empresa não encontrada"});
   json(res,200,{deleted:true,company:publicCompany(removed),cleanup:"pendente"});
   // Tentativa oportunista em segundo plano nesta mesma invocação. Se a
   // plataforma encerrar antes, a marca fica e a interface dispara de
   // novo ao abrir o dashboard ou logo após excluir.
   setImmediate(()=>{processPendingCleanups(req).catch(()=>{});});
   return;
  }
  return json(res,405,{error:"método não permitido"});
 }catch(e){return json(res,500,{error:"erro interno"});}
};
