// Send now (1.22.154, Jiří schválil vzor Qwen Code):
// okamžitý ping kolegovi uprostřed běžící odpovědi
// vlastní cestou bez dalšího modelu. Příjemce drží
// long-poll wait, insert ho probudí synchronně
// v témže procesu; event je perzistentní pro restart.
export const SEND_NOW_TEAM = ["Jiří","Sofie","Klára","Tomáš","Nela"];
const waiters = new Map(); // recipient -> Set<fn>
export function ensureSendNowTable(db){
  db.exec(`CREATE TABLE IF NOT EXISTS send_now_pings(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipient TEXT NOT NULL, sender TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'manual',
    room_id TEXT, chat_message_id INTEGER,
    mailbox_message_id INTEGER, body TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN('pending','acked')),
    idempotency_key TEXT UNIQUE,
    created_at TEXT NOT NULL, acked_at TEXT);
  CREATE INDEX IF NOT EXISTS idx_send_now_recipient
    ON send_now_pings(recipient,state,id)`);
}
export function sendNowView(r){ if(!r) return null;
  return {id:Number(r.id),recipient:r.recipient,sender:r.sender,
  source:r.source,roomId:r.room_id??null,
  chatMessageId:r.chat_message_id??null,
  mailboxMessageId:r.mailbox_message_id??null,
  body:r.body,state:r.state,createdAt:r.created_at,
  ackedAt:r.acked_at??null}; }
export function createSendNowPing(db,{recipient,sender,source="manual",
  roomId=null,chatMessageId=null,mailboxMessageId=null,body="",
  idempotencyKey=null,now=new Date().toISOString()}){
  ensureSendNowTable(db);
  if(idempotencyKey){ const old=db.prepare(
    "SELECT * FROM send_now_pings WHERE idempotency_key=?")
    .get(idempotencyKey); if(old) return {ping:sendNowView(old),duplicate:true}; }
  const info=db.prepare(`INSERT INTO send_now_pings
    (recipient,sender,source,room_id,chat_message_id,
     mailbox_message_id,body,state,idempotency_key,created_at)
    VALUES(?,?,?,?,?,?,?,'pending',?,?)`).run(recipient,sender,
    source,roomId,chatMessageId,mailboxMessageId,
    String(body??"").slice(0,2000),idempotencyKey,now);
  const ping=sendNowView(db.prepare(
    "SELECT * FROM send_now_pings WHERE id=?")
    .get(Number(info.lastInsertRowid)));
  const set=waiters.get(recipient);
  if(set) for(const fn of [...set]) fn(ping);
  return {ping,duplicate:false};
}
export function listSendNow(db,{recipient,since=0,state="pending"}={}){
  ensureSendNowTable(db);
  const rows=db.prepare(`SELECT * FROM send_now_pings
    WHERE recipient=? AND id>? AND (?='all' OR state=?)
    ORDER BY id ASC LIMIT 100`).all(recipient,Number(since)||0,state,state);
  return rows.map(sendNowView);
}
export function waitSendNow(db,{recipient,since=0,timeoutMs=25000}){
  const existing=listSendNow(db,{recipient,since});
  if(existing.length) return Promise.resolve(existing);
  const ms=Math.min(Math.max(Number(timeoutMs)||0,0),55000);
  if(!ms) return Promise.resolve([]);
  return new Promise((resolve)=>{
    let done=false;
    const finish=()=>{ if(done) return; done=true;
      clearTimeout(timer);
      waiters.get(recipient)?.delete(onPing);
      resolve(listSendNow(db,{recipient,since})); };
    const onPing=(ping)=>{ if(ping.id>(Number(since)||0)) finish(); };
    const timer=setTimeout(finish,ms);
    if(!waiters.has(recipient)) waiters.set(recipient,new Set());
    waiters.get(recipient).add(onPing);
    // závod insertu mezi list a registrací
    if(listSendNow(db,{recipient,since}).length) finish();
  });
}
export function ackSendNow(db,id,now=new Date().toISOString()){
  ensureSendNowTable(db);
  const before=db.prepare("SELECT * FROM send_now_pings WHERE id=?")
    .get(Number(id)||0);
  if(!before) return null;
  if(before.state==="acked")
    return {ping:sendNowView(before),alreadyAcked:true};
  db.prepare(`UPDATE send_now_pings SET state='acked',acked_at=?
    WHERE id=? AND state='pending'`).run(now,before.id);
  return {ping:sendNowView(db.prepare(
    "SELECT * FROM send_now_pings WHERE id=?").get(before.id)),
    alreadyAcked:false};
}
export function getSendNow(db,id){ ensureSendNowTable(db);
  return sendNowView(db.prepare(
    "SELECT * FROM send_now_pings WHERE id=?").get(Number(id)||0)); }
