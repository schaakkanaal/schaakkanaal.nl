export const API="https://api.schaakkanaal.nl/study/v1/";
export const ACCOUNT="https://api.schaakkanaal.nl/study/account/";
export const VERSION="woodpecker-v1";
export class ApiError extends Error{
 constructor(status,code){super(code||"request_failed");this.status=status}
}
export async function api(endpoint,payload){
 const body=payload===undefined?undefined:JSON.stringify(payload);
 const res=await fetch(API+endpoint,{credentials:"include",cache:"no-store",signal:AbortSignal.timeout(20000),...(body===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json","X-Study-Request":"1"},body,keepalive:new TextEncoder().encode(body).length<60000})});
 let data;try{data=await res.json()}catch{throw new ApiError(res.status,"invalid_response")}
 if(!res.ok)throw new ApiError(res.status,data.error);
 return data;
}
// One flight at a time; each request is account-bound and uses its confirmed revision.
export class ProgressSync{
 constructor({accountId,revision,state,send,report=()=>{}}){
  this.accountId=accountId;this.revision=revision;this.confirmed=JSON.stringify(state);
  this.send=send;this.report=report;this.pending=undefined;this.running=null;this.halted=false;
 }
 get dirty(){return this.pending!==undefined||this.running!==null}
 queue(state){
  if(this.halted)return false;
  this.pending=JSON.stringify(state);
  if(!this.running&&this.pending===this.confirmed){this.pending=undefined;return true}
  this.report("saving");
  this.kick();
  return true
 }
 kick(){
  if(this.running||this.halted)return;
  this.running=Promise.resolve().then(()=>this.drain()).finally(()=>{
   this.running=null;
   if(!this.halted&&this.pending!==undefined)this.kick();
   else if(!this.halted)this.report("saved");
  })
 }
 async drain(){
  try{
   while(this.pending!==undefined){
    const snapshot=this.pending;this.pending=undefined;
    if(snapshot===this.confirmed)continue;
    const r=await this.send({accountId:this.accountId,version:VERSION,revision:this.revision,state:JSON.parse(snapshot)});
    if(r.accountId!==this.accountId||r.version!==VERSION||r.revision!==this.revision+1)throw new Error("invalid_confirmation");
    this.revision=r.revision;this.confirmed=snapshot;
   }
  }catch(error){this.halted=true;this.report("halted",error)}
 }
 async flush(){while(this.running)await this.running;return !this.halted&&!this.dirty}
}
