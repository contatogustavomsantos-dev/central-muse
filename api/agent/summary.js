const {json,readBody,readCompanies,putEntity,summaryPath,companyByKey,touchContact}=require("../../lib/core");
module.exports=async(req,res)=>{
 if(req.method!=="POST")return json(res,405,{error:"método não permitido"});
 try{const b=await readBody(req);
  const {companies}=await readCompanies();
  const c=companyByKey({companies},b.companyId,req.headers["x-company-key"]);
  if(!c)return json(res,401,{error:"chave inválida para esta empresa"});
  await touchContact(c.id);
  const date=b.date||new Date().toISOString().slice(0,10);
  const summary={id:c.id+":"+date,companyId:c.id,companyName:c.name,date,text:String(b.text||""),createdAt:new Date().toISOString()};
  await putEntity(summaryPath(summary.id),{summary});
  return json(res,200,{summary});
 }catch(e){return json(res,500,{error:"erro interno"});}
};
