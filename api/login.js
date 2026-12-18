const {json,readBody,sessionCookie,getAuthRecord,createDashboardPassword,verifyDashboardPassword,readSecurity,updateSecurity,auditEvent,lockRemainingMs,registerFailure,clearFailures,verifyTotp,sha256,normalizeRecovery,safeEq,updateCompanies}=require("../lib/core");

function lockedResponse(res,ms){
  const minutes=Math.max(1,Math.ceil(ms/60000));
  return json(res,429,{error:`Muitas tentativas. Aguarde ${minutes} ${minutes===1?"minuto":"minutos"} e tente de novo.`,retryAfterMinutes:minutes});
}

module.exports=async(req,res)=>{
 try{
  if(req.method==="GET"){
   const record=await getAuthRecord();
   let totpEnabled=false;
   try{totpEnabled=!!(await readSecurity()).totp;}catch(e){}
   return json(res,200,{needsSetup:!record,totpEnabled});
  }
  if(req.method!=="POST")return json(res,405,{error:"método não permitido"});
  const b=await readBody(req);

  if(b.action==="setup"){
   const sec=await readSecurity();
   const remaining=lockRemainingMs(sec,req);
   if(remaining>0)return lockedResponse(res,remaining);
   const password=String(b.password||"");
   if(password.length<8)return json(res,400,{error:"a senha precisa de pelo menos 8 caracteres"});
   if(password!==String(b.confirm||""))return json(res,400,{error:"a confirmação não bate com a senha"});
   const result=await createDashboardPassword(password);
   if(!result.ok){
    await updateSecurity(s=>{const locked=registerFailure(s,req);auditEvent(s,"criacao_senha_recusada",req,locked?"bloqueio temporário ativado":null);});
    return json(res,409,{error:"a senha já foi criada; faça login"});
   }
   const ownerName=String(b.ownerName||"").trim().slice(0,60);
   if(ownerName){try{await updateCompanies((companies,root)=>{root.ownerName=ownerName;});}catch(e){}}
   await updateSecurity(s=>{clearFailures(s,req);auditEvent(s,"senha_criada_primeiro_acesso",req);});
   // Entra direto e a interface oferece ativar o código do celular em seguida.
   res.setHeader("Set-Cookie",sessionCookie(null,sec.sessionVersion));
   return json(res,201,{ok:true,created:true,offerTotp:true});
  }

  // Login: senha e, se ativado, código do celular ou de recuperação.
  const sec=await readSecurity();
  const remaining=lockRemainingMs(sec,req);
  if(remaining>0)return lockedResponse(res,remaining);

  const result=await verifyDashboardPassword(b.password||"");
  if(result.reason==="no-password")return json(res,409,{error:"primeiro acesso: crie a senha",needsSetup:true});

  let codeOk=true,usedRecovery=false;
  if(result.ok&&sec.totp){
   const code=String(b.code||"").trim();
   codeOk=verifyTotp(sec.totp.secret,code);
   if(!codeOk&&code){
    const hash=sha256(normalizeRecovery(code));
    codeOk=(sec.recoveryHashes||[]).some(h=>safeEq(h,hash));
    usedRecovery=codeOk;
   }
  }

  if(!result.ok||!codeOk){
   let locked=0;
   await updateSecurity(s=>{
    locked=registerFailure(s,req);
    auditEvent(s,"login_recusado",req,!result.ok?"senha incorreta":"código incorreto");
    if(locked)auditEvent(s,"bloqueio_temporario",req,Math.ceil(locked/60000)+" min");
   });
   if(locked>0)return lockedResponse(res,locked);
   return json(res,401,{error:sec.totp?"senha ou código incorreto":"senha incorreta",totpEnabled:!!sec.totp});
  }

  await updateSecurity(s=>{
   clearFailures(s,req);
   if(usedRecovery){
    const hash=sha256(normalizeRecovery(b.code));
    s.recoveryHashes=(s.recoveryHashes||[]).filter(h=>!safeEq(h,hash));
    auditEvent(s,"codigo_recuperacao_usado",req,(s.recoveryHashes.length)+" restantes");
   }
   auditEvent(s,"login_ok",req,sec.totp?(usedRecovery?"senha + recuperação":"senha + código"):"senha");
  });
  res.setHeader("Set-Cookie",sessionCookie(null,sec.sessionVersion));
  return json(res,200,{ok:true,totpEnabled:!!sec.totp});
 }catch(e){return json(res,500,{error:"erro interno"});}
};
