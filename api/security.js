const {json,readBody,requireAdmin,readSecurity,updateSecurity,auditEvent,verifyTotp,newTotpSecret,newRecoveryCodes,sha256,normalizeRecovery,verifyDashboardPassword,changeDashboardPassword,sessionCookie}=require("../lib/core");

module.exports=async(req,res)=>{
 if(!(await requireAdmin(req,res)))return;
 try{
  if(req.method==="GET"){
   const sec=await readSecurity();
   return json(res,200,{
    totpEnabled:!!sec.totp,
    totpEnabledAt:sec.totp?sec.totp.enabledAt:null,
    recoveryRemaining:(sec.recoveryHashes||[]).length,
    audit:(sec.audit||[]).slice(0,50)
   });
  }
  if(req.method!=="POST")return json(res,405,{error:"método não permitido"});
  const b=await readBody(req);

  if(b.action==="totp-start"){
   const sec=await readSecurity();
   if(sec.totp)return json(res,409,{error:"o código do celular já está ativado"});
   const secret=newTotpSecret();
   await updateSecurity(s=>{
    s.pendingTotp={secret,createdAt:new Date().toISOString()};
    auditEvent(s,"codigo_celular_ativacao_iniciada",req);
   });
   const label=encodeURIComponent("Central Muse");
   const otpauth=`otpauth://totp/${label}?secret=${secret}&issuer=${label}&digits=6&period=30`;
   // Segredo mostrado uma única vez, só nesta resposta, para escanear/digitar.
   return json(res,200,{ok:true,secret,otpauth});
  }

  if(b.action==="totp-cancel"){
   const result=await updateSecurity(s=>{
    if(s.totp)return {status:409,error:"o código do celular já está ativado"};
    const hadPending=!!s.pendingTotp;
    // Invalida o segredo pendente: aquele QR/chave não ativa mais nada.
    s.pendingTotp=null;
    if(hadPending)auditEvent(s,"codigo_celular_ativacao_cancelada",req);
    return {status:200,cancelled:hadPending};
   });
   if(result.status!==200)return json(res,result.status,{error:result.error});
   return json(res,200,{ok:true,cancelled:result.cancelled});
  }

  if(b.action==="totp-confirm"){
   const recoveryCodes=newRecoveryCodes();
   const result=await updateSecurity(s=>{
    if(s.totp)return {status:409,error:"o código do celular já está ativado"};
    if(!s.pendingTotp)return {status:409,error:"inicie a ativação antes de confirmar"};
    if(!verifyTotp(s.pendingTotp.secret,b.code)){
     auditEvent(s,"codigo_celular_confirmacao_recusada",req);
     return {status:401,error:"código incorreto; confira o aplicativo autenticador e tente de novo"};
    }
    s.totp={secret:s.pendingTotp.secret,enabledAt:new Date().toISOString()};
    s.pendingTotp=null;
    s.recoveryHashes=recoveryCodes.map(c=>sha256(normalizeRecovery(c)));
    auditEvent(s,"codigo_celular_ativado",req);
    return {status:200};
   });
   if(result.status!==200)return json(res,result.status,{error:result.error});
   // Códigos de recuperação mostrados uma única vez; guardamos só os hashes.
   return json(res,200,{ok:true,recoveryCodes});
  }

  if(b.action==="totp-disable"){
   const sec=await readSecurity();
   if(!sec.totp)return json(res,409,{error:"o código do celular não está ativado"});
   const password=await verifyDashboardPassword(b.password||"");
   if(!password.ok||!verifyTotp(sec.totp.secret,b.code)){
    await updateSecurity(s=>auditEvent(s,"codigo_celular_desativacao_recusada",req));
    return json(res,401,{error:"senha ou código incorreto; nada foi desativado"});
   }
   await updateSecurity(s=>{
    s.totp=null;s.pendingTotp=null;s.recoveryHashes=[];
    auditEvent(s,"codigo_celular_desativado",req);
   });
   return json(res,200,{ok:true});
  }

  if(b.action==="password-change"){
   const password=String(b.password||"");
   if(password.length<8)return json(res,400,{error:"a nova senha precisa de pelo menos 8 caracteres"});
   if(password!==String(b.confirm||""))return json(res,400,{error:"a confirmação não bate com a nova senha"});
   const sec=await readSecurity();
   if(sec.totp&&!verifyTotp(sec.totp.secret,b.code)){
    await updateSecurity(s=>auditEvent(s,"senha_alteracao_recusada",req,"código incorreto"));
    return json(res,401,{error:"código incorreto; a senha não foi alterada"});
   }
   const changed=await changeDashboardPassword(password);
   if(!changed.ok)return json(res,409,{error:"crie a senha no primeiro acesso antes de trocar"});
   let sessionVersion=0;
   await updateSecurity(s=>{
    s.sessionVersion=(Number(s.sessionVersion)||0)+1;
    sessionVersion=s.sessionVersion;
    auditEvent(s,"senha_alterada",req,sec.totp?"com código do celular":"sessão logada");
   });
   // Sessão atual continua válida com a versão nova; as outras morrem.
   res.setHeader("Set-Cookie",sessionCookie(null,sessionVersion));
   return json(res,200,{ok:true});
  }

  return json(res,400,{error:"ação desconhecida"});
 }catch(e){return json(res,500,{error:"erro interno"});}
};
