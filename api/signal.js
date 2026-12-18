const {json,readCompanies,listEntities,PREFIX,sha256,safeEq}=require("../lib/core");
module.exports=async(req,res)=>{
 try{
  const url=new URL(req.url,"https://x");
  const {companies}=await readCompanies();
  const c=companies.find(x=>x.id===url.searchParams.get("c"));
  if(!c||c.active===false||!safeEq(sha256(url.searchParams.get("t")||""),c.signalHash))return json(res,200,{tem_comando:false});
  const files=await listEntities(PREFIX+"commands/");
  const tem=files.some(f=>f.command&&f.command.companyId===c.id&&f.command.status==="pendente");
  return json(res,200,{tem_comando:tem});
 }catch(e){return json(res,200,{tem_comando:false});}
};
