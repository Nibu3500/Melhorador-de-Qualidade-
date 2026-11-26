// Cloudflare Worker for Foto Studio Stefani. Set POOF_API_KEY and ACCESS_TOKEN as secrets.
// Never place actual credentials in this repository.
const ORIGIN="https://nibu3500.github.io";
const API="https://api.poof.bg/v1";
const MAX=20*1024*1024;
const cors={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Authorization,Content-Type","Vary":"Origin","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
function reply(body,status=200){return new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});}
async function matches(a,b){
 const enc=new TextEncoder();
 const [x,y]=await Promise.all([crypto.subtle.digest("SHA-256",enc.encode(a)),crypto.subtle.digest("SHA-256",enc.encode(b))]);
 const u=new Uint8Array(x),v=new Uint8Array(y);let diff=0;for(let i=0;i<u.length;i++)diff|=u[i]^v[i];return diff===0;
}
async function getAccount(env){
 const r=await fetch(API+"/me",{headers:{"x-api-key":env.POOF_API_KEY},redirect:"error"});
 if(!r.ok)throw Error("Poof não confirmou a conta (HTTP "+r.status+").");
 const a=await r.json();
 if(typeof a.plan!=="string"||!Number.isFinite(a.maxCredits)||!Number.isFinite(a.usedCredits))throw Error("Saldo não reconhecido.");
 return {plan:a.plan,remaining:Math.max(0,a.maxCredits-a.usedCredits),maxCredits:a.maxCredits,autoRecharge:a.autoRechargeThreshold!=null};
}
export default {async fetch(req,env){
 if(req.headers.get("Origin")!==ORIGIN)return new Response("Origin not allowed",{status:403});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(!env.POOF_API_KEY||!env.ACCESS_TOKEN||env.ACCESS_TOKEN.length<24)return reply({error:"Servidor ainda não configurado."},503);
 const auth=req.headers.get("Authorization")||"";
 if(!auth.startsWith("Bearer ")||auth.length>1024||!await matches(auth.slice(7),env.ACCESS_TOKEN))return reply({error:"Código de acesso inválido."},401);
 const path=new URL(req.url).pathname;
 try{
  if(path==="/balance"&&req.method==="GET")return reply(await getAccount(env));
  if(path!=="/remove"||req.method!=="POST")return reply({error:"Rota inválida."},404);
  const type=(req.headers.get("Content-Type")||"").split(";")[0];
  if(type!=="image/png"&&type!=="image/jpeg")return reply({error:"Envie PNG ou JPG."},415);
  const length=Number(req.headers.get("Content-Length"));if(length>MAX)return reply({error:"Limite de 20 MB."},413);
  if(!req.body)return reply({error:"Imagem ausente."},400);
  const reader=req.body.getReader(),chunks=[];let total=0;
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX){await reader.cancel();return reply({error:"Limite de 20 MB."},413);}chunks.push(value);}
  const file=new Blob(chunks,{type});const signature=new Uint8Array(await file.slice(0,8).arrayBuffer());
  const isPng=signature.length===8&&[137,80,78,71,13,10,26,10].every((v,i)=>signature[i]===v);
  const isJpeg=signature.length>=3&&signature[0]===255&&signature[1]===216&&signature[2]===255;
  if(!(type==="image/png"?isPng:isJpeg))return reply({error:"Arquivo não corresponde ao formato."},400);
  const account=await getAccount(env);
  if(account.plan.toLowerCase()!=="free"||account.autoRecharge)return reply({error:"Integração limitada ao plano Free, sem recarga automática."},403);
  if(account.remaining<1)return reply({error:"Créditos gratuitos esgotados."},402);
  const form=new FormData();form.append("file",file,isPng?"imagem.png":"imagem.jpg");form.append("format","png");form.append("size","full");form.append("crop","false");
  const result=await fetch(API+"/remove",{method:"POST",headers:{"x-api-key":env.POOF_API_KEY},body:form,redirect:"error"});
  if(result.status!==200){const s=result.status;return reply({error:"Poof respondeu HTTP "+s+". Confira o painel antes de repetir."},s>=400&&s<=599?s:502);}
  if(!(result.headers.get("Content-Type")||"").toLowerCase().startsWith("image/png"))return reply({error:"Poof não retornou PNG. Confira o consumo antes de repetir."},502);
  return new Response(result.body,{headers:{...cors,"Content-Type":"image/png"}});
 }catch(e){return reply({error:"Falha de comunicação com Poof. Confira a conta e os créditos antes de repetir."},502);}
}};
