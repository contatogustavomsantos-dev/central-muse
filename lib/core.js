"use strict";
const crypto = require("crypto");
const BLOB_BASE = "https://blob.vercel-storage.com";
const STATE_PATH = "central-muse/state-v2.json";

function sha256(s){return crypto.createHash("sha256").update(String(s)).digest("hex");}
function safeEq(a,b){const x=Buffer.from(String(a||"")),y=Buffer.from(String(b||""));return x.length===y.length&&crypto.timingSafeEqual(x,y);}
function blobToken(){const t=process.env.BLOB_READ_WRITE_TOKEN;if(!t)throw new Error("BLOB_READ_WRITE_TOKEN missing");return t.trim();}
function dataKey(){const k=Buffer.from(process.env.DATA_ENCRYPTION_KEY||"","base64");if(k.length!==32)throw new Error("DATA_ENCRYPTION_KEY invalid");return k;}
function encrypt(obj){const iv=crypto.randomBytes(12);const c=crypto.createCipheriv("aes-256-gcm",dataKey(),iv);const enc=Buffer.concat([c.update(JSON.stringify(obj),"utf8"),c.final()]);return {v:1,iv:iv.toString("base64"),tag:c.getAuthTag().toString("base64"),data:enc.toString("base64")};}
function decrypt(env){const d=crypto.createDecipheriv("aes-256-gcm",dataKey(),Buffer.from(env.iv,"base64"));d.setAuthTag(Buffer.from(env.tag,"base64"));return JSON.parse(Buffer.concat([d.update(Buffer.from(env.data,"base64")),d.final()]).toString("utf8"));}
async function listBlobs(prefix){const r=await fetch(BLOB_BASE+"/?prefix="+encodeURIComponent(prefix)+"&limit=10",{headers:{Authorization:"Bearer "+blobToken()}});if(!r.ok)throw new Error("Blob list HTTP "+r.status);const d=await r.json();return d.blobs||[];}
async function getVersioned(){const blobs=await listBlobs(STATE_PATH);const f=blobs.find(b=>b.pathname===STATE_PATH);if(!f)return{data:null,version:null};const sep=f.url.includes("?")?"&":"?";const r=await fetch(f.url+sep+"cb="+Date.now().toString(36)+Math.random().toString(36).slice(2,8),{headers:{"Cache-Control":"no-cache"}});if(r.status===404)return{data:null,version:null};if(!r.ok)throw new Error("Blob fetch HTTP "+r.status);return{data:decrypt(await r.json()),version:f.uploadedAt||null};}
async function putState(state){const r=await fetch(BLOB_BASE+"/"+STATE_PATH,{method:"PUT",headers:{Authorization:"Bearer "+blobToken(),"x-content-type":"application/json","x-add-random-suffix":"0","x-cache-control-max-age":"0"},body:JSON.stringify(encrypt(state))});if(!r.ok)throw new Error("Blob put HTTP "+r.status);}
function seedState(){try{const s=JSON.parse(process.env.INITIAL_STATE_JSON||"null");if(s&&Array.isArray(s.companies))return s;}catch(e){}return{companies:[],commands:[],summaries:[]};}
async function readState(){const{data}=await getVersioned();return data||seedState();}
async function putAndVerify(state){
  state._rev=(state._rev||0)+1;
  await putState(state);
  for(let i=0;i<20;i++){
    const{data}=await getVersioned();
    if(data&&(data._rev||0)>=state._rev)return;
    await new Promise(r=>setTimeout(r,500));
  }
}
async function updateState(mutator){
  for(let attempt=0;attempt<4;attempt++){
    const{data,version}=await getVersioned();
    const current=data||seedState();
    const result=await mutator(current);
    const blobs=await listBlobs(STATE_PATH);const f=blobs.find(b=>b.pathname===STATE_PATH);
    const latest=f?f.uploadedAt||null:null;
    if(latest===version){await putAndVerify(current);return result;}
  }
  const{data}=await getVersioned();const current=data||seedState();const result=await mutator(current);await putAndVerify(current);return result;
}
function json(res,status,obj){res.statusCode=status;res.setHeader("Content-Type","application/json; charset=utf-8");res.setHeader("Cache-Control","no-store");res.end(JSON.stringify(obj));}
async function readBody(req){let raw="";for await(const chunk of req){raw+=chunk;if(raw.length>200000)throw new Error("body too large");}if(!raw)return{};return JSON.parse(raw);}
const SESSION_MS=12*3600*1000; // validade curta: 12 horas
const SESSION_MAX_MS=24*3600*1000; // teto absoluto desde o login
function signSession(authAt,sessionVersion){const now=Date.now();const start=authAt||now;const exp=Math.min(now+SESSION_MS,start+SESSION_MAX_MS);const payload=Buffer.from(JSON.stringify({exp,authAt:start,sv:Number(sessionVersion)||0})).toString("base64url");const sig=crypto.createHmac("sha256",process.env.SESSION_SECRET||"").update(payload).digest("base64url");return payload+"."+sig;}
function sessionCookie(authAt,sessionVersion){return `central_session=${encodeURIComponent(signSession(authAt,sessionVersion))}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_MS/1000}`;}
function readSession(req){const cookie=req.headers.cookie||"";const m=cookie.match(/(?:^|;\s*)central_session=([^;]+)/);if(!m)return null;const[payload,sig]=decodeURIComponent(m[1]).split(".");if(!payload||!sig)return null;const expected=crypto.createHmac("sha256",process.env.SESSION_SECRET||"").update(payload).digest("base64url");if(!safeEq(sig,expected))return null;try{const d=JSON.parse(Buffer.from(payload,"base64url").toString());if(!d.exp||d.exp<=Date.now())return null;return d;}catch(e){return null;}}
function isAdmin(req){return !!readSession(req);}
async function requireAdmin(req,res){
  const session=readSession(req);
  if(!session){json(res,401,{error:"login necessário"});return false;}
  let sec;
  try{sec=await readSecurity();}catch(e){json(res,500,{error:"erro interno"});return false;}
  // Troca de senha sobe a versão: sessões de outros navegadores morrem,
  // a atual recebe cookie novo com a versão nova e continua válida.
  if((Number(session.sv)||0)!==(Number(sec.sessionVersion)||0)){json(res,401,{error:"sessão encerrada; faça login de novo"});return false;}
  // Renovação deslizante só com uso ativo e dentro do teto absoluto.
  const authAt=session.authAt||(session.exp-SESSION_MS);
  if(session.exp-Date.now()<SESSION_MS/2&&Date.now()<authAt+SESSION_MAX_MS){
    try{res.setHeader("Set-Cookie",sessionCookie(authAt,session.sv));}catch(e){}
  }
  return true;
}
function companyByKey(state,companyId,key){const c=state.companies.find(x=>x.id===companyId);if(!c||!c.active)return null;if(!safeEq(sha256(key||""),c.keyHash))return null;return c;}
function publicCompany(c){return{id:c.id,name:c.name,active:c.active!==false,createdAt:c.createdAt||null,lastContactAt:c.lastContactAt||null};}
function installPrompt(origin,company,key,signalUrl,ownerName){
const dono=String(ownerName||"").trim();
const apresentacao=dono?`Eu sou ${dono} e gerencio várias empresas`:"Eu sou o dono desta central e gerencio várias empresas";
return `Você passa a fazer parte da minha central de comando. ${apresentacao}, cada uma numa conta Muse separada. Você cuida somente desta empresa: ${company.name} (id: ${company.id}).

ENDEREÇO DA CENTRAL: ${origin}
SINAL DO VIGIA (sem chave, só sim/não): ${signalUrl}

==================================================
CHAVE DESTA EMPRESA (guarde no cofre seguro)
${key}
==================================================

ATENÇÃO AO PEDIR A CHAVE: se você precisar que o dono cole a chave numa página segura para guardá-la no cofre, diga a ele, com estas palavras ou equivalentes: "A chave está no bloco Chave desta empresa, logo acima do prompt de instalação no dashboard da Central. Copie só a chave daquele bloco e cole somente aqui, na página segura. Nunca cole a chave no chat." Não peça a chave no chat e não mostre a chave em nenhuma resposta.

INSTALAÇÃO, NESTA ORDEM
1. Guarde a chave acima no cofre seguro desta conta, pedindo ao dono que a cole na página segura conforme a instrução acima. Nunca mostre a chave em chat, arquivo comum, log ou resposta da fila.
2. Crie um vigia leve com intervalo adaptativo que consulta somente o sinal acima: a cada 15 segundos no horário comercial, das 7h às 21h no fuso desta empresa (padrão America/Sao_Paulo; use outro fuso somente se o dono informar), e a cada 2 minutos fora desse horário. A resposta é só {"tem_comando": true/false}. O vigia não recebe a chave e não lê texto de comando. Ele só acorda você quando tem_comando for true. Não reduza o intervalo fora dessa regra: cada consulta conta como uma execução na hospedagem, e muitas empresas consultando a cada 15 segundos o dia todo estouram o limite gratuito da Vercel, de 1 milhão de execuções por mês.
3. Teste o vigia com uma consulta de ensaio antes de ativar. Só ative depois do ensaio passar.
4. Ao acordar, busque comandos: GET ${origin}/api/agent/commands?companyId=${company.id} com header x-company-key: SUA_CHAVE.
5. Para cada comando: marque executando com POST ${origin}/api/agent/status, header x-company-key, corpo {"companyId":"${company.id}","commandId":"ID_DO_COMANDO","status":"executando"}.
6. Execute e responda com POST ${origin}/api/agent/respond, header x-company-key, corpo {"companyId":"${company.id}","commandId":"ID_DO_COMANDO","status":"respondido","response":"SUA RESPOSTA","source":"FONTE DOS NÚMEROS"}. Se o mesmo ID aparecer de novo, não execute outra vez.
7. Se falhar, responda status "erro" explicando o que tentou e o que falta. Não invente resultado.

REGRAS DE EXECUÇÃO
- Você só responde por ${company.name}. Comando citando outra empresa: devolva erro de destino e não execute.
- Leitura, relatório, análise, comparação e rascunho: execute direto.
- Alteração em loja, anúncio, preço, estoque, produto, promoção, publicação, pausa ou pagamento: não execute pela fila. Responda status "aguardando_aprovacao" com o plano exato e espere minha aprovação. Quando eu aprovar no dashboard, o comando volta como pendente com a marca [APROVADO PELO DONO]; só então execute.
- Nunca confirme campanha de indicação da Shopee.
- Antes de ler número de loja, confirme a conta aberta no painel. Conta errada, pare e reporte.
- Toda resposta traz empresa, horário da leitura, fonte dos números e o que ficou sem verificar. Curta e direta em português, números primeiro.

RESUMO DIÁRIO
Todos os dias às 9h, horário de Brasília, envie POST ${origin}/api/agent/summary, header x-company-key, corpo {"companyId":"${company.id}","date":"AAAA-MM-DD","text":"RESUMO DO DIA ANTERIOR: vendas, lucro ou margem, anúncios, alertas, próxima ação"}. Sem dado, diga que não houve dado. Não estime sem avisar.

CONFIRMAÇÃO
Ao terminar a instalação, envie um resumo com o texto "Instalação concluída: vigia ativo, ensaio aprovado, resumo diário às 9h" e me mostre a mesma confirmação aqui no chat, sem mostrar a chave.`;
}

// --- Armazenamento por entidade (v3): um arquivo por empresa-lista,
// comando, resumo e contato. Escritas em entidades diferentes nunca
// se sobrescrevem, mesmo com leitura defasada do Blob.
const PREFIX = "central-muse-v4/";
const COMPANIES_PATH = PREFIX + "companies.json";
function encId(id){const raw=String(id);return raw.replace(/[^a-zA-Z0-9_-]+/g,"_").slice(0,80)+"-"+sha256(raw).slice(0,12);}
async function listAll(prefix){
  const token=blobToken();let cursor=null;const out=[];
  do{
    const u=BLOB_BASE+"/?prefix="+encodeURIComponent(prefix)+"&limit=1000"+(cursor?"&cursor="+encodeURIComponent(cursor):"");
    const r=await fetch(u,{headers:{Authorization:"Bearer "+token}});
    if(!r.ok)throw new Error("Blob list HTTP "+r.status);
    const d=await r.json();out.push(...(d.blobs||[]));cursor=d.hasMore?d.cursor:null;
  }while(cursor);
  return out;
}
async function getEntity(pathname){
  const blobs=await listAll(pathname);
  const f=blobs.find(b=>b.pathname===pathname);
  if(!f)return null;
  const sep=f.url.includes("?")?"&":"?";
  const r=await fetch(f.url+sep+"cb="+Date.now().toString(36)+Math.random().toString(36).slice(2,8),{headers:{"Cache-Control":"no-cache"}});
  if(!r.ok)return null;
  return decrypt(await r.json());
}
async function putEntity(pathname,obj){
  obj._rev=(obj._rev||0)+1;
  const r=await fetch(BLOB_BASE+"/"+pathname,{method:"PUT",headers:{Authorization:"Bearer "+blobToken(),"x-content-type":"application/json","x-add-random-suffix":"0","x-cache-control-max-age":"0"},body:JSON.stringify(encrypt(obj))});
  if(!r.ok)throw new Error("Blob put HTTP "+r.status);
  for(let i=0;i<25;i++){
    const back=await getEntity(pathname);
    if(back&&(back._rev||0)>=obj._rev)return obj;
    await new Promise(res=>setTimeout(res,120));
  }
  return obj;
}
async function listEntities(prefix){
  const blobs=await listAll(prefix);const out=[];
  for(const b of blobs){
    if(!b.pathname.endsWith(".json"))continue;
    try{const sep=b.url.includes("?")?"&":"?";
      const r=await fetch(b.url+sep+"cb="+Date.now().toString(36)+Math.random().toString(36).slice(2,8),{headers:{"Cache-Control":"no-cache"}});
      if(r.ok)out.push(decrypt(await r.json()));
    }catch(e){}
  }
  return out;
}
async function readCompanies(){
  const data=await getEntity(COMPANIES_PATH);
  if(data&&Array.isArray(data.companies))return data;
  return {companies:seedState().companies,_rev:0};
}
async function updateCompanies(mutator){
  const data=await readCompanies();
  const result=await mutator(data.companies,data);
  await putEntity(COMPANIES_PATH,data);
  return result;
}
function commandPath(id){return PREFIX+"commands/"+encId(id)+".json";}
function summaryPath(id){return PREFIX+"summaries/"+encId(id)+".json";}
function contactPath(id){return PREFIX+"contact/"+encId(id)+".json";}
async function touchContact(companyId){
  try{await putEntity(contactPath(companyId),{companyId,at:new Date().toISOString()});}catch(e){}
}
async function assembleState(){
  const companiesData=await readCompanies();
  const companies=companiesData.companies;
  const companyIds=new Set(companies.map(c=>c.id));
  const cmdFiles=await listEntities(PREFIX+"commands/");
  const sumFiles=await listEntities(PREFIX+"summaries/");
  const contacts=await listEntities(PREFIX+"contact/");
  const contactMap={};for(const c of contacts)contactMap[c.companyId]=c.at;
  for(const c of companies)c.lastContactAt=contactMap[c.id]||c.lastContactAt||null;
  const commands=cmdFiles.map(f=>f.command).filter(cmd=>cmd&&companyIds.has(cmd.companyId)).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
  const summaries=sumFiles.map(f=>f.summary).filter(sum=>sum&&companyIds.has(sum.companyId)).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
  const cleanupPending=Array.isArray(companiesData.pendingCleanups)?companiesData.pendingCleanups.length:0;
  return {companies,commands,summaries,cleanupPending,ownerName:companiesData.ownerName||""};
}
async function deleteBlobUrls(urls){
  const unique=[...new Set(urls.filter(Boolean))];
  for(let i=0;i<unique.length;i+=1000){
    const chunk=unique.slice(i,i+1000);
    const r=await fetch(BLOB_BASE+"/delete",{method:"POST",headers:{Authorization:"Bearer "+blobToken(),"Content-Type":"application/json"},body:JSON.stringify({urls:chunk})});
    if(!r.ok)throw new Error("Blob delete HTTP "+r.status);
  }
  return unique.length;
}
async function collectCompanyEntityUrls(prefix,companyId,pick){
  const blobs=await listAll(prefix);const urls=[];
  for(const b of blobs){
    if(!b.pathname.endsWith(".json"))continue;
    try{
      const sep=b.url.includes("?")?"&":"?";
      const r=await fetch(b.url+sep+"cb="+Date.now().toString(36)+Math.random().toString(36).slice(2,8),{headers:{"Cache-Control":"no-cache"}});
      if(!r.ok)continue;
      const entity=pick(decrypt(await r.json()));
      if(entity&&entity.companyId===companyId)urls.push(b.url);
    }catch(e){}
  }
  return urls;
}
// Remove comandos, resumos e contato da empresa excluída. A empresa já
// deve ter saído da lista antes desta chamada, para chave e sinal
// pararem de funcionar mesmo se a limpeza demorar ou falhar no meio.
async function deleteCompanyData(companyId){
  const [commandUrls,summaryUrls,contactBlobs]=await Promise.all([
    collectCompanyEntityUrls(PREFIX+"commands/",companyId,f=>f.command),
    collectCompanyEntityUrls(PREFIX+"summaries/",companyId,f=>f.summary),
    listAll(contactPath(companyId))
  ]);
  const contactUrls=contactBlobs.filter(b=>b.pathname===contactPath(companyId)).map(b=>b.url);
  await deleteBlobUrls([...commandUrls,...summaryUrls,...contactUrls]);
  return {commands:commandUrls.length,summaries:summaryUrls.length,contacts:contactUrls.length};
}

// Limpeza em segundo plano das empresas excluídas. A exclusão síncrona
// só tira a empresa da lista (chave e sinal morrem) e grava a marca
// pendingCleanups no mesmo arquivo. Esta função apaga comandos, resumos
// e contato e só então remove a marca. Se a função encerrar antes, a
// marca continua lá e a próxima chamada retoma. Dado órfão nunca fica
// acessível: assembleState e os caminhos do agente só enxergam empresas
// que estão na lista.
async function processPendingCleanups(req){
  const data=await readCompanies();
  const pending=Array.isArray(data.pendingCleanups)?data.pendingCleanups:[];
  if(!pending.length)return {processed:0,remaining:0};
  const done=[];const failed=[];
  for(const item of pending){
    try{
      await deleteCompanyData(item.companyId);
      done.push(item);
    }catch(e){failed.push(item);}
  }
  if(done.length||failed.length){
    await updateCompanies((companies,root)=>{
      const doneIds=new Set(done.map(i=>i.companyId));
      root.pendingCleanups=(Array.isArray(root.pendingCleanups)?root.pendingCleanups:[])
        .filter(i=>!doneIds.has(i.companyId))
        .map(i=>failed.some(f=>f.companyId===i.companyId)?Object.assign({},i,{attempts:(i.attempts||0)+1,lastAttemptAt:new Date().toISOString()}):i);
    });
  }
  for(const item of done){
    try{await updateSecurity(s=>auditEvent(s,"empresa_excluida",req||null,item.name||item.companyId));}catch(e){}
  }
  const after=await readCompanies();
  return {processed:done.length,remaining:Array.isArray(after.pendingCleanups)?after.pendingCleanups.length:0};
}

// --- Senha do dashboard (primeiro acesso) ---
// Instalação nova: nenhuma senha em variável de ambiente. A primeira
// abertura mostra "Criar senha"; guardamos só o hash scrypt, criptografado
// no Blob como as demais entidades. Instalação antiga com
// ADMIN_PASSWORD_HASH definida segue entrando com a mesma senha (legado),
// e o caminho de criar senha fica fechado.
const AUTH_PATH = PREFIX + "auth.json";
function hashPassword(password){
  const salt=crypto.randomBytes(16);
  const hash=crypto.scryptSync(String(password),salt,64,{N:16384,r:8,p:1});
  return ["scrypt",16384,8,1,salt.toString("base64"),hash.toString("base64")].join("$");
}
function verifyPasswordHash(password,stored){
  try{
    const parts=String(stored||"").split("$");
    if(parts.length!==6||parts[0]!=="scrypt")return false;
    const salt=Buffer.from(parts[4],"base64");
    const expected=Buffer.from(parts[5],"base64");
    const actual=crypto.scryptSync(String(password),salt,expected.length,{N:Number(parts[1]),r:Number(parts[2]),p:Number(parts[3])});
    return actual.length===expected.length&&crypto.timingSafeEqual(actual,expected);
  }catch(e){return false;}
}
async function getAuthRecord(){
  const blobs=await listAll(AUTH_PATH);
  const f=blobs.find(b=>b.pathname===AUTH_PATH);
  if(f){
    const sep=f.url.includes("?")?"&":"?";
    const r=await fetch(f.url+sep+"cb="+Date.now().toString(36)+Math.random().toString(36).slice(2,8),{headers:{"Cache-Control":"no-cache"}});
    if(!r.ok)throw new Error("auth fetch HTTP "+r.status);
    const data=decrypt(await r.json());
    if(data&&data.passwordHash)return{source:"stored",passwordHash:data.passwordHash};
    throw new Error("auth record invalid");
  }
  const legacy=(process.env.ADMIN_PASSWORD_HASH||"").trim();
  if(legacy)return{source:"legacy-env",passwordHash:legacy};
  return null;
}
async function createDashboardPassword(password){
  const existing=await getAuthRecord();
  if(existing)return{ok:false,reason:"exists"};
  const record={passwordHash:hashPassword(password),createdAt:new Date().toISOString()};
  await putEntity(AUTH_PATH,record);
  const back=await getAuthRecord();
  if(!back||back.source!=="stored"||back.passwordHash!==record.passwordHash)return{ok:false,reason:"exists"};
  return{ok:true};
}
async function verifyDashboardPassword(password){
  const record=await getAuthRecord();
  if(!record)return{ok:false,reason:"no-password"};
  if(record.source==="stored")return{ok:verifyPasswordHash(password,record.passwordHash)};
  return{ok:safeEq(sha256(password||""),record.passwordHash)};
}

async function changeDashboardPassword(password){
  const existing=await getAuthRecord();
  if(!existing)return{ok:false,reason:"no-password"};
  const record={passwordHash:hashPassword(password),createdAt:existing.createdAt||null,changedAt:new Date().toISOString()};
  await putEntity(AUTH_PATH,record);
  const back=await getAuthRecord();
  if(!back||back.source!=="stored"||back.passwordHash!==record.passwordHash)throw new Error("password change verify failed");
  return{ok:true};
}

// --- Blindagem: bloqueio progressivo, TOTP, recuperação e auditoria ---
// Tudo num arquivo criptografado próprio. Nunca guardamos senha, código
// digitado nem chave de empresa aqui: só contadores, hashes e eventos.
const SECURITY_PATH = PREFIX + "security.json";
async function readSecurity(){
  const data=await getEntity(SECURITY_PATH);
  if(data&&typeof data==="object")return Object.assign({attempts:{},audit:[],totp:null,pendingTotp:null,recoveryHashes:[],sessionVersion:0},data);
  return {attempts:{},audit:[],totp:null,pendingTotp:null,recoveryHashes:[],sessionVersion:0,_rev:0};
}
async function updateSecurity(mutator){
  const data=await readSecurity();
  const result=await mutator(data);
  await putEntity(SECURITY_PATH,data);
  return result;
}
function originId(req){
  const fwd=String(req.headers["x-forwarded-for"]||"").split(",")[0].trim();
  const ip=fwd||req.headers["x-real-ip"]||(req.socket&&req.socket.remoteAddress)||"desconhecida";
  return sha256(ip).slice(0,16);
}
function auditEvent(sec,type,req,detail){
  sec.audit=Array.isArray(sec.audit)?sec.audit:[];
  sec.audit.unshift({at:new Date().toISOString(),type,origin:req?originId(req):null,detail:detail||null});
  sec.audit=sec.audit.slice(0,200);
}
const LOCK_STEPS_MS=[60*1000,5*60*1000,15*60*1000,60*60*1000];
function lockRemainingMs(sec,req){
  const a=sec.attempts&&sec.attempts[originId(req)];
  if(!a||!a.lockedUntil)return 0;
  return Math.max(0,a.lockedUntil-Date.now());
}
// Registra falha e devolve ms de bloqueio (0 se ainda não bloqueou).
function registerFailure(sec,req){
  const id=originId(req);
  sec.attempts=sec.attempts||{};
  const a=sec.attempts[id]||{fails:0,locks:0,lockedUntil:0};
  a.fails=(a.fails||0)+1;a.lastAt=new Date().toISOString();
  let locked=0;
  if(a.fails>=5){
    locked=LOCK_STEPS_MS[Math.min(a.locks||0,LOCK_STEPS_MS.length-1)];
    a.locks=(a.locks||0)+1;a.fails=0;a.lockedUntil=Date.now()+locked;
  }
  sec.attempts[id]=a;
  return locked;
}
function clearFailures(sec,req){
  if(sec.attempts)delete sec.attempts[originId(req)];
}
// TOTP padrão (RFC 6238): HMAC-SHA1, 30s, 6 dígitos, janela de +-1 passo.
const B32="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function base32Encode(buf){
  let bits=0,value=0,out="";
  for(const byte of buf){value=(value<<8)|byte;bits+=8;while(bits>=5){out+=B32[(value>>>(bits-5))&31];bits-=5;}}
  if(bits>0)out+=B32[(value<<(5-bits))&31];
  return out;
}
function base32Decode(str){
  let bits=0,value=0;const out=[];
  for(const ch of String(str).toUpperCase().replace(/[^A-Z2-7]/g,"")){
    value=(value<<5)|B32.indexOf(ch);bits+=5;
    if(bits>=8){out.push((value>>>(bits-8))&255);bits-=8;}
  }
  return Buffer.from(out);
}
function totpCode(secret,atMs){
  const counter=Math.floor((atMs||Date.now())/30000);
  const msg=Buffer.alloc(8);msg.writeBigUInt64BE(BigInt(counter));
  const mac=crypto.createHmac("sha1",base32Decode(secret)).update(msg).digest();
  const offset=mac[mac.length-1]&15;
  const code=((mac[offset]&127)<<24)|((mac[offset+1]&255)<<16)|((mac[offset+2]&255)<<8)|(mac[offset+3]&255);
  return String(code%1000000).padStart(6,"0");
}
function verifyTotp(secret,code){
  const clean=String(code||"").replace(/\D/g,"");
  if(clean.length!==6)return false;
  const now=Date.now();
  for(const delta of[-30000,0,30000])if(safeEq(totpCode(secret,now+delta),clean))return true;
  return false;
}
function newTotpSecret(){return base32Encode(crypto.randomBytes(20));}
function normalizeRecovery(code){return String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"");}
function newRecoveryCodes(){
  const codes=[];
  for(let i=0;i<8;i++){
    const raw=crypto.randomBytes(5).toString("hex").toUpperCase();
    codes.push(raw.slice(0,4)+"-"+raw.slice(4,8)+"-"+raw.slice(8,10));
  }
  return codes;
}

// --- Histórico: no máximo 10 comandos por empresa ---
// Ao entrar comando novo acima de 10 naquela empresa, o encerrado mais
// antigo dela sai do armazenamento. Comando em andamento (pendente,
// executando ou aguardando aprovação) nunca é apagado pela limpeza, e o
// resumo diário fica fora dessa conta.
const HISTORY_LIMIT = 10;
const OPEN_STATUSES = ["pendente","executando","aguardando_aprovacao"];
function selectPrunableCommands(commands, companyId, limit){
  const max = limit || HISTORY_LIMIT;
  const mine = commands.filter(c=>c&&c.companyId===companyId)
    .slice().sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
  if(mine.length<=max) return [];
  return mine.slice(max).filter(c=>!OPEN_STATUSES.includes(c.status));
}
async function listCommandFiles(){
  const blobs=await listAll(PREFIX+"commands/");const out=[];
  for(const b of blobs){
    if(!b.pathname.endsWith(".json"))continue;
    try{
      const sep=b.url.includes("?")?"&":"?";
      const r=await fetch(b.url+sep+"cb="+Date.now().toString(36)+Math.random().toString(36).slice(2,8),{headers:{"Cache-Control":"no-cache"}});
      if(!r.ok)continue;
      const data=decrypt(await r.json());
      if(data&&data.command)out.push({command:data.command,url:b.url,pathname:b.pathname});
    }catch(e){}
  }
  return out;
}
async function pruneCompanyHistory(companyId){
  const files=await listCommandFiles();
  const prunable=selectPrunableCommands(files.map(f=>f.command),companyId);
  if(!prunable.length)return {removed:0};
  const ids=new Set(prunable.map(c=>c.id));
  const urls=files.filter(f=>ids.has(f.command.id)).map(f=>f.url);
  await deleteBlobUrls(urls);
  return {removed:urls.length};
}

module.exports={sha256,safeEq,readState,updateState,json,readBody,signSession,sessionCookie,readSession,isAdmin,requireAdmin,readSecurity,updateSecurity,originId,auditEvent,lockRemainingMs,registerFailure,clearFailures,verifyTotp,totpCode,newTotpSecret,normalizeRecovery,newRecoveryCodes,companyByKey,publicCompany,installPrompt,readCompanies,updateCompanies,getEntity,putEntity,listEntities,commandPath,summaryPath,touchContact,assembleState,deleteCompanyData,processPendingCleanups,PREFIX,HISTORY_LIMIT,selectPrunableCommands,pruneCompanyHistory,getAuthRecord,createDashboardPassword,verifyDashboardPassword,changeDashboardPassword};
