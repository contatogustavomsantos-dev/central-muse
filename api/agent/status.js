const {json,readBody,readCompanies,getEntity,putEntity,commandPath,companyByKey,touchContact}=require("../../lib/core");
module.exports=async(req,res)=>{
 if(req.method!=="POST")return json(res,405,{error:"método não permitido"});
 try{const b=await readBody(req);
  const {companies}=await readCompanies();
  const c=companyByKey({companies},b.companyId,req.headers["x-company-key"]);
  if(!c)return json(res,401,{error:"chave inválida para esta empresa"});
  const file=await getEntity(commandPath(b.commandId));
  if(!file||!file.command||file.command.companyId!==c.id)return json(res,401,{error:"comando inválido para esta empresa"});
  await touchContact(c.id);
  const cmd=file.command;
  if(!["respondido","erro","aguardando_aprovacao"].includes(cmd.status)&&b.status==="executando"){
    cmd.status="executando";cmd.updatedAt=new Date().toISOString();
    await putEntity(commandPath(cmd.id),file);
  }
  return json(res,200,{command:cmd});
 }catch(e){return json(res,500,{error:"erro interno"});}
};
