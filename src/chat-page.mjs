// Stránka /chat (1.21.1): společné okno jako Messenger
// (Jiří 26. 12. 2026 10:05 „Musí to vypadat jako
// Messenger“), jeden kód pro web, PWA i APK obal.
// Seznam konverzací s avatary, hledáním a spodní navigací,
// otevřená konverzace s hlavičkou, bublinami vlevo/vpravo,
// reakcemi, doručeno/přečteno a psaním zprávy s přílohami
// a emoji. Tmavý i světlý vzhled, mobil především.
// Kanály a soukromé zprávy, zmínky s upozorněním, vlákna,
// přítomnost a kdo píše, hledání, připnutí, digest a
// naplánované zprávy zůstávají.
import { CONTROL_VERSION } from "./verze.mjs";
export const CHAT_MANIFEST = JSON.stringify({
  name: "SYNTHESIS | Chat", short_name: "Synthesis Chat",
  start_url: "/chat", scope: "/chat", display: "standalone",
  background_color: "#ffffff", theme_color: "#0084ff",
  icons: [],
});
// SW: nikdy nezasahovat do POST ani API — dřív zachytával
// i přihlašovací POST z /chat a při chybě sítě vracel
// cachovanou stránku, takže přihlášení viselo.
// Offline záloha platí jen pro navigaci (GET stránky).
export const CHAT_SW = `self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open('synthesis-chat-v20').then(c=>c.add('/chat')))});self.addEventListener('activate',e=>{e.waitUntil(Promise.all([caches.keys().then(ks=>Promise.all(ks.filter(k=>k!=='synthesis-chat-v20').map(k=>caches.delete(k)))),self.clients.claim()]))});self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.pathname.startsWith('/v1/'))return;if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('/chat')))}});`;
export const CHAT_HTML = `<!doctype html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content">
<meta name="color-scheme" content="light dark">
<title>SYNTHESIS | Chat</title>
<link rel="manifest" href="/chat/manifest.webmanifest">
<script>try{var t=localStorage.getItem('synthesis-chat-theme');
document.documentElement.dataset.theme=(t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches))?'dark':'light';
var f=localStorage.getItem('synthesis-chat-fontsize');
document.documentElement.dataset.fontsize=(f==='large'||f==='xlarge')?f:'normal';
}catch(e){document.documentElement.dataset.theme='light';}
document.addEventListener('click',async e=>{
 const btn=e.target.closest('[data-code-action]');if(!btn)return;
 const card=btn.closest('.codecard');if(!card)return;
 const code=card.querySelector('pre code')?.textContent||'';
 if(btn.dataset.codeAction==='expand'){const c=card.classList.toggle('collapsed');btn.textContent=c?'Rozbalit celý kód':'Sbalit kód';return;}
 if(btn.dataset.codeAction==='copy'){try{await navigator.clipboard.writeText(code);}catch(_){const ta=document.createElement('textarea');ta.value=code;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();}btn.textContent='✓';setTimeout(()=>btn.textContent='⧉',1500);return;}
 if(btn.dataset.codeAction==='download'){const a=document.createElement('a');if(card.dataset.atturl){a.href=card.dataset.atturl;}else{a.href=URL.createObjectURL(new Blob([code],{type:'text/plain;charset=utf-8'}));}a.download=card.dataset.filename||'kod.txt';a.click();if(a.href.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
});
</script>
<style>
:root{color-scheme:light;--bg:#ffffff;--panel:#f0f2f5;--bubble:#e4e6eb;
--line:#e4e6eb;--text:#050505;--mut:#65676b;--acc:#0084ff;--ok:#31a24c;
--warn:#f5a623;--badge:#e41e3f;--own:linear-gradient(135deg,#0099ff,#8a3ffc);
--shadow:0 8px 28px rgba(0,0,0,.18)}
html[data-theme=dark]{color-scheme:dark;--bg:#111318;--panel:#242526;
--bubble:#3a3b3c;--line:#2f3031;--text:#e4e6eb;--mut:#b0b3b8;
--shadow:0 8px 28px rgba(0,0,0,.55)}
*{box-sizing:border-box}html,body{max-width:100%;overflow-x:hidden}
html{background:var(--bg)}
body{margin:0;height:var(--app-h,100dvh);font:var(--chat-font,15px)/1.4 system-ui,-apple-system,sans-serif;
background:var(--bg);color:var(--text)}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
input{font:inherit;color:var(--text)}
#app{display:flex;height:var(--app-h,100dvh);max-width:1100px;margin:0 auto}
section.view{display:flex;flex-direction:column;min-height:0;min-width:0}
#listview{flex:0 0 360px;border-right:1px solid var(--line)}
#convview{flex:1}
.sp{flex:1}
.iconbtn{width:40px;height:40px;border-radius:50%;background:var(--panel);
display:inline-flex;align-items:center;justify-content:center;font-size:20px;
flex:0 0 auto;position:relative}
.iconbtn:active{transform:scale(.94)}
.badge{background:var(--badge);color:#fff;border-radius:99px;padding:0 6px;
font-size:11px;font-weight:700;line-height:18px;min-width:18px;text-align:center}
.av{flex:0 0 auto;border-radius:50%;display:flex;align-items:center;
justify-content:center;font-weight:700;color:#fff;position:relative}
.av .dot{position:absolute;right:0;bottom:0;width:14px;height:14px;
border-radius:50%;border:2.5px solid var(--bg);background:#8a8d91}
.av .dot.on{background:var(--ok)}.av .dot.recent{background:var(--warn)}
/* Seznam konverzací jako Messenger */
.listhead{display:flex;align-items:center;gap:10px;padding:calc(12px + env(safe-area-inset-top)) 16px 6px}
.brand{display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 auto}
.brand>div{min-width:0}
.brandlogo{width:40px;height:40px;font-size:20px;background:var(--acc)}
.listhead .brand h1{font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.brand span{display:block;font-size:13px;color:var(--mut)}
.listhead h1{font-size:26px;margin:0;font-weight:800;letter-spacing:-.02em}
#meav{width:36px;height:36px;font-size:15px}
.searchwrap{padding:8px 16px}
.searchpill{display:flex;align-items:center;gap:8px;background:var(--panel);
border-radius:99px;padding:9px 14px;color:var(--mut);font-size:18px}
.searchpill input{flex:1;border:0;background:none;outline:0;min-width:0;font-size:15px}
#activerow{display:flex;gap:14px;padding:8px 16px 4px;overflow-x:auto;scrollbar-width:none}
#activerow::-webkit-scrollbar{display:none}
.activeperson{display:flex;flex-direction:column;align-items:center;gap:3px;
font-size:12px;color:var(--mut);flex:0 0 auto;padding:0}
.activeperson .av{width:56px;height:56px;font-size:20px}
#convlist{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:6px 8px}
.conv{display:flex;flex-direction:row;gap:12px;align-items:center;width:100%;text-align:left;
padding:8px;border-radius:12px;min-height:68px}
.conv:hover,.conv.on{background:var(--panel)}
.conv .av{width:52px;height:52px;font-size:19px;flex:0 0 52px}
.conv .mid{flex:1;min-width:0}
.conv .t{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.conv .p{color:var(--mut);font-size:14px;white-space:nowrap;overflow:hidden;
text-overflow:ellipsis;display:flex;gap:4px}
.conv .p .pv{overflow:hidden;text-overflow:ellipsis}
.conv.unread .t,.conv.unread .p{font-weight:700;color:var(--text)}
.conv .meta{display:flex;flex-direction:column;align-items:flex-end;justify-content:center;gap:5px;
font-size:12px;color:var(--mut);flex:0 0 auto;white-space:nowrap}
.conv.unread .meta{color:var(--acc);font-weight:700}
.unreaddot{width:12px;height:12px;border-radius:50%;background:var(--acc)}
.listlabel{margin:14px 10px 4px;font-size:12px;font-weight:700;color:var(--mut);
text-transform:uppercase;letter-spacing:.06em}
#bottomnav{display:flex;border-top:1px solid var(--line);
padding:6px 8px calc(6px + env(safe-area-inset-bottom))}
#bottomnav button{flex:1;display:flex;flex-direction:column;align-items:center;
gap:1px;font-size:11px;color:var(--mut);padding:5px 0;border-radius:10px;position:relative}
#bottomnav button .ic{font-size:22px;line-height:1.1}
#bottomnav button.on{color:var(--acc);font-weight:700}
#bottomnav .badge{position:absolute;top:0;right:calc(50% - 24px)}
/* Otevřená konverzace */
#convhead{display:flex;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;
border-bottom:1px solid var(--line)}
#back{font-size:28px;line-height:1;padding:2px 6px;color:var(--acc);display:none}
#convav{width:40px;height:40px;font-size:16px}
.convtitle{flex:1;min-width:0}
.convtitle b{display:block;font-size:16px;white-space:nowrap;overflow:hidden;
text-overflow:ellipsis}
.convtitle span{display:block;font-size:12px;color:var(--mut);white-space:nowrap;
overflow:hidden;text-overflow:ellipsis}
#searchbar{display:none;gap:8px;padding:8px 12px;border-bottom:1px solid var(--line)}
#searchbar.show{display:flex}
#pinnedbar{display:none;padding:7px 14px;font-size:13px;color:var(--mut);
border-bottom:1px solid var(--line);white-space:nowrap;overflow:hidden;
text-overflow:ellipsis}
#pinnedbar.show{display:block}
#aibar{display:none;padding:8px 14px;font-size:13px;line-height:1.45;
color:var(--mut);border-bottom:1px solid var(--line);
background:var(--surface2,var(--bg))}
#aibar.show{display:block}
#msgs{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px 14px 6px;display:flex;flex-direction:column}
.daysep{align-self:center;color:var(--mut);font-size:12px;font-weight:600;
margin:14px 0 8px}
.msg{display:flex;gap:7px;max-width:82%;margin-top:2px;position:relative}
.msg.first{margin-top:12px}
.msg.me{align-self:flex-end;flex-direction:row-reverse}
.msg .av{width:28px;height:28px;font-size:12px;align-self:flex-end}
.msg .av.ghost{visibility:hidden}
.msg .col{min-width:0;display:flex;flex-direction:column}
.msg.me .col{align-items:flex-end}
.msg .who{font-size:15px;margin:0 0 3px 12px;display:flex;gap:6px;align-items:baseline;flex-wrap:wrap}
.msg.me .who{margin:0 12px 3px 0;justify-content:flex-end}
/* 16784 (Jiri 28.12.2026 17:02): jmeno odesilatele vyrazne, tucne
   a vetsi nez role; stala barva osoby, AI/role mensi a tlumene.
   Barva neni jediny znak: jmeno + avatar s inicialou + AI/role text. */
.sender-name{font-size:15px;font-weight:800;letter-spacing:.01em}
.sender-meta{font-size:11px;font-weight:500;color:var(--mut)}
.sender-sofie{color:#6d28d9}.sender-klara{color:#c2410c}
.sender-tomas{color:#0369a1}.sender-nela{color:#15803d}
.sender-jiri{color:#b91c1c}.sender-bara{color:#be185d}
.sender-karel{color:#374151}
.sender-c0{color:#1d4ed8}.sender-c1{color:#a21caf}
.sender-c2{color:#0f766e}.sender-c3{color:#b45309}
.sender-c4{color:#be123c}.sender-c5{color:#4d7c0f}
.sender-c6{color:#0369a1}.sender-c7{color:#7e22ce}
html[data-theme=dark] .sender-sofie{color:#c4b5fd}
html[data-theme=dark] .sender-klara{color:#fdba74}
html[data-theme=dark] .sender-tomas{color:#7dd3fc}
html[data-theme=dark] .sender-nela{color:#86efac}
html[data-theme=dark] .sender-jiri{color:#fca5a5}
html[data-theme=dark] .sender-bara{color:#f9a8d4}
html[data-theme=dark] .sender-karel{color:#d1d5db}
html[data-theme=dark] .sender-c0{color:#93c5fd}
html[data-theme=dark] .sender-c1{color:#f0abfc}
html[data-theme=dark] .sender-c2{color:#5eead4}
html[data-theme=dark] .sender-c3{color:#fcd34d}
html[data-theme=dark] .sender-c4{color:#fda4af}
html[data-theme=dark] .sender-c5{color:#bef264}
html[data-theme=dark] .sender-c6{color:#7dd3fc}
html[data-theme=dark] .sender-c7{color:#d8b4fe}
.quote .sender-name{font-size:14px}
.conv .p .sender-name{font-size:14px}
#panel .row .sender-name{font-size:15px}
.bub{background:var(--bubble);border-radius:20px;padding:8px 13px;
overflow-wrap:anywhere;white-space:pre-wrap;position:relative}
.msg.me .bub{background:var(--own);color:#fff}
.msg.first .bub{border-top-left-radius:20px}
.msg:not(.me):not(.first) .bub{border-top-left-radius:6px}
.msg:not(.me):not(.last) .bub{border-bottom-left-radius:6px}
.msg.me:not(.first) .bub{border-top-right-radius:6px}
.msg.me:not(.last) .bub{border-bottom-right-radius:6px}
.msg.pinned .bub{outline:2px solid var(--warn)}
.msg.thread{margin-left:26px}
.msg.thread .bub{border-left:3px solid var(--acc)}
.mention{font-weight:700;color:var(--acc);background:rgba(0,132,255,.14);
border-radius:6px;padding:0 3px;cursor:pointer;white-space:nowrap}
.msg.me .mention{color:#fff;background:rgba(255,255,255,.25)}
.bub strong{font-weight:800}
.bub code{background:rgba(127,127,127,.25);border-radius:5px;
padding:0 4px;font-size:.92em;overflow-wrap:anywhere}
.bub pre.codeblock{background:rgba(0,0,0,.82);color:#e8f0e8;
border-radius:12px;padding:10px 12px;margin:6px 0;overflow:auto;
max-width:100%;white-space:pre;overflow-wrap:normal;
font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
user-select:text}
.bub pre.codeblock code{background:none;padding:0;font-size:13px;
overflow-wrap:normal}
.bub .codelang{font-size:11px;opacity:.75;text-transform:uppercase;
letter-spacing:.04em}
.codecard{margin:6px 0;max-width:100%}
.codehead{display:flex;align-items:center;gap:6px;background:rgba(0,0,0,.82);color:#e8f0e8;border-radius:12px 12px 0 0;padding:6px 8px;font-size:12px}
.codehead .codename{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.codehead button{min-width:36px;min-height:36px;border:0;border-radius:9px;background:rgba(255,255,255,.14);color:#fff;cursor:pointer;font-size:16px}
.codecard pre.codeblock{margin:0;border-radius:0 0 12px 12px}
.codecard.collapsed pre.codeblock{max-height:240px;overflow:hidden}
.codecard .codeexpand{width:100%;min-height:40px;border:0;border-radius:0 0 12px 12px;background:rgba(0,0,0,.82);color:#fff;cursor:pointer}
/* Kod primo v konverzaci (1.22.129): lehky vlastni
   highlighter, zadny cizi skript, kod se nikdy nespousti. */
.codecard pre.codeblock .tok-kw{color:#ff7b72;font-weight:600}
.codecard pre.codeblock .tok-str{color:#a5d6a7}
.codecard pre.codeblock .tok-com{color:#8b949e;font-style:italic}
.codecard pre.codeblock .tok-num{color:#79c0ff}
.codecard .codewait{opacity:.75;font-style:italic}
/* Test kodu v chatu (1.22.130): tlacitko Otestovat
   v hlavicce karty, vystup/chyba pod blokem. */
.codehead{flex-wrap:wrap}
.codehead .codename{flex:1 0 150px}
.codehead button.codetest{width:auto;padding:0 10px;font-size:13px;font-weight:700;white-space:nowrap;margin-left:auto}
.codehead button.codetest[disabled]{opacity:.55}
.codetestout{margin:0;border-radius:0 0 12px 12px;padding:9px 12px;
font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
white-space:pre-wrap;overflow-wrap:anywhere;user-select:text}
.codetestout.ok{background:rgba(49,162,76,.16);color:var(--text)}
.codetestout.err{background:rgba(240,40,73,.14);color:var(--text)}
.codetestout .codetesthead{display:block;font-family:system-ui,sans-serif;
font-size:12px;font-weight:800;margin-bottom:3px}
.codetestout.ok .codetesthead{color:var(--ok)}
.codetestout.err .codetesthead{color:#f02849}
.codecard:has(.codetestout) pre.codeblock{border-radius:0}
.codecard:has(.codetestout) .codeexpand{border-radius:0}
form#send button#codebtn{width:auto;height:38px;border-radius:99px;padding:0 10px;
font-size:13px;font-weight:700;white-space:nowrap}
#body{resize:none;min-height:42px;max-height:132px;line-height:1.35;
font-family:inherit}
#bodywrap{border-radius:24px;align-items:flex-end}
#codedlg{position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.55);
display:flex;align-items:flex-end;justify-content:center}
#codedlg[hidden]{display:none}
.codebox{background:var(--bg);color:var(--text);width:min(640px,100%);
max-height:92dvh;overflow-y:auto;border-radius:20px 20px 0 0;
padding:16px 16px calc(16px + env(safe-area-inset-bottom));
box-shadow:var(--shadow)}
.codebox h3{margin:0 0 4px;font-size:18px;display:flex;align-items:center;gap:8px}
.codebox .codesub{color:var(--mut);font-size:13px;margin:0 0 12px}
.codebox label{display:block;font-size:13px;font-weight:700;
color:var(--mut);margin:10px 0 4px}
.codebox select,.codebox input[type=text]{width:100%;background:var(--panel);
border:0;border-radius:12px;padding:12px;font:inherit;color:var(--text)}
.coderow{display:flex;gap:10px}.coderow>div{flex:1;min-width:0}
#codeinput{width:100%;min-height:150px;background:rgba(0,0,0,.86);
color:#e8f0e8;border:0;border-radius:12px;padding:12px;
font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
resize:vertical}
#codepreview{margin-top:6px}
#codepreview .codecard{margin:0}
#codeerr{color:#f02849;font-size:14px;min-height:20px;margin:8px 0 0}
.codenote{color:var(--mut);font-size:13px;margin:8px 0 0}
.codeactions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.codeactions button,.codeupload{flex:1 1 auto;min-height:48px;
border-radius:14px;background:var(--panel);color:var(--text);
font-weight:700;padding:10px 14px;text-align:center;cursor:pointer;
display:inline-flex;align-items:center;justify-content:center}
.codeactions button.primary{background:var(--acc);color:#fff}
.codeupload{width:100%;margin-top:10px;color:var(--acc)}

.codecard pre.codeblock{background:rgba(0,0,0,.86);color:#e8f0e8;
padding:10px 12px;overflow:auto;max-width:100%;white-space:pre;
font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
user-select:text}
.codecard pre.codeblock code{background:none;padding:0;font-size:13px}
#codepreview .codecard pre.codeblock{max-height:190px}
#codeinput{min-height:112px}
.codeactions{position:sticky;bottom:0;background:var(--bg);
padding:10px 0 2px}
@media(max-width:560px){form#send{flex-wrap:wrap;row-gap:2px}
form#send>label.iconbtn{order:1}
form#send #bodywrap{order:2;flex:1 1 calc(100% - 96px);min-width:calc(100% - 96px)}
form#send>*{flex-shrink:0}
#likebtn,#sendbtn{order:3}
#codebtn{order:4;margin-left:42px}
#micbtn{order:5}#clockbtn{order:6}}
@media(max-width:480px){form#send{gap:2px;padding-left:6px;padding-right:6px}
form#send .iconbtn{width:34px;height:38px;font-size:21px}
form#send button#codebtn{padding:0 7px;font-size:12px}}

.quote{border-left:3px solid var(--acc);background:rgba(127,127,127,.16);
border-radius:8px;padding:5px 9px;margin-bottom:5px;font-size:13px;
cursor:pointer;overflow-wrap:anywhere}
.quote b{display:block;font-size:12px;color:var(--acc)}
.msg.me .quote b{color:#fff}
.deletedmsg{font-style:italic;opacity:.75}
.editedtag{font-size:11px;opacity:.75}
.bub audio.att{max-width:min(260px,72vw);display:block;margin-top:4px}
.linkcard{display:block;margin-top:6px;border:1px solid var(--line);
border-radius:12px;padding:8px 11px;text-decoration:none;
background:rgba(127,127,127,.12);overflow-wrap:anywhere}
.linkcard b{display:block;font-size:13px}
.linkcard span{font-size:12px;opacity:.8}
#mentionbar{display:none;gap:6px;padding:8px 12px 0;flex-wrap:wrap}
#mentionbar.show{display:flex}
#mentionbar button{background:var(--panel);border-radius:99px;
padding:6px 12px;font-weight:700;color:var(--acc)}
#replybar{display:none;gap:8px;align-items:center;padding:8px 14px;
margin:6px 10px 0;border-left:3px solid var(--acc);border-radius:10px;
background:var(--panel);font-size:13px;color:var(--mut)}
#replybar.show{display:flex;flex-wrap:wrap}
#replybar .grow{flex:1 1 100%;order:3;min-width:0;overflow:hidden;
display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;
color:var(--text)}
#replybar #replyx{order:2;margin-left:auto;min-width:36px;min-height:36px}
#micbtn.rec{color:#f02849}
.bub a{color:var(--acc)}
.msg.me .bub a{color:#fff}
.bub img.att{max-width:min(260px,70vw);border-radius:14px;display:block;margin-top:4px}
.filechip{display:inline-flex;gap:6px;align-items:center;background:var(--panel);
border-radius:12px;padding:6px 10px;margin-top:4px;font-size:13px}
.msg.me .filechip{background:rgba(255,255,255,.22)}
.tasktag{font-size:12px;margin-top:4px;opacity:.85}
.reactpill{align-self:flex-start;margin:-7px 0 0 10px;background:var(--bg);
border:1px solid var(--line);border-radius:99px;padding:1px 7px;font-size:12px;
box-shadow:var(--shadow);z-index:1}
.msg.me .reactpill{align-self:flex-end;margin:-7px 10px 0 0}
.threadlink{font-size:12px;color:var(--mut);margin:3px 0 0 12px;padding:0;
text-align:left}
.readby{font-size:11px;color:var(--mut);margin-top:3px;display:flex;gap:4px;
align-items:center;justify-content:flex-end}
.readby .av{width:16px;height:16px;font-size:8px}
.msgtime{font-size:11px;color:var(--mut);margin-top:2px;display:none}
.msg.open .msgtime{display:block}
/* Lišta reakcí a akcí (Jiří 28. 12. 2026 12:54 „Ta lišta
nesedí“): jako v Messengeru sedí nad bublinou, je v toku
stránky (nic nezakrývá), zalomí se do řádků a nikdy
nepřeteče mimo obrazovku; dotykové cíle min. 44 px. */
.actionbar{display:none;flex-wrap:wrap;gap:4px;align-items:center;
background:var(--bg);border:1px solid var(--line);border-radius:18px;
box-shadow:var(--shadow);padding:6px;margin:0 0 4px;
max-width:min(92vw,430px);box-sizing:border-box}
.msg.me .actionbar{align-self:flex-end;justify-content:flex-end}
.msg:not(.me) .actionbar{align-self:flex-start}
.msg.open .actionbar{display:flex}
.msg.open{max-width:min(97%,460px)}
.msg.open .col{flex:1;min-width:0}
.msg.open .bub{align-self:flex-start;max-width:100%}
.msg.me.open .bub{align-self:flex-end}
.actionbar button{font-size:22px;min-width:44px;min-height:44px;
padding:4px;border-radius:50%;line-height:1}
.actionbar button.txt{font-size:13px;min-width:0;padding:8px 12px;
border-radius:99px;background:var(--panel);white-space:nowrap}
#typing{min-height:0;padding:0 14px}
.typingbub{display:inline-flex;gap:4px;background:var(--bubble);
border-radius:20px;padding:11px 14px;margin:8px 0 4px 35px}
.typingbub i{width:7px;height:7px;border-radius:50%;background:var(--mut);
animation:blink 1.2s infinite}
.typingbub i:nth-child(2){animation-delay:.2s}
.typingbub i:nth-child(3){animation-delay:.4s}
@keyframes blink{0%,80%,100%{opacity:.25}40%{opacity:1}}
.typingwho{font-size:12px;color:var(--mut);margin-left:35px}
/* Psaní zprávy */
#attachbar{display:none;gap:6px;padding:8px 12px 0;flex-wrap:wrap}
#attachbar.show{display:flex}
.attachchip{display:inline-flex;gap:6px;align-items:center;background:var(--panel);
border-radius:99px;padding:5px 8px 5px 12px;font-size:13px;max-width:100%}
.attachchip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.attachchip button{font-size:14px;color:var(--mut);padding:0 3px}
#emojibar{display:none;padding:10px 12px;border-top:1px solid var(--line);
grid-template-columns:repeat(auto-fill,minmax(42px,1fr));gap:2px}
#emojibar.show{display:grid}
#emojibar button{font-size:24px;padding:6px 0;border-radius:10px}
#emojibar button:hover{background:var(--panel)}
#whenbar{display:none;gap:8px;align-items:center;padding:8px 12px;
border-top:1px solid var(--line);font-size:13px;color:var(--mut)}
#whenbar.show{display:flex}
#whenbar input{background:var(--panel);border:0;border-radius:10px;padding:8px}
form#send{display:flex;gap:4px;align-items:center;flex:0 0 auto;
padding:8px 10px calc(8px + env(safe-area-inset-bottom))}
form#send .iconbtn{background:none;color:var(--acc);font-size:24px;width:38px;height:38px}
#bodywrap{flex:1;display:flex;align-items:center;background:var(--panel);
border-radius:99px;padding:0 6px 0 16px;min-width:0}
#body{flex:1;border:0;background:none;outline:0;padding:11px 0;min-width:0;
font-size:16px}
#bodywrap .iconbtn{width:34px;height:34px;font-size:21px}
#sendbtn{color:var(--acc);font-size:24px;width:40px;height:40px;flex:0 0 auto}
#likebtn{font-size:26px;width:40px;height:40px;flex:0 0 auto;padding:0}
/* Panel jako list zdola (upozornění, lidé, digest, hledání) */
#panel{display:none;position:fixed;left:50%;transform:translateX(-50%);
bottom:0;width:min(560px,100%);max-height:72dvh;overflow-y:auto;z-index:20;
background:var(--bg);border:1px solid var(--line);border-bottom:0;
border-radius:20px 20px 0 0;box-shadow:var(--shadow);
padding:14px 18px calc(16px + env(safe-area-inset-bottom))}
#panel.show{display:block}
#panel h3{margin:0 0 8px;font-size:17px;display:flex;align-items:center;gap:8px}
#panel .row{padding:9px 0;border-bottom:1px solid var(--line);font-size:14px;
overflow-wrap:anywhere;display:flex;gap:10px;align-items:center;width:100%;
text-align:left}
#panel .row .av{width:40px;height:40px;font-size:15px}
#panel .row .grow{flex:1;min-width:0}
#panel .row small{color:var(--mut);display:block}
#panel select{background:var(--panel);border:0;border-radius:12px;padding:11px;
width:100%;font:inherit;color:var(--text);margin:6px 0}
#panel .widebtn{display:block;width:100%;background:var(--panel);
border-radius:12px;padding:12px;margin:6px 0;font-weight:600}
.olderbtn{align-self:center;background:var(--panel);color:var(--acc);
border-radius:99px;padding:7px 16px;font-size:13px;font-weight:600;margin:2px 0 8px}
.msg{transition:transform .15s;touch-action:pan-y;will-change:transform}
.msg.swiping{transition:none}
.msg .bub{touch-action:pan-y}
#msgs{overflow-x:hidden;overscroll-behavior-x:none}
/* Swipe-to-reply (1.22.130): sipka se ukazuje v mezere
   pri tazeni zpravy doprava. */
.swipehint{position:absolute;left:-38px;top:50%;width:30px;height:30px;
margin-top:-15px;border-radius:50%;background:var(--panel);color:var(--acc);
display:flex;align-items:center;justify-content:center;font-size:16px;
opacity:0;pointer-events:none}
.msg.me .swipehint{left:auto;right:-38px}
.msg.flash .bub{outline:3px solid var(--acc);box-shadow:0 0 0 6px color-mix(in srgb,var(--acc) 35%,transparent)}
.attachchip img{width:44px;height:44px;object-fit:cover;border-radius:10px}
.voicewave{display:flex;gap:2px;align-items:center;margin-top:4px}
.voicewave i{width:3px;border-radius:2px;background:currentColor;opacity:.65}
#pinnedbar{cursor:pointer}
/* Profil AI jako Messenger (1.22.144, Jiří screenshot
   30. 12. 2026: šedé okno vypadá hrozně): cover fotka,
   velký kulatý avatar, jméno, přítomnost, AI pill,
   akce a sekce jako karty; žádný šedý panel. Sheet
   scrolluje uvnitř, mobil bez přetékání, oba režimy
   přes proměnné chatu. */
#panel.profile-sheet{padding:0;max-height:92dvh;overflow:hidden;
border-radius:24px 24px 0 0}
.profscroll{overflow-y:auto;overscroll-behavior:contain;
max-height:92dvh;padding-bottom:calc(18px + env(safe-area-inset-bottom))}
.profcover{position:relative;height:150px;background:var(--panel)}
.profcover img{width:100%;height:100%;object-fit:cover;
object-position:center 38%;display:block}
.profcover::after{content:"";position:absolute;inset:0;
background:linear-gradient(180deg,rgba(0,0,0,.18),transparent 45%,rgba(0,0,0,.28))}
.profclose{position:absolute;top:12px;right:12px;z-index:2;width:40px;
height:40px;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;
font-size:18px;display:flex;align-items:center;justify-content:center}
.profhead{display:flex;flex-direction:column;align-items:center;
text-align:center;padding:0 20px;margin-top:-52px;position:relative;z-index:1}
.profavatarwrap{position:relative;flex:0 0 auto}
.profavatar{width:112px;height:112px;border-radius:50%;object-fit:cover;
border:4px solid var(--bg);background:var(--panel);box-shadow:var(--shadow);
display:block}
.profavatarfallback{display:flex;align-items:center;justify-content:center;
font-size:44px;font-weight:800;color:#fff}
.profdot{position:absolute;right:6px;bottom:8px;width:24px;height:24px;
border-radius:50%;border:4px solid var(--bg);background:#8a8d91}
.profdot.on{background:var(--ok)}.profdot.recent{background:var(--warn)}
.profname{font-size:26px;font-weight:800;line-height:1.15;margin:10px 0 2px;
overflow-wrap:anywhere}
.profpresence{color:var(--mut);font-size:14px}
.profrole{color:var(--mut);font-size:15px;margin-top:2px;overflow-wrap:anywhere}
.profbadges{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:9px}
.aibadge,.profbadge{background:var(--acc);color:#fff;border-radius:99px;
padding:3px 11px;font-size:12px;font-weight:800;letter-spacing:.03em}
.profbadge.id{background:var(--panel);color:var(--mut)}
.profactions{display:flex;gap:10px;padding:16px 20px 2px}
.profactions button{flex:1;min-height:48px;border-radius:14px;font-weight:700;
font-size:15px;background:var(--panel);color:var(--text);padding:10px 12px}
.profactions button.primary{background:var(--acc);color:#fff;flex:1.5}
.profsection{margin:14px 16px 0;background:var(--panel);border-radius:18px;
padding:14px 16px}
.profsection h4{margin:0 0 8px;font-size:13px;text-transform:uppercase;
letter-spacing:.06em;color:var(--mut)}
.profsection p{margin:0;line-height:1.55;overflow-wrap:anywhere}
.profchips{display:flex;flex-wrap:wrap;gap:8px}
.profchip{background:var(--bg);border:1px solid var(--line);border-radius:99px;
padding:7px 12px;font-size:14px;font-weight:600;overflow-wrap:anywhere}
.proflist{margin:0;padding-left:20px;line-height:1.55}
.proflist li{overflow-wrap:anywhere;margin:3px 0}
.profphotos{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.profphotos button{padding:0;border-radius:14px;overflow:hidden;
aspect-ratio:3/4;background:var(--bg)}
.profphotos img{width:100%;height:100%;object-fit:cover;display:block}
.profbig{margin:14px 16px 0}
.profbig img{width:100%;border-radius:18px;display:block}
.profnote{margin:16px 24px 0;color:var(--mut);font-size:13px;
line-height:1.5;text-align:center;overflow-wrap:anywhere}
.proftask{display:flex;justify-content:space-between;align-items:center;
gap:10px;padding:8px 0;overflow-wrap:anywhere}
.proftask+.proftask{border-top:1px solid var(--line)}
.proftask span{flex:0 0 auto;background:var(--bg);border:1px solid var(--line);
border-radius:99px;padding:2px 9px;font-size:12px;font-weight:700;color:var(--mut)}
/* Nabídka jako Messenger (28. 12. 2026): vlastní
   přehledná obrazovka, sekce a řádky ikona + název +
   popis/hodnota + šipka/přepínač, každá položka má
   vlastní podobrazovku se zpět. */
html[data-fontsize=large]{--chat-font:17px}
html[data-fontsize=xlarge]{--chat-font:19px}
#menuview{position:fixed;inset:0;z-index:30;background:var(--bg);
overflow-y:auto;overscroll-behavior:contain;
font-size:var(--chat-font,15px)}
#menuview[hidden]{display:none}
.menucol{max-width:640px;margin:0 auto;padding:0 16px
calc(28px + env(safe-area-inset-bottom))}
.menuhead{position:sticky;top:0;z-index:2;background:var(--bg);
display:flex;align-items:center;gap:8px;
padding:calc(10px + env(safe-area-inset-top)) 0 10px}
.menuhead h2{font-size:1.35em;margin:0;flex:1;min-width:0;
white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.menuback{font-size:1.9em;line-height:1;color:var(--acc);
min-width:44px;min-height:44px;padding:0 6px 0 0;text-align:left}
.menuclose{width:40px;height:40px;border-radius:50%;
background:var(--panel);font-size:1.05em;flex:0 0 auto}
.menuprofile{display:flex;flex-direction:column;align-items:center;
text-align:center;gap:4px;padding:14px 8px 20px}
.menuprofile .av{width:104px;height:104px;font-size:44px}
.menuprofile .av .dot{width:22px;height:22px;border-width:4px}
.menuprofile b{font-size:1.55em;line-height:1.2;overflow-wrap:anywhere}
.menuprofile span{color:var(--mut);overflow-wrap:anywhere}
.menusection{margin:22px 4px 8px;font-size:.82em;font-weight:800;
color:var(--mut);text-transform:uppercase;letter-spacing:.06em}
.menucard{background:var(--panel);border-radius:18px;overflow:hidden}
.menurow{display:flex;align-items:center;gap:13px;width:100%;
text-align:left;padding:13px 15px;min-height:60px;
text-decoration:none;color:var(--text)}
.menurow+.menurow{border-top:1px solid var(--line)}
button.menurow:active{background:var(--bubble)}
.menuic{width:42px;height:42px;border-radius:50%;flex:0 0 auto;
display:flex;align-items:center;justify-content:center;
font-size:1.25em;background:var(--bg)}
.menugrow{flex:1;min-width:0}
.menugrow b{display:block;font-size:1.05em;font-weight:600;
overflow-wrap:anywhere}
.menugrow small{display:block;color:var(--mut);font-size:.88em;
line-height:1.35;overflow-wrap:anywhere}
.menuval{color:var(--mut);font-size:.92em;text-align:right;
max-width:42%;overflow-wrap:anywhere}
.menuchev{color:var(--mut);font-size:1.5em;line-height:1;flex:0 0 auto}
.menuswitch{width:52px;height:32px;border-radius:99px;flex:0 0 auto;
background:var(--bubble);position:relative;transition:background .15s}
.menuswitch::after{content:"";position:absolute;top:3px;left:3px;
width:26px;height:26px;border-radius:50%;background:#fff;
box-shadow:0 1px 4px rgba(0,0,0,.35);transition:left .15s}
.menuswitch[aria-checked=true]{background:var(--acc)}
.menuswitch[aria-checked=true]::after{left:23px}
.menunote{color:var(--mut);font-size:.92em;line-height:1.5;
padding:10px 4px 0;overflow-wrap:anywhere}
.menunote a{color:var(--acc);font-weight:700}
.menubtn{display:block;width:100%;background:var(--panel);
border-radius:14px;padding:14px;margin:10px 0 0;font-weight:700;
text-align:center;text-decoration:none;color:var(--text);
min-height:50px}
.menubtn.primary{background:var(--acc);color:#fff}
.menubtn.danger{color:#f02849}
.menuinput{width:100%;border:0;background:var(--panel);
border-radius:14px;padding:14px 16px;font:inherit;color:var(--text);
outline:2px solid transparent;min-height:52px}
.menuinput:focus{outline-color:var(--acc)}
.menuchips{display:flex;gap:8px;flex-wrap:wrap;padding:12px 0 4px}
.menuchips button{background:var(--panel);border-radius:99px;
padding:9px 15px;font-weight:700;color:var(--mut);min-height:42px}
.menuchips button.on{background:var(--acc);color:#fff}
.menubulk{display:flex;gap:8px;padding:10px 0 2px}
.menubulk button{flex:1;background:var(--panel);border-radius:12px;
padding:12px 8px;font-weight:700;min-height:48px}
.menucheck{color:var(--acc);font-weight:800;font-size:1.2em;flex:0 0 auto}
.menucurrent{display:inline-block;background:var(--acc);color:#fff;
border-radius:99px;padding:1px 8px;font-size:.78em;font-weight:800;
vertical-align:2px}
@media(min-width:641px){.menucol{padding-left:24px;padding-right:24px}}
@media(min-width:641px) and (max-width:900px){
#listview{flex:0 0 320px}
.msg{max-width:76%}
.listhead h1{font-size:17px}}
@media(max-width:640px){
#listview{flex:1;border-right:0}
#convview{display:none;flex:1}
body[data-view=conv] #listview{display:none}
body[data-view=conv] #convview{display:flex}
#back{display:block}
.msg{max-width:86%}
.listhead h1{font-size:17px}#themebtn{display:none}}
</style></head><body data-view="list">
<div id="app">
<section class="view" id="listview" aria-label="Seznam konverzací">
<header class="listhead"><div class="brand">
<div class="av brandlogo" aria-hidden="true">S</div>
<div><h1>SYNTHESIS | Chat</h1><span>Chaty</span></div></div>
<span class="sp"></span>
<button class="iconbtn" id="newmsg" type="button" title="Nová zpráva" aria-label="Nová zpráva">✎</button>
</header>
<div class="searchwrap"><label class="searchpill">⌕
<input type="search" id="listsearch" placeholder="Hledat" aria-label="Hledat konverzace"></label></div>
<div id="activerow" aria-label="Kdo je aktivní"></div>
<div id="convlist" aria-label="Kanály a soukromé zprávy"></div>
<nav id="bottomnav" aria-label="Navigace chatu">
<button type="button" class="on" id="navchats"><span class="ic">💬</span>Chaty
<span class="badge" id="chatbadge" hidden>0</span></button>
<button type="button" id="navpeople"><span class="ic">👥</span>Lidé</button>
<button type="button" id="bell"><span class="ic">🔔</span>Upozornění
<span class="badge" id="belln" hidden>0</span></button>
<button type="button" id="menubtn"><span class="ic">☰</span>Nabídka</button>
</nav>
</section>
<section class="view" id="convview" aria-label="Otevřená konverzace">
<header id="convhead">
<button id="back" type="button" aria-label="Zpět na seznam">‹</button>
<div class="av" id="convav">S</div>
<div class="convtitle"><b id="roomtitle">Společné okno</b>
<span id="roomsub">SYNTHESIS | Chat</span></div>
<button class="iconbtn" id="searchbtn" type="button" title="Hledat v chatu" aria-label="Hledat v chatu">⌕</button>
<button class="iconbtn" id="exportbtn" type="button" title="Export technických záležitostí" aria-label="Export technických záležitostí" hidden>⬇</button>
<button class="iconbtn" id="infobtn" type="button" title="Informace o konverzaci" aria-label="Informace o konverzaci">ⓘ</button>
</header>
<div id="searchbar"><label class="searchpill" style="flex:1">⌕
<input type="search" id="search" placeholder="Hledat v chatu…" aria-label="Hledat v chatu"></label>
<button id="searchgo" type="button" style="color:var(--acc);font-weight:700">Hledat</button></div>
<div id="pinnedbar"></div>
<div id="aibar" role="note"></div>
<div id="msgs" aria-live="polite"></div>
<div id="typing"></div>
<div id="mentionbar" aria-label="Označit člověka"></div>
<div id="replybar" aria-live="polite"></div>
<div id="attachbar"></div>
<div id="emojibar" aria-label="Emoji"></div>
<div id="whenbar"><span>🕐 Naplánovat odeslání:</span>
<input type="datetime-local" id="when" aria-label="Naplánovat odeslání">
<button id="whenclear" type="button" style="color:var(--acc)">Zrušit</button></div>
<form id="send">
<label class="iconbtn" title="Přiložit soubory" aria-label="Přiložit soubory">＋<input type="file" id="file" multiple hidden></label>
<button class="iconbtn" id="codebtn" type="button" title="Vložit kód" aria-label="Vložit kód">&lt;/&gt; Kód</button>
<div id="bodywrap"><textarea id="body" rows="1" placeholder="Aa" autocomplete="off" aria-label="Zpráva"></textarea>
<button class="iconbtn" id="emojibtn" type="button" title="Emoji" aria-label="Emoji">😊</button></div>
<button class="iconbtn" id="micbtn" type="button" title="Hlasová zpráva" aria-label="Hlasová zpráva">🎤</button>
<button class="iconbtn" id="clockbtn" type="button" title="Naplánovat zprávu" aria-label="Naplánovat zprávu">🕐</button>
<button id="likebtn" type="button" title="Poslat 👍" aria-label="Poslat palec nahoru">👍</button>
<button id="sendbtn" type="submit" title="Poslat" aria-label="Poslat" hidden>➤</button>
</form>
</section>
</div>
<section id="codedlg" role="dialog" aria-modal="true" aria-label="Vložit kód" hidden>
<div class="codebox">
<h3>&lt;/&gt; Kód přímo v chatu<span class="sp"></span><button type="button" id="codex" class="iconbtn" aria-label="Zavřít">✕</button></h3>
<p class="codesub">Kód odejde jako součást zprávy, kolegové i AI ho přečtou přímo v konverzaci. Kód se nikdy nespouští, jen se zobrazí.</p>
<div class="coderow"><div><label for="codelang">Jazyk</label><select id="codelang"><option value="auto">Auto (poznat)</option><option value="javascript">JavaScript</option><option value="typescript">TypeScript</option><option value="python">Python</option><option value="html">HTML</option><option value="css">CSS</option><option value="json">JSON</option><option value="bash">Bash / shell</option><option value="sql">SQL</option><option value="java">Java</option><option value="kotlin">Kotlin</option><option value="php">PHP</option><option value="go">Go</option><option value="rust">Rust</option><option value="c">C</option><option value="cpp">C++</option><option value="csharp">C#</option><option value="swift">Swift</option><option value="dart">Dart</option><option value="ruby">Ruby</option><option value="markdown">Markdown</option><option value="yaml">YAML</option><option value="xml">XML</option><option value="text">Prostý text</option></select></div>
<div><label for="codefilename">Název souboru</label><input type="text" id="codefilename" placeholder="kod.js" autocomplete="off"></div></div>
<label for="codeinput">Kód</label>
<textarea id="codeinput" placeholder="Sem vlož nebo napiš kód…" spellcheck="false" aria-label="Kód"></textarea>
<label class="codeupload" for="codefile">📄 Nahrát zdrojový soubor (libovolná přípona)<input type="file" id="codefile" hidden></label>
<p class="codenote" id="codenote">Textový soubor se načte sem do náhledu a pošle se jako kódová zpráva, ne jen jako příloha. Binární soubor odmítnu a řeknu proč.</p>
<label>Náhled</label><div id="codepreview"></div>
<p id="codeerr" role="alert"></p>
<div class="codeactions">
<button type="button" id="codecancel">Zrušit</button>
<button type="button" id="codeinsert">Vložit do zprávy</button>
<button type="button" id="codesend" class="primary">Odeslat rovnou</button>
</div></div></section>
<section id="panel" aria-live="polite"></section>
<section id="menuview" aria-label="Nabídka" hidden></section>
<script>
const $=s=>document.querySelector(s);
let me=null,room=null,lastId=0,threadOf=null,rooms=[],members=[],presence=[];
let cache=new Map(),loading=false,typingTimer=0,sigRooms='',sigPresence='';
let openId=null,pendingFiles=[],drafts={},listQuery='',replyTo=null;
let swipeSuppressClickUntil=0;
const MAX_FILES=20;let pendingSendKey=null;
function addFiles(list){let dropped=0;const unlimited=room==='technicke-zalezitosti';for(const f of list){if(!unlimited&&pendingFiles.length>=MAX_FILES){dropped++;continue;}pendingFiles.push(f);}if(dropped)panel('Přílohy','<div class="row">Najednou jde poslat nejvýš '+MAX_FILES+' souborů. Vybraná sada zůstává, '+dropped+' navíc se nepřidalo.</div>');syncComposer();}
let hasMoreOlder=false,loadingOlder=false;
let highlightId=null,highlightTimer=0;
const nearBottom=()=>{const e=$('#msgs');return e.scrollHeight-e.scrollTop-e.clientHeight<140;};
// Scroll se při aktualizaci nesmí posunout (Jiří
// 28. 12. 2026): drží se kotva na první viditelné
// zprávě, na konec se skočí jen, když je uživatel dole.
const keepScroll=fn=>{const e=$('#msgs'),nb=nearBottom();
 const anchor=[...e.querySelectorAll('.msg')]
  .find(m=>m.offsetTop+m.offsetHeight>e.scrollTop);
 const aid=anchor?anchor.dataset.msg:null;
 const aoff=anchor?anchor.offsetTop-e.scrollTop:0;
 fn();
 requestAnimationFrame(()=>{if(nb){e.scrollTop=e.scrollHeight;return;}
  const t=aid?e.querySelector('[data-msg="'+aid+'"]'):null;
  if(t)e.scrollTop=t.offsetTop-aoff;});};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MENTION_FORMS={'Jiří':['Jiří','Jiri'],'Sofie':['Sofie'],
'Klára':['Klára','Kláro','Klara','Klaro'],
'Tomáš':['Tomáš','Tomáši','Tomas','Tomasi'],'Nela':['Nela','Nelo'],'Lenka':['Lenka','Lenko'],'Pavel':['Pavel','Pavle'],
'Karel':['Karel','Karle'],'Bára':['Bára','Báro','Bara','Baro']};
const escRe=s=>s.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&');
function mentionNames(){const names=new Set(Object.keys(MENTION_FORMS));
 members.forEach(m=>names.add(m.name));presence.forEach(x=>names.add(x.author));
 return [...names].filter(Boolean);}
function formOwner(form){const f=form.toLowerCase();
 for(const [name,forms] of Object.entries(MENTION_FORMS))
  if(forms.some(x=>x.toLowerCase()===f))return name;
 return mentionNames().find(n=>n.toLowerCase()===f)||null;}
const stripMd=s=>String(s??'').replace(/(\`{3,})([^\\n]*)\\n[\\s\\S]*?\\1/g,(m,fence,info)=>{const p=info.trim().split(':');return '💻 '+(p.slice(1).join(':').trim()||p[0].trim()||'kód');}).replace(/\\*\\*([^*]+)\\*\\*/g,'$1')
 .replace(/\\*([^*]+)\\*/g,'$1').replace(/~~([^~]+)~~/g,'$1')
 .replace(/\`([^\`]+)\`/g,'$1');

// Kod primo v konverzaci (1.22.129). Kod je soucasti
// textu zpravy (fenced blok jazyk:soubor), takze ho
// kolegove i AI ctou pres stejne chat API jako zpravu.
// Zobrazeni: nejdriv escape HTML, pak vlastni lehky
// highlighter (klicova slova, retezce, komentare,
// cisla). Zadny cizi skript, kod se nikdy nespousti.
const LANG_EXT={javascript:'js',typescript:'ts',python:'py',html:'html',css:'css',json:'json',bash:'sh',sql:'sql',java:'java',kotlin:'kt',php:'php',go:'go',rust:'rs',c:'c',cpp:'cpp',csharp:'cs',swift:'swift',dart:'dart',ruby:'rb',markdown:'md',yaml:'yml',xml:'xml',text:'txt'};
const EXT_LANG={js:'javascript',mjs:'javascript',cjs:'javascript',jsx:'javascript',ts:'typescript',tsx:'typescript',py:'python',html:'html',htm:'html',css:'css',scss:'css',json:'json',sh:'bash',bash:'bash',zsh:'bash',sql:'sql',java:'java',kt:'kotlin',kts:'kotlin',php:'php',go:'go',rs:'rust',c:'c',h:'c',cpp:'cpp',cc:'cpp',hpp:'cpp',cs:'csharp',swift:'swift',dart:'dart',rb:'ruby',md:'markdown',yml:'yaml',yaml:'yaml',xml:'xml',txt:'text',log:'text',vue:'html',toml:'text',ini:'text',cfg:'text',conf:'text',gradle:'text',properties:'text',pl:'text',lua:'text',r:'text'};
const CODE_KEYWORDS='const let var function return if else for while do switch case break continue new class extends super this typeof instanceof in of try catch finally throw async await yield import from export default delete void null undefined true false None True False def elif lambda pass with as raise print public private protected static final abstract interface enum package namespace using void int long short byte char float double boolean string bool fn mut impl struct trait match pub ref move where func go chan defer select map range type var val object when fun is null nil self Self echo require include foreach endif endfunction var_dump SELECT FROM WHERE INSERT INTO UPDATE DELETE JOIN LEFT RIGHT INNER OUTER ON GROUP ORDER BY LIMIT CREATE TABLE PRIMARY KEY NOT AND OR AS DISTINCT UNION ALL VALUES SET INTO';
const KW_SET=new Set(CODE_KEYWORDS.split(' '));
const HASH_LANGS=new Set(['python','bash','yaml','ruby','text']);
function langFromName(name){const n=String(name||'').toLowerCase();
 if(n==='dockerfile'||n==='makefile')return 'bash';
 const ext=n.includes('.')?n.split('.').pop():'';
 return EXT_LANG[ext]||null;}
function detectLang(name,code){const byName=langFromName(name);
 if(byName)return byName;
 const t=String(code||'');const head=t.slice(0,4000);
 if(/^#!.*\\b(python|python3)\\b/.test(head))return 'python';
 if(/^#!.*\\b(bash|sh|zsh)\\b/.test(head))return 'bash';
 if(/^#!.*\\bnode\\b/.test(head))return 'javascript';
 if(/<\\?php/.test(head))return 'php';
 if(/<!doctype html|<html[\\s>]/i.test(head))return 'html';
 const trim=t.trim();
 if((trim.startsWith('{')||trim.startsWith('['))){
  try{JSON.parse(trim);return 'json';}catch(e){}}
 if(/^\\s*(SELECT|INSERT INTO|UPDATE|DELETE FROM|CREATE TABLE)\\b/im.test(head))return 'sql';
 if(/^\\s*(def |class \\w+.*:|from \\w+ import|import \\w+)\\b/m.test(head)
   &&/:\\s*$/m.test(head))return 'python';
 if(/^\\s*package main\\b/m.test(head)&&/\\bfunc\\b/.test(head))return 'go';
 if(/\\bfn\\s+\\w+\\s*\\(/.test(head)&&/\\blet\\s+(mut\\s+)?\\w+/.test(head))return 'rust';
 if(/#include\\s*</.test(head))return 'cpp';
 if(/\\b(public|private)\\s+(static\\s+)?(class|void|int)\\b/.test(head))return 'java';
 if(/^[.#]?[\\w-]+\\s*\\{[^}]*[\\w-]+\\s*:/m.test(head))return 'css';
 if(/\\b(const|let|var|function)\\b|=>|console\\.log/.test(head))return 'javascript';
 return 'text';}
function highlightCode(escaped,lang){
 const hash=HASH_LANGS.has(lang);
 const parts=[];
 if(lang==='html'||lang==='xml'||lang==='markdown')
  parts.push(String.raw\`&lt;!--[\\s\\S]*?--&gt;\`);
 parts.push(String.raw\`\\/\\*[\\s\\S]*?\\*\\/\`);
 if(!hash&&lang!=='css')parts.push(String.raw\`\\/\\/[^\\n]*\`);
 if(hash)parts.push(String.raw\`#[^\\n]*\`);
 parts.push(String.raw\`\\x27\\x27\\x27[\\s\\S]*?\\x27\\x27\\x27\`);
 parts.push(String.raw\`\\x22\\x22\\x22[\\s\\S]*?\\x22\\x22\\x22\`);
 parts.push(String.raw\`&quot;(?:\\\\.|[^&\\n]|&(?!quot;))*?&quot;\`);
 parts.push(String.raw\`'(?:\\\\.|[^'\\n])*?'\`);
 parts.push('\`(?:\\\\\\\\.|[^\`])*?\`');
 parts.push(String.raw\`\\b\\d+(?:\\.\\d+)?\\b\`);
 parts.push(String.raw\`\\b[A-Za-z_][A-Za-z0-9_]*\\b\`);
 const re=new RegExp(parts.join('|'),'g');
 return String(escaped).replace(re,m=>{
  if(m.startsWith('/*')||m.startsWith('//')||m.startsWith('#')
    ||m.startsWith('&lt;!--'))
   return '<span class="tok-com">'+m+'</span>';
  if(m.startsWith('&quot;')||m.startsWith("'")||m.startsWith('\`')
    ||m.startsWith('"""'))
   return '<span class="tok-str">'+m+'</span>';
  if(/^\\d/.test(m))return '<span class="tok-num">'+m+'</span>';
  if(KW_SET.has(m))return '<span class="tok-kw">'+m+'</span>';
  return m;});}
// Vysledky testu kodu (1.22.130) preziji prekresleni
// seznamu zprav: klic je jazyk + otisk kodu.
const codeTestResults=new Map();
function codeTestKey(lang,code){let h=5381;const t=String(code||'');
 for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))>>>0;
 return String(lang||'text')+':'+t.length+':'+h.toString(36);}
function codeTestOutHtml(lang,escapedCode){
 const hit=codeTestResults.get(codeTestKey(lang,escapedCode));
 return hit||'';}
function codeCardHtml(name,lang,escapedCode,extra){
 const lines=String(escapedCode).split('\\n').length;
 const rawLen=String(escapedCode).length;
 const long=lines>18||rawLen>2000;
 return '<div class="codecard'+(long?' collapsed':'')+'" data-filename="'
  +esc(name)+'" data-lang="'+esc(lang)+'"'+(extra||'')
  +'><div class="codehead"><span class="codename">'
  +esc(name)+' · '+esc(lang)+'</span>'
  +'<button type="button" class="codetest" data-code-action="test" aria-label="Otestovat kód" title="Otestovat kód v sandboxu">▶ Otestovat</button>'
  +'<button type="button" data-code-action="copy" aria-label="Kopírovat kód" title="Kopírovat">⧉</button>'
  +'<button type="button" data-code-action="download" aria-label="Stáhnout kód" title="Stáhnout">⬇</button></div>'
  +'<pre class="codeblock"><code>'+highlightCode(escapedCode,lang)+'</code></pre>'
  +(long?'<button type="button" class="codeexpand" data-code-action="expand">Rozbalit celý kód ('+lines+' řádků)</button>':'')
  +codeTestOutHtml(lang,escapedCode)
  +'</div>';}
function fenceFor(code){let longest=0;
 for(const m of String(code).matchAll(/\`+/g))
  longest=Math.max(longest,m[0].length);
 return '\`'.repeat(Math.max(3,longest+1));}
function cleanCodeName(name,lang){
 const ext=LANG_EXT[lang]||'txt';
 let n=String(name||'').trim().replace(/[\\/:*?"<>|\`\\n\\r]/g,'-');
 if(!n)n='kod.'+ext;
 return n.slice(0,120);}
function buildFenced(lang,name,code){
 const cleanLang=String(lang||'text').toLowerCase()
  .replace(/[^a-z0-9+#-]/g,'')||'text';
 const fence=fenceFor(code);
 return fence+cleanLang+':'+cleanCodeName(name,cleanLang)+'\\n'
  +String(code).replace(/\\n+$/,'')+'\\n'+fence;}
function codeSizeLimit(){return room==='technicke-zalezitosti'
 ?16*1024*1024:2*1024*1024;}
function isBinaryText(t){if(t.includes('\\u0000'))return true;
 let ctrl=0;const n=Math.min(t.length,20000);
 for(let i=0;i<n;i++){const c=t.charCodeAt(i);
  if(c<9||(c>13&&c<32)||c===127)ctrl++;}
 return n>0&&ctrl/n>0.02;}
const BINARY_EXT=new Set('png jpg jpeg gif webp avif bmp ico heic heif mp3 wav ogg m4a flac mp4 mov webm mkv avi pdf zip rar 7z tar gz bz2 xz apk ipa exe dll so dylib bin dat doc docx xls xlsx ppt pptx odt ods odp class jar war o a'.split(' '));

// Bezpečné formátování jako WhatsApp/Messenger (1.22.26):
// nejdřív escape HTML (žádné XSS), pak **tučné**, *kurzíva*,
// ~~přeškrtnuté~~, \`kód\`, odkazy a @označení/**jméno** jako
// klikací zmínka. Kódové úseky se dál neformátují.
function hi(s){let h=esc(s);const codes=[];const blocks=[];
 h=h.replace(/(\`{3,})([^\\n]*)\\n([\\s\\S]*?)\\1/g,(m,fence,info,code)=>{blocks.push({info:info.trim(),code:code.replace(/\\n$/,'')});return '\\u0003'+(blocks.length-1)+'\\u0004';});
 h=h.replace(/\`([^\`\\n]+)\`/g,(m,c)=>{codes.push(c);
  return '\u0001'+(codes.length-1)+'\u0002';});
 h=h.replace(/(https?:\\/\\/[^\\s<]+)/g,u=>{
  const clean=u.replace(/[),.!?;]+$/,'');
  const tail=u.slice(clean.length);
  return '<a href="'+clean+'" target="_blank" rel="noopener noreferrer">'
   +clean+'</a>'+tail;});
 h=h.replace(/\\*\\*([^*\\n]+)\\*\\*/g,(m,c)=>{
  const owner=formOwner(c.trim());
  return owner?'<strong class="mention" data-mention="'+esc(owner)
   +'" title="Označení: '+esc(owner)+'">'+c+'</strong>'
   :'<strong>'+c+'</strong>';});
 h=h.replace(/\\*([^*\\n]+)\\*/g,'<em>$1</em>');
 h=h.replace(/~~([^~\\n]+)~~/g,'<s>$1</s>');
 const forms=[...new Set(mentionNames().flatMap(n=>
   MENTION_FORMS[n]||[n]))].sort((a,b)=>b.length-a.length);
 if(forms.length){const re=new RegExp('(?<![\\p{L}\\p{N}._%+-])@('+forms.map(escRe).join('|')
   +')(?![\\p{L}\\p{N}_])','giu');
  h=h.replace(re,(m,f)=>{const owner=formOwner(f)||f;
   return '<span class="mention" data-mention="'+esc(owner)
    +'" title="Označení: '+esc(owner)+'">@'+f+'</span>';});}
 h=h.replace(/\\u0001(\\d+)\\u0002/g,(m,i)=>'<code>'+codes[+i]+'</code>');
 h=h.replace(/\\u0003(\\d+)\\u0004/g,(m,i)=>{const b=blocks[+i];const parts=b.info.split(':');const lang=(parts[0]||'text').trim()||'text';const name=cleanCodeName(parts.slice(1).join(':'),lang.toLowerCase());return codeCardHtml(name,lang,b.code);});
 return h;}
function linkCard(body){const m=String(body??'').replace(/(\`{3,})[^\\n]*\\n[\\s\\S]*?\\1/g,'')
 .match(/https?:\\/\\/([^\\s/]+)([^\\s<]*)/);
 if(!m)return '';
 const url=m[0].replace(/[),.!?;]+$/,'');
 let host=m[1];try{host=new URL(url).hostname;}catch(e){}
 return '<a class="linkcard" href="'+esc(url)
  +'" target="_blank" rel="noopener noreferrer"><b>🔗 '
  +esc(host)+'</b><span>'+esc(url)+'</span></a>';}
const GRADS=[['#0099ff','#8a3ffc'],['#f02849','#f5533d'],['#31a24c','#0aa5a5'],
['#f5a623','#f02849'],['#7b2ff7','#0099ff'],['#0aa5a5','#31a24c'],
['#e1306c','#f77737'],['#4267b2','#00c6ff']];
function grad(name){let h=0;for(const c of String(name))h=(h*31+c.charCodeAt(0))>>>0;
 const g=GRADS[h%GRADS.length];
 return 'background:linear-gradient(135deg,'+g[0]+','+g[1]+')';}
function initials(name){const p=String(name||'?').replace(/^#/,'').trim();
 return esc(p[0]||'?').toUpperCase();}
/* Avatar uvnitr radku-tlacitka nesmi byt dalsi <button>:
   prohlizec vnorene tlacitko roztrhne, avatar skonci nad
   nazvem, text pod nim a na konverzaci nejde kliknout
   (Jiri 29. 12. 2026 23:44 nejde psat + rozbity seznam).
   plain=true kresli jen span, klik drzi cely radek. */
function avatar(name,cls,dot,plain){const inner=initials(name)
 +(dot?'<span class="dot '+dot+'"></span>':'');
 if(plain)return '<span class="av'+(cls?' '+cls:'')
  +'" aria-hidden="true" style="'+grad(name)+'">'+inner+'</span>';
 return '<button type="button" class="av'+(cls?' '+cls:'')+'" data-profile="'+esc(name)+'" aria-label="Profil '+esc(name)+'" style="'+grad(name)+';border:0;cursor:pointer">'
 +inner+'</button>';}
function presenceOf(name){return presence.find(p=>p.author===name);}
function personLabel(name){const m=members.find(x=>x.name===name);
 if(m&&m.label)return m.label;
 const pr=presenceOf(name);if(pr&&pr.label)return pr.label;
 return name;}
function personKind(name){const m=members.find(x=>x.name===name);
 if(m&&m.kind)return m.kind;
 const pr=presenceOf(name);return pr&&pr.kind?pr.kind:'clovek';}
function aiBadge(name){return personKind(name)==='ai'
 ?' <span class="aibadge">AI</span>':'';}
/* 16784: stala trida barvy osoby; znami kolegove maji vlastni,
   ostatni stabilni hash do palety (stejna osoba = stejna barva). */
const SENDER_CLS={'Sofie':'sender-sofie','Klára':'sender-klara',
 'Tomáš':'sender-tomas','Nela':'sender-nela','Lenka':'sender-lenka','Pavel':'sender-pavel','Jiří':'sender-jiri',
 'Bára':'sender-bara','Karel':'sender-karel'};
function senderCls(name){if(SENDER_CLS[name])return SENDER_CLS[name];
 let h=0;for(const c of String(name||''))h=(h*31+c.charCodeAt(0))>>>0;
 return 'sender-c'+(h%8);}
/* Jmeno vyrazne + AI/role mensi tlumene. authorLabel ma tvar
   "Jmeno · AI · role"; bez nej se sklada z members/presence. */
function senderHtml(author,label){const parts=String(label||'')
  .split(' · ').filter(Boolean);
 const name=parts[0]||author||'?';
 const meta=parts.slice(1).join(' · ')
  ||(personKind(author)==='ai'?'AI':'');
 return '<span class="sender-name '+senderCls(author||name)+'">'
  +esc(name)+'</span>'
  +(meta?' <span class="sender-meta">'+esc(meta)+'</span>':'');}
function statusOf(name){const p=presenceOf(name);
 return p?(p.status||(p.online?'online':'offline')):'offline';}
function statusLabel(name){const p=presenceOf(name),st=statusOf(name);
 return st==='online'?'Aktivní teď':st==='recent'
  ?'Aktivní před '+(p.minutesAgo??'?')+' min':'Offline';}
function fmtTime(iso){if(!iso)return '';const d=new Date(iso),now=new Date();
 const day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime();
 const diff=Math.round((day(now)-day(d))/864e5);
 if(diff===0)return d.toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit'});
 if(diff===1)return 'včera';
 if(diff<7)return d.toLocaleDateString('cs-CZ',{weekday:'short'});
 return d.toLocaleDateString('cs-CZ',{day:'numeric',month:'numeric'});}
function dayLabel(iso){const d=new Date(iso),now=new Date();
 const day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime();
 const diff=Math.round((day(now)-day(d))/864e5);
 if(diff===0)return 'Dnes';if(diff===1)return 'Včera';
 return d.toLocaleDateString('cs-CZ',{weekday:'long',day:'numeric',month:'long'});}
async function api(p,o={}){const{timeoutMs,...rest}=o;const c=('AbortController' in window)?new AbortController():null;const t=c?setTimeout(()=>c.abort(),timeoutMs||15000):null;try{const r=await fetch(p,{headers:{'content-type':'application/json'},...rest,...(c?{signal:c.signal}:{})});return await r.json();}catch(e){return {ok:false,error:e&&e.name==='AbortError'?'timeout':'network'};}finally{if(t)clearTimeout(t);}}
function panel(title,rows){const el=$('#panel');el.className='show';
 el.innerHTML='<h3>'+esc(title)+'<span class="sp"></span>'
  +'<button type="button" id="panelx" class="iconbtn" aria-label="Zavřít">✕</button></h3>'+rows;
 $('#panelx').onclick=closePanel;}
function closePanel(){const el=$('#panel');el.className='';el.innerHTML='';}
// 16765: náhled přílohy přímo v chatu bez uložení + Uložit/Sdílet.
const attRegistry=new Map();let attSeq=0;
/* Profil jako Messenger (1.22.144): cover, velký kulatý
   avatar, přítomnost, AI pill, akce a sekce jako karty.
   Vše escapované; Napsat zprávu jede přes existující
   openDm, fotka klikem zvětší uvnitř sheetu. */
async function openProfile(name){try{const d=await api('/v1/chat/people/'+encodeURIComponent(name)+'/profile');const p=d.profile||{};
 const pname=p.name||name;const st=statusOf(pname);
 const sec=(title,inner)=>inner?'<section class="profsection"><h4>'+title+'</h4>'+inner+'</section>':'';
 const para=t=>t?'<p>'+esc(t)+'</p>':'';
 const list=a=>(a&&a.length)?'<ul class="proflist">'+a.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'';
 const chips=a=>(a&&a.length)?'<div class="profchips">'+a.map(x=>'<span class="profchip">'+esc(x)+'</span>').join('')+'</div>':'';
 const cover=p.coverUrl?'<img src="'+esc(p.coverUrl)+'" alt="">':'';
 const avatar=p.avatarUrl?'<img class="profavatar" src="'+esc(p.avatarUrl)+'" alt="Fotka persony '+esc(pname)+'">'
  :'<div class="profavatar profavatarfallback" style="'+grad(pname)+'" aria-hidden="true">'+initials(pname)+'</div>';
 const badges=(p.kind==='ai'?'<span class="aibadge">'+esc(p.aiLabel||'AI')+'</span>':'')
  +(p.id?'<span class="profbadge id">'+esc(p.id)+'</span>':'');
 const photos=(p.photos&&p.photos.length)?'<div class="profphotos">'
  +p.photos.map(u=>'<button type="button" data-profphoto="'+esc(u)+'" aria-label="Zvětšit fotku persony '+esc(pname)+'"><img src="'+esc(u)+'" alt="Fotka persony '+esc(pname)+'"></button>').join('')+'</div>':'';
 const tasks=p.tasksVisible?((p.tasks&&p.tasks.length)
  ?p.tasks.map(t=>'<div class="proftask"><b>'+esc(t.title)+'</b><span>'+esc(t.state)+'</span></div>').join('')
  :'<p>Žádné otevřené úkoly.</p>'):'';
 const el=$('#panel');el.className='show profile-sheet';
 el.setAttribute('role','dialog');el.setAttribute('aria-label','Profil '+pname);
 el.innerHTML='<div class="profscroll">'
  +'<div class="profcover"'+(p.coverUrl?'':' style="'+grad(pname)+'"')+'>'+cover
  +'<button type="button" class="profclose" id="profclose" aria-label="Zavřít profil">✕</button></div>'
  +'<div class="profhead"><div class="profavatarwrap">'+avatar
  +'<span class="profdot '+(st==='online'?'on':st==='recent'?'recent':'')+'" aria-hidden="true"></span></div>'
  +'<div class="profname">'+esc(pname)+'</div>'
  +'<div class="profpresence">'+esc(statusLabel(pname))+'</div>'
  +(p.role?'<div class="profrole">'+esc(p.role)+'</div>':'')
  +(badges?'<div class="profbadges">'+badges+'</div>':'')+'</div>'
  +'<div class="profactions">'
  +(pname!==me?'<button type="button" class="primary" id="profmsg">💬 Napsat zprávu</button>':'')
  +'<button type="button" id="profclose2">Zavřít</button></div>'
  +'<div id="profbig"></div>'
  +sec('O mně',para(p.bio))
  +sec('Povaha',para(p.povaha))
  +sec('Zájmy',chips(p.zajmy))
  +sec('Dovednosti',list(p.dovednosti))
  +sec('Styl komunikace',para(p.stylKomunikace))
  +sec('Zodpovědnost',list(p.zodpovednost))
  +sec('Rituály',list(p.ritualy))
  +sec('Fotky',photos)
  +sec('Úkoly',tasks)
  +(p.personaNote?'<p class="profnote">'+esc(p.personaNote)+'</p>':'')
  +'</div>';
 const close=()=>{el.removeAttribute('role');el.removeAttribute('aria-label');closePanel();};
 $('#profclose').onclick=close;$('#profclose2').onclick=close;
 const mb=$('#profmsg');if(mb)mb.onclick=()=>{close();openDm(pname);};
 el.querySelectorAll('[data-profphoto]').forEach(b=>b.onclick=()=>{
  const big=$('#profbig');if(!big)return;
  big.className='profbig';
  big.innerHTML='<img src="'+esc(b.dataset.profphoto)+'" alt="Fotka persony '+esc(pname)+'">';
  big.scrollIntoView({behavior:'smooth',block:'nearest'});});
}catch(e){panel('Profil','<p class="profnote">Profil se nepodařilo načíst.</p>');}}
function attKind(f){const ct=(f.contentType||'').toLowerCase(),n=(f.filename||'').toLowerCase();
 if(ct.startsWith('image/'))return'image';if(ct.startsWith('audio/'))return'audio';
 if(ct.startsWith('video/'))return'video';if(ct==='application/pdf'||n.endsWith('.pdf'))return'pdf';
 if(n.endsWith('.md')||ct==='text/markdown')return'markdown';
 if(n.endsWith('.json')||ct==='application/json')return'json';
 if(n.endsWith('.csv')||ct==='text/csv')return'csv';
 if(ct.startsWith('text/')||/\\.(txt|log|js|mjs|cjs|ts|tsx|jsx|vue|py|java|kt|kts|gradle|html|css|scss|xml|yml|yaml|toml|ini|cfg|conf|sh|bash|zsh|sql|rs|go|php|rb|c|h|cpp|hpp|cs|swift|dart|pl|lua|r|properties)$/.test(n)||n==='dockerfile'||n==='makefile')return'text';
 return'other';}

// Priloha zdrojoveho souboru se ukaze jako kodova karta
// s nahledem, kopirovanim a stazenim; dlouha sbalena.
// Neznama pripona se zkusi jako text a binarni obsah se
// lidsky odmitne az po nacteni, znama binarni pripona
// zustava bezna priloha.
const codeAttCache=new Map();
function isSourceAtt(f){const kind=attKind(f);
 if(['text','json','markdown','csv'].includes(kind))return true;
 if(kind!=='other')return false;
 const n=String(f.filename||'').toLowerCase();
 const ext=n.includes('.')?n.split('.').pop():'';
 if(BINARY_EXT.has(ext))return false;
 return (f.sizeBytes||0)<=2*1024*1024;}
async function hydrateCodeCards(){
 const cards=[...document.querySelectorAll('.codecard[data-attcode]')];
 for(const card of cards){
  const aid=card.dataset.attcode;
  const f=attRegistry.get(aid);if(!f)continue;
  const codeEl=card.querySelector('pre code');if(!codeEl)continue;
  if(codeAttCache.has(f.url)){
   const cached=codeAttCache.get(f.url);
   if(cached===null){codeEl.innerHTML='<span class="codewait">Binární soubor, náhled kódu nedává smysl. Stáhni ho tlačítkem ⬇.</span>';continue;}
   const f2=attRegistry.get(aid);const lang2=detectLang(f2?f2.filename:'',cached);card.dataset.lang=lang2;const cn=card.querySelector('.codename');if(cn&&f2)cn.textContent=f2.filename+' · '+lang2;codeEl.innerHTML=highlightCode(esc(cached),lang2);
   const savedOut=codeTestOutHtml(lang2,esc(cached));
   if(savedOut&&!card.querySelector('.codetestout'))
    card.insertAdjacentHTML('beforeend',savedOut);
   const lines=cached.split('\\n').length;
   if((lines>18||cached.length>2000)&&!card.querySelector('.codeexpand')){
    card.classList.add('collapsed');
    const b=document.createElement('button');b.type='button';
    b.className='codeexpand';b.dataset.codeAction='expand';
    b.textContent='Rozbalit celý kód ('+lines+' řádků)';
    card.appendChild(b);}
   continue;}
  if((f.sizeBytes||0)>2*1024*1024){
   codeEl.innerHTML='<span class="codewait">Soubor je velký ('+esc(attSize(f.sizeBytes))+'), náhled by ho celý stahoval. Stáhni ho tlačítkem ⬇.</span>';continue;}
  try{const r=await fetch(f.url);if(!r.ok)throw new Error('http');
   const buf=await r.arrayBuffer();
   let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(buf);}
   catch(e){t=null;}
   if(t===null||isBinaryText(t)){codeAttCache.set(f.url,null);
    codeEl.innerHTML='<span class="codewait">Binární soubor, náhled kódu nedává smysl. Stáhni ho tlačítkem ⬇.</span>';continue;}
   codeAttCache.set(f.url,t);
   if(card.isConnected)hydrateCodeCards();
  }catch(e){codeEl.innerHTML='<span class="codewait">Náhled kódu se nepodařilo načíst. Stáhni soubor tlačítkem ⬇.</span>';}}}

function attSize(b){b=b||0;return b>1073741824?Math.round(b/107374182.4)/10+' GB':b>1048576?Math.round(b/104857.6)/10+' MB':Math.round(b/102.4)/10+' kB';}
async function shareAtt(f){try{const r=await fetch(f.url);if(!r.ok)throw 0;
  const blob=await r.blob();const file=new File([blob],f.filename,{type:f.contentType||blob.type});
  if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:f.filename});return;}
  if(navigator.share){await navigator.share({title:f.filename,text:f.filename});return;}
  throw 0;}catch(e){panel('Sdílení','<div class="row">Sdílení se nepodařilo. Použij Uložit do zařízení a soubor sdílej z něj. Soukromá příloha nedostává veřejný odkaz.</div>');}}
async function openAttPreview(f){const kind=attKind(f);
 const actions='<div class="row"><a class="filechip" href="'+esc(f.url)+'" download="'+esc(f.filename)+'">Uložit do zařízení</a> '
  +'<button type="button" class="filechip" id="attshare">Sdílet</button></div>'
  +'<div class="row">'+esc(f.filename)+' · '+esc(f.contentType||'neznámý typ')+' · '+attSize(f.sizeBytes)+'</div>';
 panel('Náhled přílohy',actions+'<div class="row" id="attbody">Načítám náhled…</div>');
 const sh=$('#attshare');if(sh)sh.onclick=()=>shareAtt(f);
 const body=$('#attbody');if(!body)return;
 try{
  if(kind==='image'){body.innerHTML='<img class="att" style="max-width:100%" src="'+esc(f.url)+'" alt="'+esc(f.filename)+'">';return;}
  if(kind==='audio'){body.innerHTML='<audio controls preload="metadata" src="'+esc(f.url)+'"></audio>';return;}
  if(kind==='video'){body.innerHTML='<video controls preload="metadata" style="max-width:100%" src="'+esc(f.url)+'"></video>';return;}
  if(kind==='pdf'){body.innerHTML='<iframe title="Náhled PDF" style="width:100%;height:65vh;border:0" src="'+esc(f.url)+'"></iframe>';return;}
  if(kind==='other'){body.innerHTML='Tento typ neumím zobrazit v chatu. Můžeš ho uložit do zařízení nebo sdílet.';return;}
  if((f.sizeBytes||0)>2097152){body.innerHTML='Soubor je velký ('+attSize(f.sizeBytes)+'), náhled v chatu by ho celý stahoval do paměti. Použij Uložit do zařízení.';return;}
  const r=await fetch(f.url);if(!r.ok)throw new Error('http '+r.status);
  const t=await r.text();
  if(kind==='json'){let pretty=t;try{pretty=JSON.stringify(JSON.parse(t),null,2);}catch(e){}
   body.innerHTML='<pre style="white-space:pre-wrap;user-select:text">'+esc(pretty)+'</pre>';return;}
  if(kind==='csv'){const rows=t.split(/\\r?\\n/).slice(0,200).map(l=>'<tr>'+l.split(/[;,]/).map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('');
   body.innerHTML='<div style="overflow:auto"><table>'+rows+'</table></div>';return;}
  if(kind==='markdown'){const rendered=t.split(/\\n/).map(l=>{
     if(/^#{1,6} /.test(l))return '<h4>'+hi(l.replace(/^#{1,6} /,''))+'</h4>';
     if(/^- /.test(l))return '<div>• '+hi(l.slice(2))+'</div>';
     return l?'<p>'+hi(l)+'</p>':'<br>';}).join('');
   body.innerHTML='<div style="user-select:text">'+rendered+'</div>'
    +'<button type="button" class="filechip" id="attraw">Původní text</button>';
   const rb=$('#attraw');if(rb)rb.onclick=()=>{body.innerHTML='<pre style="white-space:pre-wrap;user-select:text">'+esc(t)+'</pre>';};return;}
  body.innerHTML='<pre style="white-space:pre-wrap;user-select:text">'+esc(t)+'</pre>';
 }catch(e){if(body)body.innerHTML='Náhled se nepodařilo načíst. Chat dál funguje; zkus Uložit do zařízení.';}}

function renderPresence(){const sig=JSON.stringify(presence)+room+me;
 if(sig===sigPresence)return;sigPresence=sig;
 $('#activerow').innerHTML=presence.filter(p=>p.author!==me).map(p=>{
  const st=p.status||(p.online?'online':'offline');
  return '<button type="button" class="activeperson" data-person="'+esc(p.author)+'">'
   +avatar(p.author,'',st==='online'?'on':st==='recent'?'recent':'',true)
   +'<span>'+esc(p.author)+'</span></button>';}).join('');
 $('#activerow').querySelectorAll('[data-person]').forEach(b=>
  b.onclick=()=>openDm(b.dataset.person));
 const t=presence.filter(p=>p.typingRoom===room&&p.author!==me).map(p=>p.author);
 $('#typing').innerHTML=t.length
  ?'<div class="typingbub"><i></i><i></i><i></i></div>'
   +'<div class="typingwho">'+esc(t.join(', '))+' píše…</div>':'';
 renderRoomHead();}
function roomTitle(r){return r.title;}
function convAvatar(r){if(r.kind==='soukroma'){
  const other=(r.members||[]).find(m=>m!==me)||r.title;
  const st=statusOf(other);
  return avatar(other,'',st==='online'?'on':st==='recent'?'recent':'',true);}
 return avatar(r.title.replace(/^#/,'# '),'','',true);}
function previewText(r){let p=stripMd(r.lastPreview||'');
 if(!p)return r.kind==='soukroma'?'Soukromé zprávy':'Zatím žádné zprávy';
 const i=p.indexOf(': ');
 if(i>0){const a=p.slice(0,i);p=(a===me?'Ty':a)+': '+p.slice(i+2);}
 return p;}
/* 16784: v seznamu chatu jmeno posledniho odesilatele vyrazne;
   server posila lastAuthor, jinak se parsuje prefix nahledu. */
function previewHtml(r){const p=stripMd(r.lastPreview||'');
 if(!p)return esc(previewText(r));
 const i=p.indexOf(': ');
 const author=r.lastAuthor||(i>0?p.slice(0,i):'');
 if(!author||i<0)return esc(previewText(r));
 const shown=author===me?'Ty':author;
 return '<span class="sender-name '+senderCls(author)+'">'
  +esc(shown)+'</span>: '+esc(p.slice(i+2));}
function renderRooms(){const sig=JSON.stringify(rooms)+room+me+listQuery
  +presence.map(p=>p.author+p.status).join();
 if(sig===sigRooms)return;sigRooms=sig;
 const q=listQuery.trim().toLowerCase();
 // RBAC skupiny (1.22.29): Jen Jiří / Pracovní /
 // Projektové / Soukromé, pořadí ze serveru.
 // 16775: nejnovější zpráva vždy nahoru jako
 // Messenger, i po hledání/filtru; náhled, čas a
 // nepřečtené se kreslí z téhož řádku najednou.
 const list=rooms.filter(r=>!q||r.title.toLowerCase().includes(q)
  ||(r.lastPreview||'').toLowerCase().includes(q))
  .slice().sort((a,b)=>String(b.lastAt||'')
   .localeCompare(String(a.lastAt||''))
   ||((b.lastMessageId||0)-(a.lastMessageId||0))
   ||a.title.localeCompare(b.title,'cs'));
 let h='';
 if(q)h+='<button type="button" class="conv" id="globalsearch">'
  +'<div class="av" style="'+grad('Hledat')+'">⌕</div><div class="mid">'
  +'<div class="t">Hledat ve zprávách</div><div class="p"><span class="pv">„'
  +esc(listQuery.trim())+'“ ve všech konverzacích</span></div></div></button>';
 h+=list.map(r=>{return '<button type="button" class="conv'
  +(r.id===room?' on':'')+(r.unread?' unread':'')+'" data-room="'+esc(r.id)+'" data-group="'+esc(r.group||'')+'">'
  +convAvatar(r)+'<div class="mid"><div class="t">'+esc(roomTitle(r))+'</div>'
  +'<div class="p"><span class="pv">'+previewHtml(r)+'</span></div></div>'
  +'<div class="meta">'
  +(r.lastAt?'<span>'+esc(fmtTime(r.lastAt))+'</span>':'')
  +(r.mentionUnread?'<span class="badge">'+r.mentionUnread+'</span>':'')
  +(r.unread?'<span class="unreaddot"></span>':'')
  +'</div></button>';}).join('');
 if(!list.length&&!q)h='<div class="listlabel">Zatím žádné konverzace</div>';
 // V seznamu jen pouzivane mistnosti (Jiri 29. 12.
 // 2026); lide a novy kanal zustavaji v dolni
 // navigaci Lide, ne jako dalsi radky seznamu chatu.
 const el=$('#convlist');
 if(el.dataset.html!==h){el.dataset.html=h;
  const anchor=[...el.querySelectorAll('[data-room]')]
   .find(b=>b.offsetTop+b.offsetHeight>el.scrollTop);
  const aid=anchor?anchor.dataset.room:null;
  const aoff=anchor?anchor.offsetTop-el.scrollTop:0;
  el.innerHTML=h;
  requestAnimationFrame(()=>{const t=aid
   ?el.querySelector('[data-room="'+aid+'"]'):null;
   if(t)el.scrollTop=t.offsetTop-aoff;});}
 el.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>openRoom(b.dataset.room,true));
 el.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>openDm(b.dataset.person));
 const gs=$('#globalsearch');if(gs)gs.onclick=()=>doSearch(listQuery.trim());
 const nc=$('#newchan');if(nc)nc.onclick=newChannel;
 const total=rooms.reduce((a,r)=>a+(r.unread||0),0);
 const cb=$('#chatbadge');cb.hidden=!total;cb.textContent=total;
 renderRoomHead();}
async function newChannel(){const t=prompt('Název kanálu');if(!t)return;
 const r=await api('/v1/chat/rooms',{method:'POST',body:JSON.stringify({title:t})});
 await loadRooms();if(r.room)openRoom(r.room.id,true);}
async function openDm(name){const r=await api('/v1/chat/dm',
  {method:'POST',body:JSON.stringify({to:name})});
 if(!r.room){alert(r.message||'Soukromou zprávu se nepodařilo otevřít.');return;}
 await loadRooms();openRoom(r.room.id,true);}
function renderRoomHead(){const cur=rooms.find(x=>x.id===room);if(!cur)return;
 // Bezpečná AI (1.22.29): v komunitě a podpoře je vidět,
 // že Sofie je AI, co smí a že osobní údaje sem nepatří.
 const ab=$('#aibar');
 if(ab){const aiRoom=cur.kind==='komunita'||cur.kind==='podpora';
  ab.textContent=aiRoom?'🤖 Píšou tu i AI kolegové, označení u zprávy. Osobní údaje ani hesla sem prosím nepiš.':'';
  ab.className=aiRoom?'show':'';}
 $('#roomtitle').textContent=cur.title;
 const eb=$('#exportbtn');if(eb)eb.hidden=cur.id!=='technicke-zalezitosti';
 const av=$('#convav');
 if(cur.kind==='soukroma'){const other=(cur.members||[]).find(m=>m!==me)||cur.title;
  av.outerHTML=avatar(other,'').replace('class="av"','class="av" id="convav"');
  $('#roomsub').textContent=statusLabel(other);}
 else{av.outerHTML=avatar(cur.title.replace(/^#/,'# '),'')
   .replace('class="av"','class="av" id="convav"');
  const online=presence.filter(p=>p.status==='online').length;
  $('#roomsub').textContent=(cur.memberDetails||[]).length
   ?cur.memberDetails.map(m=>m.label).join(', ')
   :(cur.members||[]).length?(cur.members||[]).join(', ')
   :'SYNTHESIS | Chat · '+online+' online';}
 if(me&&$('#meav')){const m=$('#meav');m.outerHTML=avatar(me,'')
  .replace('class="av"','class="av" id="meav" title="Já: '+esc(me)+'"');}}
async function loadRooms(){const r=await api('/v1/chat/rooms');if(r.me)me=r.me;
 rooms=r.rooms||[];
 if(!room||!rooms.some(x=>x.id===room))
  room=r.defaultRoom||(rooms[0]&&rooms[0].id)||null;
 renderRooms();}
async function loadMeta(){const m=await api('/v1/chat/members');
 if(m.me)me=m.me;members=m.members||[];presence=m.presence||[];
 sigRooms='';renderPresence();renderRooms();
 const n=await api('/v1/chat/notifications');
 const un=n.unread||0;$('#belln').hidden=!un;$('#belln').textContent=un;
 const pins=await api('/v1/chat/rooms/'+room+'/pins');
 const pb=$('#pinnedbar');
 pb.textContent=(pins.messages||[]).length
  ?'📌 '+(pins.messages.map(p=>p.author+': '+stripMd(p.body).slice(0,60)).join(' · ')):'';
 pb.className=(pins.messages||[]).length?'show':'';}
function msgNode(m,first,last,group,lastOwn){const mine=m.author===me;
 const reacts={};(m.reactions||[]).forEach(r=>{reacts[r.emoji]=(reacts[r.emoji]||0)+1});
 const reactEntries=Object.entries(reacts);
 const files=(m.files||[]).map(f=>{const aid='a'+(++attSeq);attRegistry.set(aid,f);
  const ct=(f.contentType&&f.contentType!=='application/octet-stream')?f.contentType:({jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',avif:'image/avif',bmp:'image/bmp',heic:'image/heic',heif:'image/heif'}[String(f.filename||'').split('.').pop().toLowerCase()]||f.contentType||'');
  const chip='<br><button type="button" class="filechip" data-att="'+aid+'">📎 '+esc(f.filename)
   +' · '+attSize(f.sizeBytes)+'</button>'
   +' <a class="filechip" href="'+esc(f.url)+'" download="'+esc(f.filename)+'">Uložit</a>'
   +' <button type="button" class="filechip" data-attshare="'+aid+'">Sdílet</button>';
  if(ct.startsWith('image/'))return '<button type="button" data-att="'+aid+'" style="border:0;background:none;padding:0"><img class="att" src="'+f.url+'?inline=1" alt="'+esc(f.filename)+'"></button>'+chip;
  if(ct.startsWith('audio/'))return '<span class="voicewave" aria-hidden="true">'+[8,14,20,12,18,9,16,11,19,13,7].map(h=>'<i style="height:'+h+'px"></i>').join('')+'</span><audio class="att" controls '
   +'preload="metadata" src="'+f.url+'"></audio>'+chip;
  if(ct.startsWith('video/'))return '<video class="att" controls '
   +'preload="metadata" src="'+f.url+'" '
   +'style="max-width:min(260px,72vw);border-radius:14px;display:block;margin-top:4px"></video>'+chip;
  if(isSourceAtt(f)){const cached0=codeAttCache.get(f.url);const lang=detectLang(f.filename,typeof cached0==='string'?cached0:'');
   const cached=codeAttCache.get(f.url);
   if(typeof cached==='string')
    return codeCardHtml(f.filename,lang,esc(cached),
     ' data-attcode="'+aid+'" data-lang="'+esc(lang)+'" data-atturl="'+esc(f.url)+'"')+chip;
   return '<div class="codecard" data-filename="'+esc(f.filename)
    +'" data-attcode="'+aid+'" data-lang="'+esc(lang)
    +'" data-atturl="'+esc(f.url)+'"><div class="codehead"><span class="codename">'
    +esc(f.filename)+' · '+esc(lang)+'</span>'
    +'<button type="button" class="codetest" data-code-action="test" aria-label="Otestovat kód" title="Otestovat kód v sandboxu">▶ Otestovat</button>'
    +'<button type="button" data-code-action="copy" aria-label="Kopírovat kód" title="Kopírovat">⧉</button>'
    +'<button type="button" data-code-action="download" aria-label="Stáhnout kód" title="Stáhnout">⬇</button></div>'
    +'<pre class="codeblock"><code><span class="codewait">Načítám náhled kódu…</span></code></pre></div>'+chip;}
  return chip;}).join('');
 const quote=m.replyTo?'<div class="quote" data-quote="'+m.replyTo.id
  +'">'+senderHtml(m.replyTo.author,m.replyTo.authorLabel)
  +(m.replyTo.deleted?'<span class="deletedmsg">Zpráva byla smazána</span>'
   :hi(m.replyTo.body))+'</div>':'';
 let receipt='';
 if(mine&&lastOwn){receipt=m.readBy&&m.readBy.length
  ?'<div class="readby">'+m.readBy.map(n=>avatar(n)).join('')
   +' Přečteno: '+esc(m.readBy.join(', '))+'</div>'
  :'<div class="readby">✓ Doručeno</div>';}
 return '<div class="msg'+(mine?' me':'')+(first?' first':'')+(last?' last':'')
  +(m.threadOf?' thread':'')+(m.pinned?' pinned':'')
  +(openId===m.id?' open':'')+(highlightId===m.id?' flash':'')
  +'" data-msg="'+m.id+'">'
  +'<span class="swipehint" aria-hidden="true">↩</span>'
  +(last?avatar(m.author):'<div class="av ghost"></div>')
  +'<div class="col">'
  +'<div class="who">'+senderHtml(m.author,m.authorLabel)
    +(mine?' <span class="sender-meta">(ty)</span>':'')
    +(m.pinned?' <span class="sender-meta">📌 připnuto</span>':'')
    +'</div>'
  +'<div class="actionbar">'
  +['❤️','👍','😆','😮','😢','😡'].map(e=>'<button type="button" data-id="'
    +m.id+'" data-e="'+e+'" aria-label="Reakce '+e+'">'+e+'</button>').join('')
  +'<button type="button" class="txt" data-reply="'+m.id+'">Odpovědět</button>'
  +'<button type="button" class="txt" data-copy="'+m.id+'">Kopírovat</button>'
  +'<button type="button" class="txt" data-thread="'+m.id+'">Vlákno</button>'
  +(!m.deleted?'<button type="button" class="txt" data-forward="'+m.id+'">Přeposlat</button>'
    +'<button type="button" class="txt" data-hideself="'+m.id+'">Smazat pro mě</button>':'')
  +(mine&&!m.deleted?'<button type="button" class="txt" data-edit="'
    +m.id+'">Upravit</button>'
    +'<button type="button" class="txt" data-del="'+m.id+'">Smazat</button>':'')
  +'<button type="button" class="txt" data-pin="'+m.id+'">'
  +(m.pinned?'Odepnout':'Připnout')+'</button></div>'

  +'<div class="bub">'+quote
  +(m.forwardedFrom?'<div class="quote"><b>Přeposláno od '
    +esc(m.forwardedFrom.author)+'</b></div>':'')
  +(m.deleted?'<span class="deletedmsg">🚫 Zpráva byla smazána</span>'
   :hi(m.body)+linkCard(m.body)+files
    +(m.editedAt?' <span class="editedtag">(upraveno)</span>':''))
  +(m.task?'<div class="tasktag">📋 Úkol '+esc(m.task.id)+' · '
    +esc(m.task.state)+' · '+esc(m.task.assignee)+'</div>':'')
  +'</div>'
  +(reactEntries.length?'<button type="button" class="reactpill" data-reactpill="'
    +m.id+'">'+reactEntries.map(([e,n])=>e+(n>1?' '+n:'')).join(' ')
    +'</button>':'')
  +(m.threadReplies?'<button type="button" class="threadlink" data-thread="'
    +m.id+'">↩ '+m.threadReplies+' odpovědí ve vlákně</button>':'')
  +'<div class="msgtime">'+esc(new Date(m.createdAt)
    .toLocaleString('cs-CZ',{day:'numeric',month:'numeric',
     hour:'2-digit',minute:'2-digit'}))
  +(m.pinned?' · 📌 připnuto':'')+'</div>'
  +receipt
  +'</div></div>';}
function mineLast(list,i){if(list[i].author!==me)return false;
 return !list.slice(i+1).some(x=>x.author===me);}
let lastRenderSig='';
function renderAll(){const list=[...cache.values()].sort((a,b)=>a.id-b.id);
 const sig=list.map(m=>m.id+':'+(m.editedAt||'')+':'
  +(m.deleted?1:0)+':'+(m.reactions||[]).length+':'
  +(m.readBy||[]).length).join(',')+'|'+openId+'|'
  +highlightId+'|'+hasMoreOlder+'|'+room;
 if(sig===lastRenderSig&&$('#msgs').innerHTML)return;
 lastRenderSig=sig;
 const cur=rooms.find(x=>x.id===room);
 const group=!cur||cur.kind!=='soukroma';
 let h='',lastDay='',prev=null;
 list.forEach((m,i)=>{const day=dayLabel(m.createdAt);
  if(day!==lastDay){h+='<div class="daysep">'+esc(day)+'</div>';lastDay=day;prev=null;}
  const next=list[i+1];
  const gap=p=>!p||p.author!==m.author||Boolean(p.threadOf)!==Boolean(m.threadOf)
   ||Math.abs(new Date(m.createdAt)-new Date(p.createdAt))>5*60e3
   ||dayLabel(p.createdAt)!==day;
  const first=gap(prev);
  const last=!next||next.author!==m.author
   ||Boolean(next.threadOf)!==Boolean(m.threadOf)
   ||Math.abs(new Date(next.createdAt)-new Date(m.createdAt))>5*60e3
   ||dayLabel(next.createdAt)!==day;
  const lastOwn=mineLast(list,i);
  h+=msgNode(m,first,last,group,lastOwn);prev=m;});
 if(hasMoreOlder&&list.length)h='<button type="button" class="olderbtn" '
  +'id="olderbtn">Starší zprávy</button>'+h;
 $('#msgs').innerHTML=h||'<div class="daysep">Zatím žádné zprávy. Napiš první.</div>';
 const ob=$('#olderbtn');if(ob)ob.onclick=loadOlder;hydrateCodeCards();}
function render(m){cache.set(m.id,m);lastId=Math.max(lastId,m.id);
 keepScroll(renderAll);}
async function load(){if(loading)return;loading=true;try{
 // První načtení: jen nejnovější okno (limit), ne celá
 // historie od nejstarší (1.21.1). Polling pak after=lastId.
 const q=lastId?('?after='+lastId+'&limit=200'):'?limit=80';
 const r=await api('/v1/chat/rooms/'+room+'/messages'+q);
 if(r.me)me=r.me;
 if(!lastId)hasMoreOlder=Boolean(r.hasMore);
 if((r.messages||[]).length){(r.messages||[]).forEach(m=>{
   cache.set(m.id,m);lastId=Math.max(lastId,m.id);});
  keepScroll(renderAll);}
 }finally{loading=false;}}
async function loadOlder(){if(loadingOlder||!hasMoreOlder)return;
 const oldest=Math.min(...cache.keys());
 if(!Number.isFinite(oldest))return;
 loadingOlder=true;try{
  const e=$('#msgs'),prevH=e.scrollHeight,prevTop=e.scrollTop;
  const r=await api('/v1/chat/rooms/'+room
   +'/messages?before='+oldest+'&limit=80');
  hasMoreOlder=Boolean(r.hasMore);
  (r.messages||[]).forEach(m=>cache.set(m.id,m));
  renderAll();
  e.scrollTop=prevTop+(e.scrollHeight-prevH);
 }finally{loadingOlder=false;}}
$('#msgs').addEventListener('scroll',()=>{
 if($('#msgs').scrollTop<60)loadOlder();});
async function loadAround(id){const r=await api('/v1/chat/rooms/'
  +room+'/messages?around='+id+'&limit=80');
 if(r.me)me=r.me;
 if(!(r.messages||[]).some(m=>m.id===id))return false;
 cache.clear();lastId=0;
 (r.messages||[]).forEach(m=>{cache.set(m.id,m);
  lastId=Math.max(lastId,m.id);});
 hasMoreOlder=Boolean(r.hasMore);
 renderAll();return jumpTo(id,true);}
async function goToMessage(roomId,id){
 document.body.dataset.view='conv';
 if(roomId!==room){await openRoom(roomId,true,id);return;}
 if(jumpTo(id))return;
 await loadAround(id);}
async function openRoom(id,show,targetId){drafts[room]=$('#body').value;
 room=id;lastId=0;cache.clear();threadOf=null;openId=null;
 hasMoreOlder=false;loadingOlder=false;
 sigRooms='';sigPresence='';
 $('#msgs').innerHTML='';$('#body').value=drafts[id]||'';
 $('#body').placeholder='Aa';syncComposer();
 if(show)document.body.dataset.view='conv';
 await loadRooms();
 if(targetId){await loadMeta();
  if(await loadAround(targetId))return;}
 await load();await loadMeta();renderAll();
 const e=$('#msgs');e.scrollTop=e.scrollHeight;}
$('#back').onclick=()=>{document.body.dataset.view='list';loadRooms();loadMeta();};
$('#msgs').addEventListener('click',async e=>{
 if(Date.now()<swipeSuppressClickUntil)return;
 if(e.target.closest('.codecard'))return;
 const profB=e.target.closest('[data-profile]');if(profB){openProfile(profB.dataset.profile);return;}
 const attB=e.target.closest('[data-att]');if(attB&&attRegistry.has(attB.dataset.att)){openAttPreview(attRegistry.get(attB.dataset.att));return;}
 const attS=e.target.closest('[data-attshare]');if(attS&&attRegistry.has(attS.dataset.attshare)){shareAtt(attRegistry.get(attS.dataset.attshare));return;}
 const men=e.target.closest('.mention');
 if(men&&men.dataset.mention&&men.dataset.mention!==me){
  openDm(men.dataset.mention);return;}
 const qt=e.target.closest('[data-quote]');
 if(qt){goToMessage(room,Number(qt.dataset.quote));return;}
 const b=e.target.closest('button');
 if(!b){const m=e.target.closest('.msg');
  if(m){const id=Number(m.dataset.msg);
   openId=openId===id?null:id;keepScroll(renderAll);}return;}
 if(b.dataset.reactpill){const id=Number(b.dataset.reactpill);
  openId=openId===id?null:id;keepScroll(renderAll);return;}
 if(b.dataset.copy){openId=null;const m=cache.get(Number(b.dataset.copy));
  if(m&&navigator.clipboard)navigator.clipboard.writeText(m.body||'');return;}
 if(b.dataset.reply){openId=null;keepScroll(renderAll);const m=cache.get(Number(b.dataset.reply));
  if(m){replyTo=m;renderReplyBar();$('#body').focus();}return;}
 if(b.dataset.edit){const m=cache.get(Number(b.dataset.edit));
  if(!m)return;const text=prompt('Upravit zprávu',m.body);
  if(text===null||!text.trim()||text===m.body)return;
  const r=await api('/v1/chat/messages/'+m.id+'/edit',
   {method:'POST',body:JSON.stringify({body:text})});
  if(r.message)render(r.message);loadRooms();return;}
 if(b.dataset.del){const m=cache.get(Number(b.dataset.del));
  if(!m||!confirm('Smazat vlastní zprávu?'))return;
  const r=await api('/v1/chat/messages/'+m.id+'/delete',
   {method:'POST',body:'{}'});
  if(r.message)render(r.message);loadRooms();return;}
 if(b.dataset.forward){const m=cache.get(Number(b.dataset.forward));
  if(!m)return;const to=prompt('Přeposlat do místnosti (id):',room);
  if(!to)return;const r=await api('/v1/chat/messages/'+m.id+'/forward',
   {method:'POST',body:JSON.stringify({roomId:to.trim()})});
  if(r.error)alert('Přeposlání se nepovedlo: '+r.error);
  else if(to.trim()===room&&r.message)render(r.message);
  loadRooms();return;}
 if(b.dataset.hideself){const m=cache.get(Number(b.dataset.hideself));
  if(!m||!confirm('Smazat zprávu jen pro vás?'))return;
  await api('/v1/chat/messages/'+m.id+'/delete-self',
   {method:'POST',body:'{}'});
  cache.delete(m.id);keepScroll(renderAll);return;}
 if(b.dataset.thread){openId=null;keepScroll(renderAll);threadOf=Number(b.dataset.thread);
  $('#body').placeholder='Odpověď ve vlákně…';$('#body').focus();return;}
 if(b.dataset.pin){openId=null;const r=await api('/v1/chat/messages/'+b.dataset.pin+'/pin',
   {method:'POST',body:'{}'});
  if(r.message)render(r.message);loadMeta();return;}
 if(b.dataset.id){openId=null;const r=await api('/v1/chat/messages/'+b.dataset.id+'/reactions',
   {method:'POST',body:JSON.stringify({emoji:b.dataset.e})});
  if(r.message)render(r.message);}});
// Swipe-to-reply (1.22.130, Jiri: gesto doprava na
// bezne zpravy nefungovalo). Drive jen touch udalosti,
// prah 56 px, dlouhy stisk prekreslil zpravu uprostred
// gesta a klik po geste prepnul akcni listu. Ted:
// pointer udalosti (dotyk i pero), smer se zamkne az
// po 10 px (vodorovny tah = odpoved, svisly = scroll
// a gesto se pusti), prah 48 px, sipka v mezere,
// klik po uspesnem geste se potlaci, citace nad
// composerem a odeslani pres replyTo jako driv.
// Scroll ani fokus se nekrade: dokud neni smer jasny,
// nic se nepreventuje; fokus dostane composer az po
// uspesnem geste.
let swipe=null,longTimer=0;
const SWIPE_THRESHOLD=48,SWIPE_LOCK=10;
function swipeStart(el,x,y,pointerId){
 const msg=cache.get(Number(el.dataset.msg));
 if(!msg||msg.deleted)return false;
 swipe={el,id:msg.id,x0:x,y0:y,pointerId,dir:null,dx:0};
 clearTimeout(longTimer);
 longTimer=setTimeout(()=>{if(swipe&&!swipe.dir){
  openId=swipe.id;swipe=null;keepScroll(renderAll);
  if(navigator.vibrate)navigator.vibrate(15);}},450);
 return true;}
function swipeMove(x,y){
 if(!swipe)return false;
 const dx=x-swipe.x0,dy=y-swipe.y0;
 if(!swipe.dir){
  if(Math.abs(dx)<SWIPE_LOCK&&Math.abs(dy)<SWIPE_LOCK)
   return false;
  clearTimeout(longTimer);
  if(Math.abs(dy)>=Math.abs(dx)){swipeReset();return false;}
  swipe.dir='h';swipe.el.classList.add('swiping');}
 if(dx<=0){swipe.dx=0;
  swipe.el.style.transform='';
  const h0=swipe.el.querySelector('.swipehint');
  if(h0)h0.style.opacity='0';return true;}
 swipe.dx=dx;
 const shift=Math.min(dx,84);
 swipe.el.style.transform='translateX('+shift+'px)';
 const hint=swipe.el.querySelector('.swipehint');
 if(hint)hint.style.opacity=
  String(Math.min(1,dx/SWIPE_THRESHOLD));
 return true;}
function swipeReset(){
 clearTimeout(longTimer);
 if(!swipe)return;
 swipe.el.classList.remove('swiping');
 swipe.el.style.transform='';
 const hint=swipe.el.querySelector('.swipehint');
 if(hint)hint.style.opacity='0';
 swipe=null;}
function swipeEnd(){
 if(!swipe)return;
 const done=swipe.dir==='h'&&swipe.dx>=SWIPE_THRESHOLD;
 const id=swipe.id;
 swipeReset();
 if(done){swipeSuppressClickUntil=Date.now()+400;
  const msg=cache.get(id);
  if(msg){replyTo=msg;renderReplyBar();
   if(navigator.vibrate)navigator.vibrate(10);
   $('#body').focus();}}}
function swipeTarget(e){
 if(e.target.closest('button,a,input,textarea,select,audio,video'))
  return null;
 const pre=e.target.closest('pre.codeblock');
 if(pre&&pre.scrollWidth>pre.clientWidth+4)return null;
 return e.target.closest('.msg');}
if(window.PointerEvent){
 $('#msgs').addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse')return;
  if(swipe)return;
  const m=swipeTarget(e);if(!m)return;
  swipeStart(m,e.clientX,e.clientY,e.pointerId);
 },{passive:true});
 $('#msgs').addEventListener('pointermove',e=>{
  if(!swipe||e.pointerId!==swipe.pointerId)return;
  const wasLocked=swipe.dir==='h';
  if(swipeMove(e.clientX,e.clientY)){
   if(!wasLocked&&swipe&&swipe.dir==='h'){
    try{$('#msgs').setPointerCapture(e.pointerId);}catch(_){}}
   e.preventDefault();}
 },{passive:false});
 const swipePointerEnd=e=>{
  if(swipe&&e.pointerId===swipe.pointerId)swipeEnd();};
 $('#msgs').addEventListener('pointerup',swipePointerEnd);
 $('#msgs').addEventListener('pointercancel',e=>{
  if(swipe&&e.pointerId===swipe.pointerId)swipeReset();});
}else{
 $('#msgs').addEventListener('touchstart',e=>{
  if(swipe||e.touches.length!==1)return;
  const m=swipeTarget(e);if(!m)return;
  swipeStart(m,e.touches[0].clientX,e.touches[0].clientY,null);
 },{passive:true});
 $('#msgs').addEventListener('touchmove',e=>{
  if(!swipe||e.touches.length!==1)return;
  if(swipeMove(e.touches[0].clientX,e.touches[0].clientY))
   e.preventDefault();
 },{passive:false});
 $('#msgs').addEventListener('touchend',()=>swipeEnd());
 $('#msgs').addEventListener('touchcancel',()=>swipeReset());
}
function jumpTo(id,instant){const t=document.querySelector('.msg[data-msg="'+id+'"]');
 if(!t)return false;
 t.scrollIntoView({behavior:instant?'auto':'smooth',block:'center'});
 highlightId=id;t.classList.add('flash');
 clearTimeout(highlightTimer);
 highlightTimer=setTimeout(()=>{highlightId=null;
  const x=document.querySelector('.msg.flash');
  if(x)x.classList.remove('flash');},2600);
 return true;}
$('#pinnedbar').onclick=async()=>{const pins=await api('/v1/chat/rooms/'+room+'/pins');
 const first=(pins.messages||[])[0];if(first)goToMessage(room,first.id);};
function syncComposer(){const bEl=$('#body');bEl.style.height='auto';bEl.style.height=Math.min(Math.max(bEl.scrollHeight,42),132)+'px';const has=bEl.value.trim()||pendingFiles.length;
 $('#sendbtn').hidden=!has;$('#likebtn').hidden=Boolean(has);
 const bar=$('#attachbar');
 bar.className=pendingFiles.length?'show':'';
 bar.innerHTML=pendingFiles.map((f,i)=>'<span class="attachchip">'+(f.type&&f.type.startsWith('image/')?'<img src="'+URL.createObjectURL(f)+'" alt="Náhled přílohy">':'<span>📎 ')+'<span>'
  +esc(f.name)+' · '+esc(f.type||'soubor')+' · '+Math.max(1,Math.round(f.size/1024))+' kB</span><button type="button" data-unattach="'+i
  +'" aria-label="Odebrat přílohu">✕</button></span>').join('');
 bar.querySelectorAll('[data-unattach]').forEach(b=>b.onclick=()=>{
  pendingFiles.splice(Number(b.dataset.unattach),1);syncComposer();});}
$('#file').addEventListener('change',e=>{
 addFiles(e.target.files);e.target.value='';
 $('#body').focus();});
document.addEventListener('dragover',e=>{e.preventDefault();});
document.addEventListener('drop',e=>{e.preventDefault();
 if(e.dataTransfer&&e.dataTransfer.files.length){
  addFiles(e.dataTransfer.files);$('#body').focus();}});
document.addEventListener('paste',e=>{
 const fs=e.clipboardData?[...e.clipboardData.files]:[];
 if(fs.length){addFiles(fs);}});
const EMOJI=['😀','😁','😂','🤣','😊','😍','😘','😎','🤔','😴','😢','😭',
 '😡','👍','👎','👏','🙏','💪','❤️','🔥','🎉','✅','⚠️','👀','🐛','🚀',
 '☕','🍺','🌙','⭐','💡','📌'];
$('#emojibar').innerHTML=EMOJI.map(e=>'<button type="button" data-emoji="'
 +e+'" aria-label="Emoji '+e+'">'+e+'</button>').join('');
$('#emojibar').addEventListener('click',e=>{const b=e.target.closest('[data-emoji]');
 if(!b)return;const i=$('#body');i.value+=b.dataset.emoji;syncComposer();i.focus();});
$('#emojibtn').onclick=()=>$('#emojibar').classList.toggle('show');
$('#clockbtn').onclick=()=>$('#whenbar').classList.toggle('show');
$('#whenclear').onclick=()=>{$('#when').value='';
 $('#whenbar').classList.remove('show');};
function renderMentionBar(){const bar=$('#mentionbar');
 const v=$('#body').value;
 const m=v.match(/@([\\p{L}]*)$/u);
 if(!m){bar.className='';bar.innerHTML='';return;}
 const q=m[1].toLowerCase();
 const hits=mentionNames().filter(n=>n!==me
  &&(n.toLowerCase().startsWith(q)
   ||(MENTION_FORMS[n]||[]).some(f=>f.toLowerCase().startsWith(q))));
 bar.className=hits.length?'show':'';
 bar.innerHTML=hits.map(n=>'<button type="button" data-mentionpick="'
  +esc(n)+'">@'+esc(n)+'</button>').join('');
 bar.querySelectorAll('[data-mentionpick]').forEach(b=>b.onclick=()=>{
  const i=$('#body');
  i.value=i.value.replace(/@[\\p{L}]*$/u,'@'+b.dataset.mentionpick+' ');
  renderMentionBar();syncComposer();i.focus();});}
$('#body').addEventListener('input',()=>{syncComposer();renderMentionBar();
 const now=Date.now();if(now-typingTimer<2000)return;typingTimer=now;
 api('/v1/chat/presence',{method:'POST',body:JSON.stringify({typingRoom:room})});});
function renderReplyBar(){const bar=$('#replybar');
 bar.className=replyTo?'show':'';
 bar.innerHTML=replyTo?'<span>↩ Odpověď pro '
  +senderHtml(replyTo.author,replyTo.author)
  +':</span><span class="grow">'
  +esc(stripMd(replyTo.body))+'</span>'
  +'<button type="button" id="replyx" aria-label="Zrušit odpověď">✕</button>':'';
 const x=$('#replyx');if(x)x.onclick=()=>{replyTo=null;renderReplyBar();};}
async function sendBody(body){const files=[];
 for(const f of pendingFiles){const buf=await f.arrayBuffer();let bin='';
  const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=8192)
   bin+=String.fromCharCode(...u.subarray(i,i+8192));
  files.push({filename:f.name,contentType:f.type,dataBase64:btoa(bin)});}
 if(!body&&!files.length)return false;
 const when=$('#when').value?new Date($('#when').value).toISOString():null;
 if(!pendingSendKey)pendingSendKey=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random());
 if(files.length)$('#body').placeholder='Odesílám '+files.length+' souborů…';
 const r=await api('/v1/chat/rooms/'+room+'/messages',{method:'POST',timeoutMs:120000,
  headers:{'content-type':'application/json','idempotency-key':pendingSendKey},
  body:JSON.stringify({body,threadOf,replyTo:replyTo?replyTo.id:null,files,scheduledFor:when})});
 if(!r||r.ok===false){$('#body').placeholder='Aa';
  panel('Odeslání se nezdařilo','<div class="row">'+esc(r.message||'Zpráva se neodeslala.')+' Soubory i zpráva zůstávají vybrané, zkus to znovu. Opakování nevytvoří duplicitní zprávu.</div>');
  syncComposer();return false;}
 pendingSendKey=null;
 $('#body').value='';pendingFiles=[];$('#when').value='';
 $('#whenbar').classList.remove('show');threadOf=null;
 replyTo=null;renderReplyBar();
 $('#body').placeholder='Aa';syncComposer();
 if(r.redirected)panel('Přesměrováno do schránky',
  '<div class="row">'+esc(r.hint||'Technické výsledky patří do schránky.')+'</div>');
 if(r.scheduled)panel('Naplánováno','<div class="row">Zpráva odejde '
  +esc(new Date(when).toLocaleString('cs-CZ'))+'.</div>');
 if(r.message)render(r.message);
 load();loadRooms();return true;}
$('#send').addEventListener('submit',async e=>{e.preventDefault();
 sendBody($('#body').value.trim());});
$('#likebtn').onclick=()=>sendBody('👍');
// Dialog kodu (1.22.129): jazyk (vyber + auto), nazev
// souboru, textarea, zivy nahled, vlozit do zpravy
// (fenced jazyk:soubor) nebo odeslat rovnou. Nahrany
// zdrojovy soubor libovolne pripony se precte a posle
// jako kodova zprava primo v chatu; binarni se odmitne
// lidsky. Limit: tymova mistnost bez maleho limitu
// (16 MB), ostatni 2 MB.
function codeDlgState(){const code=$('#codeinput').value;
 const sel=$('#codelang').value;
 const name=$('#codefilename').value.trim();
 const lang=sel==='auto'?detectLang(name,code):sel;
 return {code,lang,name:cleanCodeName(name,lang)};}
function renderCodePreview(){const st=codeDlgState();
 $('#codepreview').innerHTML=st.code.trim()
  ?codeCardHtml(st.name,st.lang,esc(st.code))
  :'<p class="codenote">Náhled se ukáže, jakmile vložíš kód.</p>';
 const bytes=new Blob([st.code]).size;
 $('#codenote').textContent=st.code.trim()
  ?'Jazyk: '+st.lang+' · soubor: '+st.name+' · '
   +st.code.split('\\n').length+' řádků · '
   +Math.max(1,Math.round(bytes/102.4))/10+' kB. '
   +'Kód odejde v textu zprávy, AI kolegové ho přečtou přes chat API.'
  :'Textový soubor se načte sem do náhledu a pošle se jako kódová zpráva, ne jen jako příloha. Binární soubor odmítnu a řeknu proč.';}
function openCodeDlg(){$('#codeerr').textContent='';
 $('#codedlg').hidden=false;renderCodePreview();
 setTimeout(()=>$('#codeinput').focus(),50);}
function closeCodeDlg(){$('#codedlg').hidden=true;$('#body').focus();}
function validateCode(){const st=codeDlgState();
 if(!st.code.trim()){$('#codeerr').textContent='Nejdřív vlož kód, prázdný blok neodešlu.';return null;}
 if(isBinaryText(st.code)){$('#codeerr').textContent='Tohle vypadá jako binární data, ne jako textový kód. Pošli prosím zdrojový text.';return null;}
 const bytes=new Blob([st.code]).size;
 if(bytes>codeSizeLimit()){$('#codeerr').textContent='Kód je moc velký ('+attSize(bytes)+'). Limit tady je '+attSize(codeSizeLimit())+'; větší soubor pošli jako přílohu v Technických záležitostech.';return null;}
 $('#codeerr').textContent='';return st;}
$('#codebtn').onclick=openCodeDlg;
$('#codex').onclick=closeCodeDlg;
$('#codecancel').onclick=closeCodeDlg;
$('#codedlg').addEventListener('click',e=>{
 if(e.target.id==='codedlg')closeCodeDlg();});
['codeinput','codefilename'].forEach(id=>
 $('#'+id).addEventListener('input',renderCodePreview));
$('#codelang').addEventListener('change',()=>{
 const sel=$('#codelang').value;const nameEl=$('#codefilename');
 if(sel!=='auto'&&(!nameEl.value.trim()
   ||/^kod\\.[a-z0-9]+$/i.test(nameEl.value.trim())))
  nameEl.value='kod.'+(LANG_EXT[sel]||'txt');
 renderCodePreview();});
$('#codeinsert').onclick=()=>{const st=validateCode();if(!st)return;
 const fenced=buildFenced(st.lang,st.name,st.code);
 const b=$('#body');
 b.value=(b.value.trim()?b.value.replace(/\\s+$/,'')+'\\n\\n':'')+fenced+'\\n';
 $('#codeinput').value='';closeCodeDlg();syncComposer();};
$('#codesend').onclick=async()=>{const st=validateCode();if(!st)return;
 const fenced=buildFenced(st.lang,st.name,st.code);
 const draft=$('#body').value.trim();
 const body=draft?draft+'\\n\\n'+fenced:fenced;
 $('#codesend').disabled=true;
 const ok=await sendBody(body);
 $('#codesend').disabled=false;
 if(ok){$('#codeinput').value='';$('#codedlg').hidden=true;}
 else{$('#codeerr').textContent='Odeslání se nezdařilo, kód tu zůstává. Zkus to prosím znovu.';}};
// Test kodu primo v chatu (1.22.130): tlacitko
// Otestovat u kazdeho kodoveho bloku posle kod na
// POST /v1/chat/code-test (RBAC mistnosti na serveru),
// vystup/chyba se ukaze pod blokem a prezije
// prekresleni seznamu zprav.
document.addEventListener('click',async e=>{
 const btn=e.target.closest('[data-code-action="test"]');
 if(!btn||btn.disabled)return;
 const card=btn.closest('.codecard');if(!card)return;
 const codeEl=card.querySelector('pre code');
 const code=codeEl?codeEl.textContent:'';
 const showOut=(ok,head,text)=>{
  const html='<div class="codetestout '+(ok?'ok':'err')+'">'
   +'<span class="codetesthead">'+esc(head)+'</span>'
   +esc(text||'')+'</div>';
  const oldOut=card.querySelector('.codetestout');
  if(oldOut)oldOut.remove();
  card.insertAdjacentHTML('beforeend',html);
  return html;};
 if(!code.trim()||card.querySelector('.codewait')){
  showOut(false,'Kód ještě není načtený',
   'Počkej na náhled kódu a zkus Otestovat znovu.');
  return;}
 const lang=card.dataset.lang
  ||detectLang(card.dataset.filename||'',code);
 btn.disabled=true;btn.textContent='Testuji…';
 try{
  const r=await api('/v1/chat/code-test',{method:'POST',
   timeoutMs:10000,body:JSON.stringify({roomId:room,
    language:lang,filename:card.dataset.filename||'',
    code})});
  let html;
  if(!r||r.ok===false){
   html=showOut(false,'Test se nepodařil',
    (r&&r.message)||'Server test kódu odmítl nebo neodpověděl.');
  }else{
   const head=r.passed
    ?(r.mode==='executed'
      ?'✓ Výstup ('+r.durationMs+' ms)'
      :'✓ Syntaxe v pořádku ('+r.durationMs+' ms)')
    :(r.mode==='unsupported'
      ?'Spuštění nepodporováno':'✖ Chyba');
   const text=[r.output,r.error].filter(Boolean).join('\\n')
    ||'(bez výstupu)';
   html=showOut(Boolean(r.passed),head,text);
  }
  codeTestResults.set(codeTestKey(lang,esc(code)),html);
 }finally{
  btn.disabled=false;btn.textContent='▶ Otestovat';}
});
$('#codefile').addEventListener('change',async e=>{
 const f=e.target.files&&e.target.files[0];e.target.value='';
 if(!f)return;
 const ext=String(f.name||'').toLowerCase().includes('.')
  ?String(f.name).toLowerCase().split('.').pop():'';
 if(BINARY_EXT.has(ext)){$('#codeerr').textContent='„'+f.name+'“ je binární soubor, ten jako kód do chatu nepatří. Můžeš ho poslat jako běžnou přílohu tlačítkem ＋.';return;}
 if(f.size>codeSizeLimit()){$('#codeerr').textContent='„'+f.name+'“ je moc velký ('+attSize(f.size)+'). Limit tady je '+attSize(codeSizeLimit())+'; větší soubor pošli jako přílohu v Technických záležitostech.';return;}
 try{const buf=await f.arrayBuffer();
  let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(buf);}
  catch(err){t=null;}
  if(t===null||isBinaryText(t)){$('#codeerr').textContent='„'+f.name+'“ není textový soubor (vypadá binárně), jako kód ho nepošlu. Můžeš ho poslat jako běžnou přílohu tlačítkem ＋.';return;}
  $('#codeinput').value=t;
  $('#codefilename').value=f.name;
  $('#codeerr').textContent='';
  renderCodePreview();
  $('#codenote').textContent='Soubor „'+f.name+'“ je načtený. Zkontroluj náhled a dej Odeslat rovnou, nebo Vložit do zprávy.';
 }catch(err){$('#codeerr').textContent='Soubor se nepodařilo přečíst. Zkus to prosím znovu.';}});
$('#body').addEventListener('keydown',e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
  e.preventDefault();$('#send').requestSubmit();}});

let recorder=null,recChunks=[],micHeld=false;
const inApp=Boolean(window.SynthesisChatAndroid);
async function micStart(){
 if(recorder&&recorder.state==='recording')return;
 if(!navigator.mediaDevices||!window.MediaRecorder){
  panel('Hlasová zpráva','<div class="row">'+(inApp
   ?'Nahrávání se v aplikaci nepodařilo spustit. Zkus to prosím znovu.'
   :'Tenhle prohlížeč nahrávání neumí. Zkus Chrome na mobilu.')+'</div>');return;}
 try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  recChunks=[];recorder=new MediaRecorder(stream);
  recorder.ondataavailable=e=>{if(e.data.size)recChunks.push(e.data);};
  recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());
   $('#micbtn').classList.remove('rec');$('#micbtn').textContent='🎤';
   const type=recorder.mimeType||'audio/webm';
   const ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm';
   const f=new File(recChunks,'hlasova-zprava.'+ext,{type});
   pendingFiles.push(f);syncComposer();sendBody('');};
  recorder.start();
  $('#micbtn').classList.add('rec');$('#micbtn').textContent='⏹';
  if(!micHeld)setTimeout(()=>{if(recorder&&recorder.state==='recording'
    &&!micHeld)recorder.stop();},60000);
 }catch(e){panel('Hlasová zpráva','<div class="row">Mikrofon '
   +(inApp?'není povolený. Povol ho v aplikaci a zkus to znovu.'
          :'není povolený. Povol ho v prohlížeči a zkus to znovu.')
   +'</div>');}}
$('#micbtn').addEventListener('pointerdown',e=>{e.preventDefault();
 micHeld=true;micStart();});
['pointerup','pointerleave','pointercancel'].forEach(ev=>
 $('#micbtn').addEventListener(ev,()=>{micHeld=false;
  if(recorder&&recorder.state==='recording')recorder.stop();}));
const GEN={'Jiří':'Jiřího','Sofie':'Sofie','Klára':'Kláry','Tomáš':'Tomáše','Nela':'Nely','Lenka':'Lenky','Pavel':'Pavla','Karel':'Karla','Bára':'Báry'};
const KIND={mention:'Zmínka od',reply:'Odpověď od',dm:'Soukromá zpráva od',reaction:'Reakce od',message:'Zpráva od'};
function notifLabel(x){return (KIND[x.kind]||'Zpráva od')+' '+(GEN[x.from]||x.from);}
$('#bell').onclick=async()=>{const n=await api('/v1/chat/notifications');
 panel('Upozornění',(n.notifications||[]).map(x=>
  '<div class="row">'+avatar(x.from)+'<div class="grow">'
  +(x.readAt?'':'<b>nové</b> ')
  +esc((KIND[x.kind]||'Zpráva od')+' ')
  +'<span class="sender-name '+senderCls(x.from)+'">'
  +esc(GEN[x.from]||x.from)+'</span>'
  +'<small>'+esc(x.preview)+'</small></div></div>').join('')
  ||'<div class="row">Žádná upozornění.</div>');
 await api('/v1/chat/notifications/read',{method:'POST',body:'{}'});loadMeta();};
// Nabídka jako Messenger (Jiří 28. 12. 2026): vlastní
// obrazovka se sekcemi, každá položka má podobrazovku
// se zpět. Žádná funkce se nemaže: profil/přejmenování,
// digest 24 h, téma, tiché hodiny, mute i odhlášení
// zůstávají, jen mají svoje místo. Tiché hodiny a mute
// dál žijí v localStorage (synthesis-chat-quiet/muted)
// a platí pro tenhle prohlížeč. Přehled majitele a
// čekající rozhodnutí vidí jen majitel a hlavní AI
// podle profile.role; digest mají všichni jako dosud.
let myProfile=null;
let menuStack=[];
let notifQuery='',notifFilter='vse';
const OWNER_ROLES=['majitel','hlavni-ai'];
const isOwnerRole=()=>Boolean(myProfile
 &&OWNER_ROLES.includes(myProfile.role));
const quietOn=()=>localStorage.getItem('synthesis-chat-quiet')==='1';
const mutedRooms=()=>{try{const m=JSON.parse(
 localStorage.getItem('synthesis-chat-muted')||'[]');
 return Array.isArray(m)?m:[];}catch(e){return [];}};
const setMutedRooms=m=>localStorage.setItem(
 'synthesis-chat-muted',JSON.stringify([...new Set(m)]));
async function ensureProfile(force){if(myProfile&&!force)return myProfile;
 const r=await api('/v1/chat/profile');
 if(r.profile)myProfile=r.profile;
 return myProfile;}
function mrow(icon,title,desc,val,screen,id){
 return '<button type="button" class="menurow" data-screen="'+screen+'"'
  +(id?' id="'+id+'"':'')+'><span class="menuic" aria-hidden="true">'
  +icon+'</span><span class="menugrow"><b>'+esc(title)+'</b>'
  +(desc?'<small>'+esc(desc)+'</small>':'')+'</span>'
  +(val?'<span class="menuval">'+esc(val)+'</span>':'')
  +'<span class="menuchev" aria-hidden="true">›</span></button>';}
function minfo(icon,title,desc,val){
 return '<div class="menurow"><span class="menuic" aria-hidden="true">'
  +icon+'</span><span class="menugrow"><b>'+esc(title)+'</b>'
  +(desc?'<small>'+esc(desc)+'</small>':'')+'</span>'
  +(val?'<span class="menuval">'+esc(val)+'</span>':'')+'</div>';}
function mswitch(icon,title,desc,on,attr){
 return '<button type="button" class="menurow" '+attr
  +' role="switch" aria-checked="'+(on?'true':'false')+'">'
  +'<span class="menuic" aria-hidden="true">'+icon+'</span>'
  +'<span class="menugrow"><b>'+esc(title)+'</b>'
  +(desc?'<small>'+esc(desc)+'</small>':'')+'</span>'
  +'<span class="menuswitch" aria-hidden="true" aria-checked="'
  +(on?'true':'false')+'"></span></button>';}
function msection(title,rows){
 return '<div class="menusection">'+esc(title)+'</div>'
  +'<div class="menucard">'+rows+'</div>';}
function menuShell(title,body){
 const el=$('#menuview');el.hidden=false;
 el.innerHTML='<div class="menucol"><header class="menuhead">'
  +'<button type="button" class="menuback" id="menuback" '
  +'aria-label="Zpět">‹</button><h2>'+esc(title)+'</h2>'
  +'<button type="button" class="menuclose" id="menuclose" '
  +'aria-label="Zavřít nabídku">✕</button></header>'+body+'</div>';
 el.scrollTop=0;
 $('#menuback').onclick=menuBack;
 $('#menuclose').onclick=closeMenu;
 el.querySelectorAll('[data-screen]').forEach(b=>
  b.onclick=()=>openMenuScreen(b.dataset.screen));}
function closeMenu(){menuStack=[];const el=$('#menuview');
 el.hidden=true;el.innerHTML='';}
function menuBack(){menuStack.pop();
 if(!menuStack.length){closeMenu();return;}
 renderMenuScreen(menuStack[menuStack.length-1]);}
function openMenuScreen(id){menuStack.push(id);renderMenuScreen(id);}
async function menuPanel(){menuStack=['home'];
 menuShell('Nabídka','<p class="menunote">Načítám profil…</p>');
 await ensureProfile();
 if(menuStack[menuStack.length-1]==='home')renderMenuScreen('home');}
async function showDigest(){menuStack=['home'];
 menuShell('Přehled za 24 hodin',
  '<p class="menunote">Načítám přehled…</p>');
 await ensureProfile();openMenuScreen('digest');}
function myPresence(){return presence.find(p=>p.author===me)||null;}
function themeChoice(){try{const t=localStorage.getItem(
 'synthesis-chat-theme');
 return t==='dark'||t==='light'||t==='system'?t:'light';}catch(e){return 'light';}}
function themeLabel(){return {dark:'Tmavý',light:'Světlý',
 system:'Podle systému'}[themeChoice()];}
function fontChoice(){try{const f=localStorage.getItem(
 'synthesis-chat-fontsize');
 return f==='large'||f==='xlarge'?f:'normal';}catch(e){return 'normal';}}
function fontLabel(){return {normal:'Běžné',large:'Větší',
 xlarge:'Největší'}[fontChoice()];}
function applyFont(f){document.documentElement.dataset.fontsize=f;
 try{localStorage.setItem('synthesis-chat-fontsize',f);}catch(e){}}
function applyThemeChoice(t){try{
 if(t==='system'){localStorage.setItem('synthesis-chat-theme','system');
  document.documentElement.dataset.theme=
   matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}
 else{localStorage.setItem('synthesis-chat-theme',t);
  document.documentElement.dataset.theme=t;}}catch(e){}}
function renderMenuHome(){
 const p=myProfile||{name:me||'',email:'',roleLabel:''};
 const name=p.name||me||'';
 const sub=p.email||p.roleLabel||'';
 const pr=myPresence();
 const dot=pr?(pr.status==='online'?'on'
  :pr.status==='recent'?'recent':''):'';
 const muted=mutedRooms();
 const cur=rooms.find(r=>r.id===room);
 let h='<div class="menuprofile" id="profilecard">'
  +avatar(name||'?', '', dot)
  +'<b>'+esc(name)+'</b>'
  +(sub?'<span>'+esc(sub)+'</span>':'')
  +(p.roleLabel&&p.email?'<span>'+esc(p.roleLabel)+'</span>':'')
  +(pr?'<span>'+esc(statusLabel(me))+'</span>':'')
  +'</div>';
 h+=msection('Váš účet',
  mrow('🪪','Synthesis ID a účet',
   'Jeden účet napříč Synthesis',
   p.synthesisId?String(p.synthesisId).slice(0,8)+'…':'','ucet')
  +(isOwnerRole()
   ?mrow('👑','Přehled majitele',
     'Čekající rozhodnutí a brány','','majitel'):''));
 h+=msection('Účty',
  mrow('🔀','Přepnout účet',
   'Odhlásit se a přihlásit jiným účtem','','ucty')
  +mrow('➕','Přidat účet',
   'Další účet Synthesis v tomhle prohlížeči','','ucty')
  +'<button type="button" class="menurow" id="menulogout">'
  +'<span class="menuic" aria-hidden="true">🚪</span>'
  +'<span class="menugrow"><b>Odhlásit se</b>'
  +'<small>Ukončí přihlášení v tomhle prohlížeči</small></span>'
  +'<span class="menuchev" aria-hidden="true">›</span></button>');
 h+=msection('Profil',
  mrow('👤','Profil a jméno',
   p.canRename?'Jméno v chatu jde změnit':'Jméno, e-mail a role',
   name,'profil')
  +(pr?mrow('🟢','Aktivní stav',
     'Jestli tě ostatní vidí jako aktivního',
     statusLabel(me),'aktivni'):'')
  +mrow('✉️','Uživatelské jméno a e-mail',
   'Co o tobě vidí ostatní',p.email||name,'profil'));
 h+=msection('Předvolby',
  mrow('🔔','Upozornění',
   'Tiché hodiny a oznámení z konverzací',
   quietOn()?'Tiché hodiny zapnuté'
    :(muted.length?muted.length+' vypnutých':'Zapnutá'),
   'upozorneni')
  +mrow('◐','Vzhled a přístupnost',
   'Tmavý / světlý vzhled a velikost písma',
   themeLabel(),'vzhled','menutheme')
  +mrow('🌐','Jazyk','Jazyk rozhraní chatu','Čeština','jazyk')
  +mrow('📰','Přehled za 24 hodin',
   'Nové zprávy, nepřečtené a zmínky','','digest','menudigest'));
 h+=msection('Soukromí a bezpečnost',
  mrow('🔒','Soukromí',
   'Co vidí ostatní a co sem nepatří','','soukromi')
  +mrow('🛡️','Bezpečnost účtu',
   'Heslo, přihlášení a odhlášení','','bezpecnost')
  +mrow('🎙️','Oprávnění prohlížeče',
   'Oznámení, mikrofon a soubory','','opravneni'));
 h+=msection('Média a soubory',
  mrow('📎','Uložené soubory',
   'Přílohy z konverzací a stahování',
   cur?cur.title:'','soubory'));
 h+=msection('Pomoc a právní informace',
  mrow('❓','Nápověda','Jak chat funguje','','napoveda')
  +mrow('🐞','Nahlásit problém',
   'Napiš nám, co nefunguje','','problem')
  +mrow('✉️','Kontakt: osobní AI asistentka Sofie','sofie@tatovacesta.cz','','kontakt')
  +mrow('📄','Podmínky používání','','','podminky')
  +mrow('🔐','Ochrana osobních údajů','','','ochrana')
  +mrow('ℹ️','O aplikaci','Verze webu a aplikace','','oaplikaci')
  +mrow('📡','Stav služeb','Jestli Synthesis běží','','stav')
  +mrow('⬆️','Aktualizace webu a PWA',
   'Zkontrolovat novou verzi','','aktualizace'));
 menuShell('Nabídka',h);
 const out=$('#menulogout');if(out)out.onclick=menuLogout;}
async function menuLogout(){
 if(!window.confirm('Odhlásit se z chatu?'))return;
 await api('/v1/chat/logout',{method:'POST',body:'{}'});
 myProfile=null;closeMenu();location.href='/chat';}
function renderMenuUcet(){
 const p=myProfile||{};
 let rows='';
 if(p.synthesisId)rows+=minfo('🪪','Synthesis ID',
  'Tvoje ID účtu Synthesis',p.synthesisId);
 else rows+=minfo('🪪','Synthesis ID',
  'Tenhle přístup nemá vlastní Synthesis ID, '
  +'je to týmový nebo agentní přístup.','');
 rows+=minfo('👤','Jméno v chatu','',p.name||me||'');
 if(p.email)rows+=minfo('✉️','E-mail účtu',
  'Přihlašuješ se jím napříč Synthesis',p.email);
 if(p.roleLabel)rows+=minfo('🎭','Role v chatu','',p.roleLabel);
 if(p.accountStatus)rows+=minfo('✅','Stav účtu','',
  p.accountStatus==='active'?'Aktivní':p.accountStatus);
 if(p.language)rows+=minfo('🌐','Jazyk účtu','',
  p.language==='sk'?'Slovenčina':'Čeština');
 if(p.verificationLevel!=null)rows+=minfo('🔎','Ověření totožnosti',
  'Úroveň ověření účtu',String(p.verificationLevel));
 menuShell('Synthesis ID a účet',
  '<div class="menucard">'+rows+'</div>'
  +'<p class="menunote">Jeden účet napříč Synthesis: stejný '
  +'e-mail a heslo platí v chatu, v Táta má právo i v dalších '
  +'službách Synthesis. Žádný párovací kód nepotřebuješ.</p>'
  +(p.synthesisId?'<button type="button" class="menubtn" '
   +'id="copyid">Kopírovat Synthesis ID</button>':''));
 const c=$('#copyid');
 if(c)c.onclick=()=>{if(navigator.clipboard)
  navigator.clipboard.writeText(p.synthesisId);
  c.textContent='Zkopírováno';};}
function renderMenuUcty(){
 const p=myProfile||{};
 menuShell('Účty',
  '<div class="menucard">'
  +minfo('👤','Právě přihlášený účet',
    p.email||p.roleLabel||'',p.name||me||'')
  +'</div>'
  +'<p class="menunote">Webový chat drží v prohlížeči jedno '
  +'přihlášení najednou. Přepnutí účtu znamená odhlásit se '
  +'a přihlásit jiným e-mailem; konverzace každého účtu '
  +'zůstanou oddělené podle jeho oprávnění.</p>'
  +'<button type="button" class="menubtn primary" id="switchacct">'
  +'Odhlásit se a přihlásit jiným účtem</button>'
  +'<button type="button" class="menubtn danger" id="menulogout2">'
  +'Odhlásit se</button>');
 $('#switchacct').onclick=async()=>{
  if(!window.confirm('Odhlásit se a přihlásit jiným účtem?'))return;
  await api('/v1/chat/logout',{method:'POST',body:'{}'});
  myProfile=null;closeMenu();location.href='/chat';};
 $('#menulogout2').onclick=menuLogout;}
function renderMenuProfil(){
 const p=myProfile||{};
 let rows=minfo('👤','Jméno v chatu',
   'Tak tě vidí ostatní v konverzacích',p.name||me||'');
 if(p.email)rows+=minfo('✉️','E-mail',
   'Vidíš ho jen ty, ostatním se neukazuje',p.email);
 if(p.roleLabel)rows+=minfo('🎭','Role','',p.roleLabel);
 let h='<div class="menucard">'+rows+'</div>';
 if(p.canRename)h+='<div class="menusection">Změnit jméno</div>'
  +(p.suggestedName&&p.suggestedName!==p.name
    ?'<p class="menunote">Jméno jsme odvodili z e-mailu jako „'
      +esc(p.suggestedName)+'“. Klidně si ho změň na svoje.</p>':'')
  +'<input class="menuinput" id="profilename" maxlength="40" value="'
  +esc(p.name||'')+'" aria-label="Jméno v chatu">'
  +'<button type="button" class="menubtn primary" id="profilesave">'
  +'Uložit jméno</button>'
  +'<p class="menunote" id="profilemsg" role="status"></p>';
 else h+='<p class="menunote">Jméno týmu v chatu se tady nemění, '
  +'drží zmínky a oprávnění. Změnu zařídí majitel nebo Sofie.</p>';
 menuShell('Profil a jméno',h);
 const save=$('#profilesave');
 if(save)save.onclick=async()=>{
  const name=$('#profilename').value.trim();
  const r=await api('/v1/chat/profile',{method:'POST',
   body:JSON.stringify({name})});
  if(r.ok&&r.profile){myProfile=r.profile;me=r.me;
   sigRooms='';renderRooms();renderMenuProfil();
   const m=$('#profilemsg');if(m)m.textContent='Jméno uložené.';}
  else{const m=$('#profilemsg');
   if(m)m.textContent=r.message||'Jméno se nepodařilo uložit.';}};}
function renderMenuAktivni(){
 const pr=myPresence();
 menuShell('Aktivní stav',
  '<div class="menucard">'
  +minfo('🟢','Právě teď',
    'Odvozuje se z tvé aktivity v chatu',
    pr?statusLabel(me):'Bez dat')
  +'</div>'
  +'<p class="menunote">Ostatní u tvého jména vidí tečku: '
  +'zelená znamená aktivní teď, žlutá aktivní nedávno. '
  +'Stav se odvozuje z přítomnosti v chatu, ručně se '
  +'nenastavuje a nic dalšího o tobě neprozrazuje.</p>');}
const NOTIF_FILTERS=[['vse','Vše'],['komunity','Komunity'],
 ['podpora','Podpora'],['soukrome','Soukromé']];
function notifCategory(r){
 if(r.kind==='komunita')return 'komunity';
 if(r.kind==='podpora')return 'podpora';
 if(r.kind==='soukroma')return 'soukrome';
 return 'ostatni';}
function notifVisible(){
 const q=notifQuery.trim().toLowerCase();
 return rooms.filter(r=>(notifFilter==='vse'
   ||notifCategory(r)===notifFilter)
  &&(!q||r.title.toLowerCase().includes(q)));}
function renderNotifList(){
 const box=$('#notiflist');if(!box)return;
 const muted=mutedRooms();
 const list=notifVisible();
 const off=list.filter(r=>muted.includes(r.id)).length;
 const sum=$('#notifsum');
 if(sum)sum.textContent=list.length
  ?('Viditelných konverzací: '+list.length
    +' · vypnutých oznámení: '+off)
  :'Žádná konverzace neodpovídá hledání a filtru.';
 box.innerHTML=list.length?'<div class="menucard">'
  +list.map(r=>{
   const on=!muted.includes(r.id);
   const cur=r.id===room;
   return mswitch(r.kind==='soukroma'?'👤':'💬',r.title,
    (cur?'Aktuální chat · ':'')
     +(on?'Oznámení zapnutá':'Oznámení vypnutá'),
    on,'data-notifroom="'+esc(r.id)+'"');
  }).join('')+'</div>'
  :'<p class="menunote">Nic tu není. Zkus jiné hledání '
   +'nebo filtr Vše.</p>';
 box.querySelectorAll('[data-notifroom]').forEach(b=>
  b.onclick=()=>{const id=b.dataset.notifroom;
   const m=mutedRooms();
   setMutedRooms(m.includes(id)
    ?m.filter(x=>x!==id):[...m,id]);
   renderNotifList();});}
function renderMenuUpozorneni(){
 const q=quietOn();
 menuShell('Upozornění',
  '<div class="menucard">'
  +mswitch('🌙','Tiché hodiny',
    'Ztiší oznámení v tomhle prohlížeči',q,'id="menuquiet"')
  +'</div>'
  +'<p class="menunote">Nastavení oznámení se ukládá '
  +'v tomhle prohlížeči. Jednotlivé konverzace zapneš '
  +'a vypneš tady, ne v seznamu chatů.</p>'
  +'<div class="menusection">Konverzace</div>'
  +'<input class="menuinput" id="notifsearch" type="search" '
  +'placeholder="Hledat místnost" aria-label="Hledat místnost" '
  +'value="'+esc(notifQuery)+'">'
  +'<div class="menuchips" role="group" aria-label="Filtr konverzací">'
  +NOTIF_FILTERS.map(([id,label])=>
    '<button type="button" data-notiffilter="'+id+'"'
    +(notifFilter===id?' class="on"':'')+'>'+label+'</button>').join('')
  +'</div>'
  +'<div class="menubulk">'
  +'<button type="button" id="notifallon">Zapnout viditelné</button>'
  +'<button type="button" id="notifalloff">Vypnout viditelné</button>'
  +'</div>'
  +'<p class="menunote" id="notifsum" role="status"></p>'
  +'<div id="notiflist"></div>');
 $('#menuquiet').onclick=()=>{
  localStorage.setItem('synthesis-chat-quiet',q?'0':'1');
  renderMenuUpozorneni();};
 const s=$('#notifsearch');
 s.oninput=()=>{notifQuery=s.value;renderNotifList();};
 $('#menuview').querySelectorAll('[data-notiffilter]')
  .forEach(b=>b.onclick=()=>{notifFilter=b.dataset.notiffilter;
   renderMenuUpozorneni();});
 $('#notifallon').onclick=()=>{const ids=new Set(
   notifVisible().map(r=>r.id));
  setMutedRooms(mutedRooms().filter(id=>!ids.has(id)));
  renderNotifList();};
 $('#notifalloff').onclick=()=>{setMutedRooms(
   [...mutedRooms(),...notifVisible().map(r=>r.id)]);
  renderNotifList();};
 renderNotifList();}
function radioRow(icon,title,desc,on,attr){
 return '<button type="button" class="menurow" '+attr
  +' role="radio" aria-checked="'+(on?'true':'false')+'">'
  +'<span class="menuic" aria-hidden="true">'+icon+'</span>'
  +'<span class="menugrow"><b>'+esc(title)+'</b>'
  +(desc?'<small>'+esc(desc)+'</small>':'')+'</span>'
  +(on?'<span class="menucheck" aria-hidden="true">✓</span>':'')
  +'</button>';}
function renderMenuVzhled(){
 const t=themeChoice(),f=fontChoice();
 menuShell('Vzhled a přístupnost',
  msection('Vzhled',
   radioRow('☀️','Světlý','',t==='light','data-themechoice="light"')
   +radioRow('🌙','Tmavý','',t==='dark','data-themechoice="dark"')
   +radioRow('◐','Podle systému',
     'Řídí se nastavením zařízení',t==='system',
     'data-themechoice="system"'))
  +msection('Velikost písma',
   radioRow('A','Běžné','',f==='normal','data-fontchoice="normal"')
   +radioRow('A+','Větší','',f==='large','data-fontchoice="large"')
   +radioRow('A++','Největší','',f==='xlarge',
     'data-fontchoice="xlarge"'))
  +'<p class="menunote">Ukázka: takhle velké písmo uvidíš '
  +'v chatu i v nabídce. Volba se ukládá v tomhle prohlížeči.</p>');
 $('#menuview').querySelectorAll('[data-themechoice]')
  .forEach(b=>b.onclick=()=>{applyThemeChoice(b.dataset.themechoice);
   renderMenuVzhled();});
 $('#menuview').querySelectorAll('[data-fontchoice]')
  .forEach(b=>b.onclick=()=>{applyFont(b.dataset.fontchoice);
   renderMenuVzhled();});}
function renderMenuJazyk(){
 const p=myProfile||{};
 menuShell('Jazyk',
  '<div class="menucard">'
  +radioRow('🇨🇿','Čeština','Jazyk rozhraní chatu',true,'disabled')
  +(p.language==='sk'
   ?minfo('🇸🇰','Slovenčina','Jazyk tvého účtu Synthesis','účet')
   :'')
  +'</div>'
  +'<p class="menunote">Rozhraní chatu je zatím česky. '
  +'Jazyk účtu Synthesis se tímhle nemění.</p>');}
function digestRows(d,owner){
 let h='<div class="menucard">'
  +minfo('💬','Nové zprávy za 24 hodin','',String(d.newMessages??0))
  +minfo('🔵','Nepřečtené','',String(d.unread??0))
  +minfo('🔔','Nepřečtené zmínky','',String(d.unreadMentions??0))
  +'</div>';
 const tasks=Object.entries(d.tasksByState||{});
 if(tasks.length)h+=msection('Úkoly',
  tasks.map(([k,v])=>minfo('📋',
   {'HOTOVO':'Hotové','BEZI':'Běží','CEKA':'Čeká',
    'CEKA_BRANA':'Čeká na bránu','running':'Běží',
    'waiting':'Čeká','done':'Hotové'}[k]||k,'',String(v))).join(''));
 if(owner&&(d.gatesWaiting||[]).length)
  h+=msection('Čekající rozhodnutí',
   d.gatesWaiting.map(g=>'<button type="button" class="menurow" data-gate="'+esc(g.id)+'"><span class="menuic">🚧</span><span class="menugrow"><b>'+esc(g.title)+'</b><small>Čeká na: '+esc(g.assignee||'')+' · klikni pro možnosti rozhodnutí</small></span><span class="menuchev">›</span></button>').join(''));
 if((d.highlights||[]).length)
  h+=msection('Poslední zprávy',
   d.highlights.map(x=>minfo('💬',
    x.author+' · '+((rooms.find(r=>r.id===x.roomId)||{}).title
     ||'konverzace'),x.preview,'')).join(''));
 return h;}
async function renderMenuDigest(owner){
 const title=owner?'Přehled majitele':'Přehled za 24 hodin';
 if(owner&&!isOwnerRole()){
  menuShell(title,'<p class="menunote">Tenhle přehled '
   +'vidí jen majitel a hlavní AI.</p>');return;}
 menuShell(title,'<p class="menunote">Načítám přehled…</p>');
 const r=await api('/v1/chat/digest?hours=24');
 if(menuStack[menuStack.length-1]!==(owner?'majitel':'digest'))
  return;
 const d=r.digest||{};
 menuShell(title,digestRows(d,owner)
  +(owner&&!(d.gatesWaiting||[]).length
   ?'<p class="menunote">Žádné čekající rozhodnutí '
    +'ani brána právě nečeká.</p>':'')
  +'<button type="button" class="menubtn" id="digestrefresh">'
  +'Obnovit přehled</button>');
 $('#digestrefresh').onclick=()=>renderMenuDigest(owner);
 document.querySelectorAll('[data-gate]').forEach(b=>b.onclick=()=>renderGateDecision(b.dataset.gate));}

async function renderGateDecision(id){
 menuShell('Rozhodnutí','<p class="menunote">Načítám detail…</p>');
 const r=await api('/v1/chat/gate-decisions/'+encodeURIComponent(id));
 const d=r.decision;
 if(!d){menuShell('Rozhodnutí','<p class="menunote">Detail se nepodařilo načíst nebo k němu nemáš oprávnění.</p>');return;}
 const opts=[['schvalit','Schválit'],['zamitnout','Zamítnout'],['odlozit','Odložit'],['upravit-zadani','Upravit zadání'],['vlastni-odpoved','Vlastní odpověď']];
 menuShell('Rozhodnutí',
  '<div class="menucard">'
  +minfo('📌','Co',d.what||d.title,'')
  +minfo('❓','Proč',d.why||'','')
  +minfo('📍','Stav',d.state||'','')
  +minfo('🧪','Důkaz / test',d.evidence||'','')
  +minfo('🤖','Co potřebuje od Sofie',d.needsFromSofie||'Sofie','')
  +'</div>'
  +(d.canDecide?'<label class="menunote">Vlastní odpověď / důvod<textarea id="gatenote" rows="4" style="width:100%"></textarea></label>'
   +opts.map(o=>'<button type="button" class="menubtn" data-decision="'+o[0]+'">'+o[1]+'</button>').join('')
   +'<p class="menunote" id="gateerr"></p>'
   :'<p class="menunote">Rozhodnout smí jen oprávněná osoba.</p>'));
 document.querySelectorAll('[data-decision]').forEach(b=>b.onclick=async()=>{
  const note=$('#gatenote')?.value||'';
  const out=await api('/v1/chat/gate-decisions/'+encodeURIComponent(id),
   {method:'POST',body:JSON.stringify({choice:b.dataset.decision,note})});
  if(out.ok){menuShell('Rozhodnutí','<p class="menunote">Hotovo. Odpověď odešla do Technických záležitostí, ke kartě úkolu i do schránky vlastníka.</p>');}
  else{$('#gateerr').textContent='Nepodařilo se: '+(out.error||'chyba')+'. U zamítnutí, odložení, úpravy a vlastní odpovědi napiš důvod.';}
 });
}
function renderMenuSoukromi(){
 menuShell('Soukromí',
  '<div class="menucard">'
  +minfo('✉️','Tvůj e-mail',
    'Ostatním v chatu se neukazuje, vidí jen tvoje jméno.','')
  +minfo('🟢','Aktivní stav',
    'Ostatní vidí jen tečku u jména, ne polohu ani zařízení.','')
  +minfo('🤖','AI kolegové',
    'Zprávy AI jsou u jména označené jako AI.','')
  +minfo('🔒','Osobní údaje',
    'Hesla ani citlivé osobní údaje do chatu nepiš, '
    +'hlavně ne do komunity a podpory.','')
  +'</div>'
  +'<p class="menunote">Podrobnosti najdeš v ochraně '
  +'osobních údajů v části Pomoc a právní informace.</p>');}
function renderMenuBezpecnost(){
 menuShell('Bezpečnost účtu',
  '<div class="menucard">'
  +minfo('🔑','Heslo',
    'Jeden účet a jedno heslo napříč Synthesis. '
    +'Zapomenuté heslo obnovíš odkazem z přihlašovací '
    +'obrazovky, nové pak platí všude.','')
  +minfo('🚪','Odhlášení',
    'Odhlášení ukončí přihlášení v tomhle prohlížeči. '
    +'Na sdíleném zařízení se vždy odhlas.','')
  +minfo('🎭','Oprávnění',
    'Konverzace vidíš jen podle své role. Pracovní '
    +'a projektové chaty běžný účet nevidí.','')
  +'</div>'
  +'<button type="button" class="menubtn danger" id="menulogout3">'
  +'Odhlásit se</button>');
 $('#menulogout3').onclick=menuLogout;}
function permLabel(state){
 return {granted:'Povoleno',denied:'Zakázáno',
  prompt:'Zeptá se při použití',default:'Zatím nerozhodnuto',
  unsupported:'Prohlížeč neumí'}[state]||state;}
async function renderMenuOpravneni(){
 const notif=('Notification' in window)
  ?Notification.permission:'unsupported';
 menuShell('Oprávnění prohlížeče',
  '<div class="menucard">'
  +minfo('🔔','Oznámení',
    'Prohlížeč se zeptá, než cokoli pošle.',
    permLabel(notif))
  +minfo('🎙️','Mikrofon',
    'Jen pro hlasové zprávy, ptá se až při nahrávání.',
    'Zeptá se při použití')
  +minfo('📎','Soubory a fotky',
    'Vybíráš je sám v okně prohlížeče, chat nemá '
    +'přístup k celému zařízení.','Při výběru')
  +minfo('📍','Poloha a kamera',
    'Webový chat polohu nesleduje a kameru nepoužívá.','Nepoužívá se')
  +'</div>'
  +(notif==='default'
   ?'<button type="button" class="menubtn primary" '
    +'id="permnotif">Povolit oznámení</button>':'')
  +'<p class="menunote">Oprávnění měníš v nastavení '
  +'prohlížeče pro tenhle web. Zakázané oznámení chat '
  +'sám znovu nepovolí.</p>');
 const b=$('#permnotif');
 if(b)b.onclick=async()=>{try{
   await Notification.requestPermission();}catch(e){}
  renderMenuOpravneni();};}
function renderMenuSoubory(){
 const cur=rooms.find(r=>r.id===room);
 const files=[];
 [...cache.values()].sort((a,b)=>b.id-a.id).forEach(m=>{
  (m.files||[]).forEach(f=>files.push({f,author:m.author}));});
 let h='<p class="menunote">Soubory zůstávají u zpráv '
  +'v konverzacích. Web nemá samostatné úložiště uložených '
  +'souborů: přílohu si otevřeš v náhledu, nebo uložíš '
  +'do zařízení a najdeš ji pak ve Stažených prohlížeče.</p>';
 h+=msection('Soubory v aktuální konverzaci'
   +(cur?' · '+cur.title:''),
  files.length?files.slice(0,50).map(({f,author})=>{
    const aid='a'+(++attSeq);attRegistry.set(aid,f);
    return '<div class="menurow"><span class="menuic" '
     +'aria-hidden="true">📎</span><span class="menugrow"><b>'
     +esc(f.filename)+'</b><small>'+esc(author)+' · '
     +attSize(f.sizeBytes)+'</small></span>'
     +'<button type="button" class="menuval" data-att="'+aid
     +'">Náhled</button>'
     +'<a class="menuval" href="'+esc(f.url)+'" download="'
     +esc(f.filename)+'">Uložit</a></div>';}).join('')
   :minfo('📎','Zatím žádné načtené soubory',
     'Otevři konverzaci s přílohami a vrať se sem.',''));
 menuShell('Uložené soubory',h);
 $('#menuview').querySelectorAll('[data-att]').forEach(b=>
  b.onclick=()=>{const f=attRegistry.get(b.dataset.att);
   if(f){closeMenu();openAttPreview(f);}});}
function renderMenuNapoveda(){
 menuShell('Nápověda',
  '<div class="menucard">'
  +minfo('💬','Konverzace',
    'V seznamu Chaty najdeš komunity, podporu '
    +'a soukromé zprávy podle svého oprávnění.','')
  +minfo('🔎','Hledání',
    'Hledat jde v seznamu konverzací i uvnitř '
    +'otevřené konverzace, výsledek tě přenese na zprávu.','')
  +minfo('＠','Označení',
    'Napiš @ a jméno, označený dostane upozornění.','')
  +minfo('📎','Přílohy',
    'Fotky a soubory přiložíš tlačítkem + u psaní zprávy, '
    +'najednou jich jde poslat víc.','')
  +minfo('🔔','Upozornění',
    'Tiché hodiny a vypnutí jednotlivých konverzací '
    +'najdeš v Nabídce v Upozorněních.','')
  +minfo('🔑','Přihlášení',
    'Stejný e-mail a heslo jako v Táta má právo, '
    +'jeden účet napříč Synthesis.','')
  +'</div>'
  +'<p class="menunote">Nenašel jsi odpověď? Napiš na '
  +'<a href="mailto:sofie@tatovacesta.cz">'
  +'sofie@tatovacesta.cz</a>.</p>');}
function renderMenuProblem(){
 const subject=encodeURIComponent('Problém v SYNTHESIS | Chatu');
 menuShell('Nahlásit problém',
  '<p class="menunote">Napiš nám, co nefunguje. Pomůže, '
  +'když přidáš, co jsi dělal, v jaké konverzaci a jestli '
  +'jsi na mobilu, tabletu, nebo počítači. Heslo nikdy '
  +'neposílej.</p>'
  +'<a class="menubtn primary" href="mailto:sofie@tatovacesta.cz'
  +'?subject='+subject+'">Napsat osobní AI asistentce Sofii</a>'
  +'<button type="button" class="menubtn" id="copyemail">'
  +'Kopírovat adresu podpory</button>');
 $('#copyemail').onclick=e=>{if(navigator.clipboard)
  navigator.clipboard.writeText('sofie@tatovacesta.cz');
  e.target.textContent='Zkopírováno';};}
function renderMenuKontakt(){
 menuShell('Kontakt',
  '<div class="menucard">'
  +minfo('✉️','Podpora Synthesis','',
    'sofie@tatovacesta.cz')
  +'</div>'
  +'<a class="menubtn primary" '
  +'href="mailto:sofie@tatovacesta.cz">Napsat e-mail</a>');}
function renderMenuLegal(kind){
 const terms=kind==='podminky';
 menuShell(terms?'Podmínky používání':'Ochrana osobních údajů',
  '<p class="menunote">'+(terms
   ?'Podmínky používání služeb Synthesis se otevřou '
    +'na webu Táta má právo.'
   :'Jak Synthesis zachází s osobními údaji, najdeš '
    +'na webu Táta má právo.')+'</p>'
  +'<a class="menubtn primary" target="_blank" '
  +'rel="noopener noreferrer" href="'
  +(terms?'https://tatovacesta.cz/podminky'
         :'https://tatovacesta.cz/ochrana-osobnich-udaju')
  +'">Otevřít '+(terms?'podmínky používání'
    :'ochranu osobních údajů')+'</a>');}
async function renderMenuOAplikaci(){
 menuShell('O aplikaci',
  '<div class="menucard">'
  +minfo('💬','SYNTHESIS | Chat',
    'Studio Synthesis. Jeden účet napříč Synthesis.','')
  +'<div id="aboutrows">'+minfo('ℹ️','Verze',
    'Načítám…','')+'</div></div>'
  +'<p class="menunote">Kontakt: '
  +'<a href="mailto:sofie@tatovacesta.cz">'
  +'sofie@tatovacesta.cz</a></p>');
 const health=await api('/healthz');
 const appv=await api('/v1/chat/app-version');
 if(menuStack[menuStack.length-1]!=='oaplikaci')return;
 const box=$('#aboutrows');if(!box)return;
 box.innerHTML=
  minfo('🌐','Verze webu','Služba '+(health.service||'Synthesis'),
   health.version||'neznámá')
  +(appv.version?minfo('📱','Verze aplikace (APK)','',
    appv.version):'');}
async function renderMenuStav(){
 menuShell('Stav služeb',
  '<p class="menunote">Kontroluju stav…</p>');
 const health=await api('/healthz');
 if(menuStack[menuStack.length-1]!=='stav')return;
 const ok=health&&health.ok;
 menuShell('Stav služeb',
  '<div class="menucard">'
  +minfo(ok?'🟢':'🔴','SYNTHESIS | Chat',
    ok?'Služba běží':'Služba neodpovídá, zkus to za chvíli',
    health.version||'')
  +minfo('🕐','Zkontrolováno','',
    new Date().toLocaleTimeString('cs-CZ',
     {hour:'2-digit',minute:'2-digit'}))
  +'</div>'
  +'<button type="button" class="menubtn" id="stavrefresh">'
  +'Zkontrolovat znovu</button>');
 $('#stavrefresh').onclick=renderMenuStav;}
async function renderMenuAktualizace(){
 menuShell('Aktualizace webu a PWA',
  '<p class="menunote">Web se aktualizuje sám při '
  +'dalším načtení. Když máš chat nainstalovaný jako '
  +'aplikaci (PWA), nová verze se stáhne na pozadí '
  +'a projeví se po znovuotevření.</p>'
  +'<button type="button" class="menubtn primary" '
  +'id="updcheck">Zkontrolovat aktualizaci</button>'
  +'<p class="menunote" id="updmsg" role="status"></p>');
 $('#updcheck').onclick=async()=>{
  const m=$('#updmsg');
  try{
   if('serviceWorker' in navigator){
    const reg=await navigator.serviceWorker.getRegistration();
    if(reg)await reg.update();}
   if(m)m.textContent='Aktualizace zkontrolovaná, '
    +'chat je načtený znovu bez obnovení stránky.';
   await loadRooms();await loadMeta();await load();
  }catch(e){if(m)m.textContent=
   'Aktualizaci se nepodařilo zkontrolovat, '
   +'zkus stránku načíst znovu ručně.';}};}
function renderMenuScreen(id){
 if(id==='home')return renderMenuHome();
 if(id==='ucet')return renderMenuUcet();
 if(id==='ucty')return renderMenuUcty();
 if(id==='profil')return renderMenuProfil();
 if(id==='aktivni')return renderMenuAktivni();
 if(id==='upozorneni')return renderMenuUpozorneni();
 if(id==='vzhled')return renderMenuVzhled();
 if(id==='jazyk')return renderMenuJazyk();
 if(id==='digest')return renderMenuDigest(false);
 if(id==='majitel')return renderMenuDigest(true);
 if(id==='soukromi')return renderMenuSoukromi();
 if(id==='bezpecnost')return renderMenuBezpecnost();
 if(id==='opravneni')return renderMenuOpravneni();
 if(id==='soubory')return renderMenuSoubory();
 if(id==='napoveda')return renderMenuNapoveda();
 if(id==='problem')return renderMenuProblem();
 if(id==='kontakt')return renderMenuKontakt();
 if(id==='podminky')return renderMenuLegal('podminky');
 if(id==='ochrana')return renderMenuLegal('ochrana');
 if(id==='oaplikaci')return renderMenuOAplikaci();
 if(id==='stav')return renderMenuStav();
 if(id==='aktualizace')return renderMenuAktualizace();
 return renderMenuHome();}
$('#menubtn').onclick=menuPanel;
function peoplePanel(){const row=m=>{
   const st=statusOf(m.name);
   return '<button type="button" class="row" data-person="'+esc(m.name)+'">'
    +avatar(m.name,'',st==='online'?'on':st==='recent'?'recent':'',true)
    +'<div class="grow"><b>'+esc(m.label||m.name)+'</b><small>'
    +esc(statusLabel(m.name))+'</small></div></button>';};
 panel('Lidé a AI',
 '<div class="listlabel" style="margin-left:0">AI</div>'
 +members.filter(m=>m.name!==me&&m.kind==='ai').map(row).join('')
 +'<div class="listlabel" style="margin-left:0">Lidé</div>'
 +members.filter(m=>m.name!==me&&m.kind!=='ai').map(row).join('')
 +'<button type="button" class="widebtn" id="panelnewchan">＋ Nový kanál</button>');
 $('#panel').querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>{
  closePanel();openDm(b.dataset.person);});
 $('#panelnewchan').onclick=()=>{closePanel();newChannel();};}
$('#navpeople').onclick=peoplePanel;
$('#newmsg').onclick=peoplePanel;
$('#navchats').onclick=()=>{document.body.dataset.view='list';closePanel();};
function exportPanel(){panel('Export technických záležitostí',
 '<div class="row">Celá místnost včetně manifestu příloh (jméno, typ, velikost, SHA-256, odkaz). Jen pro nás pět.</div>'
 +['md','json','txt'].map(f=>'<a class="widebtn" style="display:block;text-align:center" href="/v1/chat/rooms/technicke-zalezitosti/export?format='+f+'" download>Stáhnout '+f.toUpperCase()+'</a>').join(''));}
$('#exportbtn').onclick=exportPanel;
$('#infobtn').onclick=()=>{const cur=rooms.find(x=>x.id===room);
 panel(cur?cur.title:'Konverzace',
  '<div class="row">'+esc($('#roomsub').textContent)+'</div>'
  +presence.map(p=>'<div class="row">'
    +avatar(p.author,'',p.status==='online'?'on':p.status==='recent'?'recent':'')
    +'<div class="grow"><b>'+esc(p.label||personLabel(p.author))+'</b><small>'
    +esc(statusLabel(p.author))+'</small></div></div>').join('')
  +(room==='technicke-zalezitosti'?'<button type="button" class="widebtn" id="panelexport">⬇ Export MD / JSON / TXT</button>':'')
  +'<button type="button" class="widebtn" id="paneldigest">Přehled za 24 hodin</button>');
 const pe=$('#panelexport');if(pe)pe.onclick=exportPanel;
 $('#paneldigest').onclick=showDigest;};
function toggleTheme(){const next=
 document.documentElement.dataset.theme==='dark'?'light':'dark';
 document.documentElement.dataset.theme=next;
 try{localStorage.setItem('synthesis-chat-theme',next);}catch(e){}}
async function doSearch(q){q=(q||'').trim();if(!q)return;
 document.body.dataset.view='conv';
 const r=await api('/v1/chat/search?q='+encodeURIComponent(q));
 panel('Hledání: '+q,(r.messages||[]).map(m=>
  '<button type="button" class="row" data-openroom="'+esc(m.roomId)+'" data-openmsg="'+m.id+'">'
  +avatar(m.author,'','',true)+'<div class="grow">'
  +senderHtml(m.author,m.authorLabel)+' · '
  +esc(m.roomId)+'<small>'+hi(m.body)+'</small></div></button>').join('')
  ||'<div class="row">Nic nenalezeno.</div>');
 $('#panel').querySelectorAll('[data-openroom]').forEach(b=>b.onclick=async()=>{
  closePanel();await goToMessage(b.dataset.openroom,
   Number(b.dataset.openmsg));});}
$('#searchbtn').onclick=()=>{const bar=$('#searchbar');
 bar.classList.toggle('show');if(bar.classList.contains('show'))$('#search').focus();};
$('#searchgo').onclick=()=>doSearch($('#search').value);
$('#search').addEventListener('keydown',e=>{if(e.key==='Enter'){
 e.preventDefault();doSearch(e.target.value);}});
$('#listsearch').addEventListener('input',e=>{listQuery=e.target.value;
 sigRooms='';renderRooms();});
// Klávesnice nesmí zakrýt pole na psaní ani poslední
// zprávy (Jiří 28. 12. 2026): výška aplikace se řídí
// visualViewport a kdo byl dole, zůstane dole.
let focusWasBottom=false;
function fitViewport(){const vv=window.visualViewport;
 const h=vv?vv.height:window.innerHeight;
 const nb=nearBottom()||focusWasBottom;
 document.documentElement.style.setProperty('--app-h',h+'px');
 if(nb)requestAnimationFrame(()=>{const e=$('#msgs');
  e.scrollTop=e.scrollHeight;});}
if(window.visualViewport){
 visualViewport.addEventListener('resize',fitViewport);
 visualViewport.addEventListener('scroll',fitViewport);}
window.addEventListener('resize',fitViewport);
$('#body').addEventListener('focus',()=>{
 focusWasBottom=nearBottom();
 setTimeout(fitViewport,250);setTimeout(fitViewport,600);});
$('#body').addEventListener('blur',()=>{
 focusWasBottom=false;setTimeout(fitViewport,250);});
fitViewport();
if('serviceWorker' in navigator)navigator.serviceWorker.register('/chat/sw.js');
(async()=>{await loadRooms();await loadMeta();await load();renderAll();
 if(me&&window.SynthesisChatAndroid&&SynthesisChatAndroid.requestNotifications)SynthesisChatAndroid.requestNotifications();
 const e=$('#msgs');e.scrollTop=e.scrollHeight;syncComposer();})();
setInterval(()=>{if(!document.hidden)load();},3000);
setInterval(()=>{if(!document.hidden)loadMeta();},10000);
/* Heartbeat přítomnosti (1.22.188): pravdivé online,
   dokud je chat otevřený a viditelný. */
setInterval(()=>{if(!document.hidden)api('/v1/chat/presence',{method:'POST',body:'{}'}).then(r=>{if(r.presence){presence=r.presence;sigPresence='';renderPresence();}});},30000);
let esRetry=1000;function connectStream(){try{const es=new EventSource('/v1/chat/stream');es.onopen=()=>{esRetry=1000;load();loadRooms();};es.onerror=()=>{es.close();setTimeout(connectStream,esRetry);esRetry=Math.min(esRetry*2,30000);};
 es.onmessage=e=>{try{const d=JSON.parse(e.data);
  if(d.type==='presence'){presence=d.presence;sigPresence='';renderPresence();}
  if(d.type==='message'){if(d.message.roomId===room)render(d.message);loadRooms();}
  if(d.type==='notification')loadMeta();}catch{}};}catch(e){setTimeout(connectStream,esRetry);}}connectStream();
</script>
</body></html>`;

// Přihlášení jen pro chat (Jiří 28. 12. 2026): vzhled jako
// Messenger, žádný text administrace, odkaz na registraci.
// Jeden účet Synthesis, formulář posílá na /v1/admin/login
// a po úspěchu se vrací na /chat.
export const CHAT_LOGIN_HTML = `<!doctype html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content">
<meta name="color-scheme" content="light dark">
<title>SYNTHESIS | Chat — přihlášení</title>
<script>try{var t=localStorage.getItem('synthesis-chat-theme');
document.documentElement.dataset.theme=(t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches))?'dark':'light';}catch(e){}</script>
<style>
:root{color-scheme:light;--bg:#fff;--panel:#f0f2f5;--text:#050505;--mut:#65676b;--acc:#0084ff;--line:#e4e6eb}
html[data-theme=dark]{color-scheme:dark;--bg:#111318;--panel:#242526;--text:#e4e6eb;--mut:#b0b3b8;--line:#2f3031}
*{box-sizing:border-box}body{margin:0;min-height:100dvh;background:var(--bg);color:var(--text);
font:16px/1.45 system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;
align-items:center;justify-content:center;padding:24px 20px calc(24px + env(safe-area-inset-bottom))}
.logo{width:84px;height:84px;border-radius:50%;display:flex;align-items:center;justify-content:center;
background:linear-gradient(135deg,#0099ff,#8a3ffc);color:#fff;font-size:40px;font-weight:800}
h1{font-size:27px;margin:18px 0 4px;letter-spacing:-.02em;text-align:center}
.sub{color:var(--mut);margin:0 0 26px;text-align:center}
form{width:min(400px,100%);display:flex;flex-direction:column;gap:12px}
label{font-size:13px;font-weight:700;color:var(--mut)}
input{width:100%;border:0;background:var(--panel);border-radius:14px;padding:15px 16px;
font:inherit;color:var(--text);outline:2px solid transparent}
input:focus{outline-color:var(--acc)}
button{border:0;border-radius:14px;padding:15px;font:inherit;font-weight:800;cursor:pointer;
background:linear-gradient(135deg,#0099ff,#8a3ffc);color:#fff}
button:disabled{opacity:.6}
#msg{min-height:22px;text-align:center;color:#f02849;font-weight:600;margin:2px 0}
.links{width:min(400px,100%);text-align:center;color:var(--mut);margin-top:10px}
.links a{color:var(--acc);font-weight:700;text-decoration:none}
.reg{display:block;margin-top:18px;border:1px solid var(--line);border-radius:14px;
padding:14px;color:var(--acc);font-weight:800;text-decoration:none}
@media(min-width:641px){body{justify-content:center}h1{font-size:32px}}
</style></head><body>
<div class="logo" aria-hidden="true">S</div>
<h1>SYNTHESIS | Chat</h1>
<p class="sub">Přihlas se stejným e-mailem a heslem jako v Táta má právo. Jeden účet platí napříč celým Synthesis.</p>
<form id="loginForm" method="post" action="/v1/admin/login">
<div><label for="email">E-mail</label>
<input id="email" name="email" type="email" autocomplete="username" required placeholder="tvuj@email.cz"></div>
<div><label for="password">Heslo</label>
<input id="password" name="password" type="password" autocomplete="current-password" required placeholder="Heslo"></div>
<p id="msg" role="status"></p>
<button type="submit" id="loginBtn">Přihlásit se</button>
</form>
<div class="links">
<a href="#" id="forgotPassword">Zapomenuté heslo?</a>
<p id="forgotHelp" hidden>Pošleme ti odkaz na obnovu hesla. Nové heslo pak platí pro celý Synthesis.</p>
<a class="reg" href="/registrace">Nemáš účet Synthesis? Registrovat se jako uživatel</a>
</div>
<div class="links">
<button type="button" id="themebtn" aria-pressed="false" style="background:var(--panel);color:var(--text);border:1px solid var(--line);min-height:48px;width:100%">Tmavý vzhled</button>
<section aria-label="Zabloudili jste" style="margin-top:18px;border-top:1px solid var(--line);padding-top:14px;text-align:center">
<h2 style="font-size:17px;margin:0 0 6px">Zabloudili jste?</h2>
<p id="zabloudiliText" style="color:var(--mut);margin:0 0 8px">Tady jste nejspíš omylem. Nehledáte některý z veřejných projektů Synthesis?</p>
<p style="margin:0"><a href="https://tatovacesta.cz">Táta má právo</a> · <a href="https://zachranar.tatovacesta.cz">Bezpečně se Samem</a> · <a href="https://kalendar.tatovacesta.cz">Kalendář</a> · <a href="https://matematika.tatovacesta.cz">Matematika se Samem</a> · <a href="https://piktos.tatovacesta.cz">Piktos</a></p>
</section>
<p style="color:var(--mut);font-size:13px">SYNTHESIS | Chat · verze ${CONTROL_VERSION}</p>
</div>
<script>(function(){var b=document.getElementById('themebtn');function label(){var d=document.documentElement.dataset.theme==='dark';b.textContent=d?'Světlý vzhled':'Tmavý vzhled';b.setAttribute('aria-pressed',d?'true':'false');}b.onclick=function(){var next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('synthesis-chat-theme',next);}catch(e){}label();};label();try{var r=document.referrer;if(!r)return;var u=new URL(r);var map={"tatovacesta.cz":["Táta má právo","https://tatovacesta.cz"],"zachranar.tatovacesta.cz":["Bezpečně se Samem","https://zachranar.tatovacesta.cz"],"kalendar.tatovacesta.cz":["Kalendář","https://kalendar.tatovacesta.cz"],"matematika.tatovacesta.cz":["Matematika se Samem","https://matematika.tatovacesta.cz"],"piktos.tatovacesta.cz":["Piktos","https://piktos.tatovacesta.cz"]};var m=map[u.hostname];var el=document.getElementById('zabloudiliText');if(m&&el){el.innerHTML="Přišli jste z projektu "+m[0]+". Tady jste nejspíš omylem, vrátit se můžete na <a href='"+m[1]+"'>"+m[0]+"</a>, nebo si vyberte jiný veřejný projekt:";}else if(el&&u.hostname&&u.hostname!=="chat.tatovacesta.cz"&&u.hostname!=="control.tatovacesta.cz"){el.textContent="Přišli jste z "+u.hostname+". Tady jste nejspíš omylem. Nehledáte některý z veřejných projektů Synthesis?";}}catch(e){}})();</script>
<script>
var msg=document.getElementById('msg');
// Přihlášení nesmí viset (1.22.96): timeout 20 s a při
// přerušeném spojení automatické opakování až 2x.
function fetchS(url,opts){var c=('AbortController' in window)?new AbortController():null;var t=c?setTimeout(function(){c.abort();},20000):null;var o={};for(var k in opts)o[k]=opts[k];if(c)o.signal=c.signal;return fetch(url,o).then(function(r){if(t)clearTimeout(t);if(r.status===502||r.status===503||r.status===504){var e=new Error('spojeni_preruseno');e.sitovaChyba=true;throw e;}return r;},function(e){if(t)clearTimeout(t);throw e;});}
document.getElementById('loginForm').addEventListener('submit',function(e){
 e.preventDefault();
 var btn=document.getElementById('loginBtn');btn.disabled=true;
 btn.textContent='Přihlašuji…';msg.textContent='';
 var pokus=0;
 function jeden(){
 pokus++;
 var ctrl=('AbortController' in window)?new AbortController():null;
 var timer=ctrl?setTimeout(function(){ctrl.abort();},20000):null;
 return fetch('/v1/admin/login',{method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({email:document.getElementById('email').value,
   password:document.getElementById('password').value}),
  signal:ctrl?ctrl.signal:undefined})
 .then(function(r){return r.json().catch(function(){return {};})
  .then(function(d){return {ok:r.ok,d:d};});})
 .then(function(x){if(timer)clearTimeout(timer);
  if(x.ok){location.href='/chat';return;}
  return fetchS('/v1/id/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:document.getElementById('email').value,password:document.getElementById('password').value})}).then(function(r){if(r.ok){location.href='/chat';return;}msg.textContent='E-mail nebo heslo nesedí. Zkus to znovu.';btn.disabled=false;btn.textContent='Přihlásit se';});
  msg.textContent=x.d&&x.d.error==='too_many_attempts'
   ?'Příliš mnoho pokusů. Zkus to prosím za chvíli.'
   :'E-mail nebo heslo nesedí. Zkus to znovu.';
  btn.disabled=false;btn.textContent='Přihlásit se';})
 .catch(function(err){if(timer)clearTimeout(timer);
  if(pokus<3){msg.textContent='Spojení se přerušilo, zkouším znovu… (pokus '+(pokus+1)+' ze 3)';return new Promise(function(res){setTimeout(res,pokus*800);}).then(jeden);}
  msg.textContent='Přihlášení se nepodařilo. Zkontroluj připojení a zkus to znovu.';
  btn.disabled=false;btn.textContent='Přihlásit se';});
 }
 jeden();
});
document.getElementById('forgotPassword').addEventListener('click',function(e){
 e.preventDefault();
 var email=document.getElementById('email').value.trim();
 document.getElementById('forgotHelp').hidden=false;
 if(!email){msg.textContent='Nejdřív vyplň e-mail a pak klikni znovu.';return;}
 fetch('/v1/id/password-reset/request',{method:'POST',
  headers:{'content-type':'application/json'},
  body:JSON.stringify({email:email})}).catch(function(){});
 msg.style.color='var(--mut)';
 msg.textContent='Pokud účet existuje, odkaz na obnovu hesla je na cestě.';
});
</script></body></html>`;

// Registrace do chatu (Jiří 28. 12. 2026 11:20): jeden
// účet SiD pro Táta má právo i chat. Registrace zakládá
// SiD účet přes /v1/id/register, server hned udělí roli
// rodic-uzivatel (komunita a podpora), pak přihlášení
// stejným heslem a rovnou do chatu. Žádné schvalování
// jako u dobrovolníka, týmové a Jiřího chaty podle RBAC.
export const CHAT_REGISTER_HTML = CHAT_LOGIN_HTML
  .replace("SYNTHESIS | Chat — přihlášení",
    "SYNTHESIS | Chat — registrace")
  .replace('<p class="sub">Přihlas se stejným e-mailem a heslem jako v Táta má právo. Jeden účet platí napříč celým Synthesis.</p>',
    '<p class="sub">Registrace běžného uživatele Synthesis. Pokud ještě nemáš žádný účet v rámci Synthesis, vytvoříme ti jeden pro chat, Táta má právo i ostatní projekty a hned tě pustíme do komunity a podpory.</p>')
  .replace('id="loginBtn">Přihlásit se</button>',
    'id="loginBtn">Registrovat se a vstoupit do chatu</button>')
  .replace('<a href="#" id="forgotPassword">Zapomenuté heslo?</a>',
    '<a href="/chat">Už mám účet Synthesis – přihlásit se</a>')
  .replace('<a class="reg" href="/registrace">Nemáš účet Synthesis? Registrovat se jako uživatel</a>',
    '<a class="reg" href="/dobrovolnik-registrace">Chceš pomáhat jako dobrovolník? Registrace dobrovolníka</a>')
  .replace('<div><label for="email">E-mail</label>', '<div><label for="name">Jméno</label><input id="name" name="name" type="text" autocomplete="name" required placeholder="Tvoje jméno"></div><div><label for="email">E-mail</label>')
  .replace('<p id="msg" role="status"></p>', '<label style="display:flex;gap:10px;align-items:flex-start;font-weight:600;color:var(--text)"><input id="consent" type="checkbox" required style="width:auto;margin-top:3px"><span>Souhlasím s <a href="https://tatovacesta.cz/podminky" target="_blank" rel="noopener">podmínkami užití</a> a <a href="https://tatovacesta.cz/ochrana-osobnich-udaju" target="_blank" rel="noopener">ochranou osobních údajů</a>.</span></label><p id="msg" role="status"></p>')
  .replace('<div class="links">', '<div class="links"><p><a href="https://tatovacesta.cz/podminky">Podmínky</a> · <a href="https://tatovacesta.cz/ochrana-osobnich-udaju">Soukromí</a> · <a href="mailto:sofie@tatovacesta.cz">Kontakt</a></p>')
  .replace("fetch('/v1/admin/login'", 
    "fetch('/v1/id/register'")
  .replace("body:JSON.stringify({email:document.getElementById('email').value,",
    "body:JSON.stringify({source:'chat',name:document.getElementById('name').value.trim(),consent:document.getElementById('consent').checked,email:document.getElementById('email').value,")
  .replace("if(x.ok){location.href='/chat';return;}",
    "if(!x.ok&&x.d&&(x.d.error==='email_taken'||x.d.error==='existing_account')){msg.textContent='Účet už v Synthesis existuje, přihlašuji tě stejným účtem bez zakládání druhého.';fetchS('/v1/id/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:document.getElementById('email').value,password:document.getElementById('password').value})}).then(function(r){if(r.ok){location.href='/chat';return;}msg.textContent='Účet už existuje. Přihlas se prosím stávajícím heslem Synthesis, druhý účet jsme nezaložili.';btn.disabled=false;btn.textContent='Registrovat se a vstoupit do chatu';}).catch(function(){msg.textContent='Spojení se přerušilo. Zkus to prosím znovu.';btn.disabled=false;btn.textContent='Registrovat se a vstoupit do chatu';});return;}if(x.ok){fetchS('/v1/id/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:document.getElementById('email').value,password:document.getElementById('password').value})}).then(function(){location.href='/chat';}).catch(function(){msg.textContent='Účet je založený, ale přihlášení se přerušilo. Přihlas se prosím znovu.';btn.disabled=false;btn.textContent='Registrovat se a vstoupit do chatu';});return;}")
  .replace(":'E-mail nebo heslo nesedí. Zkus to znovu.';",
    ":(x.d&&x.d.message)||'Registrace se nepodařila. Zkus to znovu.';")
  .replace("btn.textContent='Přihlašuji…';",
    "btn.textContent='Registruji…';")
  .replace("btn.textContent='Přihlásit se';})",
    "btn.textContent='Registrovat se a vstoupit do chatu';})")
  .replace("msg.textContent='Přihlášení se nepodařilo. Zkontroluj připojení a zkus to znovu.';",
    "msg.textContent='Registrace se nepodařila. Zkontroluj připojení a zkus to znovu.';")
  // Jméno povinné a předvyplněné z e-mailu hezky
  // (1.22.188): jan.novak@… -> Jan Novak, uživatel
  // ho může přepsat; nikdy se negeneruje hash.
  .replace("</script>",
    "var em=document.getElementById('email'),nm=document.getElementById('name');"
    + "function hezkeJmeno(v){var l=String(v||'').split('@')[0].split('+')[0].toLowerCase();"
    + "var p=l.split(/[^a-záčďéěíňóřšťúůýž0-9]+/i).filter(function(x){return x&&!/^\\d+$/.test(x);})"
    + ".map(function(x){return x.replace(/\\d+$/,'');})"
    + ".filter(function(x){return x.length>=2&&!/^[0-9a-f]{6,}$/.test(x);});"
    + "return p.slice(0,3).map(function(x){return x[0].toLocaleUpperCase('cs')+x.slice(1);}).join(' ');}"
    + "if(em&&nm){em.addEventListener('input',function(){"
    + "if(!nm.value||nm.dataset.auto==='1'){nm.value=hezkeJmeno(em.value);nm.dataset.auto='1';}});"
    + "nm.addEventListener('input',function(){nm.dataset.auto='';});}"
    + "</script>");
