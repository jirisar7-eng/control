// Systémové e-maily Synthesis (Jiří 31. 12. 2026):
// odesílatel „SYNTHESIS | projekt – systém“, světlá grafická
// šablona podle brandu, patička s odkazy. Platí napříč projekty;
// textová část zůstává pro klienty bez HTML.
const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;" }[c]));

export const SYSTEM_MAIL_LINKS = [
  ["Táta má právo", "https://tatovacesta.cz"],
  ["Bezpečně se Samem", "https://zachranar.tatovacesta.cz"],
  ["SYNTHESIS | Chat", "https://chat.tatovacesta.cz"],
  ["Control", "https://control.tatovacesta.cz"],
];

export function systemMailFromName(project = "Control") {
  return `SYNTHESIS | ${project} – systém`;
}

// body: prostý text, odstavce oddělené prázdným řádkem.
// Odkazy v textu se v HTML části stanou klikacími.
export function systemMailHtml({ project = "Control", subject = "",
  body = "" } = {}) {
  const paras = String(body).trim().split(/\n{2,}/).map((p) => {
    const linked = esc(p).replace(
      /(https?:\/\/[^\s<]+)/g,
      '<a href="$1" style="color:#2563eb">$1</a>');
    return `<p style="margin:0 0 16px;font-size:16px;` +
      `line-height:1.55;color:#1e293b">${linked.replace(/\n/g, "<br>")}</p>`;
  }).join("\n");
  const links = SYSTEM_MAIL_LINKS.map(([label, url]) =>
    `<a href="${url}" style="color:#2563eb;text-decoration:none">` +
    `${esc(label)}</a>`).join(" &middot; ");
  return `<!doctype html>
<html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(subject)}</title></head>
<body style="margin:0;padding:24px 12px;background:#f1f5f9;` +
`font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;background:#ffffff;` +
`border:1px solid #e2e8f0;border-radius:16px;overflow:hidden">
<div style="background:linear-gradient(135deg,#0f766e,#2563eb);` +
`padding:20px 24px;color:#ffffff">
<div style="font-size:20px;font-weight:700;letter-spacing:.02em">` +
`SYNTHESIS | ${esc(project)}</div>
<div style="font-size:13px;opacity:.85;margin-top:2px">` +
`systémová zpráva</div></div>
<div style="padding:24px">
${paras}
</div>
<div style="padding:16px 24px;border-top:1px solid #e2e8f0;` +
`background:#f8fafc;font-size:13px;line-height:1.6;color:#64748b">
${links}<br>
Tuto zprávu poslal systém Synthesis automaticky, ` +
`na tento e-mail prosím neodpovídejte.
</div></div></body></html>`;
}
