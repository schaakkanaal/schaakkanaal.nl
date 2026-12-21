import assert from "node:assert/strict";
import {ProgressSync,VERSION,ApiError} from "./beta-progress.mjs";
const accountId="u-1";
let events=[],calls=[],release;
const sync=new ProgressSync({accountId,revision:0,state:null,report:(...args)=>events.push(args),send:async payload=>{
  calls.push(payload);
  if(calls.length===1)await new Promise(r=>release=r);
  return {accountId,version:VERSION,revision:payload.revision+1}
}});
sync.queue({result:1});
await new Promise(r=>setTimeout(r,0));
sync.queue({result:2});sync.queue({result:3});release();
assert.equal(await sync.flush(),true);
assert.deepEqual(calls.map(x=>[x.accountId,x.revision,x.state.result]),[[accountId,0,1],[accountId,1,3]]);
assert.equal(sync.dirty,false);
sync.queue({result:3});await sync.flush();assert.equal(calls.length,2);
sync.queue(null);await sync.flush();assert.equal(calls[2].state,null);assert.equal(calls[2].revision,2);
let count=0;
const conflict=new ProgressSync({accountId,revision:1,state:{},send:async()=>{count++;throw new ApiError(409,"account_changed")}});
conflict.queue({x:1});assert.equal(await conflict.flush(),false);assert.equal(conflict.halted,true);
assert.equal(conflict.queue({x:2}),false);assert.equal(count,1);
const wrongAccount=new ProgressSync({accountId,revision:0,state:null,send:async()=>({accountId:"u-2",version:VERSION,revision:1})});
wrongAccount.queue({result:1});assert.equal(await wrongAccount.flush(),false);assert.equal(wrongAccount.halted,true);
console.log("Sync-tests geslaagd: volgorde, samenvoegen, reset, conflicten, verkeerde accountbevestiging.");
