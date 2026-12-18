const {json,readCompanies,listEntities,PREFIX,companyByKey,touchContact}=require("../../lib/core");
module.exports=async(req,res)=>{
 try{
  const url=new URL(req.url,"https://x");
  const companyId=url.searchParams.get("companyId");
  const {companies}=await readCompanies();
  const c=companyByKey({companies},companyId,req.headers["x-company-key"]);
  if(!c)return json(res,401,{error:"chave inválida para esta empresa"});
  await touchContact(c.id);
  const files=await listEntities(PREFIX+"commands/");
  const out=files.map(f=>f.command).filter(cmd=>cmd&&cmd.companyId===c.id&&cmd.status==="pendente")
    .map(cmd=>({id:cmd.id,companyId:cmd.companyId,companyName:c.name,text:cmd.text,origin:cmd.origin,createdAt:cmd.createdAt}));
  return json(res,200,{commands:out});
 }catch(e){return json(res,500,{error:"erro interno"});}
};
