// Velké přílohy schránky mimo DB (1.22.42): tým bez
// omezení typu i velikosti, nahrávání po částech s
// pokračováním, stažení streamem s Range, SHA-256 ověření.
// Jediná hranice je volné místo na disku (ENOSPC = 507).
import { createHash } from "node:crypto";
import { createReadStream, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";

export function attachmentDir(dbPath) {
  const dir = process.env.SYNTHESIS_ATTACHMENT_DIR ||
    (dbPath && dbPath !== ":memory:"
      ? join(dirname(dbPath), "prilohy-schranky")
      : join(tmpdir(), "synthesis-prilohy-test"));
  mkdirSync(dir, { recursive: true });
  return dir;
}
export function sha256File(path) {
  return new Promise((resolve, reject) => {
    const h = createHash("sha256");
    createReadStream(path)
      .on("data", (c) => h.update(c))
      .on("end", () => resolve(h.digest("hex")))
      .on("error", reject);
  });
}
// Stream stažení; att.storage_path = soubor, jinak BLOB.
export function streamAttachment(req, res, att) {
  const headers = {
    "content-type": att.content_type,
    "content-disposition":
      `attachment; filename="${String(att.filename).replace(/"/g, "")}"`,
    "x-content-sha256": att.sha256,
    "cache-control": "no-store",
    "accept-ranges": "bytes",
  };
  if (!att.storage_path) {
    const buf = att.content ?? Buffer.alloc(0);
    res.writeHead(200, { ...headers,
      "content-length": buf.length });
    return res.end(buf);
  }
  const size = statSync(att.storage_path).size;
  const m = /^bytes=(\d*)-(\d*)$/
    .exec(String(req.headers.range ?? ""));
  if (m && (m[1] || m[2])) {
    let start = m[1] ? Number(m[1]) : 0;
    let end = m[2] ? Number(m[2]) : size - 1;
    if (!m[1]) { start = Math.max(0, size - Number(m[2])); end = size - 1; }
    if (start > end || start >= size) {
      res.writeHead(416, { "content-range": `bytes */${size}` });
      return res.end();
    }
    end = Math.min(end, size - 1);
    res.writeHead(206, { ...headers,
      "content-length": end - start + 1,
      "content-range": `bytes ${start}-${end}/${size}` });
    return createReadStream(att.storage_path,
      { start, end }).pipe(res);
  }
  res.writeHead(200, { ...headers, "content-length": size });
  return createReadStream(att.storage_path).pipe(res);
}
