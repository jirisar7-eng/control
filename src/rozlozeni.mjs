// Tři rozložení celého Controlu (Jiří 30. 12. 2026 22:49):
// mobil / tablet / desktop, jeden obsah, backend, funkce
// i endpointy, žádné duplicity ani ořezávání funkcí.
// Přepnutí podle šířky i ručně (uložené v prohlížeči).
export const ROZLOZENI_CSS = `
.rozlozeni-prepinac{display:flex;flex-wrap:wrap;gap:2px;align-items:center;
 background:var(--surface,#fff);border:1px solid var(--border,#d0d5dd);
 border-radius:12px;padding:6px;margin:16px auto;max-width:920px}
.rozlozeni-prepinac .rozlozeni-popis{font:600 13px system-ui,sans-serif;
 color:var(--muted,#667085);padding:0 8px}
.rozlozeni-prepinac button{width:auto!important;min-height:44px;min-width:44px;margin:0!important;border:0;
 border-radius:99px;background:transparent;color:var(--muted,#667085);
 font:600 12px system-ui,sans-serif;padding:4px 10px;cursor:pointer}
.rozlozeni-prepinac button[aria-pressed="true"]{background:#1f6feb;color:#fff}
.rozlozeni-dolni{display:none}
html[data-rozlozeni="mobil"] body{padding-bottom:76px}
html[data-rozlozeni="mobil"] .shell{display:block}
html[data-rozlozeni="mobil"] .sidebar{display:none}
html[data-rozlozeni="mobil"] .main{padding:0 12px 24px}
html[data-rozlozeni="mobil"] .grid,html[data-rozlozeni="mobil"] .cards,
html[data-rozlozeni="mobil"] .sidgrid,html[data-rozlozeni="mobil"] .sidfunctions{
 grid-template-columns:minmax(0,1fr)!important}
html[data-rozlozeni="mobil"] table{display:block;overflow-x:auto}
html[data-rozlozeni="mobil"] .rozlozeni-dolni{display:grid;
 grid-template-columns:repeat(5,1fr);position:fixed;left:0;right:0;bottom:0;
 z-index:9998;background:var(--surface,#fff);border-top:1px solid var(--border,#d0d5dd);
 padding:4px 4px calc(4px + env(safe-area-inset-bottom))}
html[data-rozlozeni="mobil"] .rozlozeni-dolni a{display:grid;justify-items:center;
 align-content:center;min-height:56px;color:var(--text,#101828);text-decoration:none;
 font:600 12px system-ui,sans-serif;border-radius:10px}
html[data-rozlozeni="tablet"] .shell{grid-template-columns:180px minmax(0,1fr)}
html[data-rozlozeni="tablet"] .main{padding:0 16px 32px}
html[data-rozlozeni="tablet"] .grid,html[data-rozlozeni="tablet"] .cards{
 grid-template-columns:repeat(2,minmax(0,1fr))!important}
html[data-rozlozeni="desktop"] .shell{display:grid;
 grid-template-columns:220px minmax(0,1fr)}
html[data-rozlozeni="desktop"] .sidebar{display:flex}
@media(max-width:760px){.rozlozeni-prepinac button{padding:4px 7px}}
`;
export const ROZLOZENI_JS = `
(function(){try{
 if(document.getElementById("loginForm")||document.querySelector(".loginWrap"))return;
 if(!document.querySelector(".shell,.main"))return;
 var k="synthesis-rozlozeni",v=localStorage.getItem(k)||"auto";
 function auto(){return innerWidth<=760?"mobil":innerWidth<=1100?"tablet":"desktop"}
 function pouzij(){var r=v==="auto"?auto():v;
  document.documentElement.dataset.rozlozeni=r;
  document.querySelectorAll(".rozlozeni-prepinac button").forEach(function(b){
   b.setAttribute("aria-pressed",b.dataset.r===v?"true":"false")})}
 var d=document.createElement("nav");d.className="rozlozeni-prepinac";
 d.setAttribute("aria-label","Rozložení: mobil, tablet, desktop");
 var popis=document.createElement("span");popis.className="rozlozeni-popis";
 popis.textContent="Rozložení (Více / nastavení):";d.appendChild(popis);
 [["auto","Auto"],["mobil","Mobil"],["tablet","Tablet"],["desktop","Desktop"]]
 .forEach(function(x){var b=document.createElement("button");b.type="button";
  b.dataset.r=x[0];b.textContent=x[1];
  b.onclick=function(){v=x[0];localStorage.setItem(k,v);pouzij()};
  d.appendChild(b)});
 var n=document.createElement("nav");n.className="rozlozeni-dolni";
 n.setAttribute("aria-label","Hlavní vstupy");
 [["Přehled","/admin"],["Projekty","/projekty"],["Chat","/chat"],
  ["Schránka","/admin#schranka"],["Více","/admin#vice"]]
 .forEach(function(x){var a=document.createElement("a");
  a.href=x[1];a.textContent=x[0];n.appendChild(a)});
 document.body.appendChild(n);
 var cil=document.querySelector(".main")||document.querySelector(".shell")||document.body;
 cil.appendChild(d);
 addEventListener("resize",pouzij);pouzij();
}catch(e){}})();
`;
export function vlozRozlozeni(html) {
  if (html.includes("rozlozeni-prepinac") || !html.includes("</body>")) {
    return html;
  }
  return html.replace("</head>",
    `<style>${ROZLOZENI_CSS}</style></head>`)
    .replace("</body>", `<script>${ROZLOZENI_JS}</script></body>`);
}
