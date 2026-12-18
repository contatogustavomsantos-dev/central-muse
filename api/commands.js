const crypto=require("crypto");
const {json,readBody,requireAdmin,readCompanies,getEntity,putEntity,commandPath,pruneCompanyHistory}=require("../lib/core");
module.exports=async(req,res)=>{
 if(!(await requireAdmin(req,res)))return;
 try{
  if(req.method==="POST"){
   const b=await readBody(req);
   const text=String(b.text||"").trim();
   const ids=Array.isArray(b.companyIds)?b.companyIds:[];
   if(!text||!ids.length)return json(res,400,{error:"informe texto e ao menos uma empresa"});
   const baseId=String(b.commandId||crypto.randomUUID());
   const {companies}=await readCompanies();
   const created=[];
   for(const companyId of ids){
     const comp=companies.find(c=>c.id===companyId);
     if(!comp||comp.active===false)continue;
     const id=baseId+":"+companyId;
     const existing=await getEntity(commandPath(id));
     if(existing&&existing.command){created.push(existing.command);continue;}
     const cmd={id,companyId,companyName:comp.name,text,origin:b.origin==="Agente"?"Agente":"Dono",status:"pendente",createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),response:null,source:null};
     await putEntity(commandPath(id),{command:cmd});
     created.push(cmd);
   }
   if(!created.length)return json(res,400,{error:"nenhuma empresa ativa selecionada"});
   for(const companyId of [...new Set(created.map(c=>c.companyId))]){
     try{await pruneCompanyHistory(companyId);}catch(e){}
   }
   return json(res,201,{commands:created});
  }
  if(req.method==="PATCH"){
   const b=await readBody(req);
   const file=await getEntity(commandPath(b.commandId));
   if(!file||!file.command||file.command.status!=="aguardando_aprovacao")return json(res,404,{error:"comando não está aguardando aprovação"});
   const cmd=file.command;
   if(b.decision==="aprovar"){cmd.status="pendente";cmd.text="[APROVADO PELO DONO] "+cmd.text;cmd.response=null;}
   else{cmd.status="erro";cmd.response="Recusado pelo dono no dashboard.";}
   cmd.updatedAt=new Date().toISOString();
   await putEntity(commandPath(cmd.id),file);
   try{await pruneCompanyHistory(cmd.companyId);}catch(e){}
   return json(res,200,{command:cmd});
  }
  return json(res,405,{error:"método não permitido"});
 }catch(e){return json(res,500,{error:"erro interno"});}
};
