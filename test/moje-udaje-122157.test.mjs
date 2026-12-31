import test from "node:test"; import assert from "node:assert";
import fs from "node:fs";
const server=fs.readFileSync("src/server.mjs","utf8");
test("moje-udaje POST projde zapisovou branou k handleru",()=>{
 assert.match(server,/seg\[2\] !== "moje-udaje"/);
 assert.match(server,/method === "POST" && seg\.length === 5 && seg\[4\] === "vyzvednout"/);
 assert.match(server,/colleague_name !== person/);
 assert.match(server,/own_credentials_reveal/);
 // brana je pred handlerem a vyjimka v ni musi byt
 assert.ok(server.indexOf('seg[2] !== "moje-udaje"') < server.indexOf('seg[2] === "moje-udaje"'));
});
