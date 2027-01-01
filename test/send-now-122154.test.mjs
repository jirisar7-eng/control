import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createApp, VERSION } from "../src/server.mjs";
import { agentTokenHash } from "../src/agent-tokens.mjs";
import { openApiDocument } from "../src/openapi.mjs";
import { CTRL_UI_ITEMS } from "../src/ctrl-ui-registry.mjs";
import { CHANGELOG } from "../src/help.mjs";
import { postChatMessage } from "../src/chat.mjs";
const NOW=new Date().toISOString(), FUT="2027-12-25T00:00:00.000Z";
const TOK={sofie:["Sofie","hlavni-ai","syn_agent_sofie122154aaaaaaaaaaaaaaaa"],
klara:["Klára","zastupkyne-sofie","syn_agent_klara122154aaaaaaaaaaaaaaaa"],
tomas:["Tomáš","tester-zarizeni","syn_agent_tomas122154aaaaaaaaaaaaaaaa"]};
test("send-now: wait probudí insert, chat @ auto, RBAC, ack",async()=>{
 assert.equal(VERSION,"1.22.165"); assert.equal(CHANGELOG[0].version,"1.22.165");
 const pkg=JSON.parse(readFileSync(new URL("../package.json",import.meta.url),"utf8"));
 assert.equal(pkg.version,"1.22.165");
 const api=openApiDocument(VERSION).paths;
 assert.ok(api["/v1/agent/send-now"]?.post);
 assert.ok(api["/v1/agent/send-now/wait"]?.get);
 assert.ok(api["/v1/agent/send-now/{id}/ack"]?.post);
 assert.ok(CTRL_UI_ITEMS.some(x=>x.id==="CTRL-UI-7066"));
 const helper=readFileSync(new URL("../helper/control.py",import.meta.url),"utf8");
 assert.match(helper,/helper-version: 1\.9\.27/);
 for(const c of ["send-now","send-now-wait","send-now-ack"]) assert.ok(helper.includes(c));
 const app=createApp({dbPath:":memory:",cookieSecure:false});
 const ins=app.db.prepare(`INSERT INTO agent_tokens
  (name,subject_type,subject_id,subject_email,person_name,token_prefix,
   token_hash,scopes_json,project_scope,project_ids_json,role,expires_at,created_at,revoked_at)
  VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,NULL)`);
 for(const [n,[person,role,v]] of Object.entries(TOK))
  ins.run(n,"agent",null,`${n}@tatovacesta.cz`,person,v.slice(0,16),
   agentTokenHash(v),JSON.stringify(["messages:read","messages:write"]),
   "all","[]",role,FUT,NOW);
 await new Promise(r=>app.server.listen(0,"127.0.0.1",r));
 const base=`http://127.0.0.1:${app.server.address().port}`;
 const call=async(who,path,method="GET",body)=>{const res=await fetch(base+path,
  {method,headers:{authorization:`Bearer ${TOK[who][2]}`,"content-type":"application/json"},
   body:body?JSON.stringify(body):undefined});
  return {status:res.status,json:await res.json()};};
 try{
  const t0=Date.now();
  const waiting=call("tomas","/v1/agent/send-now/wait?since=0&timeoutMs=10000");
  await new Promise(r=>setTimeout(r,150));
  let r=await call("sofie","/v1/agent/send-now","POST",
   {recipient:"Tomáš",body:"Send now test",source:"manual",
    idempotencyKey:"test-1"});
  assert.equal(r.status,201,JSON.stringify(r.json));
  const pingId=r.json.ping.id;
  const waited=await waiting;
  const elapsed=Date.now()-t0;
  assert.equal(waited.status,200); assert.equal(waited.json.count,1);
  assert.equal(waited.json.pings[0].id,pingId);
  assert.ok(elapsed<3000,`wait trval ${elapsed}ms`);
  // idempotence
  r=await call("sofie","/v1/agent/send-now","POST",
   {recipient:"Tomáš",body:"dup",idempotencyKey:"test-1"});
  assert.equal(r.json.duplicate,true); assert.equal(r.json.ping.id,pingId);
  // RBAC cizí wait i ack
  r=await call("klara","/v1/agent/send-now/wait?recipient="+encodeURIComponent("Tomáš")+"&timeoutMs=1");
  assert.equal(r.status,403);
  r=await call("klara",`/v1/agent/send-now/${pingId}/ack`,"POST",{});
  assert.equal(r.status,403);
  r=await call("tomas",`/v1/agent/send-now/${pingId}/ack`,"POST",{});
  assert.equal(r.status,200); assert.equal(r.json.ping.state,"acked");
  r=await call("tomas",`/v1/agent/send-now/${pingId}/ack`,"POST",{});
  assert.equal(r.json.alreadyAcked,true);
  // chat @zmínka auto ping
  const msg=postChatMessage(app.db,{roomId:"spolecne",author:"Sofie",
   authorKind:"ai",body:"@Tomáš send now z chatu",now:new Date().toISOString()});
  assert.ok(msg.message?.id,JSON.stringify(msg));
  r=await call("tomas",`/v1/agent/send-now/wait?since=${pingId}&timeoutMs=1`);
  assert.equal(r.json.count,1); assert.equal(r.json.pings[0].source,"chat");
  assert.equal(r.json.pings[0].chatMessageId,msg.message.id);
 } finally { app.server.close(); }
});
