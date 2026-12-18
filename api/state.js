const {json,assembleState,requireAdmin,publicCompany}=require("../lib/core");
module.exports=async(req,res)=>{
 if(!(await requireAdmin(req,res)))return;
 try{const s=await assembleState();
  return json(res,200,{companies:s.companies.map(publicCompany),commands:s.commands.slice(0,200),summaries:s.summaries.slice(0,100),cleanupPending:s.cleanupPending||0,ownerName:s.ownerName||""});
 }catch(e){return json(res,500,{error:"erro ao ler estado"});}
};
